import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { GenerationService, packagePlayers } from '../../src/server/generation-service.js';
import { ExerciseService } from '../../src/server/exercise-service.js';
import { OutcomeService } from '../../src/server/outcome-service.js';
import type { PackageDraftView } from '../../src/contracts/generation.js';
import { generationTarget, withFollowUps } from '../generation-fixture.js';

// ADR-055: after a closed decision the facilitator chooses one approved follow-up on the
// Exercise tab, sends it like any update, and acknowledges an information-only one.
test.use({ generationEnabled: true });
test('facilitator chooses a follow-up, participants see only that one, and it is acknowledged', async ({
  page,
  browser,
  baseURL,
  exerciseServer,
}, testInfo) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  let runId = '';
  let triggers: string[];
  try {
    const actor = store.loginIdentity('facilitator')!.actor;
    const generator = new GenerationService(store, generationTarget, true);
    const revision = (view: PackageDraftView) => ({
      commandId: randomUUID(),
      expectedRevision: view.draft.revision,
      expectedHash: view.hash,
    });
    let view = generator.generate(actor, { ...generationTarget, commandId: randomUUID() });
    generator.claim();
    generator.complete({
      id: view.draft.id,
      failed: false,
      output: withFollowUps(),
      inputTokens: 1,
      outputTokens: 1,
    });
    view = generator.get(actor, view.draft.id);
    for (const position of view.draft.plan!.positions)
      view = generator.review(actor, view.draft.id, {
        ...revision(view),
        position,
        decision: 'accepted',
      });
    for (const followUp of view.draft.plan!.followUps!)
      view = generator.reviewFollowUp(actor, view.draft.id, {
        ...revision(view),
        followUp,
        decision: 'accepted',
      });
    view = generator.freeze(actor, view.draft.id, revision(view));
    runId = view.draft.runId!;
    const exercises = new ExerciseService(store);
    const outcomes = new OutcomeService(store, exercises);
    const state = () => ({
      idempotencyKey: randomUUID(),
      expectedRunRevision: store.exercises.run(runId)!.revision,
    });
    const context = exercises.review(actor, 'technical', runId);
    exercises.start(actor, 'technical', runId, {
      ...state(),
      packageHash: context.packageHash,
      assignmentHash: context.assignmentHash,
      acknowledgeBriefing: true,
      acknowledgeGaps: true,
      acknowledgeSimulation: true,
    });
    // Leave the response open for the facilitator to compare with its frozen conditions.
    const first = context.package.injects[0]!;
    triggers = context.package.injects.flatMap(({ followUpOf }) =>
      followUpOf?.injectId === first.id ? [followUpOf.trigger] : [],
    );
    const approval = exercises.approve(actor, 'technical', runId, {
      ...state(),
      packageHash: context.packageHash,
      injectId: first.id,
      injectRevisionId: first.revisionId,
      contentHash: exercises.review(actor, 'technical', runId).nextInject!.contentHash,
      recipientIds: packagePlayers.map((player) => player.actorId),
    });
    const release = exercises.release(actor, 'technical', runId, {
      ...state(),
      approvalId: approval.id,
    });
    const answer = outcomes.respond(store.actor('player-it')!, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      previousResponseId: null,
      actions: 'Disconnect the server once Ethan approves it.',
      rationale: 'Leadership holds the server approval.',
      informationRequests: 'Who is on call at the supplier?',
    });
    outcomes.disposition(actor, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      responseId: answer.id,
      decision: 'clarification-required',
      observations: 'Do we know whether the request has been sent?',
      unresolvedGaps: 'Supplier availability unknown.',
    });
  } finally {
    store.close();
  }

  await page.setViewportSize({ width: 1366, height: 768 });
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await page.getByLabel('Exercise', { exact: true }).selectOption(`technical/${runId}`);
  const conditions = page.getByRole('region', { name: 'Follow-up conditions', exact: true });
  await expect(
    page.getByRole('button', { name: 'Save facilitator review', exact: true }),
  ).toBeInViewport({ ratio: 0.5 });
  await expect(page.getByRole('heading', { name: 'Exercise briefing' })).toHaveCount(0);
  await expect(conditions.locator('ul')).toBeHidden();
  await conditions.locator('summary').click();
  expect(triggers).toHaveLength(2);
  for (const trigger of triggers) await expect(conditions.getByText(trigger)).toBeVisible();
  const choice = page.getByRole('region', { name: 'Choose the follow-up', exact: true });
  await expect(choice).toHaveCount(0);
  const close = page.getByRole('button', { name: 'Close update', exact: true });
  await page.getByLabel('Why can you close this update?', { exact: true }).fill('Not yet.');
  await expect(close).toBeDisabled();
  // An open decision can be clarified; viewing the conditions did not select or send either.
  await page.getByLabel('Review decision', { exact: true }).selectOption('reviewed');
  await page.getByLabel('What did the team decide?', { exact: true }).fill('Approver named.');
  await page.getByRole('button', { name: 'Save facilitator review', exact: true }).click();
  await expect(page.locator('.outcomes')).toContainText('Approver named.');
  await page
    .getByLabel('Why can you close this update?', { exact: true })
    .fill('Discussed and closed.');
  await close.click();
  await expect(conditions).toHaveCount(0);
  await expect(choice.getByRole('heading')).toHaveText('Choose the follow-up after update 1');
  await expect(choice).toContainText('No reviewed response analysis for this update yet.');
  await expect(page.getByRole('button', { name: 'Approve update', exact: true })).toHaveCount(0);
  const optionB = choice.getByRole('radio', {
    name: /^Follow-up B: Containment decision pending/,
  });
  await expect(choice.getByRole('radio')).toHaveCount(2);
  await optionB.check();
  const choose = choice.getByRole('button', { name: 'Choose follow-up', exact: true });
  await expect(choose).toBeDisabled();
  await choice
    .getByLabel('Why this follow-up?', { exact: true })
    .fill(
      'Manual alternative for discussion: test how staff obtain scope confirmation. The team named Ethan.',
    );
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await fits(page);
    await page.screenshot({ path: testInfo.outputPath(`follow-up-choice-${width}.png`) });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await choose.click();

  // The chosen follow-up is now the next update, approved and sent like any other.
  const next = page.getByRole('region', { name: 'Review the next update', exact: true });
  await expect(next.getByRole('heading', { level: 3 }).first()).toHaveText(
    'Containment decision pending',
  );
  await page.getByRole('button', { name: 'Approve update', exact: true }).click();
  await page.getByRole('button', { name: 'Send to selected inboxes', exact: true }).click();
  await expect(next).toContainText('Close the current update before sending the next one.');

  const participantContext = await browser.newContext({ baseURL });
  try {
    const participant = await participantContext.newPage();
    participant.on('pageerror', (error) => errors.push(error.message));
    await login(participant, 'player-it');
    await participant
      .getByRole('combobox', { name: 'Exercise', exact: true })
      .selectOption(`technical/${runId}`);
    const tabs = participant.getByRole('tablist', { name: 'Exercise inbox', exact: true });
    const tab = tabs.getByRole('tab', {
      name: /^Update 1 follow-up: Containment decision pending/,
    });
    await expect(tab).toBeVisible();
    await expect(tabs.getByRole('tab')).toHaveCount(3);
    await tab.click();
    const panel = participant
      .getByRole('region', { name: 'Released inbox', exact: true })
      .getByRole('tabpanel');
    await expect(panel).toContainText('Update 1 follow-up');
    await expect(panel).toContainText('FOLLOW_UP_1B');
    await expect(panel).toContainText('For information only. No team response is needed.');
    await expect(panel.getByRole('complementary', { name: 'Team response' })).toHaveCount(0);
    expect(await panel.innerText()).not.toContain('No team response is needed for this update.');
    expect(await panel.innerText()).not.toContain('Open');
    await expect(
      panel.getByLabel('What will the team do, and who will do it?', { exact: true }),
    ).toHaveCount(0);
    // The option not chosen never reaches a participant.
    const text = await participant.locator('body').innerText();
    for (const trigger of triggers) expect(text).not.toContain(trigger);
    expect(text).not.toContain('FOLLOW_UP_1A');
    expect(text).not.toContain('Containment scope and authority');
    await participant.setViewportSize({ width: 390, height: 900 });
    await expect(panel.getByRole('button', { name: 'Jump to response' })).toHaveCount(0);
    await fits(participant);
  } finally {
    await participantContext.close();
  }

  // An information-only follow-up is acknowledged, not reviewed as an unanswered update.
  const outcome = page.getByRole('region', { name: 'Update 1 follow-up', exact: true });
  await expect(outcome).toContainText('For information only. No team response is needed.');
  await expect(page.locator('.outcomes .response-review').first()).toHaveAccessibleName(
    'Update 1 follow-up',
  );
  await expect(
    page.getByRole('region', { name: 'Update 1', exact: true }).locator('.saved-response'),
  ).toBeHidden();
  await expect(outcome.getByLabel('Review decision', { exact: true })).toHaveCount(0);
  const acknowledge = outcome.getByRole('button', { name: 'Acknowledge and close', exact: true });
  await expect(acknowledge).toBeDisabled();
  await outcome
    .getByLabel('What did the team note?', { exact: true })
    .fill('Facilitator acknowledged the request for a scope contact.');
  await acknowledge.click();
  await expect(outcome.locator('.badge')).toHaveText('Closed');
  await expect(next.getByRole('heading', { level: 3 }).first()).toHaveText(
    'What needs to be disconnected?',
  );
  expect(errors).toEqual([]);
});
