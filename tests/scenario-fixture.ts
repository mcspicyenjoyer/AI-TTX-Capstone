import { randomUUID } from 'node:crypto';
import type { IntakeView, Proposal } from '../src/contracts/intake.js';
import type { Actor } from '../src/contracts/profile.js';
import type { IntakeService } from '../src/server/intake-service.js';

export const revision = (view: IntakeView) => ({
  commandId: randomUUID(),
  expectedRevision: view.draft.revision,
  expectedHash: view.contentHash,
});

// Exercise the same saved review in the service and the browser, without a provider.
export async function workshop(
  service: IntakeService,
  actor: Actor,
  {
    suppliers = false,
    clock = false,
    large = false,
    roles = ['IT desk', 'Workshop foreman', 'Shift supervisor'],
    aim = 'Decide who coordinates the response.',
  } = {},
) {
  const draft = service.create(actor, {
    commandId: randomUUID(),
    organisationName: 'Fictional workshop',
    exerciseAim: aim,
    synthetic: true,
  });
  const { id } = draft.draft;
  const lines = [
    'Bookings depends on Office server.',
    suppliers ? 'Alpha and Beta support Office server.' : 'IT desk supports Office server.',
    roles.join(' and ') + ' take part.',
  ];
  if (clock) lines.push('The exercise starts at 2026-11-20T09:00+08:00.');
  const firstDetail = lines.length;
  if (large)
    for (let i = 1; i <= 90; i++)
      lines.push('Process ' + i + ': ' + 'Check the service record. '.repeat(34).trim());
  const uploaded = await service.upload(actor, id, {
    ...revision(draft),
    title: 'Workshop plan',
    kind: 'irp',
    version: '1',
    synthetic: true,
    format: 'text',
    content: Buffer.from(lines.join('\n')).toString('base64'),
  });
  const source = uploaded.draft.sources[0]!;
  const evidence = (i: number, excerpt = lines[i]!) => [
    { sourceId: source.id, locator: source.units[i]!.locator, excerpt },
  ];
  const entity = (
    id: string,
    name: string,
    kind: Proposal['entities'][number]['kind'],
    i: number,
  ) => ({ id, name, kind, evidence: evidence(i, name), review: 'pending' as const });
  const support = suppliers ? ['Alpha', 'Beta'] : [];
  const fact = { status: 'fact', review: 'pending' } as const;
  const plan: Proposal = {
    entities: [
      entity('bookings', 'Bookings', 'service', 0),
      entity('server', 'Office server', 'system', 0),
      ...roles.map((name, i) => entity('role-' + i, name, 'role', 2)),
      ...support.map((name) => entity(name.toLowerCase(), name, 'third-party', 1)),
    ],
    claims: [
      {
        ...fact,
        id: 'dependency',
        subjectId: 'bookings',
        predicate: 'depends-on',
        objectId: 'server',
        value: null,
        explanation: lines[0]!,
        evidence: evidence(0),
      },
      ...(suppliers ? ['alpha', 'beta'] : ['role-0']).map((objectId) => ({
        ...fact,
        id: 'support-' + objectId,
        subjectId: 'server',
        predicate: 'supported-by' as const,
        objectId,
        value: null,
        explanation: lines[1]!,
        evidence: evidence(1),
      })),
    ],
  };
  if (clock)
    plan.claims.push({
      ...fact,
      id: 'clock',
      subjectId: 'bookings',
      predicate: 'description',
      objectId: null,
      value: lines[3]!,
      explanation: 'Exercise start',
      evidence: evidence(3),
    });
  const proposed = service.addProposal(actor, id, revision(uploaded), plan);
  return service.review(actor, id, {
    ...revision(proposed),
    organisationName: draft.draft.organisationName,
    rationale: 'Checked the workshop plan.',
    entities: plan.entities.map((item) => ({ ...item, review: 'accepted' })),
    claims: [
      ...plan.claims.map((item) => ({ ...item, review: 'accepted' as const })),
      ...lines.slice(firstDetail).map((value, i) => ({
        ...fact,
        id: 'process-' + i,
        subjectId: 'bookings',
        predicate: 'description' as const,
        objectId: null,
        value,
        explanation: 'Process ' + i,
        evidence: evidence(firstDetail + i),
        review: 'accepted' as const,
      })),
    ],
  });
}
