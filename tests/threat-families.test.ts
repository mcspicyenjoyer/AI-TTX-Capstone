import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/server/app.js';
import { Store } from '../src/server/storage.js';
import { GenerationService } from '../src/server/generation-service.js';
import { sharedFilesTemplate } from '../src/server/generation-template.js';
import { RecordReportService } from '../src/server/record-report-service.js';
import {
  compileGeneratedPackage,
  expectedActionMatches,
  generationPrompt,
  generationPromptVersions,
  objectiveCoverageProblems,
  validateGeneratedPlan,
} from '../src/server/generation-content.js';
import {
  assessFamilies,
  assessFamily,
  mapPathway,
  threatFamilies,
} from '../src/server/threat-library.js';
import { validateEnvironment } from '../src/server/organisation-validation.js';
import {
  familyInterpretationPromptVersion,
  familyFollowUpPromptVersion,
  followUpPromptVersion,
  interpretationPromptVersion,
  interpretationPromptVersionFor,
} from '../src/server/interpretation-content.js';
import { validateAar } from '../src/server/aar-content.js';
import {
  InterpretationFamilyPlainOutputSchema,
  InterpretationPlainOutputSchema,
  type InterpretationInput,
} from '../src/contracts/interpretation.js';
import { checkReportReferences } from '../src/contracts/record-report.js';
import { ExtractionOutputSchema } from '../src/contracts/extraction.js';
import {
  draftFailures,
  familyContent,
  type GeneratedPlan,
  type PackageDraft,
} from '../src/contracts/generation.js';
import type { Profile } from '../src/contracts/profile.js';
import {
  dataTheftPlan,
  familiesProfile,
  familiesTarget,
  generationPlan,
  generationProfile,
  generationTarget,
  paymentPlan,
  withFollowUps,
} from './generation-fixture.js';
import { prepareInterpretationRun } from './interpretation-fixture.js';
import { fakeAar } from './aar-fixture.js';

// ADR-054: reviewed library wording is not approval of an organisation's fit or package.
let directory: string, app: FastifyInstance, store: Store;
beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'ttx-threat-families-'));
  app = await buildApp({
    dataDirectory: directory,
    publicPort: 3000,
    packageTarget: familiesTarget,
  });
  store = new Store(join(directory, 'ttx.sqlite'));
});
afterEach(async () => {
  store.close();
  await app.close();
  assert(resolve(directory).startsWith(join(resolve(tmpdir()), 'ttx-threat-families-')));
  rmSync(directory, { recursive: true, force: true });
});
const valid = (plan: GeneratedPlan, profile: Profile = familiesProfile) =>
  validateGeneratedPlan(plan, profile, familiesTarget);
function draft(plan: GeneratedPlan, plain = true): PackageDraft {
  const at = '2026-12-01T00:00:00.000Z';
  return {
    id: 'package-family-test',
    ...(plain
      ? { wordingVersion: 'plain-1' as const, branchWordingVersion: 'decision-evidence-1' as const }
      : {}),
    ownerId: 'facilitator',
    revision: 2,
    target: familiesTarget,
    status: 'review',
    plan,
    reviews: Array(5).fill('pending'),
    error: null,
    createdAt: at,
    updatedAt: at,
    runId: null,
    frozenPackageHash: null,
    inputTokens: null,
    outputTokens: null,
  };
}

test('different source IDs for the same role do not count twice for fit or assignment', () => {
  const profile = structuredClone(generationProfile);
  const { entities, claims } = profile.environment!;
  const lead = entities.find((item) => item.id === 'ethan')!;
  lead.name = 'Workshop Foreman';
  entities.find((item) => item.id === 'nadia')!.name = '  workshop   FOREMAN ';
  assert.equal(assessFamily(profile).applicable, false);
  assert.match(assessFamily(profile).unmet.join(' '), /three different roles/);

  entities.push({ ...lead, id: 'director', name: 'Director' });
  assert.equal(assessFamily(profile).applicable, true);
  const proposal = withFollowUps();
  const validate = () => validateGeneratedPlan(proposal, profile, generationTarget);
  assert.throws(validate, /different role names/);
  proposal.roles[0]!.personIds = ['director'];
  validate();

  claims.find((item) => item.id === 'fs-support')!.objectId = 'imran';
  const input = {
    ...generationTarget,
    commandId: randomUUID(),
    serviceId: 'service',
    systemId: 'fs',
    leadershipId: 'ethan',
    operationsId: 'nadia',
    itId: 'imran',
  };
  const original = structuredClone(profile);
  const offline = () => sharedFilesTemplate(profile, generationTarget, input);
  assert.throws(offline, /three different roles/);
  input.leadershipId = 'director';
  assert.deepEqual(
    offline().plan.roles.flatMap((role) => role.personIds),
    ['director', 'nadia', 'imran'],
  );
  assert.deepEqual(profile, original);
});

test('role aliases block a new AI proposal and locking, but not reading and correcting a stored draft', () => {
  const actor = store.loginIdentity('facilitator')!.actor;
  const profile = structuredClone(generationProfile);
  const entities = profile.environment!.entities;
  entities.push({ ...entities.find((e) => e.id === 'ethan')!, id: 'alias', name: 'ETHAN' });
  const target = {
    ...generationTarget,
    profileHash: createHash('sha256').update(JSON.stringify(profile)).digest('hex'),
  };
  const service = new GenerationService(store, target, true);
  const plan = generationPlan(target);
  plan.roles[1]!.personIds = ['alias'];
  const saved = {
    ...draft(plan, false),
    ownerId: actor.id,
    target,
    reviews: Array(5).fill('accepted'),
  };
  store.transaction(() => {
    store.publishIntakeProfile(profile, actor);
    store.generation.save(saved, 'proposal-saved');
  });
  const { id } = service.generate(actor, { ...target, commandId: randomUUID() }).draft;
  assert.equal(service.claim()?.id, id);
  const output = withFollowUps(plan);
  const result = service.complete({ id, failed: false, output, inputTokens: 1, outputTokens: 1 });
  assert.equal(result.saved, false);
  assert.equal(service.get(actor, id).draft.error, draftFailures.checks);

  const view = service.get(actor, saved.id);
  assert.deepEqual(view.draft.plan!.roles, plan.roles);
  const command = {
    commandId: randomUUID(),
    expectedRevision: saved.revision,
    expectedHash: view.hash,
  };
  assert.throws(() => service.freeze(actor, saved.id, command), /different roles/);
  const input = {
    ...command,
    roles: structuredClone(plan.roles),
    preparation: { sharedEvidence: [], exercisedPlanSourceId: 'test-plan' },
  };
  assert.throws(() => service.reviewPreparation(actor, saved.id, input), /different roles/);
  input.roles[1]!.personIds = ['nadia'];
  const corrected = service.reviewPreparation(actor, saved.id, input);
  assert.deepEqual(corrected.draft.plan!.roles, input.roles);
  assert.deepEqual(corrected.draft.reviews, Array(5).fill('pending'));
});

test('direct internal support permits elapsed-time ransomware, not missing, disputed or unrelated support', () => {
  const profile = structuredClone(generationProfile),
    plan = withFollowUps(),
    env = profile.environment!;
  profile.organisationName = 'North Archive';
  env.entities.find((e) => e.id === 'fs')!.name = 'Catalogue';
  env.entities.find((e) => e.id === 'service')!.name = 'Reading room';
  const link = env.claims.find((c) => c.id === 'fs-support')!;
  link.objectId = 'imran';
  env.claims.find((c) => c.id === 'reference')!.value = 'No incident date is supplied.';
  const it = plan.roles.find((r) => r.roleId === 'internal-it')!;
  plan.facilitatorSupplierIds = [];
  plan.scenario.referenceClaimId = null;
  it.briefingEvidence = [{ claimId: link.id, status: 'fact' }];
  for (const item of [...plan.positions, ...plan.followUps!])
    item.facilitatorNotes = item.facilitatorNotes.filter((n) => n !== 'suppliers-by-facilitator');
  const check = () => validateGeneratedPlan(plan, profile, generationTarget);
  const fit = () => assessFamily(profile);
  assert.equal(fit().applicable, true);
  assert.deepEqual(fit().targets[0]?.internalSupportRoleIds, ['imran']);
  check();
  const pkg = compileGeneratedPackage({ ...draft(plan), target: generationTarget }, profile);
  assert.match(pkg.briefing.common, /elapsed minutes.*No calendar start/);
  assert.equal(pkg.roles.find((r) => r.id === 'engineering-projects')?.name, 'Service operations');
  assert.match(pkg.injects[3]!.roleBodies![0]!.body, /The team wants/);
  const reject = (run: () => void, undo: () => void) => {
    run();
    assert.equal(fit().applicable, false);
    assert.throws(check);
    undo();
  };
  reject(
    () => {
      link.status = 'proposal';
    },
    () => {
      link.status = 'fact';
    },
  );
  reject(
    () => {
      link.subjectId = 'vpn';
    },
    () => {
      link.subjectId = 'fs';
    },
  );
  for (const disputed of [link, env.claims.find((c) => c.id === 'dependency')!]) {
    reject(
      () => {
        env.claims.push({
          ...disputed,
          id: 'unresolved',
          status: 'conflict',
          objectId: null,
          value: null,
        });
      },
      () => {
        env.claims.pop();
      },
    );
  }
  for (const wrong of ['ethan', 'soc']) {
    link.objectId = wrong;
    assert.throws(check);
  }
  link.objectId = 'imran';
  it.briefingEvidence = [{ claimId: 'dependency', status: 'fact' }];
  assert.throws(check, /cite/);
  it.briefingEvidence = [{ claimId: link.id, status: 'fact' }];
  plan.positions[0]!.facilitatorNotes.push('suppliers-by-facilitator');
  assert.throws(check, /assign suppliers/);
  plan.positions[0]!.facilitatorNotes.pop();
  plan.facilitatorSupplierIds = ['msp'];
  assert.throws(check);
  for (const other of [paymentPlan(), dataTheftPlan()]) {
    other.facilitatorSupplierIds = [];
    assert.throws(() => valid(other), /Internal support/);
  }
  const external = generationPlan();
  external.scenario.referenceClaimId = null;
  assert.throws(
    () => validateGeneratedPlan(external, generationProfile, generationTarget),
    /reference-time/,
  );
});

test('each family applies only where the confirmed profile has the structure it needs', () => {
  const families = assessFamilies(familiesProfile);
  assert.deepEqual(
    families.map((family) => [family.familyId, family.applicable, family.reviewed]),
    [
      ['suspected-ransomware-file-unavailability', true, true],
      ['payment-request-fraud', true, true],
      ['supplier-access-data-theft', true, true],
    ],
  );
  assert.deepEqual(
    families[1]!.targets.map((target) => target.systemId),
    ['mail'],
  );
  assert.deepEqual(
    families[2]!.targets.map((target) => target.systemId),
    ['payroll'],
  );
  // Every family cites its source; the new ones cite CSA's report pages.
  for (const id of ['payment-request-fraud', 'supplier-access-data-theft'] as const)
    assert.ok(
      threatFamilies[id].references.some((item) =>
        item.startsWith('CSA, Singapore Cyber Landscape 2025/2026, p'),
      ),
    );
  const without = (ids: string[]) => {
    const profile = structuredClone(familiesProfile);
    profile.environment!.claims = profile.environment!.claims.filter(
      (claim) => !ids.includes(claim.id),
    );
    return profile;
  };
  // No recorded sign-in checks on the mail system: the payment family no longer fits.
  assert.match(
    assessFamily(without(['mail-mfa']), 'payment-request-fraud').unmet[0]!,
    /sign-in checks \(MFA\)/,
  );
  // No supplier access or no recorded data on payroll: the data family no longer fits.
  assert.match(
    assessFamily(without(['payroll-access']), 'supplier-access-data-theft').unmet[0]!,
    /supplier with access/,
  );
  assert.match(
    assessFamily(without(['payroll-data']), 'supplier-access-data-theft').unmet[0]!,
    /what data the affected system holds/,
  );
  // Proposals and unknowns do not count as confirmed access.
  const proposed = structuredClone(familiesProfile);
  proposed.environment!.claims.find((claim) => claim.id === 'payroll-access')!.status = 'proposal';
  assert.equal(assessFamily(proposed, 'supplier-access-data-theft').applicable, false);
  // The original profile has neither pathway, and ransomware is unaffected.
  assert.deepEqual(
    assessFamilies(generationProfile).map((family) => family.applicable),
    [true, false, false],
  );
});

test('payment eligibility binds the confirmed payment channel and decision authority to the same service', () => {
  const family = 'payment-request-fraud';
  const candidate = structuredClone(familiesProfile);
  const env = candidate.environment!;
  const channel = env.claims.find((c) => c.id === 'payment-channel')!;
  const mandate = env.claims.find((c) => c.id === 'payment-mandate')!;
  const proposedPredicates =
    ExtractionOutputSchema.properties.claims.items.properties.predicate.anyOf.map((p) => p.const);
  assert.ok(!proposedPredicates.includes('payment-request-via'));
  assert.ok(!proposedPredicates.includes('authorises-payments-for'));
  assert.doesNotThrow(() => validateEnvironment(env.entities, env.claims));
  const pathway = mapPathway(candidate, paymentPlan());
  assert.ok(pathway.services.find((s) => s.selected)!.claims.some((c) => c.claimId === channel.id));
  assert.ok(pathway.authority.some((c) => c.claimId === mandate.id));
  const applies = () => assessFamily(candidate, family).applicable;
  assert.equal(applies(), true);
  for (const relation of [channel, mandate]) {
    relation.status = 'proposal';
    assert.equal(applies(), false);
    relation.status = 'fact';
    env.claims.push({ ...relation, id: 'conflicting-scope', status: 'conflict', objectId: null });
    assert.equal(applies(), false);
    env.claims.pop();
  }
  channel.objectId = 'fs';
  assert.equal(applies(), false); // Record of MFA on mail is not a payment channel.
  channel.objectId = 'mail';
  mandate.objectId = 'pay';
  assert.equal(applies(), false); // An approver for payroll cannot authorise supplier payments.
  mandate.objectId = 'payments';
  mandate.subjectId = 'msp';
  assert.throws(() => validateEnvironment(env.entities, env.claims), /role authorised/);
  assert.equal(applies(), false);
  mandate.subjectId = 'ethan';
  channel.subjectId = 'ethan';
  assert.throws(() => validateEnvironment(env.entities, env.claims), /business service receiving/);
  channel.subjectId = 'payments';
  env.claims.splice(env.claims.indexOf(mandate), 1);
  const unrelated = env.claims.find((c) => c.id === 'leadership')!;
  for (const authority of [
    'May approve server isolation.',
    'Cannot approve payments.',
    'Approves payments for payroll only.',
  ]) {
    unrelated.value = authority;
    assert.equal(applies(), false);
  }
  const plan = paymentPlan();
  const target = {
    ...familiesTarget,
    profileHash: createHash('sha256').update(JSON.stringify(candidate)).digest('hex'),
  };
  plan.profileHash = target.profileHash;
  assert.throws(
    () => validateGeneratedPlan(plan, candidate, target),
    /role authorised to approve payments/,
  );
});

test('supplier eligibility requires undisputed access and data on the same dependent system', () => {
  const family = 'supplier-access-data-theft';
  for (const id of ['payroll-access', 'payroll-data', 'pay-payroll']) {
    const profile = structuredClone(familiesProfile);
    const claims = profile.environment!.claims;
    const fact = claims.find((c) => c.id === id)!;
    claims.push({ ...fact, id: 'recorded-conflict', objectId: null, status: 'conflict' });
    assert.equal(assessFamily(profile, family).applicable, false, id);
    const target = {
      ...familiesTarget,
      profileHash: createHash('sha256').update(JSON.stringify(profile)).digest('hex'),
    };
    const plan = { ...dataTheftPlan(), profileHash: target.profileHash };
    assert.throws(
      () => validateGeneratedPlan(plan, profile, target),
      /supplier with access|data the affected system holds|conflicting dependency/,
    );
    // Unrelated relationships and older reviewed material keep their own status.
    assert.doesNotThrow(() => validateGeneratedPlan(plan, profile, target, false));
    claims.at(-1)!.subjectId = 'mail';
    assert.equal(assessFamily(profile, family).applicable, true);
  }
  const profile = structuredClone(familiesProfile);
  const env = profile.environment!;
  const access = env.claims.find((c) => c.id === 'payroll-access')!;
  access.objectId = 'fs';
  assert.equal(
    assessFamily(profile, family).applicable,
    false,
    'access elsewhere does not reach payroll data',
  );
  access.objectId = 'payroll';
  const other = env.entities.find((e) => e.id === 'soc')!;
  const link = env.claims.find((c) => c.id === 'payroll-monitor')!;
  for (let i = 0; i < 10; i++) {
    env.entities.unshift({ ...other, id: `support-${i}` });
    env.claims.push({ ...link, id: `support-link-${i}`, objectId: `support-${i}` });
  }
  const target = assessFamily(profile, family).targets[0]!;
  assert.equal(target.supplierIds.length, 10);
  assert.ok(
    target.supplierIds.includes('msp'),
    'the displayed choices must include the supplier with access',
  );
});

test('payment players receive the channel and scoped approver before any decision, even when the approver is off-table', () => {
  for (const missing of ['payment-channel', 'payment-mandate']) {
    const plan = paymentPlan();
    const role = plan.roles.find((r) => r.roleId === 'business-leadership')!;
    role.briefingEvidence = role.briefingEvidence.filter((c) => c.claimId !== missing);
    role.briefingEvidence.push({
      claimId: missing === 'payment-mandate' ? 'leadership' : 'payments-mail',
      status: 'fact',
    });
    plan.positions.at(-1)!.messages[0]!.evidence = [{ claimId: missing, status: 'fact' }];
    assert.throws(() => valid(plan), /in the business leadership role briefing/);
  }
  const profile = structuredClone(familiesProfile);
  profile.environment!.entities.push({
    ...profile.environment!.entities.find((e) => e.id === 'ethan')!,
    id: 'finance-approver',
    name: 'Finance approver',
  });
  profile.environment!.claims.find((c) => c.id === 'payment-mandate')!.subjectId =
    'finance-approver';
  const target = {
    ...familiesTarget,
    profileHash: createHash('sha256').update(JSON.stringify(profile)).digest('hex'),
  };
  const plan = paymentPlan();
  plan.profileHash = target.profileHash;
  const packet = compileGeneratedPackage({ ...draft(plan), target }, profile);
  const briefing = packet.roles.find((r) => r.id === 'business-leadership')!.briefing;
  assert.match(briefing, /Supplier payments receives payment requests through TE-MAIL/);
  assert.match(briefing, /Finance approver can authorise payments for Supplier payments/);
  assert.doesNotMatch(briefing, /You represent Finance approver/);
});

test('a family that has not been reviewed cannot be requested, even when it fits', (t) => {
  const actor = store.loginIdentity('facilitator')!.actor;
  store.transaction(() => store.publishIntakeProfile(structuredClone(familiesProfile), actor));
  const service = new GenerationService(store, familiesTarget, true);
  for (const familyId of ['payment-request-fraud', 'supplier-access-data-theft'] as const) {
    // Simulate withheld wording without adding a fourth production family.
    const family: { readonly reviewed: boolean } = threatFamilies[familyId];
    t.mock.property(family, 'reviewed', false);
    assert.throws(
      () =>
        service.generate(actor, {
          commandId: randomUUID(),
          profileId: familiesTarget.profileId,
          profileRevisionId: familiesTarget.profileRevisionId,
          profileHash: familiesTarget.profileHash,
          familyId,
        }),
      /waiting for its wording to be reviewed/,
    );
  }
  assert.equal(store.generation.list().length, 0);
  // A ransomware request records its family, and a proposal for another family is refused.
  const queued = service.generate(actor, {
    commandId: randomUUID(),
    profileId: familiesTarget.profileId,
    profileRevisionId: familiesTarget.profileRevisionId,
    profileHash: familiesTarget.profileHash,
  });
  assert.equal(queued.draft.familyId, 'suspected-ransomware-file-unavailability');
  const job = service.claim()!;
  assert.equal(job.familyId, 'suspected-ransomware-file-unavailability');
  service.complete({
    id: job.id,
    failed: false,
    output: paymentPlan(),
    inputTokens: 1,
    outputTokens: 1,
  });
  assert.equal(service.get(actor, queued.draft.id).draft.status, 'failed');
});

test('both approved families can reach package review, but approval does not override profile fit', () => {
  const actor = store.loginIdentity('facilitator')!.actor;
  for (const [profile, target] of [
    [generationProfile, generationTarget],
    [familiesProfile, familiesTarget],
  ] as const) {
    store.transaction(() => store.publishIntakeProfile(structuredClone(profile), actor));
    const service = new GenerationService(store, target, true);
    for (const familyId of ['payment-request-fraud', 'supplier-access-data-theft'] as const) {
      const request = () =>
        service.generate(actor, {
          commandId: randomUUID(),
          profileId: target.profileId,
          profileRevisionId: target.profileRevisionId,
          profileHash: target.profileHash,
          familyId,
        });
      if (profile === generationProfile) {
        assert.throws(request, /No available scenario fits the confirmed profile/);
        continue;
      }
      const queued = request();
      assert.equal(queued.draft.familyId, familyId);
      const job = service.claim()!;
      assert.equal(job.familyId, familyId);
      assert.equal(job.branchWordingVersion, 'supplier-practice-1');
      service.complete({
        id: job.id,
        failed: false,
        output: familyId === 'payment-request-fraud' ? paymentPlan() : dataTheftPlan(),
        inputTokens: 1,
        outputTokens: 1,
      });
      const view = service.get(actor, queued.draft.id);
      assert.equal(view.draft.status, 'review');
      assert.equal(view.preview!.injects.length, 11);
      if (familyId === 'payment-request-fraud') {
        assert.ok(profile.sources.some((s) => s.kind === 'bcp'));
        assert.equal(view.draft.preparation, undefined);
        assert.match(
          JSON.stringify(view.preview!.injects[0]!.roleBodies),
          /Who would you contact to check the payment request/,
        );
        assert.doesNotMatch(view.preview!.briefing.common, /No written plan/);
      }
      assert.ok(view.draft.reviews.every((state) => state === 'pending'));
    }
  }
});

test('a plan may use only its own family decisions, updates, actions and notes', () => {
  assert.doesNotThrow(() => valid(paymentPlan()));
  assert.doesNotThrow(() => valid(dataTheftPlan()));
  assert.deepEqual(objectiveCoverageProblems(paymentPlan()), []);
  assert.deepEqual(objectiveCoverageProblems(dataTheftPlan()), []);
  const cases: [string, () => GeneratedPlan, RegExp][] = [
    [
      'objectives of another family',
      () => {
        const plan = paymentPlan();
        plan.objectives = [...familyContent['supplier-access-data-theft'].decisions];
        return plan;
      },
      /objectives must be the selected family/,
    ],
    [
      'an update from the ransomware family',
      () => {
        const plan = paymentPlan();
        plan.positions[0]!.event = 'files-unavailable';
        return plan;
      },
      /only the selected family's updates/,
    ],
    [
      'an action from another family',
      () => {
        const plan = paymentPlan();
        plan.positions[0]!.expectedActions.push('verify-recovery-source');
        return plan;
      },
      /only the selected family's questions and actions/,
    ],
    [
      'a question from another family in a follow-up',
      () => {
        const plan = dataTheftPlan();
        plan.followUps![0]!.response = 'required';
        plan.followUps![0]!.expectedActions = ['contact-bank'];
        plan.followUps![0]!.evaluationCriteria = ['contact-bank'];
        plan.followUps![0]!.messages.forEach((message) => (message.questions = ['contact-bank']));
        return plan;
      },
      /only the selected family's questions and actions/,
    ],
    [
      'a note from another family',
      () => {
        const plan = dataTheftPlan();
        plan.positions[2]!.facilitatorNotes.push('payment-outcome-unknown');
        return plan;
      },
      /only the selected family's facilitator notes/,
    ],
    [
      'decisions out of the family order',
      () => {
        const plan = paymentPlan();
        plan.positions[1]!.decision = 'account-containment';
        plan.positions[3]!.decision = 'payment-hold';
        return plan;
      },
      /three decision points once, in order/,
    ],
    [
      'the ransomware target for the payment family',
      () => {
        const plan = paymentPlan();
        plan.scenario.systemId = 'fs';
        plan.scenario.serviceId = 'service';
        return plan;
      },
      /sign-in checks \(MFA\)/,
    ],
  ];
  for (const [name, make, pattern] of cases) assert.throws(() => valid(make()), pattern, name);
  // The data family needs the supplier with access among those the facilitator plays.
  const profile = structuredClone(familiesProfile);
  profile.environment!.entities.push({
    ...profile.environment!.entities.find((item) => item.id === 'msp')!,
    id: 'host',
    name: 'Harbour Hosting',
  });
  profile.environment!.claims.push({
    ...profile.environment!.claims.find((item) => item.id === 'payroll-monitor')!,
    id: 'payroll-host',
    predicate: 'supported-by',
    objectId: 'host',
  });
  const target = {
    ...familiesTarget,
    profileHash: createHash('sha256').update(JSON.stringify(profile)).digest('hex'),
  };
  const plan = dataTheftPlan();
  Object.assign(plan, { profileHash: target.profileHash });
  plan.facilitatorSupplierIds = ['soc', 'host'];
  assert.throws(() => validateGeneratedPlan(plan, profile, target), /supplier with access/);
});

test('current decision rubrics recognise a reasoned hold without changing historical assessments', () => {
  const plan = paymentPlan();
  plan.positions[3]!.messages[0]!.questions = ['secure-account-with-approval'];
  const current = draft(plan);
  const earlier = { ...current };
  delete earlier.branchWordingVersion;
  const compiled = compileGeneratedPackage(current, familiesProfile);
  const now = compiled.injects[3]!;
  const old = compileGeneratedPackage(earlier, familiesProfile).injects[3]!;
  assert.match(now.roleBodies![0]!.body, /what evidence would change that decision/);
  assert.match(now.evaluationCriteria!.join(' '), /reasoned hold while checking for spoofing/);
  const findAction = (actions: string[]) =>
    actions.find((text) => expectedActionMatches('secure-account-with-approval', text));
  assert.match(findAction(old.expectedActions!)!, /password reset/);
  assert.match(findAction(now.expectedActions!)!, /evidence needed before changing it/);
  assert.match(compiled.injects[4]!.evaluationCriteria!.join(' '), /unpaid request/);
  assert.match(compiled.injects[4]!.expectedActions!.join(' '), /communications team/);
  assert.match(compiled.injects[4]!.expectedActions!.join(' '), /legal team or external adviser/);
  assert.match(
    compileGeneratedPackage(
      draft(dataTheftPlan()),
      familiesProfile,
    ).injects[1]!.evaluationCriteria!.join(' '),
    /bounded change or justified hold/,
  );
});

test('new families compile with their own wording and only in the current wording version', () => {
  const payment = compileGeneratedPackage(draft(paymentPlan()), familiesProfile);
  assert.equal(payment.title, 'Teralqen test context: suspicious payment request');
  assert.equal(payment.injects.length, 11);
  assert.match(
    payment.scenario!,
    /^A request to make a payment or change a supplier's bank details came through TE-MAIL\./,
  );
  assert.equal(payment.injects[1]!.title, 'Is the request genuine?');
  assert.equal(payment.injects[1]!.decisionPoint, 'payment-hold');
  assert.match(payment.injects[5]!.title, /Payment status check/);
  assert.match(
    payment.injects[5]!.followUpOf!.trigger,
    /hold the payment pending independent verification/i,
  );
  assert.match(
    payment.objectives![0]!,
    /^Check the request through a trusted route before any money moves/,
  );
  const data = compileGeneratedPackage(draft(dataTheftPlan()), familiesProfile);
  assert.equal(
    data.title,
    'Teralqen test context: unusual supplier access and a claim about copied data',
  );
  assert.match(
    data.injects[2]!.roleBodies![0]!.body,
    /A message claims that data from TE-PAY has been copied/,
  );
  assert.match(
    data.injects[0]!.facilitatorNotes,
    /The attacker's claims about the data are not confirmed/,
  );
  // Older wording exists only for ransomware.
  assert.throws(
    () => compileGeneratedPackage(draft(paymentPlan(), false), familiesProfile),
    /current wording version/,
  );
});

test('supplier practice separates contact from authority without changing previously issued material', () => {
  const profile = structuredClone(familiesProfile);
  profile.sources = profile.sources.filter((source) => source.kind === 'setup');
  const ref = profile.environment!.claims.find((c) => c.id === 'reference')!;
  ref.value = 'The fictional exercise starts at 2027-01-14T09:00:00+08:00.';
  const plan = paymentPlan();
  const v = draft(plan);
  v.branchWordingVersion = 'supplier-practice-1';
  plan.positions[1]!.facilitatorNotes = ['authority-not-availability'];
  const current = compileGeneratedPackage(v, profile);
  assert.match(
    current.briefing.common,
    /Count time from the first report: 2027-01-14 09:00:00 \+08:00\./,
  );
  assert.match(
    current.injects[1]!.facilitatorNotes,
    /A contact route does not establish permission/,
  );
  assert.ok(current.roles.some((r) => r.name === 'Payment operations'));
  const contact = current.injects[0]!.expectedActions![1]!;
  assert.match(contact, /independent contact route for checking the payment request/);
  assert(expectedActionMatches('verify-contact-route', contact));
  assert(!expectedActionMatches('check-other-payments', contact));
  assert(!expectedActionMatches('verify-contact-route', contact + ' changed'));
  const prompt = generationPrompt(profile, familiesTarget, 'payment-request-fraud');
  assert.match(prompt, /Who would you contact to check the payment request/);
  assert.doesNotMatch(prompt, /The contact list says who may approve/);
  const earlier = compileGeneratedPackage(
    { ...v, branchWordingVersion: 'decision-evidence-2' },
    profile,
  );
  assert.match(earlier.injects[1]!.facilitatorNotes, /The contact list says who may approve/);
  assert.ok(earlier.roles.some((r) => r.name === 'Engineering/project operations'));
  assert.doesNotMatch(
    generationPrompt(profile, familiesTarget, 'payment-request-fraud', 'decision-evidence-2'),
    /Who would you contact to check the payment request/,
  );
  assert.doesNotMatch(
    generationPrompt(profile, familiesTarget, 'supplier-access-data-theft'),
    /Who would you contact to check the payment request/,
  );
});

test('each family has its own versioned generation recipe; the previous ransomware prompt stays pinned', () => {
  assert.equal(
    createHash('sha256')
      .update(
        generationPrompt(generationProfile, generationTarget, undefined, 'decision-evidence-2'),
      )
      .digest('hex'),
    'fa6f42d1b8c13be9a5a53971cae588219df531a49be83260e954534c319c610f',
  );
  assert.deepEqual(generationPromptVersions, {
    'suspected-ransomware-file-unavailability': 'five-position-13',
    'payment-request-fraud': 'payment-request-3',
    'supplier-access-data-theft': 'supplier-data-3',
  });
  const payment = generationPrompt(familiesProfile, familiesTarget, 'payment-request-fraud');
  const irp = structuredClone(familiesProfile);
  Object.assign(
    irp.sources.find((s) => s.kind === 'bcp')!,
    { kind: 'irp', title: 'Test IRP' },
  );
  const paymentWithIrp = generationPrompt(irp, familiesTarget, 'payment-request-fraud');
  assert.match(paymentWithIrp, /Who would you contact to check the payment request/);
  assert.doesNotMatch(paymentWithIrp, /No written plan|The contact list says who may approve/);
  for (const family of [
    'supplier-access-data-theft',
    'suspected-ransomware-file-unavailability',
  ] as const) {
    const withIrp = generationPrompt(irp, familiesTarget, family);
    assert.match(withIrp, /A contact route does not establish permission/);
    assert.doesNotMatch(
      withIrp,
      /No written plan|The contact list says who may approve|Who would you contact to check the payment request/,
    );
    assert.match(
      generationPrompt(irp, familiesTarget, family, 'decision-evidence-2'),
      /The contact list says who may approve/,
    );
  }
  assert.match(payment, /Who would you contact to check the payment request/);
  assert.doesNotMatch(payment, /No written plan|The contact list says who may approve/);
  assert.match(
    payment,
    /Ask each expected action key in at least one role's questions on that same update/,
  );
  assert.ok(
    payment.includes('Objectives are payment-hold, account-containment, notify-and-recover.'),
  );
  assert.ok(payment.includes('create a criminal fraud group'));
  assert.ok(payment.includes('Never write a bank account number.'));
  assert.ok(payment.includes('"hold-payment-until-verified"'));
  // Another family's actions, notes and follow-up events are not offered.
  for (const key of [
    'verify-recovery-source',
    'restore-evidence-unknown',
    'restart-pressed',
    'limit-supplier-access',
  ])
    assert.ok(!payment.includes(`"${key}"`), key);
  assert.ok(payment.includes('"targets":[{"systemId":"mail"'));
  const data = generationPrompt(familiesProfile, familiesTarget, 'supplier-access-data-theft');
  assert.ok(
    data.includes('Include the supplier with access to the target among facilitatorSupplierIds.'),
  );
  assert.ok(!data.includes('"hold-payment-until-verified"'));
});

test('interpretation keeps the evaluated recipes for the original actions and versions the rest', () => {
  const input = (keys: string[], followUps = false): InterpretationInput =>
    ({
      releasedRoleBodies: [{ roleId: 'internal-it', body: 'Test update.' }],
      expectedActions: keys.map((key) => ({ key, text: 'Test action.' })),
      evaluationCriteria: ['Test criterion.'],
      response: { actions: 'Hold it.', rationale: 'Unchecked.', informationRequests: '' },
      ...(followUps
        ? {
            followUps: [
              { id: 'position-2-a', option: 'a', trigger: 'Held.' },
              { id: 'position-2-b', option: 'b', trigger: 'Paid.' },
            ],
          }
        : {}),
    }) as InterpretationInput;
  assert.equal(
    interpretationPromptVersionFor(input(['establish-scope'])),
    interpretationPromptVersion,
  );
  assert.equal(
    interpretationPromptVersionFor(input(['establish-scope'], true)),
    followUpPromptVersion,
  );
  assert.equal(
    interpretationPromptVersionFor(input(['establish-scope', 'hold-payment-until-verified'])),
    familyInterpretationPromptVersion,
  );
  assert.equal(
    interpretationPromptVersionFor(input(['contact-bank'], true)),
    familyFollowUpPromptVersion,
  );
  // The evaluated provider schema still lists only the original twelve keys.
  assert.ok(
    !JSON.stringify(InterpretationPlainOutputSchema).includes('hold-payment-until-verified'),
  );
  assert.ok(
    JSON.stringify(InterpretationFamilyPlainOutputSchema).includes('hold-payment-until-verified'),
  );
});

test('a payment-family exercise plays, follows up and is recorded under its own objectives', () => {
  const context = prepareInterpretationRun(
    store,
    true,
    undefined,
    [],
    paymentPlan(),
    familiesProfile,
    familiesTarget,
    undefined,
    'a',
  );
  assert.deepEqual(
    store.exercises.releases(context.runId).map((release) => release.injectId),
    [
      'position-1',
      'position-2',
      'position-2-a',
      'position-3',
      'position-4',
      'position-4-a',
      'position-5',
      'position-5-a',
    ],
  );
  const snapshot = new RecordReportService(store).capture(
    context.actor,
    context.runId,
    randomUUID(),
  );
  assert.deepEqual(
    snapshot.report.objectives.map((objective) => [objective.id, objective.positions]),
    [
      ['payment-hold', [1, 2]],
      ['account-containment', [3, 4]],
      ['notify-and-recover', [5]],
    ],
  );
  assert.doesNotThrow(() => checkReportReferences(snapshot.report));
  assert.doesNotThrow(() => validateAar(fakeAar(snapshot), snapshot));
  // A mix of two families' objectives is not a valid record.
  const mixed = structuredClone(snapshot.report);
  mixed.objectives[2]!.id = 'disclosure';
  assert.throws(() => checkReportReferences(mixed), /objective mapping/);
  // Ransomware runs still record their original objectives.
  assert.deepEqual(familyContent['suspected-ransomware-file-unavailability'].decisions, [
    'containment',
    'minimum-continuity',
    'authorised-restoration',
  ]);
  assert.ok(generationPlan().objectives.length === 3);
});
