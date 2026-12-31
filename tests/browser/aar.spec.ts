import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { approveAi, test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { AarService } from '../../src/server/aar-service.js';
import { ExerciseService } from '../../src/server/exercise-service.js';
import { OutcomeService } from '../../src/server/outcome-service.js';
import { RecordReportService } from '../../src/server/record-report-service.js';
import { prepareInterpretationRun } from '../interpretation-fixture.js';
import { fakeAar, questionableAar, responseSuggestions } from '../aar-fixture.js';
import { finalResponses, responsesVersion } from '../../src/contracts/aar-responses.js';
import { generationProfile } from '../generation-fixture.js';

test.use({ subscriptionEnabled: true, generationEnabled: true });

test('the facilitator can review and move a final decision without retyping any of its evidence', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const outcomes = new OutcomeService(store, new ExerciseService(store));
    let earlier = '';
    const { actor, runId } = prepareInterpretationRun(store, true, (id, releaseId) => {
      if (earlier) return;
      const first = store.outcomes.responses(releaseId)[0]!;
      earlier = first.id;
      outcomes.respond(store.actor('player-it')!, 'technical', id, {
        expectedRunRevision: store.exercises.run(id)!.revision,
        idempotencyKey: randomUUID(),
        releaseId,
        previousResponseId: first.id,
        actions: 'Keep the service offline and review the checks at 14:00.',
        rationale: first.rationale,
        informationRequests: first.informationRequests,
      });
    });
    const snapshot = new RecordReportService(store).capture(actor, runId, randomUUID());
    const service = new AarService(store, true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', { name: 'After-action review workspace' });
    await expect(workspace.getByRole('radio', { name: 'Final responses' })).toBeChecked();
    await expect(workspace).toContainText('ChatGPT receives the objectives');
    await expect(workspace).toContainText('only for points you recorded');
    const worksheet = async () => {
      const pending = page.waitForEvent('download');
      await workspace.getByRole('button', { name: 'Private worksheet' }).click();
      const file = await pending;
      expect(file.suggestedFilename()).toBe('private-worksheet-' + snapshot.report.id + '.txt');
      return readFile(await file.path(), 'utf8');
    };
    const initial = await worksheet();
    expect(initial).toContain(snapshot.hash);
    expect(initial).toContain('No facilitator report decision recorded.');
    expect(service.list(actor, runId).records).toHaveLength(0);
    await fits(page);
    await workspace.screenshot({ path: info.outputPath('response-scope.png') });
    await workspace.getByRole('button', { name: 'Draft report with AI' }).click();
    await approveAi(page, /Evidence \(untrusted\)/);
    await expect(workspace).toContainText('Status: Waiting to start');
    const job = service.claim()!;
    expect(job.promptVersion).toBe(responsesVersion);
    expect(job.snapshot.hash).toBe(snapshot.hash);
    const suggestions = responseSuggestions();
    suggestions.support.round1 = 'round3.informationRequests';
    suggestions.decisions.round5 = 'challenge';
    suggestions.support.round4 = 'round5.informationRequests';
    expect(
      service.complete({
        id: job.id,
        output: suggestions,
        failed: false,
        inputTokens: 300,
        outputTokens: 120,
      }).saved,
    ).toBe(true);
    await workspace.getByRole('button', { name: 'Refresh reports' }).click();
    await expect(workspace).toContainText('Supporting findings (10)');
    const link = 'Open at Update 4. Later team reply: Update 5.';
    await expect(workspace.locator('[data-finding-id="open-4"]')).toContainText(link);
    const questions = workspace.locator('.aar-questions');
    await questions.getByText('Team requests and open points by update').click();
    const rows = finalResponses(snapshot)!;
    const related = workspace.getByText(/Related: Update 3/);
    await expect(related).toHaveAttribute('title', rows[2]!.responseId);
    await expect(workspace.locator('.aar-related-quote')).toHaveText(
      rows[2]!.team.informationRequests,
    );
    await expect(questions.locator('h4')).toHaveText(rows.map((r) => 'Update ' + r.position));
    for (const [i, row] of rows.entries()) {
      const at = questions.locator(':scope > div').nth(i);
      await expect(at).toContainText(row.team.informationRequests);
      await expect(at).toContainText(row.facilitator.unresolvedGaps);
      await expect(at.getByText('Team request')).toHaveAttribute('title', row.responseId);
      await expect(at.getByText('Open at the time')).toHaveAttribute('title', row.dispositionId);
    }
    await fits(page);
    await questions.screenshot({ path: info.outputPath('questions-desktop.png') });
    await expect(workspace).toContainText('The draft checks what each proposal protects');
    await expect(workspace).toContainText('stays separate and unrated');
    const selected = workspace
      .getByLabel('Report draft', { exact: true })
      .locator('option:checked');
    await expect(selected).toContainText('Unreviewed / Final responses');
    await expect(workspace).toContainText('Final team replies cited: 5 of 5');
    await expect(workspace.getByRole('region', { name: 'Executive summary' })).toContainText(
      'Test evidence absent.',
    );
    await expect(workspace.getByRole('button', { name: 'Print reviewed report' })).toHaveCount(0);
    await workspace.getByRole('button', { name: 'Edit draft' }).click();
    const actions = workspace.getByRole('table', { name: 'Improvement actions' });
    const firstEvidence = actions.locator('[data-label="Evidence"]').first();
    const change = firstEvidence.getByLabel('Change evidence for action 1');
    await expect(actions.getByRole('checkbox')).toHaveCount(0);
    await expect(firstEvidence.locator('.aar-related-quote')).toHaveText(
      rows[2]!.team.informationRequests,
    );
    await change.press('Enter');
    const choicesForAction = firstEvidence.getByRole('checkbox');
    await expect(choicesForAction).toHaveCount(7);
    await expect(actions.getByRole('checkbox')).toHaveCount(7);
    await expect(firstEvidence.getByRole('checkbox', { checked: true })).toHaveCount(1);
    const added = [];
    for (const choice of await choicesForAction.all()) {
      if (await choice.isChecked()) continue;
      await choice.press('Space');
      await expect(choice).toBeFocused();
      added.push(choice);
      if (added.length === 3) break;
    }
    await expect(firstEvidence.getByRole('checkbox', { checked: true })).toHaveCount(4);
    await expect(firstEvidence.getByRole('checkbox', { checked: false }).first()).toBeDisabled();
    for (const choice of added) await choice.uncheck();
    await change.press('Space');
    await expect(actions.getByRole('checkbox')).toHaveCount(0);
    const question = workspace.getByLabel('Improvement proposal 2', { exact: true });
    await question.fill('How would you check whether the 14:00 review took place?');
    const timing = workspace.getByText(/This review time appears in Update 1/);
    await expect(timing).toBeVisible();
    await workspace
      .getByLabel('Reason for your report decision')
      .fill('Check the time of this review.');
    await expect(workspace.getByRole('button', { name: 'Submit edited review' })).toBeDisabled();
    await workspace.getByRole('button', { name: 'Edit action 2', exact: true }).click();
    await expect(question).toBeFocused();
    await question.fill(suggestions.checks.round2);
    await expect(timing).toHaveCount(0);
    expect(snapshot.report.records.some((r) => r.id === earlier)).toBe(true);
    const choices = workspace.locator('[data-finding-id="team-1"] .aar-evidence select').first();
    await expect(choices.locator('option[value="' + rows[0]!.responseId + '"]')).toHaveCount(1);
    await expect(choices.locator('option[value="' + earlier + '"]')).toHaveCount(0);
    const request = workspace
      .locator('[data-finding-id="team-3"]')
      .getByLabel('Exact excerpt')
      .nth(2);
    await request.fill('');
    await expect(workspace).toContainText('the related team field is no longer cited');
    await expect(workspace.getByTitle('Remove related reply')).toBeVisible();
    await request.fill(rows[2]!.team.informationRequests);
    await expect(related).toBeVisible();
    const challenged = workspace.locator(
      '[aria-label="Areas for improvement"] [data-finding-id="team-5"]',
    );
    await expect(challenged).toBeVisible();
    // This question is linked to both the proposed bypass and the open point.
    await expect(challenged.getByTitle('Move to strengths')).toHaveCount(0);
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
    await expect(selected).toContainText('Edited and saved / Final responses');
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
    await page.setViewportSize({ width: 375, height: 812 });
    await questions.locator('summary').click();
    await expect(questions.locator('h4')).toHaveCount(5);
    await fits(page);
    const reviewed = await worksheet();
    expect(reviewed).toContain('Facilitator decision: edit');
    expect(reviewed).toContain('Strength / team-2');
    expect(reviewed).toContain(link);
    expect(reviewed).toContain('Related: Update 3');
    expect(reviewed).toContain('Improvement / team-5');
    expect(reviewed).not.toContain('Strength / team-5');
    expect(reviewed).toContain('A conditional hold is a proposal in this example.');
    expect(reviewed).toContain('Final replies cited in the selected report: 5 of 5');
    await workspace.screenshot({ path: info.outputPath('worksheet-mobile.png') });
    await page.evaluate(() => {
      window.print = () => {};
    });
    await workspace.getByRole('button', { name: 'Print reviewed report' }).click();
    const printed = page.locator('body > .aar-print');
    await expect(printed).toContainText(link);
    const source = printed.locator('footer tr', { hasText: rows[2]!.responseId });
    await expect(source).toHaveCount(1);
    const marker = (await source.locator('th').textContent())!;
    expect(marker).toMatch(/^\[S\d+\]$/);
    const relatedAction = printed.locator('.print-action', { hasText: 'Related: Update 3' });
    await expect(relatedAction).toContainText(marker);
    await expect(relatedAction).not.toContainText(rows[2]!.responseId);
    await expect(printed.locator('footer')).not.toContainText(earlier);
    await expect(printed).not.toContainText('Team requests and open points by update');
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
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
    await expect(issues).toContainText('Shared words with the suggested finding:');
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
    await action.fill(
      'Check permission to restore before relying on that permission for normal use.',
    );
    await expect(issues).toContainText('Ask separately who can approve normal use.');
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
    const questions = workspace.locator('.aar-questions');
    await expect(questions.locator('summary')).toContainText('Without a linked proposal');
    await questions.locator('summary').click();
    await questions.getByRole('button', { name: 'Add follow-up for Update 3' }).click();
    const added = workspace.getByLabel('Improvement proposal 3');
    await expect(added).toBeFocused();
    await expect(submit).toBeDisabled();
    const restored = 'Check whether a reply was received before setting the next review.';
    await added.fill(restored);
    await expect(questions.getByRole('button', { name: /for Update 3/ })).toHaveCount(0);
    await fits(page);
    await questions.screenshot({ path: info.outputPath('unlinked-notes-mobile.png') });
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
    expect(saved.review?.output?.improvementActions[2]?.proposal).toBe(restored);
    expect(saved.proposal?.improvementActions).toHaveLength(2);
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
    await expect(copy.locator('h2')).toHaveText([
      'Management brief',
      'Exercise overview',
      'Method and limits',
      'Decision context',
      'Findings by objective',
      'Improvement plan',
      'Facilitator review',
    ]);
    const references = copy.getByRole('table', { name: 'Source references' });
    const ids = await references.locator('code').allTextContents();
    const markers = await references.locator('tbody th').allTextContents();
    const body = (await copy.locator(':scope > :not(footer)').allTextContents()).join('\n');
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(earlier);
    const findings = saved.review!.output!.objectives.flatMap((o) => [
      ...o.strengths,
      ...o.areasForImprovement,
    ]);
    for (const source of findings.flatMap((f) => f.evidence))
      expect(ids).toContain(source.recordId);
    expect(markers).toEqual(ids.map((_, i) => '[S' + (i + 1) + ']'));
    expect(new Set(body.match(/\[S\d+\]/g))).toEqual(new Set(markers));
    const versions = copy.getByRole('table', { name: 'Saved versions' });
    const values = [
      runId,
      snapshot.report.packageId,
      snapshot.report.packageRevisionId,
      snapshot.report.packageHash,
      snapshot.report.id,
      snapshot.hash,
      saved.id,
      String(saved.revision),
      service.get(actor, runId, job.id).hash,
    ];
    await expect(versions.locator('code')).toHaveText(values);
    for (const id of [...ids, runId, snapshot.report.packageId, saved.id])
      expect(body).not.toContain(id);
    expect(body).not.toContain('SHA-256');
    await expect(copy).toContainText(
      'Latest team reply included in the report: Update 5 (context only)',
    );
    await expect(copy).toContainText('Not cited directly in findings: Update');
    await expect(copy).toContainText('Decision context');
    const contextIds = saved.review!.output!.decisionContext!;
    expect(contextIds.length).toBeGreaterThan(0);
    for (const id of contextIds) {
      const full = snapshot.report.records.find((r) => r.id === id)!;
      const context = copy.locator('section', { hasText: 'Decision context' });
      expect(ids).toContain(id);
      await expect(context).toContainText('Team response ' + markers[ids.indexOf(id)]);
      for (const field of ['actions', 'rationale', 'informationRequests'])
        await expect(context).toContainText(full.fields.find((f) => f.label === field)!.value);
    }
    await expect(copy).toContainText('No reconnection; review at 13:30.');
    await expect(copy).toContainText('Check whether the restore test succeeded.');
    await expect(copy).toContainText(restored);
    await expect(copy).not.toContainText('Record that the restore test succeeded.');
    await expect(copy).not.toContainText('The Director approved reopening.');
    await expect(copy).not.toContainText('Unsaved note');
    await copy.screenshot({ path: info.outputPath('reviewed-aar.png') });
    await page.pdf({ format: 'A4', path: info.outputPath('reviewed-aar.pdf') });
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
      await expect(draft.locator('option:checked')).toContainText('Unreviewed / Full record');
      await expect(draft.locator('option').first()).toContainText('Unreviewed / Manual draft');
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
      if (action === 'ai') {
        const preview = page.getByRole('dialog', { name: 'Review AI request' });
        await expect(preview).toContainText('ChatGPT subscription via Codex');
        await preview.getByRole('button', { name: 'Cancel' }).click();
        await expect(rationale).toHaveValue('Unsaved reviewer rationale.');
        expect(service.list(context.actor, context.runId)).toEqual(before);
        page.once('dialog', (dialog) => void dialog.accept());
        await replace();
        await approveAi(page, /Evidence \(untrusted\)|CLOSING TEAM REPLY INDEX/);
      }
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
        await expect(draft.locator('option:checked')).toContainText('Accepted / Full record');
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
    await workspace.getByRole('button', { name: 'Add strength', exact: true }).first().click();
    await workspace.getByRole('button', { name: 'Use full field' }).click();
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
    await approveAi(page, /CLOSING TEAM REPLY INDEX/);
    await expect(workspace).toContainText('Status: Waiting to start');
    const job = service.claim()!;
    expect(job.snapshot).toEqual(snapshot);
    const output = fakeAar(snapshot);
    const earlier = output.objectives[0]!.areasForImprovement[0]!;
    earlier.category = 'facilitator-observation';
    const observation = earlier.evidence[0]!;
    observation.field = 'observations';
    observation.quote = snapshot.report.records
      .find((r) => r.id === observation.recordId)!
      .fields.find((f) => f.label === observation.field)!.value;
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
    await expect(draft).toContainText('Final team replies cited: 3 of 5');
    const uncited = snapshot.report.records.filter(
      (r) =>
        r.kind === 'response' &&
        !output.objectives.some((o) =>
          o.strengths.some((s) => s.evidence.some((e) => e.recordId === r.id)),
        ),
    );
    const extra = draft.locator('.aar-context');
    await expect(extra).toContainText('Decision context (2)');
    await extra.locator('summary').click();
    await expect(extra.getByRole('blockquote')).toHaveCount(2);
    for (const response of uncited) {
      for (const field of ['actions', 'rationale', 'informationRequests'])
        await expect(extra).toContainText(response.fields.find((f) => f.label === field)!.value);
      await expect(extra).toContainText('Open at Update ' + response.position + ':');
      await expect(extra.locator('[href="#record-' + response.id + '"]')).toHaveCount(1);
    }
    for (const response of uncited)
      await expect(
        draft
          .locator('.aar-scope')
          .getByRole('link', { name: 'Update ' + response.position + ': Record ' + response.id }),
      ).toHaveAttribute('href', '#record-' + response.id);
    const summary = draft.getByRole('region', { name: 'Executive summary' });
    const latestResponse = uncited.at(-1)!;
    expect(latestResponse.position).toBe(5);
    const citedGap = output.objectives.at(-1)!.areasForImprovement[0]!.evidence[0]!;
    await expect(summary).toContainText(
      latestResponse.fields.find((f) => f.label === 'actions')!.value,
    );
    await expect(summary).toContainText('Update 5 · Team response (context only)');
    await expect(summary).toContainText(citedGap.quote);
    await expect(summary).not.toContainText(observation.quote);
    await expect(summary).toContainText('Open at Update 5:');
    await expect(summary.locator('.record-citation').first()).toHaveAttribute(
      'href',
      '#record-' + latestResponse.id,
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
    const firstReply = extra.getByRole('checkbox').first();
    await expect(firstReply).toBeChecked();
    await firstReply.uncheck();
    await expect(extra).toContainText('Decision context (1)');
    await firstReply.check();
    await expect(extra).toContainText('Decision context (2)');
    await firstReply.uncheck();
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
    await expect(save).toBeEnabled();
    const evidence = draft.locator('.aar-actions [data-label="Evidence"]');
    const linked = evidence.locator('[href="#record-' + observation.recordId + '"]');
    const change = evidence.getByLabel('Change evidence for action 1');
    await expect(linked).toBeVisible();
    await expect(evidence.getByRole('checkbox')).toHaveCount(0);
    await change.click();
    const findings = evidence.getByRole('checkbox');
    await expect(findings).toHaveCount(3);
    await expect(findings.first()).toBeChecked();
    await expect(findings.first()).toHaveAccessibleName(/^F2 \/ Update 1/);
    await expect(linked).toHaveText('F2 / Update 1: Facilitator review');
    await expect(evidence).toContainText(observation.quote);
    await findings.first().uncheck();
    await expect(linked).toHaveCount(0);
    await expect(evidence).toContainText('Choose a supporting finding or remove this action.');
    await expect(save).toBeDisabled();
    await findings.last().check();
    await expect(evidence.locator('[href="#record-' + citedGap.recordId + '"]')).toBeVisible();
    const desktop = page.viewportSize()!;
    await page.setViewportSize({ width: 375, height: 812 });
    await fits(page);
    await evidence.screenshot({ path: testInfo.outputPath('action-evidence-mobile.png') });
    await findings.first().check();
    await findings.last().uncheck();
    await change.click();
    await expect(linked).toBeVisible();
    await expect(findings).toHaveCount(0);
    await page.setViewportSize(desktop);
    await save.click();
    await expect(draft).toContainText('Facilitator review: Edited and saved');
    const record = service.get(context.actor, context.runId, job.id).record;
    expect(record.proposal?.decisionContext).toEqual(uncited.map((r) => r.id));
    expect(record.review?.output?.decisionContext).toEqual([uncited[1]!.id]);
    await expect(extra).toContainText('Decision context (1)');
    await extra.locator('summary').click();
    await expect(extra.getByRole('blockquote')).toHaveCount(1);
    const actions = draft.getByRole('region', { name: 'Proposed improvement actions' });
    await expect(actions).toContainText('Imran');
    await expect(actions).toContainText('2026-11-30');
    await expect(actions).toContainText('Assigned');
    await expect(actions).toContainText('0 of 1 unassigned');
    await expect(actions).toContainText('F2 / Update 1: Facilitator review');
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      await extra.scrollIntoViewIfNeeded();
      await expect(extra.getByRole('blockquote')).toBeVisible();
      await fits(page);
      await extra.screenshot({ path: testInfo.outputPath('decision-context-' + width + '.png') });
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

test('a short draft without open points distinguishes team questions from findings', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { actor, runId } = prepareInterpretationRun(store, { unresolvedGaps: '' });
    const service = new AarService(store, true);
    new RecordReportService(store).capture(actor, runId, randomUUID());
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    const workspace = page.getByRole('region', { name: 'After-action review workspace' });
    const warning = workspace.getByText(/This draft will not suggest follow-up questions/);
    await expect(warning).toBeVisible();
    await workspace.getByRole('radio', { name: 'Full exercise record' }).check();
    await expect(warning).toHaveCount(0);
    await expect(workspace.getByText(/including earlier replies, facilitator notes/)).toBeVisible();
    await workspace.getByRole('radio', { name: 'Final responses' }).check();
    await workspace.getByRole('button', { name: 'Draft report with AI' }).click();
    await approveAi(page, /Evidence \(untrusted\)/);
    await expect(workspace).toContainText('Status: Waiting to start');
    const job = service.claim()!;
    const output = responseSuggestions();
    output.decisions.round2 = 'proposal';
    for (const round of Object.keys(output.checks) as (keyof typeof output.checks)[])
      output.checks[round] = '';
    expect(
      service.complete({ id: job.id, failed: false, output, inputTokens: 10, outputTokens: 20 })
        .saved,
    ).toBe(true);
    await workspace.getByRole('button', { name: 'Refresh reports' }).click();
    await expect(workspace.getByText(/before ruling out follow-up/)).toBeVisible();
    await workspace.getByText('Team requests and open points by update').click();
    await expect(workspace.locator('.aar-questions .aar-quote')).toHaveCount(5);
    await expect(workspace.getByText('No improvement proposal selected.')).toBeVisible();
    await fits(page);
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
    await approveAi(page, /Evidence \(untrusted\)|CLOSING TEAM REPLY INDEX/);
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
    const submit = workspace.getByRole('button', {
      name: 'Submit facilitator review',
      exact: true,
    });
    await expect(submit).toBeDisabled();
    await expect(workspace).toContainText('at least one cited finding');
    await workspace.getByRole('button', { name: 'Add strength', exact: true }).first().click();
    await expect(submit).toBeDisabled();
    await expect(workspace).toContainText('Final team replies cited: 0 of 5');
    const finding = workspace.locator('.aar-finding');
    const record = finding.getByRole('combobox', { name: 'Record', exact: true });
    await expect(record.locator('option')).toHaveText([
      'Update 1 / Team response / ' + context.response.id,
    ]);
    await expect(finding.getByLabel(/^Field/).locator('option')).toHaveText([
      'What the team decided',
      'Reason',
      'What the team needed to know',
    ]);
    await finding.getByLabel('Exact excerpt').fill('Invented wording.');
    await expect(finding).toContainText('The excerpt does not match');
    await expect(submit).toBeDisabled();
    await workspace.getByRole('button', { name: 'Use full field' }).click();
    await expect(workspace.getByLabel('Exact excerpt')).toHaveValue(context.response.actions);
    await expect(workspace).toContainText('Final team replies cited: 1 of 5');
    await finding.getByLabel('Finding category').selectOption('facilitator-observation');
    await expect(submit).toBeDisabled();
    await expect(record).toHaveValue('');
    await finding.getByLabel('Finding category').selectOption('team-decision');
    await expect(finding.getByLabel('Exact excerpt')).toHaveValue(context.response.actions);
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
