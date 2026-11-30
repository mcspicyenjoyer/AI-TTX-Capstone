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
    // Update 1 is played and closed through the services; the choice is made in the browser.
    const first = context.package.injects[0]!;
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
    const disposition = outcomes.disposition(actor, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      responseId: answer.id,
      decision: 'reviewed',
      observations: 'Approver named.',
      unresolvedGaps: 'Supplier availability unknown.',
    });
    outcomes.close(actor, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      dispositionId: disposition.id,
      rationale: 'Discussed and closed.',
    });
  } finally {
    store.close();
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await page.getByLabel('Exercise', { exact: true }).selectOption(`technical/${runId}`);
  const choice = page.getByRole('region', { name: 'Choose the follow-up', exact: true });
  await expect(choice.getByRole('heading')).toHaveText('Choose the follow-up after update 1');
  await expect(choice).toContainText('No reviewed response analysis for this update yet.');
  await expect(page.getByRole('button', { name: 'Approve update', exact: true })).toHaveCount(0);
  const optionB = choice.getByRole('radio', {
    name: /^Follow-up B: Who approved the disconnection\?/,
  });
  await expect(choice.getByRole('radio')).toHaveCount(2);
  await optionB.check();
  const choose = choice.getByRole('button', { name: 'Choose follow-up', exact: true });
  await expect(choose).toBeDisabled();
  await choice
    .getByLabel('Why this follow-up?', { exact: true })
    .fill('The team proposed disconnection without naming who approves it.');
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
    'Who approved the disconnection?',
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
      name: /^Update 1 follow-up: Who approved the disconnection\?/,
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
    await expect(
      panel.getByLabel('What will the team do, and who will do it?', { exact: true }),
    ).toHaveCount(0);
    // The option not chosen never reaches a participant.
    const text = await participant.locator('body').innerText();
    expect(text).not.toContain('FOLLOW_UP_1A');
    expect(text).not.toContain('Disconnection request is with the supplier');
    await participant.setViewportSize({ width: 390, height: 900 });
    await fits(participant);
  } finally {
    await participantContext.close();
  }

  // An information-only follow-up is acknowledged, not reviewed as an unanswered update.
  const outcome = page.getByRole('region', { name: 'Update 1 follow-up', exact: true });
  await expect(outcome).toContainText('For information only. No team response is needed.');
  await expect(outcome.getByLabel('Review decision', { exact: true })).toHaveCount(0);
  const acknowledge = outcome.getByRole('button', { name: 'Acknowledge and close', exact: true });
  await expect(acknowledge).toBeDisabled();
  await outcome
    .getByLabel('What did the team note?', { exact: true })
    .fill('The team noted that the supplier is waiting for a named approver.');
  await acknowledge.click();
  await expect(outcome.locator('.badge')).toHaveText('Closed');
  await expect(next.getByRole('heading', { level: 3 }).first()).toHaveText(
    'What needs to be disconnected?',
  );
  expect(errors).toEqual([]);
});
