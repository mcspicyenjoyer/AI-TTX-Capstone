import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { Store } from '../../src/server/storage.js';
import { withFollowUps } from '../generation-fixture.js';
import { startInterpretationRun, prepareInterpretationRun } from '../interpretation-fixture.js';
import { access, expect, fits, test } from './exercise-fixture.js';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function openExercise(page: Page, id: string) {
  await page.goto('/?guided=1&exercise=' + id);
  await page.getByLabel('Access code', { exact: true }).fill(access('facilitator'));
  await button(page, 'Sign in').click();
}

test.use({ generationEnabled: true });

test('guided discussion keeps approval, sending, human review and follow-up separate', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { runId, outcomes, state } = startInterpretationRun(store, withFollowUps());
    await openExercise(page, runId);
    await expect(page.getByRole('heading', { name: 'Lead the discussion' })).toBeVisible();
    const approve = button(page, 'Approve update');
    const send = button(page, 'Send to selected inboxes');
    await expect(send).toHaveCount(0);
    await approve.click();
    await expect(send).toBeEnabled();
    expect(store.exercises.releases(runId)).toHaveLength(0);
    await send.click();
    await expect(button(page, 'Record no response')).toBeEnabled();
    const release = store.exercises.releases(runId)[0]!;
    const respond = (actions: string, previousResponseId: string | null) =>
      outcomes.respond(store.actor('player-it')!, 'technical', runId, {
        ...state(),
        releaseId: release.id,
        previousResponseId,
        actions,
        rationale: 'The evidence is not ready.',
        informationRequests: 'Who decides when we can reconnect?',
      });
    const original = respond('Ethan proposes a hold.', null);
    const note = page.getByLabel('What did the team decide, and why can you move on?');
    const close = button(page, 'Record review and close');
    const useLatest = button(page, 'Use latest version');
    await expect(note).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByLabel('What is still unresolved?', { exact: true }),
    ).toHaveAccessibleDescription(
      'List any check or decision still open for the report. Leave blank if none.',
    );
    await expect(useLatest).toHaveCount(0);
    await expect(note).toHaveValue('');
    await note.fill('We discussed the hold.');
    const latest = respond('Ethan proposes a hold and a check at 13:30.', original.id);
    await button(page, 'Refresh team responses').click();
    await expect(useLatest).toBeVisible();
    await expect(note).toHaveValue('We discussed the hold.');
    await expect(close).toBeDisabled();
    await useLatest.click();
    await note.fill('The team agreed on a hold and a time to check again.');
    await page.getByText('Questions from the team', { exact: true }).click();
    await page.getByLabel('Participant question').fill('What information is available?');
    await expect(close).toBeDisabled();
    await button(page, 'Pause exercise').click();
    await button(page, 'Resume exercise').click();
    await expect(page.getByLabel('Participant question')).toHaveValue(
      'What information is available?',
    );
    await expect(note).toHaveValue('The team agreed on a hold and a time to check again.');
    await page.getByText('Supporting statements (0 selected)').click();
    const statements = page.locator('.guided-sources');
    await statements.getByRole('checkbox').first().check();
    await page.getByLabel('Answer from the records').fill('We checked the confirmed profile.');
    await button(page, 'Save answer').click();
    await expect(page.getByText('Based on the confirmed profile.')).toBeVisible();
    await useLatest.click();
    await expect(close).toBeEnabled();
    await fits(page);
    await page.screenshot({ path: info.outputPath('guided-response.png'), fullPage: true });
    await page.route(
      '**/review-and-close',
      async (route) => {
        expect((await route.fetch()).ok()).toBe(true);
        await route.abort();
      },
      { times: 1 },
    );
    await close.click();
    await expect(button(page, 'Retry saving the response or review')).toBeVisible();
    await expect(button(page, 'Choose follow-up')).toHaveCount(0);
    await button(page, 'Retry saving the response or review').click();
    await expect(page.getByRole('heading', { name: /Choose the follow-up/ })).toBeVisible();
    await expect(page.locator('.guided-reply')).toContainText(latest.actions);
    expect(store.outcomes.dispositions(release.id).map((d) => d.responseId)).toEqual([latest.id]);
    await expect(approve).toHaveCount(0);
    const choose = button(page, 'Choose follow-up');
    await expect(choose).toBeDisabled();
    await page.getByRole('radio').first().check();
    await expect(choose).toBeDisabled();
    await page.getByLabel('Why this follow-up?').fill('The team agreed to wait.');
    await choose.click();
    await expect(approve).toBeEnabled();
    await expect(send).toHaveCount(0);
    expect(store.exercises.releases(runId)).toHaveLength(1);
    await page.setViewportSize({ width: 360, height: 760 });
    await fits(page);
    await page.screenshot({ path: info.outputPath('guided-follow-up.png'), fullPage: true });
    await approve.click();
    await send.click();
    const acknowledge = button(page, 'Acknowledge and close');
    await expect(acknowledge).toBeDisabled();
    await page.getByLabel('What did the team note?').fill('The team heard the new information.');
    await acknowledge.click();
    await expect(approve).toBeEnabled();
    await expect(page.getByRole('heading', { name: 'Update 2 of 5' })).toBeVisible();
  } finally {
    store.close();
  }
});

test('missing team replies remain separate from facilitator notes in the guided report', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { runId } = prepareInterpretationRun(store, true, undefined, [1], withFollowUps());
    await openExercise(page, runId);
    await button(page, 'Save record and open report').click();
    await button(page, 'Write report yourself').click();
    const first = page.getByRole('region', { name: 'Evidence for update 1', exact: true });
    await expect(first).toContainText('No team reply was recorded.');
    await expect(first).toContainText('Unanswered; no team response is inferred.');
    await expect(page.getByRole('combobox', { name: /^Finding for update/ })).toHaveCount(5);
    await first.getByRole('combobox').selectOption('areasForImprovement');
    await button(page, 'Review the details').click();
    await expect(page.getByRole('combobox', { name: 'Finding category' })).toHaveValue(
      'facilitator-observation',
    );
    await page
      .getByLabel('Reason for your report decision')
      .fill('The discussion ended without a reply. No action is inferred.');
    await button(page, 'Submit facilitator review').click();
    await expect(button(page, 'Finish')).toBeVisible();
    await expect(page.getByText(/Final team replies cited: 0 of 4/)).toBeVisible();
  } finally {
    store.close();
  }
});

test('guided debrief and manual report retain the selected evidence and leave actions proposed', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { runId, response } = prepareInterpretationRun(
      store,
      true,
      undefined,
      [],
      withFollowUps(),
    );
    await openExercise(page, runId);
    await expect(page.getByRole('heading', { name: 'Debrief', exact: true })).toBeVisible();
    const observation = 'The group wanted a clearer time to check again.';
    await page.getByLabel('What the facilitator observed').fill(observation);
    const capture = button(page, 'Save record and open report');
    await expect(capture).toBeDisabled();
    await button(page, 'Record debrief').click();
    await expect(capture).toBeEnabled();
    await capture.click();
    await button(page, 'Write report yourself').click();
    await page.getByText('Debrief notes', { exact: true }).click();
    await expect(
      page.getByText(observation, { exact: false }).filter({ visible: true }),
    ).toBeVisible();
    const decisions = page.getByRole('combobox', { name: /^Finding for update/ });
    await expect(decisions).toHaveCount(5);
    const submit = button(page, 'Submit facilitator review');
    await expect(submit).toBeDisabled();
    for (let i = 1; i <= 5; i++) {
      const finding = page.getByRole('combobox', { name: 'Finding for update ' + i, exact: true });
      await expect(finding).toHaveValue('');
      await finding.selectOption(i === 3 ? 'areasForImprovement' : 'strengths');
    }
    const improvement = 'Agree on a time for Ethan and Imran to review the hold.';
    await page.getByLabel('Proposed improvement for update 3').fill(improvement);
    await fits(page);
    await page.screenshot({ path: info.outputPath('guided-findings.png'), fullPage: true });
    await page.setViewportSize({ width: 360, height: 760 });
    await fits(page);
    await page.screenshot({ path: info.outputPath('guided-findings-mobile.png'), fullPage: true });
    await expect(submit).toBeDisabled();
    await page
      .getByLabel('Reason for your report decision')
      .fill('Checked against all five replies.');
    await submit.click();
    await expect(button(page, 'Print reviewed report')).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Unassigned owner' })).toBeVisible();
    await fits(page);
    const download = page.waitForEvent('download');
    await button(page, 'Private worksheet').click();
    const worksheet = await readFile(await (await download).path(), 'utf8');
    expect(worksheet).toContain(response.actions);
    expect(worksheet).toContain(observation);
    expect(worksheet).toContain(improvement);
    await button(page, 'Finish').click();
    await expect(page.getByRole('heading', { name: 'How would you like to start?' })).toBeVisible();
    await page.goto('/?guided=1&exercise=' + runId);
    await expect(button(page, 'Print reviewed report')).toBeVisible();
    await expect(button(page, 'Finish')).toBeVisible();
  } finally {
    store.close();
  }
});
