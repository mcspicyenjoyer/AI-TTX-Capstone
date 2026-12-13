import { join } from 'node:path';
import { test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { InterpretationService } from '../../src/server/interpretation-service.js';
import { prepareInterpretationRun, fakeInterpretation } from '../interpretation-fixture.js';

test.use({ subscriptionEnabled: true, generationEnabled: true });
test('recipient changes preview and limit the actions a facilitator can assess', async ({
  page,
  exerciseServer,
}, testInfo) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { actor, player, runId, release, response, outcomes, exercises, state } =
      prepareInterpretationRun(store);
    const disposition = outcomes.disposition(actor, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      responseId: response.id,
      decision: 'reviewed',
      observations: 'The team proposed a hold.',
      unresolvedGaps: 'Scope is unclear.',
    });
    outcomes.close(actor, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      dispositionId: disposition.id,
      rationale: 'Ready to discuss dependencies.',
    });
    // In update 2 only engineering gets the dependencies question. Both other roles
    // get the owner and review time question, so removing one of them loses nothing.
    const update = exercises.review(actor, 'technical', runId).package.injects[1]!;
    const omitted = update.expectedActions![1]!;
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    const recipients = page.getByRole('group', { name: 'Recipients', exact: true });
    const recipient = (id: string) =>
      recipients.getByRole('checkbox', { name: store.actor(id)!.displayName, exact: true });
    const approve = page.getByRole('button', { name: 'Approve update', exact: true });
    const send = page.getByRole('button', { name: 'Send to selected inboxes', exact: true });
    const warning = page.getByText('Not assessed for these recipients', { exact: true });
    await approve.click();
    await expect(send).toBeEnabled();
    await recipient('player-business').uncheck();
    await expect(send).toBeDisabled();
    await expect(warning).toHaveCount(0);
    await recipient('player-engineering').uncheck();
    await expect(warning).toBeVisible();
    await expect(page.getByText(omitted, { exact: true })).toBeVisible();
    await recipient('player-engineering').check();
    await expect(warning).toHaveCount(0);
    await recipient('player-engineering').uncheck();
    await approve.click();
    await expect(send).toBeEnabled();
    await expect(warning).toBeVisible();
    await expect(recipient('player-engineering')).not.toBeChecked();
    await page.setViewportSize({ width: 390, height: 900 });
    await warning.scrollIntoViewIfNeeded();
    await fits(page);
    await page.screenshot({ path: testInfo.outputPath('recipient-scope-mobile.png') });
    await send.click();
    await expect(
      page.getByText('Close the current update before sending the next one.'),
    ).toBeVisible();
    const sent = store.exercises.releases(runId).at(-1)!;
    expect(sent.recipientIds).toEqual([player.id]);
    outcomes.respond(player, 'technical', runId, {
      ...state(),
      releaseId: sent.id,
      previousResponseId: null,
      actions: 'IT will review the hold at noon.',
      rationale: 'Allow time for checks.',
      informationRequests: '',
    });
    await page.getByRole('button', { name: 'Refresh team responses' }).click();
    const panel = page
      .getByRole('region', { name: 'Update 2', exact: true })
      .getByRole('region', { name: 'Assessment of the team response' });
    await expect(panel.getByText('Not assessed', { exact: true })).toBeVisible();
    await expect(panel.getByText(omitted, { exact: true })).toBeVisible();
    await panel.getByRole('button', { name: 'Assess the response myself' }).click();
    await expect(panel.getByRole('combobox', { name: /: coverage$/ })).toHaveCount(1);
    await expect(
      panel.getByLabel('Record who is responsible and when to check again: coverage'),
    ).toBeEnabled();
    await expect(
      panel.getByRole('list', { name: 'Approved criteria for this update' }).getByRole('listitem'),
    ).toHaveText([update.evaluationCriteria![0]!]);
  } finally {
    store.close();
  }
});

test('facilitator reviews interpretations on a completed run without changing its outcomes', async ({
  page,
  browser,
  exerciseServer,
  baseURL,
}, testInfo) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true);
    const before = context.outcomes.review(context.actor, 'technical', context.runId);
    const service = new InterpretationService(store, true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    const firstReview = page.getByRole('region', { name: 'Update 1', exact: true });
    await expect(
      firstReview.getByRole('region', { name: 'Assessment of the team response' }),
    ).toHaveCount(0);
    await firstReview.locator('summary').first().click();
    const panel = page
      .getByRole('region', { name: 'Assessment of the team response', exact: true })
      .first();
    await panel.getByRole('button', { name: 'Ask AI to assess the response', exact: true }).click();
    await expect(
      panel.getByText('Waiting for the AI assessment to start.', { exact: true }),
    ).toBeVisible();
    const job = service.claim()!;
    expect(
      service.complete({
        id: job.id,
        failed: false,
        output: fakeInterpretation(job.input),
        inputTokens: 100,
        outputTokens: 50,
      }).saved,
    ).toBe(true);
    await page.getByRole('button', { name: 'Refresh assessments', exact: true }).click();
    await expect(
      panel.getByLabel('Record who is responsible and when to check again: coverage'),
    ).toHaveValue('partial');
    await expect(
      panel.getByRole('list', { name: 'Approved criteria for this update' }).getByRole('listitem'),
    ).toHaveText(job.input.evaluationCriteria);
    await panel.getByText('What the coverage labels mean', { exact: true }).click();
    await expect(
      panel.getByText(/A team can make a clear decision while facts are unknown/),
    ).toBeVisible();
    await panel
      .getByLabel('Reason for the assessment decision', { exact: true })
      .fill('Reviewed against the team statement, not verified execution.');
    await panel.getByRole('button', { name: 'Accept assessment', exact: true }).click();
    await expect(panel.locator('.badge')).toHaveText('Accepted');
    await panel
      .getByLabel('Record who is responsible and when to check again: coverage')
      .selectOption('present');
    await panel
      .getByLabel('Reason for the assessment decision', { exact: true })
      .fill('Facilitator edit for this software test.');
    await panel.getByRole('button', { name: 'Save edited assessment', exact: true }).click();
    await expect(panel.locator('.badge')).toHaveText('Edited and saved');
    await expect(
      panel.getByRole('button', { name: 'Accept assessment', exact: true }),
    ).toBeDisabled();
    await panel
      .getByLabel('Reason for the assessment decision', { exact: true })
      .fill('Reject this test proposal.');
    await panel.getByRole('button', { name: 'Reject assessment', exact: true }).click();
    await expect(panel.locator('.badge')).toHaveText('Rejected');
    await panel.getByRole('button', { name: 'Ask AI to assess the response', exact: true }).click();
    const failed = service.claim()!;
    service.complete({
      id: failed.id,
      failed: true,
      output: null,
      inputTokens: -1,
      outputTokens: -1,
    });
    await page.getByRole('button', { name: 'Refresh assessments', exact: true }).click();
    await expect(panel.getByText(/Interpretation failed/)).toBeVisible();
    const choices = panel.getByRole('combobox', { name: /: coverage$/ });
    await expect(choices).toHaveCount(job.input.expectedActions.length);
    for (const choice of await choices.all()) await expect(choice).toHaveValue('');
    await panel.getByRole('button', { name: 'Assess the response myself', exact: true }).click();
    await expect(panel.locator('.badge')).toHaveText('Manual assessment');
    await panel
      .getByLabel('Reason for the assessment decision', { exact: true })
      .fill('Manual continuation despite provider failure.');
    const saveManual = panel.getByRole('button', { name: 'Save my own assessment', exact: true });
    await expect(saveManual).toBeDisabled();
    await expect(
      panel.getByRole('button', { name: 'Reject assessment', exact: true }),
    ).toBeEnabled();
    for (const choice of await choices.all()) {
      await expect(choice).toHaveValue('');
      await expect(saveManual).toBeDisabled();
      await choice.selectOption('missing');
    }
    await expect(saveManual).toBeEnabled();
    await saveManual.click();
    await expect(panel.locator('.badge')).toHaveText('Assessed by the facilitator');
    await expect(panel).toContainText(
      "Facilitator's reason: Manual continuation despite provider failure.",
    );
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      await panel.scrollIntoViewIfNeeded();
      await fits(page);
      await page.screenshot({ path: testInfo.outputPath('interpretation-' + width + '.png') });
    }
    await page.reload();
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await firstReview.locator('summary').first().click();
    await expect(
      page
        .getByRole('region', { name: 'Assessment of the team response', exact: true })
        .first()
        .locator('.badge'),
    ).toHaveText('Assessed by the facilitator');
    await expect(choices).toHaveCount(job.input.expectedActions.length);
    for (const choice of await choices.all()) await expect(choice).toHaveValue('missing');
    expect(context.outcomes.review(context.actor, 'technical', context.runId)).toEqual(before);
    const playerContext = await browser.newContext({ baseURL });
    try {
      const participant = await playerContext.newPage();
      await login(participant, 'player-it');
      await expect(
        participant.getByRole('heading', { name: 'Your exercise', exact: true }),
      ).toBeVisible();
      await participant
        .getByLabel('Exercise', { exact: true })
        .selectOption('technical/' + context.runId);
      await expect(
        participant.getByRole('region', { name: 'Assessment of the team response', exact: true }),
      ).toHaveCount(0);
      await expect(
        participant.getByText(job.input.evaluationCriteria[0]!, { exact: true }),
      ).toHaveCount(0);
      expect(
        (
          await participant.request.get(
            '/api/tracks/technical/runs/' + context.runId + '/interpretations',
          )
        ).status(),
      ).toBe(403);
    } finally {
      await playerContext.close();
    }
  } finally {
    store.close();
  }
});

test('a revised response disables the old interpretation review', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store),
      service = new InterpretationService(store, true);
    const view = service.request(context.actor, context.runId, {
      commandId: crypto.randomUUID(),
      releaseId: context.release.id,
      responseId: context.response.id,
      mode: 'ai',
    });
    const job = service.claim()!;
    service.complete({
      id: job.id,
      failed: false,
      output: fakeInterpretation(job.input),
      inputTokens: 1,
      outputTokens: 1,
    });
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    const panel = page.getByRole('region', {
      name: 'Assessment of the team response',
      exact: true,
    });
    await expect(
      panel.getByLabel('Record who is responsible and when to check again: coverage'),
    ).toBeEnabled();
    context.outcomes.respond(context.player, 'technical', context.runId, {
      ...context.state(),
      releaseId: context.release.id,
      previousResponseId: context.response.id,
      actions: 'Revised proposal.',
      rationale: 'New evidence needed.',
      informationRequests: '',
    });
    await page.getByRole('button', { name: 'Refresh assessments', exact: true }).click();
    await expect(panel.locator('.badge')).toHaveText('Earlier response');
    await expect(
      panel.getByLabel('Record who is responsible and when to check again: coverage'),
    ).toBeDisabled();
    expect(service.get(context.actor, context.runId, view.record.id).stale).toBe(true);
  } finally {
    store.close();
  }
});
