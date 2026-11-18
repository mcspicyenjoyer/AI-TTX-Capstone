import type { Claim, Entity, Profile } from '../contracts/profile.js';
import { claimWording } from '../contracts/claim-wording.js';
import type { GeneratedPlan } from '../contracts/generation.js';
import type { FamilyAssessment, PathwayClaim, ThreatPathway } from '../contracts/threat.js';

// Controlled threat library (ADR-037). Rules use claim predicates and knowledge states, never
// organisation names, so any confirmed profile with the same structure can be mapped.
export const threatLibraryVersion = 'threat-library-1' as const;

export const ransomwareFamily = {
  id: 'suspected-ransomware-file-unavailability',
  title: 'Suspected ransomware: shared files unavailable',
  summary:
    'Staff cannot open files they need for work. Ransomware is suspected, but the cause is not known. The team decides what to disconnect, what work can continue and when it is safe to restart.',
  references: [
    'MITRE ATT&CK T1486, Data Encrypted for Impact (technique name only; no procedures).',
    'ENISA Threat Landscape: ransomware as a prime threat (narrative context, not a likelihood).',
    'NIST CSF 2.0 Respond (RS.MA) and Recover (RC.RP) outcomes, adapted for discussion.',
  ],
  rules: [
    'The records must show which part of the business relies on the affected system.',
    'The records must give a starting date and time, including the time zone.',
    'Two suppliers must be named in the records as supporting, monitoring or having access to the systems involved.',
    'Assign three different people to cover the three team roles.',
    'Only use the note about a missing security alert where monitoring of that system is not confirmed.',
    'Knowing who has access does not tell us how the incident started. Possible explanations stay with the facilitator.',
  ],
} as const;

const isoTime = /(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(:\d{2})?(Z|[+-]\d{2}:\d{2})/;
const supplierPredicates: readonly Claim['predicate'][] = ['supported-by', 'monitored-by'];
const accessPredicates: readonly Claim['predicate'][] = ['access-to', 'connects-to'];

function facts(profile: Profile): Claim[] {
  return (profile.environment?.claims ?? []).filter((claim) => claim.status === 'fact');
}
function entities(profile: Profile): Map<string, Entity> {
  return new Map(profile.environment?.entities.map((entity) => [entity.id, entity]));
}

export function dependsOnFact(profile: Profile, serviceId: string, systemId: string): boolean {
  return facts(profile).some(
    (claim) =>
      claim.predicate === 'depends-on' &&
      claim.subjectId === serviceId &&
      claim.objectId === systemId,
  );
}

export type ReferenceTime = { local: string; offset: string; milliseconds: number };

// The first ISO-8601 time with an explicit offset. Date.parse rolls impossible dates such as
// 30 February forward, so the parsed wall-clock time must round-trip to the written one.
export function parseReferenceTime(text: string): ReferenceTime | null {
  const match = isoTime.exec(text);
  if (!match) return null;
  const local = match[1]! + (match[2] ?? ':00'),
    offset = match[3]!,
    milliseconds = Date.parse(local + 'Z');
  if (
    !Number.isFinite(milliseconds) ||
    !Number.isFinite(Date.parse(local + offset)) ||
    new Date(milliseconds).toISOString().slice(0, 19) !== local
  )
    return null;
  return { local, offset, milliseconds };
}

export function isReferenceTime(claim: Claim | undefined): boolean {
  if (claim?.status !== 'fact' || typeof claim.value !== 'string') return false;
  return !!parseReferenceTime(claim.value);
}

// Systems and services on the mapped pathway: the target, the selected service, what either
// depends on, and systems with a confirmed access or connection to the target.
export function pathwayNodes(profile: Profile, systemId: string, serviceId: string): Set<string> {
  const known = entities(profile);
  const nodes = new Set([systemId, serviceId]);
  for (const claim of facts(profile)) {
    if (
      claim.predicate === 'depends-on' &&
      (claim.subjectId === systemId || claim.subjectId === serviceId) &&
      claim.objectId
    )
      nodes.add(claim.objectId);
    if (
      accessPredicates.includes(claim.predicate) &&
      claim.objectId === systemId &&
      known.get(claim.subjectId)?.kind === 'system'
    )
      nodes.add(claim.subjectId);
  }
  return nodes;
}

export function supplierLinks(profile: Profile, supplierId: string, nodes: Set<string>): Claim[] {
  return facts(profile).filter(
    (claim) =>
      (supplierPredicates.includes(claim.predicate) &&
        claim.objectId === supplierId &&
        nodes.has(claim.subjectId)) ||
      (claim.predicate === 'access-to' &&
        claim.subjectId === supplierId &&
        claim.objectId !== null &&
        nodes.has(claim.objectId)),
  );
}

export function monitoringFacts(profile: Profile, systemId: string): Claim[] {
  return facts(profile).filter(
    (claim) => claim.predicate === 'monitored-by' && claim.subjectId === systemId,
  );
}

export function assessFamily(profile: Profile): FamilyAssessment {
  const known = entities(profile);
  const kind = (id: string | null, expected: Entity['kind']) =>
    !!id && known.get(id)?.kind === expected;
  const suppliers = [...known.values()].filter((entity) => entity.kind === 'third-party');
  const pathways = facts(profile).filter(
    (claim) =>
      claim.predicate === 'depends-on' &&
      kind(claim.subjectId, 'service') &&
      kind(claim.objectId, 'system'),
  );
  // Eligibility is decided over every pathway; only the reported list is capped.
  const targets = pathways
    .map((claim) => {
      const systemId = claim.objectId!;
      const nodes = pathwayNodes(profile, systemId, claim.subjectId);
      return {
        systemId,
        serviceId: claim.subjectId,
        name: `${known.get(claim.subjectId)!.name} relies on ${known.get(systemId)!.name}`,
        supplierIds: suppliers
          .filter((supplier) => supplierLinks(profile, supplier.id, nodes).length)
          .map((supplier) => supplier.id)
          .slice(0, 10),
      };
    })
    .filter((target) => target.supplierIds.length >= 2)
    .slice(0, 30);
  const referenceClaimIds = (profile.environment?.claims ?? [])
    .filter(isReferenceTime)
    .map((claim) => claim.id)
    .slice(0, 20);
  const people = [...known.values()].filter((entity) => entity.kind === 'role').length;
  const unmet: string[] = [];
  if (!pathways.length) unmet.push('Confirm which business service relies on the affected system.');
  else if (!targets.length)
    unmet.push(
      'Identify two suppliers that support, monitor or can access the systems involved, and confirm this in the records.',
    );
  if (!referenceClaimIds.length)
    unmet.push(
      'Record a confirmed starting date and time with its time zone (for example, 09:00 +08:00).',
    );
  if (people < 3) unmet.push('Identify three different people for the three team roles.');
  return {
    libraryVersion: threatLibraryVersion,
    familyId: ransomwareFamily.id,
    title: ransomwareFamily.title,
    summary: ransomwareFamily.summary,
    references: [...ransomwareFamily.references],
    rules: [...ransomwareFamily.rules],
    applicable: !unmet.length,
    unmet,
    targets,
    referenceClaimIds,
  };
}

// Deterministic facilitator view of the pathway behind a plan. It describes rather than
// validates, so an older frozen plan is still mapped; validation is validateGeneratedPlan's job.
export function mapPathway(profile: Profile, plan: GeneratedPlan): ThreatPathway {
  const known = entities(profile);
  const claims = profile.environment?.claims ?? [];
  const name = (id: string) => known.get(id)?.name ?? id;
  const line = (claim: Claim): PathwayClaim => {
    return {
      claimId: claim.id,
      status: claim.status,
      text: claimWording(
        claim,
        name(claim.subjectId),
        claim.objectId ? name(claim.objectId) : null,
      ).slice(0, 400),
    };
  };
  const about = (subjectId: string, predicates: readonly Claim['predicate'][]) =>
    claims.filter((claim) => claim.subjectId === subjectId && predicates.includes(claim.predicate));
  const node = (entityId: string, list: Claim[]) => ({
    entityId,
    name: name(entityId),
    claims: list.slice(0, 20).map(line),
  });
  const { systemId, serviceId } = plan.scenario;
  const nodes = pathwayNodes(profile, systemId, serviceId);

  const entryHypotheses = facts(profile)
    .filter((claim) => accessPredicates.includes(claim.predicate) && claim.objectId === systemId)
    .slice(0, 20)
    .map((link) =>
      node(link.subjectId, [
        link,
        ...about(link.subjectId, ['mfa', 'monitored-by', 'supported-by']),
        ...claims.filter(
          (claim) => claim.predicate === 'access-to' && claim.objectId === link.subjectId,
        ),
      ]),
    );
  const target = node(
    systemId,
    about(systemId, [
      'uses-data',
      'depends-on',
      'backup-to',
      'monitored-by',
      'supported-by',
      'mfa',
    ]),
  );
  const services = claims
    .filter(
      (claim) =>
        claim.predicate === 'depends-on' &&
        claim.objectId === systemId &&
        known.get(claim.subjectId)?.kind === 'service',
    )
    .slice(0, 20)
    .map((link) => ({
      ...node(link.subjectId, [
        link,
        ...about(link.subjectId, ['rto-hours', 'rpo-hours', 'recovery-priority', 'owned-by']),
      ]),
      selected: link.subjectId === serviceId,
    }));
  const backupTargets = about(systemId, ['backup-to']).flatMap((claim) =>
    claim.objectId ? [claim.objectId] : [],
  );
  const recovery = [systemId, ...backupTargets]
    .flatMap((id) =>
      about(id, [
        'backup-to',
        'backup-isolation',
        'restore-tested',
        'backup-frequency',
        'backup-retention-days',
      ]),
    )
    .slice(0, 30)
    .map(line);
  const people = [...plan.roles.flatMap((role) => role.personIds), ...plan.facilitatorSupplierIds];
  const authority = people
    .flatMap((id) => about(id, ['authority']))
    .slice(0, 20)
    .map(line);
  const suppliers = plan.facilitatorSupplierIds.slice(0, 10).map((supplierId) =>
    node(
      supplierId,
      claims.filter(
        (claim) =>
          (supplierPredicates.includes(claim.predicate) &&
            claim.objectId === supplierId &&
            nodes.has(claim.subjectId)) ||
          (claim.predicate === 'access-to' &&
            claim.subjectId === supplierId &&
            claim.objectId !== null &&
            nodes.has(claim.objectId)),
      ),
    ),
  );
  const seen = new Set<string>();
  const gaps = [
    ...entryHypotheses.flatMap((item) => item.claims),
    ...target.claims,
    ...services.flatMap((item) => item.claims),
    ...recovery,
    ...authority,
    ...suppliers.flatMap((item) => item.claims),
  ]
    .filter((item) => item.status !== 'fact' && !seen.has(item.claimId) && seen.add(item.claimId))
    .slice(0, 60);
  return {
    libraryVersion: threatLibraryVersion,
    familyId: plan.scenario.family,
    title: ransomwareFamily.title,
    entryStatement:
      'How this started is not known. These access arrangements suggest questions for the facilitator, not findings to share with players.',
    entryHypotheses,
    target,
    services,
    recovery,
    authority,
    suppliers,
    gaps,
  };
}
