import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { AarService } from '../../src/server/aar-service.js';
import { ExerciseService } from '../../src/server/exercise-service.js';
import { OutcomeService } from '../../src/server/outcome-service.js';
import { RecordReportService } from '../../src/server/record-report-service.js';
import { prepareInterpretationRun } from '../interpretation-fixture.js';
import { fakeAar, questionableAar, responseSuggestions } from '../aar-fixture.js';
import { responsesVersion } from '../../src/contracts/aar-responses.js';
import { generationProfile } from '../generation-fixture.js';

test.use({ subscriptionEnabled: true, generationEnabled: true });

test('the facilitator can review and move a final decision without retyping any of its evidence', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { actor, runId } = prepareInterpretationRun(store, true);
    const snapshot = new RecordReportService(store).capture(actor, runId, randomUUID());
    const service = new AarService(store, true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', { name: 'After-action review workspace' });
    await expect(workspace.getByRole('radio', { name: 'Final responses' })).toBeChecked();
    await expect(workspace).toContainText('ChatGPT receives the objectives');
    await fits(page);
    await workspace.screenshot({ path: info.outputPath('response-scope.png') });
    await workspace.getByRole('button', { name: 'Draft report with AI' }).click();
    await expect(workspace).toContainText('Status: Waiting to start');
    const job = service.claim()!;
    expect(job.promptVersion).toBe(responsesVersion);
    expect(job.snapshot.hash).toBe(snapshot.hash);
    expect(
      service.complete({
        id: job.id,
        output: responseSuggestions(),
        failed: false,
        inputTokens: 300,
        outputTokens: 120,
      }).saved,
    ).toBe(true);
    await workspace.getByRole('button', { name: 'Refresh reports' }).click();
    await expect(workspace).toContainText('Supporting findings (10)');
    await expect(workspace.getByRole('region', { name: 'Executive summary' })).toContainText(
      'Test evidence absent.',
    );
    await expect(workspace.getByRole('button', { name: 'Print reviewed report' })).toHaveCount(0);
    await workspace.getByRole('button', { name: 'Edit draft' }).click();
    const team = workspace.locator('[data-finding-id="team-2"]');
    const quotes = await team
      .getByLabel('Exact excerpt')
      .evaluateAll((nodes) => nodes.map((n) => (n as HTMLTextAreaElement).value));
    expect(quotes).toHaveLength(3);
    await team.getByTitle('Move to strengths').click();
    await expect(team.getByTitle('Move to areas for improvement')).toBeVisible();
    await expect(team.getByLabel('Exact excerpt').nth(0)).toHaveValue(quotes[0]!);
    await fits(page);
    await workspace.getByRole('button', { name: 'Preview draft' }).click();
    await expect(team.locator('blockquote')).toHaveText(quotes);
    await workspace
      .getByLabel('Reason for your report decision')
      .fill('A conditional hold is a proposal in this example.');
    await workspace.getByRole('button', { name: 'Submit edited review' }).click();
    await expect(workspace).toContainText('Facilitator review:');
    const saved = service.get(actor, runId, job.id).record;
    expect(saved.review?.decision).toBe('edit');
    const moved = saved
      .review!.output!.objectives.flatMap((o) => o.strengths)
      .find((f) => f.id === 'team-2')!;
    expect(saved.proposal!.objectives.flatMap((o) => o.areasForImprovement)).toContainEqual(moved);
    await page.reload();
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    await expect(workspace.getByRole('button', { name: 'Print reviewed report' })).toBeVisible();
    await fits(page);
  } finally {
    store.close();
  }
});

test('facilitator resolves only material evidence questions and prints the reviewed version', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const outcomes = new OutcomeService(store, new ExerciseService(store));
    let earlier = '';
    const { actor, runId } = prepareInterpretationRun(store, true, (id, releaseId) => {
      if (earlier) return;
      earlier = outcomes.disposition(store.loginIdentity('facilitator')!.actor, 'technical', id, {
        expectedRunRevision: store.exercises.run(id)!.revision,
        idempotencyKey: randomUUID(),
        releaseId,
        responseId: store.outcomes.responses(releaseId)[0]!.id,
        decision: 'hold',
        observations: 'Waiting on an answer.',
        unresolvedGaps: 'Earlier question about responsibility.',
      }).id;
    });
    const snapshot = new RecordReportService(store).capture(actor, runId, randomUUID());
    const service = new AarService(store, true);
    service.request(actor, runId, {
      commandId: randomUUID(),
      snapshotId: snapshot.report.id,
      snapshotHash: snapshot.hash,
      mode: 'ai',
    });
    const job = service.claim()!;
    expect(
      service.complete({
        id: job.id,
        failed: false,
        output: questionableAar(snapshot),
        inputTokens: 1,
        outputTokens: 1,
      }).saved,
    ).toBe(true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', { name: 'After-action review workspace' });
    const issues = workspace.getByRole('region', { name: 'Evidence checks' });
    const print = workspace.getByRole('button', { name: 'Print reviewed report' });
    const notes = workspace.getByLabel('Reason for your report decision');
    const planReview = page.getByText('Does the response plan need to change?');
    await expect(workspace.getByText(/Performer, H225/)).toBeHidden();
    await planReview.click();
    await expect(workspace.getByText(/Performer, H225/)).toBeVisible();
    await expect(workspace.getByRole('link', { name: 'Cyber Trust B.21.5' })).toHaveAttribute(
      'href',
      /cyber-trust-v202504\.pdf#page=108$/,
    );
    await fits(page);
    await workspace.locator('details.aar-options', { has: planReview }).screenshot({
      path: info.outputPath('plan-review.png'),
    });
    await planReview.click();
    await expect(notes).toHaveValue('');
    await expect(issues).toContainText('Check before accepting (4)');
    await expect(issues).toContainText('No reconnection; review at 13:30.');
    await expect(issues).toContainText('Earlier question about responsibility.');
    await expect(issues).toContainText('Test evidence absent.');
    await expect(print).toHaveCount(0);
    await notes.fill('Verified the decision, its qualification and the action links.');
    await expect(workspace.getByRole('button', { name: 'Accept report' })).toBeDisabled();
    await expect(workspace.getByRole('button', { name: 'Reject report' })).toBeEnabled();
    await fits(page);
    await issues.screenshot({ path: info.outputPath('aar-checks-desktop.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await fits(page);
    await issues.screenshot({ path: info.outputPath('aar-checks-mobile.png') });
    await issues.getByRole('button', { name: 'Use full sentence' }).click();
    await issues.getByRole('button', { name: 'Use final wording' }).click();
    await issues.getByRole('button', { name: 'Keep current link' }).click();
    await issues.getByRole('button', { name: 'Edit action 2' }).click();
    const action = workspace.getByLabel('Improvement proposal 2');
    await expect(action).toBeFocused();
    const submit = workspace.getByRole('button', { name: 'Submit edited review' });
    await expect(submit).toBeDisabled();
    await action.fill('The Director approved reopening.');
    await expect(issues).toContainText('The Director approved reopening.');
    await expect(submit).toBeDisabled();
    await action.fill('Check whether the Director approved reopening.');
    await expect(issues).toHaveCount(0);
    await expect(submit).toBeEnabled();
    await action.fill('Check whether the restore test succeeded.');
    await expect(issues).toHaveCount(0);
    await workspace
      .getByLabel('Improvement proposal 1')
      .fill('Clarify the facilitator observation now.');
    await issues.getByRole('button', { name: 'Use suggested finding' }).click();
    await expect(issues).toHaveCount(0);
    await submit.click();
    await expect(print).toBeVisible();
    const saved = service.get(actor, runId, job.id).record;
    expect(saved.proposal?.objectives[0]!.areasForImprovement[0]!.evidence[0]!.recordId).toBe(
      earlier,
    );
    expect(saved.review?.output?.objectives[0]!.areasForImprovement[0]!.evidence[0]!.quote).toBe(
      'Test evidence absent.',
    );
    expect(saved.review?.output?.improvementActions[0]!.findingIds).toEqual(['gap-1']);
    expect(saved.review?.confirmedLinks).toBeUndefined();
    expect(saved.proposal?.improvementActions[0]!.findingIds).toEqual(['gap-0']);
    await notes.fill('Unsaved note');
    await expect(print).toHaveCount(0);
    await notes.fill('');
    await page.setViewportSize({ width: 890, height: 1140 });
    await page.evaluate(() => {
      window.print = () => {};
    });
    await print.click();
    await page.emulateMedia({ media: 'print' });
    const copy = page.locator('body > .aar-print');
    await expect(copy).toBeVisible();
    await expect(workspace).toBeHidden();
    await expect(copy).toContainText('Management brief');
    await expect(copy).toContainText('No reconnection; review at 13:30.');
    await expect(copy).toContainText('Check whether the restore test succeeded.');
    await expect(copy).toContainText(snapshot.hash);
    await expect(copy).not.toContainText('Record that the restore test succeeded.');
    await expect(copy).not.toContainText('The Director approved reopening.');
    await expect(copy).not.toContainText('Unsaved note');
    await copy.screenshot({ path: info.outputPath('reviewed-aar.png') });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.emulateMedia({ media: 'screen' });
    await expect(copy).toHaveCount(0);
    await expect(workspace).toBeVisible();
  } finally {
    store.close();
  }
});

for (const action of ['draft', 'snapshot', 'manual', 'ai', 'capture', 'refresh'] as const) {
  test(`unsaved AAR edits require confirmation before ${action} replacement`, async ({
    page,
    exerciseServer,
  }) => {
    const store = new Store(join(exerciseServer, 'ttx.sqlite'));
    try {
      const context = prepareInterpretationRun(store, true);
      const reports = new RecordReportService(store),
        service = new AarService(store, true);
      const first = reports.capture(context.actor, context.runId, randomUUID());
      const snapshot = reports.capture(context.actor, context.runId, randomUUID());
      const create = (mode: 'ai' | 'manual') =>
        service.request(context.actor, context.runId, {
          commandId: randomUUID(),
          snapshotId: snapshot.report.id,
          snapshotHash: snapshot.hash,
          mode,
        });
      const manual = create('manual');
      const ready = create('ai');
      const job = service.claim()!;
      service.complete({
        id: job.id,
        failed: false,
        output: fakeAar(snapshot),
        inputTokens: 10,
        outputTokens: 10,
      });
      await login(page, 'facilitator');
      await page.getByRole('button', { name: 'Exercises', exact: true }).click();
      await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
      await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
      const workspace = page.getByRole('region', {
        name: 'After-action review workspace',
        exact: true,
      });
      const draft = workspace.getByLabel('Report draft', { exact: true });
      const snapshots = page.getByLabel('Saved exercise record', { exact: true });
      await expect(draft).toHaveValue(ready.record.id);
      await workspace.getByRole('button', { name: 'Edit draft', exact: true }).click();
      const proposal = workspace.getByLabel('Improvement proposal 1', { exact: true });
      const owner = workspace.getByLabel('Improvement owner 1', { exact: true });
      const due = workspace.getByLabel('Improvement due date 1', { exact: true });
      const rationale = workspace.getByLabel('Reason for your report decision', { exact: true });
      await proposal.fill('Unsaved evidence-review proposal.');
      await owner.selectOption({ label: 'Imran' });
      const ownerId = await owner.inputValue();
      await due.fill('2026-11-30');
      await rationale.fill('Unsaved reviewer rationale.');
      if (['manual', 'ai', 'capture'].includes(action))
        await workspace.getByText('New report draft', { exact: true }).click();
      if (action === 'refresh') {
        const current = service.get(context.actor, context.runId, ready.record.id);
        service.review(context.actor, context.runId, ready.record.id, {
          commandId: randomUUID(),
          expectedRevision: current.record.revision,
          expectedHash: current.hash,
          decision: 'accept',
          notes: 'Saved review from another session.',
          output: null,
        });
      }
      const replace = () => {
        switch (action) {
          case 'draft':
            return draft.selectOption(manual.record.id);
          case 'snapshot':
            return snapshots.selectOption(first.report.id);
          case 'manual':
            return workspace
              .getByRole('button', { name: 'Write report yourself', exact: true })
              .click();
          case 'ai':
            return workspace
              .getByRole('button', { name: 'Draft report with AI', exact: true })
              .click();
          case 'capture':
            return page
              .getByRole('button', { name: 'Save a copy of the exercise record', exact: true })
              .click();
          case 'refresh':
            return workspace.getByRole('button', { name: 'Refresh reports', exact: true }).click();
        }
      };
      const before = service.list(context.actor, context.runId);
      const saved = service.get(context.actor, context.runId, ready.record.id);
      let message = '';
      page.once('dialog', (dialog) => {
        message = dialog.message();
        void dialog.dismiss();
      });
      await replace();
      expect(message).toBe('Discard unsaved changes in this view?');
      await expect(draft).toHaveValue(ready.record.id);
      await expect(snapshots).toHaveValue(snapshot.report.id);
      await expect(proposal).toHaveValue('Unsaved evidence-review proposal.');
      await expect(owner).toHaveValue(ownerId);
      await expect(due).toHaveValue('2026-11-30');
      await expect(rationale).toHaveValue('Unsaved reviewer rationale.');
      expect(service.list(context.actor, context.runId)).toEqual(before);
      expect(reports.list(context.actor, context.runId)).toHaveLength(2);

      const debrief = page
        .getByRole('region', { name: 'Debrief', exact: true })
        .getByRole('textbox', { name: 'What the facilitator observed', exact: true });
      // Debrief and AAR are separate sections of the tab; both stay mounted (ADR-045).
      const section = (name: string) => page.getByRole('tab', { name, exact: true }).click();
      if (action === 'draft') {
        message = '';
        page.once('dialog', (dialog) => {
          message = dialog.message();
          void dialog.dismiss();
        });
        await page.getByRole('button', { name: 'Organisation profile', exact: true }).click();
        expect(message).toBe('Discard unsaved changes in this view?');
        await expect(rationale).toHaveValue('Unsaved reviewer rationale.');
        await section('Debrief');
        await debrief.fill('Unrelated unsaved debrief.');
        await section('After-action review');
        await expect(rationale).toHaveValue('Unsaved reviewer rationale.');
      }
      const captureCommands: string[] = [];
      if (action === 'capture')
        await page.route('**/record-reports', async (route) => {
          if (route.request().method() !== 'POST') return route.continue();
          captureCommands.push(route.request().postData()!);
          if (captureCommands.length === 1) {
            await route.fetch();
            await route.abort();
          } else await route.continue();
        });
      page.once('dialog', (dialog) => void dialog.accept());
      await replace();
      if (action === 'capture') {
        await expect(page.getByRole('alert')).toBeVisible();
        await expect(rationale).toHaveValue('Unsaved reviewer rationale.');
        await expect(rationale).toBeDisabled();
        await expect(
          workspace.getByRole('button', { name: 'Write report yourself' }),
        ).toBeDisabled();
        await expect(snapshots).toBeDisabled();
        await page
          .getByRole('button', { name: 'Try saving the same copy again', exact: true })
          .click();
        await expect(snapshots).not.toHaveValue(snapshot.report.id);
        expect(captureCommands).toHaveLength(2);
        expect(captureCommands[1]).toBe(captureCommands[0]);
      }
      if (action === 'snapshot' || action === 'capture') {
        await expect(snapshots).not.toHaveValue(snapshot.report.id);
        if (action === 'snapshot') await expect(snapshots).toHaveValue(first.report.id);
        await expect(draft).toHaveCount(0);
        expect(reports.list(context.actor, context.runId)).toHaveLength(
          action === 'capture' ? 3 : 2,
        );
      } else if (action === 'refresh') {
        await expect(draft).toHaveValue(ready.record.id);
        await expect(rationale).toHaveValue('');
        await expect(workspace).toContainText('Facilitator review: Accepted');
      } else {
        await expect(draft).not.toHaveValue(ready.record.id);
        if (action === 'draft') await expect(draft).toHaveValue(manual.record.id);
        else expect(service.list(context.actor, context.runId).records).toHaveLength(3);
        if (action === 'ai') await expect(workspace).toContainText('Status: Waiting to start');
        else await expect(rationale).toHaveValue('');
      }
      if (action === 'draft') {
        await section('Debrief');
        await expect(debrief).toHaveValue('Unrelated unsaved debrief.');
        message = '';
        page.once('dialog', (dialog) => {
          message = dialog.message();
          void dialog.dismiss();
        });
        await page.getByRole('button', { name: 'Organisation profile', exact: true }).click();
        expect(message).toBe('Discard unsaved changes in this view?');
        await expect(debrief).toHaveValue('Unrelated unsaved debrief.');
        await debrief.fill('');
      }
      // A discarded editor must not leave a stale dirty flag in the shared guard.
      message = '';
      page.once('dialog', (dialog) => {
        message = dialog.message();
        void dialog.dismiss();
      });
      await page.getByRole('button', { name: 'Organisation profile', exact: true }).click();
      expect(message).toBe('');
      expect(service.get(context.actor, context.runId, ready.record.id)).toEqual(saved);
    } finally {
      store.close();
    }
  });
}

test('uncertain AAR review keeps edits and exact retry while draft and snapshot replacement are blocked', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true);
    const reports = new RecordReportService(store),
      service = new AarService(store, true);
    const first = reports.capture(context.actor, context.runId, randomUUID());
    const snapshot = reports.capture(context.actor, context.runId, randomUUID());
    const manual = service.request(context.actor, context.runId, {
      commandId: randomUUID(),
      snapshotId: snapshot.report.id,
      snapshotHash: snapshot.hash,
      mode: 'manual',
    });
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', {
      name: 'After-action review workspace',
      exact: true,
    });
    await expect(
      workspace.getByRole('heading', { name: 'After-action review', exact: true, level: 2 }),
    ).toBeVisible();
    const rationale = workspace.getByLabel('Reason for your report decision', { exact: true });
    await rationale.fill('Retain this exact review until the outcome is confirmed.');
    const commands: string[] = [];
    await page.route('**/aars/*/review', async (route) => {
      commands.push(route.request().postData()!);
      if (commands.length === 1) {
        await route.fetch();
        await route.abort();
      } else await route.continue();
    });
    await workspace.getByRole('button', { name: 'Submit facilitator review', exact: true }).click();
    await expect(workspace.getByRole('alert')).toBeVisible();
    const saved = service.get(context.actor, context.runId, manual.record.id);
    expect(saved.record.review!.notes).toBe(await rationale.inputValue());
    await expect(rationale).toBeDisabled();
    await expect(workspace.getByLabel('Report draft', { exact: true })).toBeDisabled();
    await page.getByLabel('Saved exercise record', { exact: true }).selectOption(first.report.id);
    await expect(page.getByLabel('Saved exercise record', { exact: true })).toHaveValue(
      snapshot.report.id,
    );
    // The local AAR guard explains the block; the page-wide banner must not repeat it.
    await expect(
      page
        .getByRole('region', { name: 'Exercise record workspace', exact: true })
        .getByText('Resolve the pending request before leaving this view.'),
    ).toBeVisible();
    await expect(
      page.getByText('Resolve the pending request before leaving this view.'),
    ).toHaveCount(1);
    await page
      .getByRole('button', { name: 'Save a copy of the exercise record', exact: true })
      .click();
    expect(reports.list(context.actor, context.runId)).toHaveLength(2);
    await expect(rationale).toHaveValue('Retain this exact review until the outcome is confirmed.');
    await workspace
      .getByRole('button', { name: 'Retry the same report request', exact: true })
      .click();
    await expect(workspace).toContainText('Facilitator review: Manual report submitted');
    await expect(rationale).toHaveValue('');
    expect(commands).toHaveLength(2);
    expect(commands[1]).toBe(commands[0]);
    expect(service.get(context.actor, context.runId, manual.record.id)).toEqual(saved);
    await page.getByLabel('Saved exercise record', { exact: true }).selectOption(first.report.id);
    await expect(page.getByLabel('Saved exercise record', { exact: true })).toHaveValue(
      first.report.id,
    );
  } finally {
    store.close();
  }
});

test('Report draft is bound to snapshot, quoted and facilitator-reviewed with unassigned proposals on desktop and mobile', async ({
  page,
  browser,
  exerciseServer,
  baseURL,
}, testInfo) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true),
      service = new AarService(store, true);
    const snapshot = new RecordReportService(store).capture(
      context.actor,
      context.runId,
      randomUUID(),
    );
    const before = context.outcomes.review(context.actor, 'technical', context.runId);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', {
      name: 'After-action review workspace',
      exact: true,
    });
    await expect(workspace).toContainText(snapshot.hash);
    await workspace.getByRole('radio', { name: 'Full exercise record' }).check();
    await workspace.getByRole('button', { name: 'Draft report with AI', exact: true }).click();
    await expect(workspace).toContainText('Status: Waiting to start');
    const job = service.claim()!;
    expect(job.snapshot).toEqual(snapshot);
    const output = fakeAar(snapshot);
    output.improvementActions[0]!.proposal =
      '<script>window.aarInjected=true</script> Review the evidence requirements.';
    service.complete({ id: job.id, failed: false, output, inputTokens: 10, outputTokens: 20 });
    await workspace.getByRole('button', { name: 'Refresh reports', exact: true }).click();
    const draft = workspace.getByRole('article', { name: 'After-action review draft' });
    await expect(
      draft.getByRole('heading', { name: 'After-action review', exact: true }),
    ).toBeVisible();
    await expect(
      draft.getByRole('heading', { name: 'Proposed improvement actions', exact: true }),
    ).toBeVisible();
    await expect(draft).toContainText('Unreviewed draft');
    const summary = draft.getByRole('region', { name: 'Executive summary' });
    const citedResponse = output.objectives.at(-1)!.strengths[0]!.evidence[0]!;
    const citedGap = output.objectives.at(-1)!.areasForImprovement[0]!.evidence[0]!;
    await expect(summary).toContainText(citedResponse.quote);
    await expect(summary).toContainText(citedGap.quote);
    await expect(summary.locator('.record-citation').first()).toHaveAttribute(
      'href',
      '#record-' + citedResponse.recordId,
    );
    await expect(draft.locator('.aar-findings')).toHaveJSProperty('open', false);
    await draft.getByText(/Supporting findings \(/).click();
    await expect(draft.locator('.aar-finding')).toHaveCount(6);
    expect(
      await draft
        .locator('.aar-finding')
        .evaluateAll((nodes) => nodes.every((node) => node.querySelector('.record-citation'))),
    ).toBe(true);
    expect(await page.evaluate(() => 'aarInjected' in window)).toBe(false);
    // A finding's citation opens the cited record in the Records section.
    const citation = draft.locator('.aar-finding .record-citation').first();
    const target = page.locator('[id="' + (await citation.getAttribute('href'))!.slice(1) + '"]');
    await expect(citation).toHaveAttribute('title', (await target.getAttribute('data-record-id'))!);
    await citation.click();
    await expect(page.getByRole('tab', { name: 'Records', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(target).toHaveJSProperty('open', true);
    await expect(target).toBeInViewport();
    await page.getByRole('tab', { name: 'After-action review', exact: true }).click();
    await expect(draft.getByRole('cell', { name: 'Unassigned owner', exact: true })).toHaveText(
      'Unassigned',
    );
    await expect(draft.getByText('Not set', { exact: true })).toBeVisible();
    await draft.getByRole('button', { name: 'Edit draft', exact: true }).click();
    await draft
      .getByLabel('Improvement proposal 1', { exact: true })
      .fill('Document the agreed evidence requirements before the next exercise.');
    const due = draft.getByLabel('Improvement due date 1', { exact: true });
    await expect(due).toBeDisabled();
    await draft.getByLabel('Improvement owner 1', { exact: true }).selectOption({ label: 'Imran' });
    await draft
      .getByLabel('Reason for your report decision', { exact: true })
      .fill('Reviewed against the fixed app snapshot.');
    await expect(draft.getByRole('button', { name: 'Accept report', exact: true })).toBeDisabled();
    const save = draft.getByRole('button', { name: 'Submit edited review', exact: true });
    await expect(save).toBeDisabled();
    await due.fill('2026-11-30');
    await save.click();
    await expect(draft).toContainText('Facilitator review: Edited and saved');
    const actions = draft.getByRole('region', { name: 'Proposed improvement actions' });
    await expect(actions).toContainText('Imran');
    await expect(actions).toContainText('2026-11-30');
    await expect(actions).toContainText('Assigned');
    await expect(actions).toContainText('0 of 1 unassigned');
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      await draft.scrollIntoViewIfNeeded();
      await fits(page);
      await page.screenshot({ path: testInfo.outputPath('aar-' + width + '.png') });
      await actions.scrollIntoViewIfNeeded();
      // A table may clip the assignment behind its own scrollbar even when the page fits.
      const table = actions.locator('.aar-table-wrap');
      expect(await table.evaluate((wrapper) => wrapper.scrollWidth <= wrapper.clientWidth)).toBe(
        true,
      );
      await expect(actions.getByText('Imran', { exact: true })).toBeInViewport();
      await expect(actions.getByText('2026-11-30', { exact: true })).toBeInViewport();
      await page.screenshot({ path: testInfo.outputPath('aar-actions-' + width + '.png') });
    }
    expect(context.outcomes.review(context.actor, 'technical', context.runId)).toEqual(before);
    const participant = await browser.newPage({ baseURL });
    try {
      await login(participant, 'player-it');
      const result = await participant.request.get(
        '/api/tracks/technical/runs/' + context.runId + '/aars',
      );
      expect(result.status()).toBe(403);
      expect(await result.text()).not.toContain('agreed evidence');
      await expect(
        participant.getByRole('heading', { name: 'Your exercise', exact: true }),
      ).toBeVisible();
      await expect(
        participant.getByRole('region', { name: 'After-action review workspace', exact: true }),
      ).toHaveCount(0);
    } finally {
      await participant.close();
    }
  } finally {
    store.close();
  }
});

test('manual AAR adds a cited finding for an objective whose positions closed unanswered', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true, undefined, [2, 3, 4, 5]);
    const snapshot = new RecordReportService(store).capture(
      context.actor,
      context.runId,
      randomUUID(),
    );
    const disposition = snapshot.report.records.find(
      (r) => r.kind === 'disposition' && r.position === 2,
    )!;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', {
      name: 'After-action review workspace',
      exact: true,
    });
    await workspace.getByRole('button', { name: 'Write report yourself', exact: true }).click();
    await expect(workspace).toContainText('Status: Manual draft');
    const objective = workspace.getByRole('region', {
      name:
        'Review: ' +
        snapshot.report.objectives.find((item) => item.id === 'minimum-continuity')!.text,
      exact: true,
    });
    await objective.getByRole('button', { name: 'Add strength', exact: true }).click();
    const finding = objective.locator('.aar-finding');
    await expect(finding).toHaveCount(1);
    await expect(finding.getByLabel('Finding category')).toHaveValue('facilitator-observation');
    await expect(finding.getByLabel(/^Record/)).toHaveValue(disposition.id);
    await finding
      .getByLabel('Exact excerpt', { exact: true })
      .fill(disposition.fields.find((f) => f.label === 'observations')!.value);
    await workspace
      .getByLabel('Reason for your report decision', { exact: true })
      .fill('Manual finding for an objective closed without a team response.');
    await workspace.getByRole('button', { name: 'Submit facilitator review', exact: true }).click();
    await expect(workspace).toContainText('Facilitator review: Manual report submitted');
    expect(errors).toEqual([]);
  } finally {
    store.close();
  }
});

test('failed AAR leaves a manual draft and future clarification log never backfills a completed run', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true),
      service = new AarService(store, true);
    new RecordReportService(store).capture(context.actor, context.runId, randomUUID());
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await expect(page.getByRole('region', { name: 'Questions and answers' })).toHaveCount(0);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', {
      name: 'After-action review workspace',
      exact: true,
    });
    await workspace.getByRole('button', { name: 'Draft report with AI', exact: true }).click();
    await expect(workspace).toContainText('Status: Waiting to start');
    const job = service.claim()!;
    service.complete({ id: job.id, failed: true, output: null, inputTokens: -1, outputTokens: -1 });
    await workspace.getByRole('button', { name: 'Refresh reports', exact: true }).click();
    await expect(workspace).toContainText('Status: AI draft unavailable');
    await expect(workspace.getByText('AI usage details')).toHaveCount(0);
    await workspace.getByRole('button', { name: 'Write report yourself', exact: true }).click();
    await expect(workspace).toContainText('Status: Manual draft');
    await workspace
      .getByLabel('Reason for your report decision', { exact: true })
      .fill('Manual continuation after provider failure.');
    await workspace.getByRole('button', { name: 'Submit facilitator review', exact: true }).click();
    await expect(workspace).toContainText('Facilitator review: Manual report submitted');
    expect(service.list(context.actor, context.runId).remainingCalls).toBe(2);
  } finally {
    store.close();
  }
});

test('facilitator records future active-position clarification and unknown without participant delivery', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store),
      before = context.exercises.inbox(context.player, 'technical', context.runId);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    const panel = page.getByRole('region', { name: 'Questions and answers', exact: true });
    const record = panel.getByRole('button', { name: 'Save answer', exact: true });
    await panel.getByLabel('Not known at this time', { exact: true }).check();
    await expect(record).toBeDisabled();
    await panel
      .getByLabel('Participant question', { exact: true })
      .fill('Has the MSP confirmed a clean restore point?');
    await record.click();
    await expect(panel.locator('.report-record')).toHaveCount(1);
    await expect(panel.locator('.report-record')).toContainText(
      'Question: Has the MSP confirmed a clean restore point?',
    );
    await panel.getByLabel('Not known at this time', { exact: true }).uncheck();
    await panel
      .getByLabel('Answer from the records', { exact: true })
      .fill(
        'The cited profile claim is the current discussion source; no executed action is asserted.',
      );
    await panel
      .getByLabel('Supporting profile record IDs (separate with commas)', { exact: true })
      .fill(generationProfile.environment!.claims[0]!.id);
    await expect(record).toBeDisabled();
    await panel
      .getByLabel('Participant question', { exact: true })
      .fill('Which route do we use for the SOC?');
    await record.click();
    await expect(panel.locator('.report-record')).toHaveCount(2);
    expect(store.clarifications.list(context.runId).every((r) => r.position === 1)).toBe(true);
    expect(store.clarifications.list(context.runId).map((r) => r.question)).toEqual([
      'Has the MSP confirmed a clean restore point?',
      'Which route do we use for the SOC?',
    ]);
    expect(context.exercises.inbox(context.player, 'technical', context.runId)).toEqual(before);
  } finally {
    store.close();
  }
});
