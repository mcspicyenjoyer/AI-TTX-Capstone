import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { approveAi, test, expect, login } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { GenerationService } from '../../src/server/generation-service.js';
import { contentHash } from '../../src/server/integrity.js';
import {
  generationPlan,
  generationProfile,
  generationTarget,
  withFollowUps,
} from '../generation-fixture.js';

test.use({ subscriptionEnabled: true, generationEnabled: true });
test('a reconnection rule must reach the discussion in time, not only in an optional follow-up', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const actor = store.loginIdentity('facilitator')!.actor;
    const profile = structuredClone(generationProfile);
    profile.profileId = 'browser-reconnection';
    const claims = profile.environment!.claims;
    claims.find((c) => c.id === 'fs-support')!.objectId = 'imran';
    const plan = profile.sources.find((s) => s.id === 'test-plan')!;
    profile.sources.unshift(
      { ...plan, id: 'continuity', title: 'Minimum service', kind: 'bcp' },
      { ...plan, id: 'recovery', title: 'Restore test', kind: 'drp' },
    );
    plan.kind = 'irp';
    plan.title = 'Call tree and decisions';
    const value = 'Check with the supervisor before reconnecting devices.';
    claims.push({
      ...claims.find((c) => c.id === 'it')!,
      id: 'consult',
      value,
      evidence: [{ sourceId: 'test-plan', locator: 'section 2', excerpt: value }],
    });
    store.transaction(() => store.publishIntakeProfile(profile, actor));
    const target = {
      ...generationTarget,
      profileId: profile.profileId,
      profileHash: contentHash(JSON.stringify(profile)),
    };
    const service = new GenerationService(store, target, true);
    const { id } = service.generate(actor, { ...target, commandId: randomUUID() }).draft;
    expect(service.claim()?.id).toBe(id);
    const output = withFollowUps(generationPlan(target));
    output.facilitatorSupplierIds = [];
    const restriction = output.positions[1]!;
    restriction.messages
      .find((m) => m.roleId === 'engineering-projects')!
      .questions.push('verify-contact-route');
    restriction.expectedActions.push('verify-contact-route');
    restriction.evaluationCriteria.push('verify-contact-route');
    output.roles.find((r) => r.roleId === 'internal-it')!.briefingEvidence = [
      { claimId: 'fs-support', status: 'fact' },
    ];
    // Leadership has the instruction but is not the role asked about reconnection.
    output.roles
      .find((r) => r.roleId === 'business-leadership')!
      .briefingEvidence.push({
        claimId: 'consult',
        status: 'fact',
      });
    for (const item of [...output.positions, ...output.followUps!])
      item.facilitatorNotes = item.facilitatorNotes.filter((n) => n !== 'suppliers-by-facilitator');
    output.followUps![0]!.messages[0]!.evidence.push({ claimId: 'consult', status: 'fact' });
    expect(
      service.complete({ id, failed: false, output, inputTokens: 10, outputTokens: 10 }).saved,
    ).toBe(true);
    await login(page, 'facilitator');
    await page.route('**/api/packages', (route) => route.fulfill({ json: service.context(actor) }));
    await page.route('**/api/packages/' + id + '/review', (route) =>
      route.fulfill({ json: service.review(actor, id, route.request().postDataJSON()) }),
    );
    await page.route('**/api/packages/' + id + '/preparation', (route) =>
      route.fulfill({ json: service.reviewPreparation(actor, id, route.request().postDataJSON()) }),
    );
    await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
    const notice = page.getByRole('status', { name: 'Reconnection review' });
    await expect(notice).toContainText('Update 5: The team is asked');
    await expect(
      page.getByRole('tab', { name: /^2\. Should we restrict any connections\?/ }),
    ).toBeVisible();
    await expect(
      page
        .getByLabel('Questions for Business leadership', { exact: true })
        .locator('option[value="check-personal-data"]'),
    ).toHaveCount(1);
    await page.getByRole('tab', { name: /^2\. Should we restrict any connections\?/ }).click();
    await page.getByRole('tab', { name: 'Service operations', exact: true }).click();
    const contact = page.getByRole('tabpanel', { name: 'Service operations message' });
    await expect(contact).toContainText(
      'Who would you contact for a decision on restricting connections, and how?',
    );
    await expect(contact).toContainText(
      'How would you check their identity? What if they do not reply?',
    );
    await expect(contact).not.toContainText('Who will you contact, how');
    await expect(
      page.getByText(/Gives a contact method, an identity check and a fallback/),
    ).toBeVisible();
    const size = page.viewportSize()!;
    for (const viewport of [size, { width: 375, height: 812 }]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() => contact.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
        .toBe(true);
      await contact.screenshot({ path: info.outputPath('contact-' + viewport.width + '.png') });
    }
    await page.setViewportSize(size);
    await page.getByRole('tab', { name: /^5\. / }).click();
    await page
      .getByLabel('Evidence for Internal IT', { exact: true })
      .selectOption(['it', 'consult']);
    await page.getByRole('button', { name: 'Save edit', exact: true }).click();
    await expect(notice).toContainText('Internal IT has a duty');
    // Moving the question requires two edits. The notice must survive the gap.
    await page
      .getByLabel('Questions for Service operations', { exact: true })
      .selectOption(['check-dependencies']);
    await page.getByRole('button', { name: 'Save edit', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Save edit', exact: true })).toBeDisabled();
    await expect(notice).toContainText('Internal IT has a duty');
    await page
      .getByLabel('Questions for Internal IT', { exact: true })
      .selectOption(['obtain-restoration-authority', 'validate-engineering-integrity']);
    await page.getByRole('button', { name: 'Save edit', exact: true }).click();
    await expect(notice).toHaveCount(0);

    // Give IT the rule in the briefing instead of printing it beside the question.
    await page.getByLabel('Evidence for Internal IT', { exact: true }).selectOption('it');
    await page.getByRole('button', { name: 'Save edit', exact: true }).click();
    await expect(notice).toContainText('Update 5: The team is asked');
    await page.getByRole('tab', { name: /^Briefing/ }).click();
    const choice = page.getByLabel('Plan being exercised', { exact: true });
    await expect(choice).toHaveValue('');
    await expect(choice.locator('option')).toHaveText([
      'Select a confirmed source',
      'Incident response plan: Call tree and decisions / draft-1',
      'Business continuity plan: Minimum service / draft-1',
      'Disaster recovery plan: Restore test / draft-1',
    ]);
    await choice.selectOption('test-plan');
    await page
      .getByLabel('Internal IT briefing', { exact: true })
      .selectOption(['fs-support', 'consult']);
    await page.getByRole('button', { name: 'Save briefing', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Save briefing', exact: true })).toBeDisabled();
    await expect(notice).toHaveCount(0);
    const selected = service.get(actor, id);
    expect(selected.draft.preparation?.exercisedPlanSourceId).toBe('test-plan');
    const preview = selected.preview!;
    expect(preview.roles.find((r) => r.id === 'internal-it')!.briefing).toContain(value);
    const message = preview.injects[4]!.roleBodies!.find((r) => r.roleId === 'internal-it')!.body;
    expect(message).toContain('Who needs to be involved before reconnecting?');
    expect(message).not.toContain(value);
  } finally {
    store.close();
  }
});

test('response practice saves a briefing without a plan selector', async ({
  page,
  exerciseServer,
}) => {
  await login(page, 'facilitator');
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    // The browser server is pinned to the BCP fixture. Route only these requests to the
    // same service with a separate, confirmed practice profile in the disposable database.
    const profile = structuredClone(generationProfile);
    profile.profileId = 'browser-practice';
    profile.exerciseAim =
      'Check who approves a temporary workaround and which services are out of scope.';
    profile.exerciseNotes = [
      { topic: 'exclusions', status: 'reported', detail: 'Exclude payroll processing.' },
    ];
    profile.sources = profile.sources.filter((source) => source.kind === 'setup');
    const actor = store.loginIdentity('facilitator')!.actor;
    store.transaction(() => store.publishIntakeProfile(profile, actor));
    const target = {
      ...generationTarget,
      profileId: profile.profileId,
      profileHash: contentHash(JSON.stringify(profile)),
    };
    const service = new GenerationService(store, target, true);
    const { id } = service.generate(actor, { ...target, commandId: randomUUID() }).draft;
    expect(service.claim()?.id).toBe(id);
    const output = withFollowUps(generationPlan(target));
    expect(
      service.complete({ id, failed: false, output, inputTokens: 10, outputTokens: 5 }).saved,
    ).toBe(true);
    await page.route('**/api/packages', (route) => route.fulfill({ json: service.context(actor) }));
    await page.route('**/api/packages/' + id + '/preparation', (route) =>
      route.fulfill({ json: service.reviewPreparation(actor, id, route.request().postDataJSON()) }),
    );
    await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
    await page.getByRole('tab', { name: /^Profile/ }).click();
    await expect(page.getByText(profile.exerciseAim, { exact: false })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Exercise planning notes' })).toContainText(
      'Scope exclusions: Exclude payroll processing.',
    );
    await page.getByRole('tab', { name: /^Briefing/ }).click();
    await expect(page.getByLabel('Plan being exercised')).toHaveCount(0);
    await expect(page.getByText(/^Response practice based on/)).toBeVisible();
    await page.getByLabel('Shared references', { exact: true }).selectOption('shared-route');
    await page.getByRole('button', { name: 'Save briefing', exact: true }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'SHARED_ROUTE' })).toBeVisible();
    expect(service.get(actor, id).draft.preparation?.exercisedPlanSourceId).toBeNull();
  } finally {
    store.close();
  }
});

test('generated package review edit reject freeze at desktop and mobile widths', async ({
  page,
  exerciseServer,
}, testInfo) => {
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Prepare the exercise', exact: true, level: 1 }),
  ).toBeVisible();
  const profileHash = page.getByText(generationTarget.profileHash, { exact: true });
  await expect(profileHash).toBeHidden();
  await page.getByText('Profile version and verification details', { exact: true }).click();
  await expect(profileHash).toBeVisible();
  // The controlled library states whether its family fits the confirmed profile (ADR-037).
  const family = page.getByLabel('Scenario fit', { exact: true });
  await expect(family).toContainText('Fits this profile');
  await expect(family.getByText('Wording not yet reviewed')).toHaveCount(0);
  await expect(family.getByRole('radio', { name: 'Use Fake payment request' })).toBeDisabled();
  await expect(family.getByRole('radio', { name: /Use Unusual supplier access/ })).toBeDisabled();
  await expect(family).toContainText(
    'Systems and the services that need them: Engineering service relies on TE-FS01',
  );
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Generate draft', exact: true }).click();
  const review = page.getByRole('dialog', { name: 'Review AI request' });
  await expect(review).toContainText('Engineering service');
  await expect(review).toContainText('TE-FS01');
  await review.getByRole('button', { name: 'Cancel' }).click();
  const cancelled = await page.request.get('/api/packages');
  expect((await cancelled.json()).drafts).toHaveLength(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Generate draft', exact: true }).click();
  await expect(review).toContainText('TE-FS01');
  await expect(review.getByRole('button', { name: 'Send to ChatGPT' })).toBeInViewport();
  expect(await review.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('ai-request-mobile.png') });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({ path: testInfo.outputPath('ai-request.png') });
  await approveAi(page, /CONFIRMED PROFILE PACKET/);
  await expect(
    page.getByText('Waiting for the exercise draft to start.', { exact: true }),
  ).toBeVisible();
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const service = new GenerationService(store, generationTarget, true);
    const job = service.claim()!;
    expect(
      service.complete({
        id: job.id,
        failed: false,
        output: withFollowUps(),
        inputTokens: 100,
        outputTokens: 50,
      }).saved,
    ).toBe(true);
  } finally {
    store.close();
  }
  await page.getByRole('button', { name: 'Refresh packages', exact: true }).click();
  // The review is split into steps; a new draft does not move the facilitator (ADR-045).
  const step = (name: string) => page.getByRole('tab', { name: new RegExp('^' + name) }).click();
  await expect(page.getByRole('tab', { name: /^Exercise updates/ })).toContainText('0/11');
  await expect(page.getByRole('tab', { name: /^Profile/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const firstUpdate = page.getByRole('tab', { name: /^1\. Shared files will not open/ });
  await expect(firstUpdate).toBeHidden();
  await step('Exercise updates');
  await expect(page.getByText(generationTarget.profileHash, { exact: true })).toBeHidden();
  await expect(firstUpdate).toBeVisible();
  await expect(page.getByLabel('What happens', { exact: true })).toBeDisabled();
  await expect(page.getByLabel('Decision the team needs to make', { exact: true })).toBeDisabled();
  await step('Scenario');
  await expect(
    page
      .locator('.preserve-lines')
      .filter({ hasText: /^Staff cannot open shared files on TE-FS01/ }),
  ).toBeVisible();
  await expect(
    page.locator('strong').filter({ hasText: /^Suppliers represented by the facilitator:$/ }),
  ).toBeVisible();
  const scenario = page.locator('.run-section').filter({
    has: page.getByRole('heading', { name: 'Scenario and objectives', exact: true }),
  });
  await expect(
    scenario.locator('summary > strong').filter({ hasText: /^Business leadership$/ }),
  ).toBeVisible();
  await step('Exercise updates');
  await expect(
    page.getByLabel('Story message 1 type', { exact: true }).locator('option[value="ransom-note"]'),
  ).toHaveText('Ransom note');
  await expect(
    page
      .getByLabel('Questions for Business leadership', { exact: true })
      .locator('option[value="preserve-evidence"]'),
  ).toHaveText('Keep records of what happened');
  await expect(
    page
      .getByRole('listbox', { name: /^Facilitator notes\b/ })
      .locator('option[value="simulation-only"]'),
  ).toHaveText('Exercise boundaries');
  // The facilitator sees the mapped pathway, with access links marked as hypotheses.
  await step('Business impact');
  const pathway = page.getByRole('region', { name: 'Business impact', exact: true });
  await expect(
    pathway.getByRole('list', { name: 'Possible business impact', exact: true }),
  ).toContainText('System at riskTE-FS01');
  await expect(pathway).toContainText('System at risk: TE-FS01');
  await expect(pathway.getByText(/The starting point is unknown/)).toBeVisible();
  await pathway.getByText('Original incident mapping note', { exact: true }).click();
  await expect(pathway.getByText(/How this started is not known\./)).toBeVisible();
  await pathway.locator('summary').filter({ hasText: 'TE-VPN01' }).click();
  await expect(pathway.getByText('Possible route', { exact: true })).toBeVisible();
  const access = pathway
    .getByRole('listitem')
    .filter({ hasText: 'TE-VPN01 has access to TE-FS01.' })
    .first();
  await expect(access).toBeVisible();
  await access.getByText('Profile record', { exact: true }).click();
  await expect(access.locator('details p')).toContainText('TE-VPN01 has access to TE-FS01.');
  await expect(access.locator('details code')).toHaveText('vpn-access');
  // Open gaps are on screen once; the supporting claims open on request.
  const restore = pathway
    .getByRole('listitem')
    .filter({ hasText: 'Restore test for TE-FS01' })
    .first();
  await expect(restore).toBeVisible();
  await expect(restore).toContainText(/^To confirm: Restore test for TE-FS01/);
  await expect(restore).not.toContainText('Not known', { useInnerText: true });
  await restore.getByText('Profile record', { exact: true }).click();
  await expect(restore.locator('details p')).toContainText(
    'Not confirmed in the records: Restore test for TE-FS01.',
  );
  await expect(restore.locator('details code')).toHaveText('restore');
  await step('Scenario');
  // ADR-038: the model-written attacker and background are shown for review.
  // It appears in the scenario and again in position 1's facilitator notes.
  await expect(page.getByText(/Threat actor: Quiet Ledger\./)).toHaveCount(2);
  await expect(page.getByText(/Threat actor: Quiet Ledger\./).first()).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Background shared with participants', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('listitem').filter({ hasText: /^BACKGROUND_SHARED: a sector advisory/ }),
  ).toBeVisible();
  const freeze = page.getByRole('button', { name: 'Approve and lock package', exact: true });
  await expect(freeze).toBeDisabled();
  await step('Exercise updates');
  await page.getByRole('button', { name: 'Reject update', exact: true }).click();
  await expect(firstUpdate).toContainText('Rejected');
  await page
    .getByLabel('Questions for Business leadership', { exact: true })
    .selectOption(['preserve-evidence']);
  await page
    .getByLabel('Story message 1 text', { exact: true })
    .fill('EDITED_STORY: the drawings folder will not open for anyone.');
  await page.getByRole('button', { name: 'Save edit', exact: true }).click();
  await expect(firstUpdate).toContainText('Pending');
  // Saved role messages use the participant rendering, one role at a time.
  const roleMessage = page.locator('.role-message');
  await expect(roleMessage.locator('.story-message')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Engineering/project operations', exact: true }).click();
  const story = roleMessage.locator('.exercise-text');
  await expect(story).toContainText('Chat message from Project team chat: Story update 1');
  await expect(story).toContainText('EDITED_STORY: the drawings folder will not open for anyone.');
  await expect(roleMessage.locator('.story-message, .fact-section, .discussion')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Business leadership', exact: true }).click();
  await expect(
    page
      .getByText('What should we keep before anyone makes changes, and who will keep it?', {
        exact: false,
      })
      .first(),
  ).toBeVisible();
  // Dropping the containment decision's own criterion blocks freezing until it is restored.
  const criteria = page.getByRole('listbox', { name: /^What to assess in the response\b/ });
  const covered = [
    'record-owner-and-review-time',
    'establish-scope',
    'preserve-evidence',
    'obtain-isolation-authority',
  ];
  await criteria.selectOption(covered.slice(0, 3));
  await page.getByRole('button', { name: 'Save edit', exact: true }).click();
  await expect(page.getByLabel('Questions for Business leadership', { exact: true })).toHaveValues([
    'preserve-evidence',
  ]);
  const coverage = page.getByRole('status', { name: 'Objective coverage', exact: true });
  await expect(coverage).toContainText(
    'Update 1 (limiting the disruption): check whether the team can identify who may restrict connections.',
  );
  await expect(coverage).toContainText(
    'include "Identify who may restrict connections" under "What to assess in the response"',
  );
  await criteria.selectOption(covered);
  await page.getByRole('button', { name: 'Save edit', exact: true }).click();
  await expect(coverage).toContainText(
    /include "Record who is responsible and when to check again".*in at least one role's questions/,
  );
  await expect(freeze).toBeDisabled();
  await page
    .getByLabel('Questions for Business leadership', { exact: true })
    .selectOption(['record-owner-and-review-time', 'obtain-isolation-authority']);
  await page.getByRole('button', { name: 'Save edit', exact: true }).click();
  await expect(coverage).toHaveCount(0);
  for (let position = 0; position < 5; position++) {
    await page.getByRole('tab', { name: new RegExp(`^${position + 1}\\.`) }).click();
    await page.getByRole('button', { name: 'Accept update', exact: true }).click();
    await expect(page.getByRole('tab', { name: new RegExp(`^${position + 1}\\.`) })).toContainText(
      'Accepted',
    );
  }
  // ADR-055: freezing also needs both follow-ups of every decision accepted.
  await expect(freeze).toBeDisabled();
  await page.getByRole('tab', { name: /^1\./ }).click();
  const followUps = page.getByRole('region', { name: 'Follow-ups after update 1', exact: true });
  await followUps.getByRole('tab', { name: /^Follow-up B:/ }).click();
  const followUpStory = followUps.getByLabel('Follow-up B story message 1 text', { exact: true });
  await followUpStory.fill('EDITED_FOLLOW_UP: the supplier is still waiting for a named approver.');
  await expect(page.getByRole('button', { name: 'Accept update', exact: true })).toBeDisabled();
  await expect(
    followUps.getByRole('button', { name: 'Accept follow-up', exact: true }),
  ).toBeDisabled();
  await followUps.getByRole('button', { name: 'Save follow-up edit', exact: true }).click();
  await expect(followUps.locator('.role-message')).toContainText('EDITED_FOLLOW_UP');
  await expect(followUps.locator('.role-message')).toContainText(
    'No team response is needed for this update.',
  );
  await acceptFollowUps(page);
  await expect(page.getByRole('tab', { name: /^Exercise updates/ })).toContainText('11/11');
  await expect(freeze).toBeEnabled();
  await step('Briefing');
  await page.getByText('Who decides, who advises and who shares updates?', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Cyber Trust B.21.3' })).toBeVisible();
  const exerciseClause = page.getByRole('link', { name: 'Cyber Trust B.21.4' });
  await expect(exerciseClause).toBeVisible();
  await expect(exerciseClause).toHaveAttribute('href', /cyber-trust-v202504\.pdf#page=108$/);
  await expect(page.getByText(/Promoter, H224/)).toBeVisible();
  await expect(page.getByText(/simulated or not tested/)).toBeVisible();
  await page.locator('details.briefing-coverage', { has: exerciseClause }).screenshot({
    path: testInfo.outputPath('role-coverage.png'),
  });
  for (const group of [
    'senior management',
    'incident response and/or cybersecurity team',
    'legal team',
    'communications team',
  ])
    await expect(page.getByText(group, { exact: true })).toBeVisible();
  await page.getByLabel('Plan being exercised', { exact: true }).selectOption('test-plan');
  await page.getByLabel('Shared references', { exact: true }).selectOption('shared-route');
  await page.getByLabel('Internal IT briefing', { exact: true }).selectOption(['it', 'restore']);
  await page.getByLabel('Business leadership people', { exact: true }).selectOption(['imran']);
  const repeated = page.getByText(/Choose a different role for each team/);
  await expect(repeated).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save briefing', exact: true })).toBeDisabled();
  await page.getByLabel('Internal IT people', { exact: true }).selectOption(['ethan']);
  await expect(repeated).toHaveCount(0);
  await page
    .getByLabel('Background 1', { exact: true })
    .fill('EDITED_BACKGROUND: a client moved the review meeting forward.');
  await expect(freeze).toBeDisabled();
  await expect(page.getByRole('tab', { name: /^Briefing/ })).toContainText('Unsaved');
  await step('Exercise updates');
  await expect(page.getByRole('button', { name: 'Accept update', exact: true })).toBeDisabled();
  await step('Briefing');
  await page.getByRole('button', { name: 'Save briefing', exact: true }).click();
  await expect(
    page.getByText('Facilitator review: 0 of 5 main updates and 0 of 6 follow-ups accepted.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('listitem').filter({ hasText: /^Use Synthetic draft BCP/ }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
  // A draft already under review opens on its injects.
  await expect(page.getByRole('tab', { name: /^Exercise updates/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByLabel('Internal IT briefing', { exact: true })).toHaveValues([
    'it',
    'restore',
  ]);
  await expect(page.getByLabel('Business leadership people', { exact: true })).toHaveValues([
    'imran',
  ]);
  await expect(page.getByLabel('Internal IT people', { exact: true })).toHaveValues(['ethan']);
  await expect(page.getByLabel('Background 1', { exact: true })).toHaveValue(
    'EDITED_BACKGROUND: a client moved the review meeting forward.',
  );
  await step('Scenario');
  await expect(
    page.getByRole('listitem').filter({ hasText: /^EDITED_BACKGROUND: a client moved/ }),
  ).toBeVisible();
  await expect(page.getByText(/^You represent Imran\./)).toBeAttached();
  await step('Exercise updates');
  for (let position = 0; position < 5; position++) {
    await page.getByRole('tab', { name: new RegExp(`^${position + 1}\\.`) }).click();
    await page.getByRole('button', { name: 'Accept update', exact: true }).click();
    await expect(page.getByRole('tab', { name: new RegExp(`^${position + 1}\\.`) })).toContainText(
      'Accepted',
    );
  }
  await acceptFollowUps(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 960 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`generation-${width}.png`), fullPage: true });
  }
  await freeze.click();
  await expect(
    page.getByText('Approved and locked: 5 of 5 main updates and 6 of 6 follow-ups accepted.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save edit', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('What happens', { exact: true })).toHaveCount(0);
  await step('Briefing');
  const locked = page.getByRole('tabpanel', { name: /^Briefing/ });
  await expect(locked.locator('select, input, textarea')).toHaveCount(0);
  await expect(locked.getByText(/^You represent Imran\./)).toBeVisible();
  await expect(locked.getByText(/^You represent Ethan\./)).toBeVisible();
  await expect(locked).toContainText('EDITED_BACKGROUND: a client moved');
  await expect(locked).toContainText('Use Synthetic draft BCP');
  await expect(locked).toContainText('IT_ONLY: no current TE-FS01 agent');
  expect(await locked.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true);
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await expect(
    page
      .getByRole('heading', {
        name: 'Teralqen test context: shared files unavailable',
        exact: true,
      })
      .first(),
  ).toBeVisible();
});

// Accept both follow-ups of each decision update through the review screen (ADR-055).
async function acceptFollowUps(page: Page) {
  for (const position of [1, 3, 5]) {
    await page.getByRole('tab', { name: new RegExp(`^${position}\\.`) }).click();
    const panel = page.getByRole('region', {
      name: `Follow-ups after update ${position}`,
      exact: true,
    });
    for (const option of ['A', 'B']) {
      const tab = panel.getByRole('tab', { name: new RegExp(`^Follow-up ${option}:`) });
      if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click();
      await panel.getByRole('button', { name: 'Accept follow-up', exact: true }).click();
      await expect(tab).toContainText('Accepted');
    }
  }
}
