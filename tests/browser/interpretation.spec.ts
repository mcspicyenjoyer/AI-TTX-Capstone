import { join } from 'node:path';
import { approveAi, test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { InterpretationService } from '../../src/server/interpretation-service.js';
import { interpretationPromptVersionFor } from '../../src/server/interpretation-content.js';
import {
  familiesProfile,
  familiesTarget,
  internalRubricFixture,
  paymentPlan,
  withFollowUps,
} from '../generation-fixture.js';
import { fakeHostedInterpretation, prepareInterpretationRun } from '../interpretation-fixture.js';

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
    await approveAi(page, /UNTRUSTED_POSITION_AND_RESPONSE_JSON/);
    await expect(
      panel.getByText('Waiting for the AI assessment to start.', { exact: true }),
    ).toBeVisible();
    const job = service.claim()!;
    const suggestion = fakeHostedInterpretation(job.input);
    const { actions, rationale, informationRequests } = job.input.response;
    suggestion.actions[0]!.evidence = [
      { field: 'actions', quote: actions },
      { field: 'rationale', quote: rationale },
      { field: 'informationRequests', quote: informationRequests },
    ];
    suggestion.risks.push({
      kind: 'unverified-team-claim',
      evidence: [{ field: 'rationale', quote: rationale }],
    });
    expect(
      service.complete({
        id: job.id,
        failed: false,
        output: suggestion,
        inputTokens: 100,
        outputTokens: 50,
      }).saved,
    ).toBe(true);
    await page.getByRole('button', { name: 'Refresh assessments', exact: true }).click();
    const reading = panel.getByRole('list', { name: 'Coverage by action' });
    await expect(reading.getByRole('listitem')).toHaveCount(job.input.expectedActions.length);
    await expect(panel.locator('.assessment-reading > blockquote')).toHaveText(actions);
    const first = reading.getByRole('listitem').first();
    await expect(first).toContainText(job.input.expectedActions[0]!.text);
    await expect(first).toContainText('Partly covered');
    await expect(first.locator('q')).toHaveText([actions, rationale, informationRequests]);
    await expect(panel.getByText('Unverified team claim', { exact: true })).toBeVisible();
    await expect(panel.getByRole('combobox')).toHaveCount(0);
    await expect(panel.getByRole('textbox')).toHaveCount(1);
    const edit = panel.getByRole('button', { name: 'Edit assessment', exact: true });
    const reason = panel.getByLabel('Reason for the assessment decision', { exact: true });
    const accept = panel.getByRole('button', { name: 'Accept assessment', exact: true });
    await expect(accept).toBeDisabled();
    await expect(panel.getByRole('button', { name: 'Reject assessment' })).toBeDisabled();
    await panel.screenshot({ path: testInfo.outputPath('assessment-reading.png') });
    await panel.getByText('Approved criteria for this update', { exact: true }).click();
    await expect(
      panel.getByRole('list', { name: 'Approved criteria for this update' }).getByRole('listitem'),
    ).toHaveText(job.input.evaluationCriteria);
    await panel.getByText('What the coverage labels mean', { exact: true }).click();
    await expect(
      panel.getByText(/A team can make a clear decision while facts are unknown/),
    ).toBeVisible();
    const note = 'Reviewed against the team statement, not verified execution.';
    await reason.fill(note);
    await edit.focus();
    await page.keyboard.press('Enter');
    const firstCoverage = panel.getByRole('combobox', { name: /: coverage$/ }).first();
    await expect(firstCoverage).toBeFocused();
    await expect(firstCoverage).toHaveValue('partial');
    await firstCoverage.selectOption('present');
    await expect(accept).toBeDisabled();
    await panel.getByRole('button', { name: 'Cancel edits' }).press('Space');
    await expect(edit).toBeFocused();
    await expect(reason).toHaveValue(note);
    await expect(first).toContainText('Partly covered');
    await expect(accept).toBeEnabled();
    await accept.click();
    await expect(panel.locator('.badge')).toHaveText('Accepted');
    await expect(reason).toHaveValue('');
    await expect(panel.getByRole('combobox')).toHaveCount(0);
    await edit.click();
    await panel
      .getByLabel('Record who is responsible and when to check again: coverage')
      .selectOption('present');
    await panel
      .getByLabel('Reason for the assessment decision', { exact: true })
      .fill('Facilitator edit for this software test.');
    await panel.getByRole('button', { name: 'Save edited assessment', exact: true }).click();
    await expect(panel.locator('.badge')).toHaveText('Edited and saved');
    await expect(reading.getByText('Covered', { exact: true })).toHaveCount(1);
    await expect(panel.getByRole('combobox')).toHaveCount(0);
    await expect(
      panel.getByRole('button', { name: 'Accept assessment', exact: true }),
    ).toBeDisabled();
    await panel
      .getByLabel('Reason for the assessment decision', { exact: true })
      .fill('Reject this test proposal.');
    await panel.getByRole('button', { name: 'Reject assessment', exact: true }).click();
    await expect(panel.locator('.badge')).toHaveText('Rejected');
    await expect(reading).toHaveCount(0);
    await panel.getByRole('button', { name: 'Ask AI to assess the response', exact: true }).click();
    await approveAi(page, /UNTRUSTED_POSITION_AND_RESPONSE_JSON/);
    await expect(panel).toContainText('Waiting for the AI assessment to start.');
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

test('contradictory checker credit leaves the facilitator an ungraded manual assessment', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { profile, target, output } = internalRubricFixture();
    const { runId, outcomes, actor } = prepareInterpretationRun(
      store,
      true,
      undefined,
      [],
      output,
      profile,
      target,
    );
    const before = outcomes.review(actor, 'technical', runId);
    const service = new InterpretationService(store, true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    const update = page.getByRole('region', { name: 'Update 3', exact: true });
    await update.locator('summary').first().click();
    const panel = update.getByRole('region', { name: 'Assessment of the team response' });
    await panel.getByRole('button', { name: 'Ask AI to assess the response' }).click();
    await approveAi(page, /If nobody is assigned yet, the checker is omitted/);
    await expect(panel.getByText(/Waiting for the AI assessment/)).toBeVisible();
    const job = service.claim()!;
    expect(job.promptVersion).toBe('response-interpretation-20');
    const earlierInput = { ...job.input };
    delete earlierInput.previousDecisions;
    expect(interpretationPromptVersionFor(earlierInput)).toBe('response-interpretation-16');
    const { actions, summary, risks, responseFit } = fakeHostedInterpretation(job.input);
    // Simulate a provider misreading the hold as a refusal while awarding partial credit.
    const branchChecks = [
      { key: 'service', status: 'omitted', evidence: null },
      { key: 'records', status: 'omitted', evidence: null },
      {
        key: 'checker',
        status: 'contrary',
        evidence: { field: 'actions', quote: job.input.response.actions },
      },
    ];
    expect(
      service.complete({
        id: job.id,
        failed: false,
        output: { actions, summary, risks, branchChecks, responseFit },
        inputTokens: 2,
        outputTokens: 1,
      }).saved,
    ).toBe(false);
    expect(service.claim()).toBeNull();
    await page.getByRole('button', { name: 'Refresh assessments', exact: true }).click();
    const reason = panel.getByText(/reported a refusal to verify/);
    await expect(reason).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Accept assessment' })).toBeDisabled();
    const grades = panel.getByRole('combobox', { name: /: coverage$/ });
    await expect(grades).toHaveCount(actions.length);
    for (const grade of await grades.all()) await expect(grade).toHaveValue('');
    await page.setViewportSize({ width: 390, height: 900 });
    await reason.scrollIntoViewIfNeeded();
    await fits(page);
    await page.screenshot({ path: info.outputPath('checker-review-mobile.png') });
    await panel.getByRole('button', { name: 'Assess the response myself' }).click();
    await expect(panel.locator('.badge')).toHaveText('Manual assessment');
    expect(outcomes.review(actor, 'technical', runId)).toEqual(before);
  } finally {
    store.close();
  }
});

test('the notification review shows whom to update, who owns it and who handles the bank separately', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { actor, runId } = prepareInterpretationRun(
      store,
      true,
      undefined,
      [],
      paymentPlan(),
      familiesProfile,
      familiesTarget,
    );
    const release = store.exercises.releases(runId).find((r) => r.injectId === 'position-5')!;
    const answer = store.outcomes.responses(release.id).at(-1)!;
    const service = new InterpretationService(store, true);
    service.request(actor, runId, {
      commandId: crypto.randomUUID(),
      releaseId: release.id,
      responseId: answer.id,
      mode: 'ai',
    });
    const job = service.claim()!;
    expect(job.promptVersion).toBe('response-interpretation-20');
    const earlierInput = { ...job.input };
    delete earlierInput.previousDecisions;
    expect(interpretationPromptVersionFor(earlierInput)).toBe('response-interpretation-13');
    const { actions, summary, risks, responseFit } = fakeHostedInterpretation(job.input);
    // The fixture reply addresses a different decision and names no contact.
    responseFit.kind = 'incomplete';
    responseFit.question = 'What did the team decide about updates?';
    for (const item of actions) {
      if (item.actionKey === 'record-owner-and-review-time') continue;
      item.label = 'missing';
      item.evidence = 'no supporting text';
    }
    const branchChecks = ['audience', 'coordinator', 'bank'].map((key) => ({
      key,
      status: 'omitted',
      evidence: null,
    }));
    expect(
      service.complete({
        id: job.id,
        failed: false,
        output: { actions, summary, risks, branchChecks, responseFit },
        inputTokens: 1,
        outputTokens: 1,
      }).saved,
    ).toBe(true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await page.getByRole('heading', { name: 'Update 5', exact: true }).click();
    const panel = page.getByRole('region', { name: 'Update 5', exact: true });
    await expect(panel.getByText(/No AI recommendation/)).toContainText(
      'who will contact the bank if money may have moved',
    );
    await expect(panel.getByLabel('Recommended follow-up')).toHaveCount(0);
    const summaryLine = panel.getByText('Original AI checks', { exact: true });
    await summaryLine.click();
    const checks = summaryLine.locator('..');
    await expect(checks.locator('p')).toHaveText([
      'Omitted: who needs an update or should wait',
      'Omitted: who owns the proposed update',
      'Omitted: who will contact the bank if money may have moved',
    ]);
    await page.setViewportSize({ width: 390, height: 900 });
    await summaryLine.scrollIntoViewIfNeeded();
    await fits(page);
    await checks.screenshot({ path: info.outputPath('notice-checks.png') });
    await panel.getByRole('button', { name: 'Edit assessment', exact: true }).click();
    await expect(panel.getByLabel('Recommended follow-up')).toHaveValue('');
    await expect(page.getByRole('option', { name: /Update or bank decision open/ })).toHaveCount(1);
  } finally {
    store.close();
  }
});

for (const status of ['supported', 'omitted', 'unclear'] as const) {
  test(
    'review a containment decision with authority ' + status,
    async ({ page, exerciseServer }, testInfo) => {
      const store = new Store(join(exerciseServer, 'ttx.sqlite'));
      try {
        const context = prepareInterpretationRun(store, false, undefined, [], withFollowUps());
        const { actor, runId, release, player, response, outcomes, state } = context;
        const scope = 'Leave the design server connected for now.';
        const authority = {
          supported: 'Ask the director before disconnecting it.',
          omitted: '',
          unclear: 'We disagree on whether the director must approve disconnection.',
        }[status];
        const answer = outcomes.respond(player, 'technical', runId, {
          ...state(),
          releaseId: release.id,
          previousResponseId: response.id,
          actions: [scope, authority].join(' ').trim(),
          rationale: 'Avoid interrupting work before the scope is clear.',
          informationRequests: '',
        });
        const service = new InterpretationService(store, true);
        service.request(actor, runId, {
          commandId: crypto.randomUUID(),
          releaseId: release.id,
          responseId: answer.id,
          mode: 'ai',
        });
        const job = service.claim()!;
        const { actions, summary, risks, responseFit } = fakeHostedInterpretation(job.input);
        if (status === 'unclear') {
          responseFit.kind = 'disagreement';
          responseFit.question = 'What has the team agreed about disconnecting the server?';
        }
        for (const action of actions) {
          if (!['preserve-evidence', 'record-owner-and-review-time'].includes(action.actionKey))
            continue;
          action.label = 'missing';
          action.evidence = 'no supporting text';
        }
        const branchChecks = [
          { key: 'scope', status: 'supported', evidence: { field: 'actions', quote: scope } },
          {
            key: 'authority',
            status,
            evidence: authority ? { field: 'actions', quote: authority } : null,
          },
        ];
        expect(
          service.complete({
            id: job.id,
            failed: false,
            output: { actions, summary, risks, branchChecks, responseFit },
            inputTokens: 1,
            outputTokens: 1,
          }).saved,
        ).toBe(true);
        await login(page, 'facilitator');
        await page.getByRole('button', { name: 'Exercises', exact: true }).click();
        await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
        const panel = page.getByRole('region', { name: 'Assessment of the team response' });
        const choice = panel.getByLabel('Recommended follow-up');
        const warning = panel.getByText(
          'No AI recommendation. Clarify who can authorise containment.',
        );
        const id = (option: string) => job.input.followUps!.find((f) => f.option === option)!.id;
        await expect(panel.getByRole('list', { name: 'Coverage by action' })).toBeVisible();
        await expect(choice).toHaveCount(0);
        const recommendation = panel.locator('.interpretation-recommendation');
        if (status === 'unclear')
          await expect(recommendation).not.toContainText('Suggested follow-up');
        else
          await expect(recommendation).toContainText(
            'Suggested follow-up ' + (status === 'omitted' ? 'B' : 'A'),
          );
        const openCheck = panel.getByRole('status').filter({ hasText: 'not approval to proceed' });
        if (status === 'supported') {
          await expect(openCheck).toContainText('Not covered');
          await expect(openCheck).toContainText(
            job.input.expectedActions.find((a) => a.key === 'preserve-evidence')!.text,
          );
        } else await expect(openCheck).toHaveCount(0);
        if (status === 'unclear') {
          await expect(warning).toBeVisible();
          await panel.getByText('Original AI checks').click();
          await expect(panel.getByText(authority, { exact: true })).toBeVisible();
          await page.setViewportSize({ width: 390, height: 900 });
          await warning.scrollIntoViewIfNeeded();
          await fits(page);
          await page.screenshot({ path: testInfo.outputPath('unclear-authority-mobile.png') });
          await panel
            .getByLabel('Reason for the assessment decision')
            .fill('Leave the choice open.');
          await panel.getByRole('button', { name: 'Accept assessment' }).click();
          await expect(panel.locator('.badge')).toHaveText('Accepted');
          await expect(warning).toHaveCount(0);
          return;
        }
        await expect(panel.getByText(/No AI recommendation/)).toHaveCount(0);
        if (status === 'omitted') {
          await expect(
            panel.getByText(/The response does not say who can authorise containment/),
          ).toBeVisible();
          await panel.getByRole('button', { name: 'Edit assessment', exact: true }).click();
          await expect(choice).toHaveValue(id('b'));
          return;
        }
        await expect(recommendation.locator('.assessment-quote q')).toHaveText([scope, authority]);
        await panel.getByText('When each follow-up applies').click();
        for (const item of job.input.followUps!) {
          await expect(panel.getByText(item.trigger)).toBeVisible();
        }
        await recommendation.scrollIntoViewIfNeeded();
        await fits(page);
        await page.screenshot({ path: testInfo.outputPath('supported-containment.png') });
        await page.setViewportSize({ width: 375, height: 900 });
        await openCheck.scrollIntoViewIfNeeded();
        await fits(page);
        await expect(openCheck.locator('p')).toHaveCount(2);
        await openCheck.screenshot({ path: testInfo.outputPath('open-checks-mobile.png') });
        await panel.screenshot({ path: testInfo.outputPath('assessment-reading-mobile.png') });
        await panel.getByRole('button', { name: 'Edit assessment', exact: true }).click();
        await expect(choice).toHaveValue(id('a'));
        const quotes = panel.getByLabel(/Quote supporting the recommendation quote/);
        await expect(quotes).toHaveCount(2);
        await choice.selectOption(id('b'));
        await expect(openCheck).toHaveCount(0);
        await expect(quotes).toHaveCount(0);
        await panel
          .getByLabel('Reason for the assessment decision')
          .fill('The local boundary is not explicit.');
        await panel.getByRole('button', { name: 'Save edited assessment' }).click();
        await expect(panel.locator('.badge')).toHaveText('Edited and saved');
        const saved = service.get(actor, runId, job.id).record;
        expect(saved.branchChecks).toEqual(branchChecks);
        expect(saved.responseFit).toEqual(responseFit);
        expect(saved.review?.output?.recommendedFollowUpId).toBe(id('b'));
        expect(saved.review?.output?.followUpEvidence).toBe('no supporting text');
        expect(store.exercises.followUpSelections(runId)).toEqual([]);
      } finally {
        store.close();
      }
    },
  );
}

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
      output: fakeHostedInterpretation(job.input),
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
    await panel.getByRole('button', { name: 'Edit assessment', exact: true }).click();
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
