import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { InterpretationService } from '../../src/server/interpretation-service.js';
import { prepareInterpretationRun, fakeInterpretation } from '../interpretation-fixture.js';
import { generationProfile } from '../generation-fixture.js';
import { plainEvidenceText } from '../../src/server/generation-content.js';

test.use({ subscriptionEnabled: false, generationEnabled: true });
test('facilitator captures immutable cited reports after review; participant cannot read them', async ({
  page,
  browser,
  exerciseServer,
  baseURL,
}, testInfo) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true),
      interpreter = new InterpretationService(store);
    const release = store.exercises.releases(context.runId)[0]!;
    release.deliveries![0]!.body +=
      '\n' + plainEvidenceText({ claimId: 'reference' }, generationProfile);
    const fixtureDb = new DatabaseSync(join(exerciseServer, 'ttx.sqlite'));
    try {
      fixtureDb
        .prepare('UPDATE inject_releases SET payload=? WHERE id=?')
        .run(JSON.stringify(release), release.id);
    } finally {
      fixtureDb.close();
    }
    const draft = interpreter.request(context.actor, context.runId, {
      commandId: randomUUID(),
      releaseId: context.release.id,
      responseId: context.response.id,
      mode: 'manual',
    });
    const before = context.outcomes.review(context.actor, 'technical', context.runId);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await page
      .getByRole('region', { name: 'Update 1', exact: true })
      .locator('summary')
      .first()
      .click();
    const assessment = page
      .getByRole('region', { name: 'Assessment of the team response', exact: true })
      .first();
    await assessment
      .getByLabel('Reason for the assessment decision', { exact: true })
      .fill('Unsaved review draft.');
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    await expect(
      page.getByText('No exercise record has been saved yet.', { exact: true }),
    ).toBeVisible();
    await page
      .getByRole('button', { name: 'Save a copy of the exercise record', exact: true })
      .click();
    // Nothing was captured when the tab opened, so it starts on the debrief (ADR-045).
    await expect(page.getByRole('tab', { name: 'Debrief', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.getByRole('tab', { name: 'Records', exact: true }).click();
    const report = page.getByRole('article', { name: 'Exercise record', exact: true });
    await expect(report).toBeVisible();
    await expect(report.getByText(/No clarification answers were recorded/)).toBeVisible();
    await expect(report.locator('[data-record-id="' + draft.record.id + '"]')).toHaveCount(0);
    const firstId = await page.getByLabel('Saved exercise record', { exact: true }).inputValue();
    await page.getByRole('tab', { name: 'Exercise', exact: true }).click();
    await expect(
      assessment.getByLabel('Reason for the assessment decision', { exact: true }),
    ).toHaveValue('Unsaved review draft.');
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    interpreter.review(context.actor, context.runId, draft.record.id, {
      commandId: randomUUID(),
      expectedRevision: draft.record.revision,
      expectedHash: draft.hash,
      decision: 'override',
      notes: '<script>window.reportInjected=true</script> Independent review.',
      output: fakeInterpretation(draft.record.input),
    });
    await page
      .getByRole('button', { name: 'Save a copy of the exercise record', exact: true })
      .click();
    const reviewed = report.locator('[data-record-id="' + draft.record.id + '"]');
    await expect(reviewed).toBeVisible();
    await expect(
      reviewed.getByRole('heading', { name: /Reviewed response analysis/ }),
    ).toBeVisible();
    // A record is one line until opened; its identifiers sit behind their own toggle.
    await expect(reviewed).toHaveJSProperty('open', false);
    await expect(reviewed.getByText(/<script>window.reportInjected/)).toBeHidden();
    await reviewed.locator(':scope > summary').click();
    await expect(reviewed.getByText(/<script>window.reportInjected/)).toBeVisible();
    const identifiers = reviewed.locator('.record-identifiers');
    await expect(identifiers.getByText(context.response.id, { exact: false })).toBeHidden();
    await identifiers.locator(':scope > summary').click();
    await expect(identifiers.getByText(context.response.id, { exact: false })).toBeVisible();
    // The compact citation still carries the full record ID and its link.
    const own = reviewed.locator(':scope > summary .record-citation');
    await expect(own).toHaveAttribute('href', '#record-' + draft.record.id);
    await expect(own).toHaveAttribute('title', draft.record.id);
    await report.getByRole('button', { name: 'Collapse all', exact: true }).click();
    await expect(reviewed).toHaveJSProperty('open', false);
    await report.getByRole('button', { name: 'Expand all', exact: true }).click();
    await expect(reviewed).toHaveJSProperty('open', true);
    expect(await page.evaluate(() => 'reportInjected' in window)).toBe(false);
    expect(
      await report
        .locator('p, dt, h2, h3, h4')
        .evaluateAll((lines) => lines.every((line) => line.querySelector('.record-citation'))),
    ).toBe(true);
    const secondId = await page.getByLabel('Saved exercise record', { exact: true }).inputValue();
    expect(secondId).not.toBe(firstId);
    await page.getByLabel('Saved exercise record', { exact: true }).selectOption(firstId);
    await expect(report.locator('[data-record-id="' + draft.record.id + '"]')).toHaveCount(0);
    await page.getByLabel('Saved exercise record', { exact: true }).selectOption(secondId);
    await expect(reviewed).toBeVisible();
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      await reviewed.scrollIntoViewIfNeeded();
      await fits(page);
      await page.screenshot({ path: testInfo.outputPath('record-report-' + width + '.png') });
    }
    await page.getByRole('tab', { name: 'Timeline', exact: true }).click();
    const timeline = page.getByRole('region', { name: 'Record timeline', exact: true });
    await expect(
      timeline.getByRole('heading', { name: /Reviewed response analysis/ }),
    ).toBeVisible();
    const events = timeline.getByRole('region', { name: 'Exercise event records', exact: true });
    const analysis = timeline.getByRole('region', {
      name: 'Facilitator-reviewed analysis',
      exact: true,
    });
    await expect(events.locator('.report-clock')).toHaveCount(20);
    await expect(events.getByRole('heading', { name: /Reviewed response analysis/ })).toHaveCount(
      0,
    );
    await expect(analysis.locator('.report-clock')).toHaveCount(0);
    await expect(analysis.locator('.report-analysis')).toContainText(
      'Facilitator-reviewed analysis. This is a review of the discussion, not an action taken during the exercise.',
    );
    const snapshot = store.recordReports.get(secondId)!.report;
    for (const record of snapshot.records.filter((r) =>
      ['release', 'response', 'disposition', 'closure'].includes(r.kind),
    )) {
      const panel = events.locator('[data-record-id="' + record.id + '"]');
      const expectedTime = ['09:00:00', '09:30:00', '10:00:00', '10:30:00', '11:00:00'][
        record.position! - 1
      ];
      await expect(panel.locator('.report-clock')).toContainText(
        `+${(record.position! - 1) * 30} elapsed minutes / 2026-09-28 ${expectedTime} (UTC+08:00)`,
      );
      await expect(panel.locator('p.muted')).toContainText('Recorded ');
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      await events
        .locator('[data-record-id="' + context.response.id + '"]')
        .scrollIntoViewIfNeeded();
      await fits(page);
      await page.screenshot({ path: testInfo.outputPath('timeline-clock-' + width + '.png') });
    }
    const sourceIds = await timeline
      .locator('[data-record-id]')
      .evaluateAll((items) => items.map((item) => item.getAttribute('data-record-id')));
    expect(sourceIds).toEqual(store.recordReports.get(secondId)!.report.timeline);
    await page.reload();
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    await expect(page.getByLabel('Saved exercise record', { exact: true })).toHaveValue(secondId);
    expect(context.outcomes.review(context.actor, 'technical', context.runId)).toEqual(before);
    expect(store.interpretations.list().filter((r) => r.startedAt)).toHaveLength(0);
    const other = await browser.newContext({ baseURL });
    try {
      const participant = await other.newPage();
      await login(participant, 'player-it');
      await expect(
        participant.getByRole('heading', { name: 'Your exercise', exact: true }),
      ).toBeVisible();
      await expect(
        participant.getByRole('tab', { name: 'Exercise record', exact: true }),
      ).toHaveCount(0);
      const base = '/api/tracks/technical/runs/' + context.runId + '/record-reports';
      expect((await participant.request.get(base + '/' + secondId)).status()).toBe(403);
    } finally {
      await other.close();
    }
  } finally {
    store.close();
  }
});

test('facilitator records a debrief that only a later snapshot includes', async ({
  page,
  exerciseServer,
}, testInfo) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    await page
      .getByRole('button', { name: 'Save a copy of the exercise record', exact: true })
      .click();
    const section = (name: string) => page.getByRole('tab', { name, exact: true }).click();
    await section('Records');
    const report = page.getByRole('article', { name: 'Exercise record', exact: true });
    await expect(report).toBeVisible();
    await section('Debrief');
    const debrief = page.getByRole('region', { name: 'Debrief', exact: true });
    const record = debrief.getByRole('button', { name: 'Record debrief', exact: true });
    const feedback = debrief.getByLabel('Participant feedback (your summary)', { exact: true });
    const design = 'No simulated supplier reply carried restore-test evidence.';
    await expect(record).toBeDisabled();
    await feedback.fill('Players wanted supplier restore evidence before deciding.');
    await expect(record).toBeDisabled();
    await debrief.getByLabel('Internal IT', { exact: true }).check();
    await debrief.getByLabel('What the exercise could not test', { exact: true }).fill(design);
    await record.click();
    await expect(debrief.locator('.report-record')).toHaveCount(1);
    await expect(debrief.locator('.report-record')).toContainText('Participants: Internal IT');
    await expect(feedback).toHaveValue('');
    // The captured snapshot is fixed; the debrief appears only in a new capture.
    await expect(report.getByText(design)).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Save a copy of the exercise record', exact: true })
      .click();
    await section('Records');
    const recorded = report.getByRole('region', { name: 'Post-exercise debrief', exact: true });
    await expect(recorded).toContainText(design);
    await report.getByRole('tab', { name: 'Timeline', exact: true }).click();
    await expect(
      report.getByRole('region', { name: 'Exercise event records', exact: true }),
    ).not.toContainText(design);
    await expect(recorded).toContainText(design);
    await section('Debrief');
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 960 });
      await debrief.scrollIntoViewIfNeeded();
      await fits(page);
      await page.screenshot({ path: testInfo.outputPath('debrief-' + width + '.png') });
    }
    expect(store.debriefs.list(context.runId)).toHaveLength(1);
    expect(store.recordReports.list(context.runId, context.actor.id)).toHaveLength(2);
  } finally {
    store.close();
  }
});

test('lost snapshot response retries the exact capture without creating a duplicate', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true);
    await login(page, 'facilitator');
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await page.getByRole('tab', { name: 'Exercise record', exact: true }).click();
    await expect(
      page.getByText('No exercise record has been saved yet.', { exact: true }),
    ).toBeVisible();
    let first = true;
    const commands: string[] = [];
    await page.route('**/record-reports', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      commands.push(route.request().postDataJSON().commandId);
      if (first) {
        first = false;
        await route.fetch();
        await route.abort();
      } else await route.continue();
    });
    await page
      .getByRole('button', { name: 'Save a copy of the exercise record', exact: true })
      .click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Save a copy of the exercise record', exact: true }),
    ).toBeDisabled();
    await page.getByRole('button', { name: 'Try saving the same copy again', exact: true }).click();
    await page.getByRole('tab', { name: 'Records', exact: true }).click();
    await expect(page.getByRole('article', { name: 'Exercise record', exact: true })).toBeVisible();
    expect(commands).toHaveLength(2);
    expect(commands[0]).toBe(commands[1]);
    expect(store.recordReports.list(context.runId, context.actor.id)).toHaveLength(1);
  } finally {
    store.close();
  }
});

test('a hidden record report still loading does not block leaving the exercise view', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const context = prepareInterpretationRun(store, true);
    // Hold the hidden Exercise record view's snapshot read open while the facilitator leaves.
    let finish!: () => void;
    const held = new Promise<void>((resolve) => (finish = resolve));
    await page.route('**/record-reports', async (route) => {
      if (route.request().method() === 'GET') await held;
      await route.continue();
    });
    await login(page, 'facilitator');
    const reading = page.waitForRequest(
      (request) => request.method() === 'GET' && request.url().endsWith('/record-reports'),
    );
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + context.runId);
    await reading;
    await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Prepare the exercise', exact: true }),
    ).toHaveClass(/selected/);
    await expect(
      page.getByText('Resolve the pending request before leaving this view.'),
    ).toHaveCount(0);
    finish();
  } finally {
    store.close();
  }
});
