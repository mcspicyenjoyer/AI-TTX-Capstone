import { test, expect, access, approveAi, fits } from './exercise-fixture.js';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import type { PackageDraftView } from '../../src/contracts/generation.js';
import { GenerationService } from '../../src/server/generation-service.js';
import { Store } from '../../src/server/storage.js';
import { generationTarget } from '../generation-fixture.js';
import { prepareInterpretationRun } from '../interpretation-fixture.js';
import { newOrganisation, signIn } from './guided-journey.js';

test.use({ trace: 'off', screenshot: 'off' });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function example(page: Page): Promise<PackageDraftView> {
  await page.goto('/?guided=1');
  await page.getByLabel('Access code', { exact: true }).fill(access('facilitator'));
  await button(page, 'Sign in').click();
  await button(page, 'Try the ClassHub example').click();
  await page.getByRole('checkbox', { name: /I reviewed/ }).check();
  const opening = page.waitForResponse((response) =>
    response.url().endsWith('/api/packages/example'),
  );
  await button(page, 'Confirm and use this version').click();
  const result = await opening;
  expect(result.status()).toBe(200);
  const draft: PackageDraftView = await result.json();
  await expect(
    page.getByRole('heading', { name: 'Review the exercise', exact: true }),
  ).toBeVisible();
  return draft;
}

test('guided review uses the saved role questions, requires separate decisions and opens exactly the locked exercise', async ({
  page,
}, info) => {
  const actions: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') actions.push(new URL(request.url()).pathname);
  });
  const original = await example(page);
  const draftPath = '/api/packages/' + original.draft.id;
  const preview = original.preview!;
  const update = preview.injects[0]!;
  expect(original.draft.reviews).toEqual(Array(5).fill('pending'));
  expect(original.draft.followUpReviews).toEqual(Array(6).fill('pending'));
  await expect(page.getByText(/Business impact and sources/)).toBeVisible();
  await expect(page.getByText(/Review 5 main updates and 6 possible follow-ups/)).toBeVisible();
  await button(page, 'Edit briefing').click();
  const people = page.getByLabel('Business leadership people', { exact: true });
  await expect(people).toBeVisible();
  await page.getByLabel('Part of the briefing').selectOption('evidence');
  await expect(people).toBeHidden();
  await expect(page.getByLabel('Shared references', { exact: true })).toBeVisible();
  await button(page, 'Back to scenario').click();
  await button(page, 'Review updates').click();
  const row = page.getByRole('region', { name: 'Current entry' });
  const select = row.getByLabel('Review entry');
  const accepted = (n: number) =>
    expect(row.getByRole('status')).toHaveText(n + ' of 11 entries accepted');
  const accept = button(page, 'Accept and next');
  const lock = button(page, 'Approve and lock package');
  await accepted(0);
  await expect(lock).toBeHidden();
  await expect(select).toHaveValue(update.id);
  await expect(select.locator('option')).toHaveCount(11);
  await expect(row.locator('dd')).toHaveCount(3);
  for (const role of update.roleBodies!) {
    const name = preview.roles.find((item) => item.id === role.roleId)!.name;
    const start = original.promptStarts!.find(
      (part) => part.injectId === update.id && part.roleId === role.roleId,
    )!.start;
    const prompt = role.body.slice(start).replace(/^Discussion:\n/, '');
    await expect(
      row
        .locator('dl > div')
        .filter({ has: page.getByText(name, { exact: true }) })
        .locator('dd'),
    ).toHaveText(prompt);
  }
  await expect(accept).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath('guided-entry-default.png') });
  await row.getByText(/What to listen for/).click();
  await expect(row.getByRole('heading', { name: 'What to assess' })).toBeVisible();
  await fits(page);
  await page.screenshot({ path: info.outputPath('guided-entry.png') });

  // The server accepted this entry, but the browser never received the reply.
  await page.route(
    '**' + draftPath + '/review',
    async (route) => {
      expect((await route.fetch()).ok()).toBe(true);
      await route.abort();
    },
    { times: 1 },
  );
  await accept.click();
  await expect(button(page, 'Retry the same request')).toBeVisible();
  await expect(accept).toBeDisabled();
  await button(page, 'Retry the same request').click();
  await accepted(1);
  await expect(select).toHaveValue('position-2');
  const saved = await page.request.get(draftPath);
  expect((await saved.json()).draft.revision).toBe(original.draft.revision + 1);

  await button(page, 'Reject').click();
  await expect(row.getByText(/Rejected\. Edit this entry/)).toBeVisible();
  await expect(accept).toBeDisabled();
  await button(page, 'Edit').click();
  const text = page.getByLabel('Story message 1 text', { exact: true });
  const message = 'The caller wrote:\n\nDiscussion:\nWhich desks are still working?';
  await text.fill(message);
  const area = page.getByLabel('Part of the entry');
  await area.selectOption('evidence');
  await expect(text).toBeHidden();
  await expect(page.getByLabel('Questions for Business leadership', { exact: true })).toBeVisible();
  await area.selectOption('assessment');
  await expect(page.getByRole('listbox', { name: /^Actions to look for/ })).toBeVisible();
  await area.selectOption('messages');
  await expect(text).toHaveValue(message);
  await button(page, 'Save edit').click();
  await expect(row.locator('.entry-message')).toContainText('Which desks are still working?');
  await expect(row.locator('.entry-questions')).not.toContainText('Which desks are still working?');
  await accept.click();
  await accepted(2);
  await expect(select).toHaveValue('position-2-a');
  await expect(row.getByText(/For information only/)).toBeVisible();
  await button(page, 'Edit').click();
  await page.getByLabel('Follow-up A story message 1 headline').fill('The reception desk');
  await button(page, 'Save follow-up edit').click();
  await expect(row.locator('.entry-message')).toContainText('The reception desk');
  await accept.click();
  await accepted(3);
  await expect(select).toHaveValue('position-2-b');
  await accept.click();
  await accepted(4);
  await expect(select).toHaveValue('position-3');

  // Revising the parent puts both of its accepted alternatives back in the queue.
  await select.selectOption('position-2');
  await button(page, 'Edit').click();
  await text.fill('Two desks are affected. Where should the next parent wait?');
  await button(page, 'Save edit').click();
  await accepted(1);
  await expect(select.locator('option[value="position-2-a"]')).toContainText('Pending');
  await expect(select.locator('option[value="position-2-b"]')).toContainText('Pending');
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({ path: info.outputPath('guided-entry-mobile.png') });
  for (let i = 1; i < 11; i++) {
    await accepted(i);
    await expect(lock).toBeHidden();
    await accept.click();
  }
  await expect(lock).toBeEnabled();
  await expect(
    page.getByText(/11 of 11 entries accepted\. The team receives 8 updates/),
  ).toBeVisible();
  await fits(page);
  expect(actions).not.toContain(draftPath + '/freeze');
  page.once('dialog', (dialog) => dialog.accept());
  const locked = page.waitForResponse((r) => r.url().endsWith(draftPath + '/freeze'));
  await lock.click();
  const view: PackageDraftView = await (await locked).json();
  expect(view.draft.status).toBe('frozen');
  expect(view.draft.runId).toBeTruthy();
  const review = page.waitForResponse((r) =>
    r.url().endsWith('/api/tracks/technical/runs/' + view.draft.runId + '/review'),
  );
  await button(page, 'Brief the team').click();
  expect((await review).ok()).toBe(true);
  await expect(button(page, 'Confirm briefing and start')).toBeDisabled();
  expect(actions.some((path) => path.startsWith('/api/tracks/'))).toBe(false);
});

test('a different profile selection never replaces a draft during guided review', async ({
  page,
  baseURL,
}) => {
  await example(page);
  await button(page, 'Review updates').click();
  const current = await (await page.request.get('/api/packages')).json();
  const result = await page.request.post('/api/packages/selection', {
    headers: { origin: baseURL! },
    data: {
      commandId: randomUUID(),
      expectedSelectionRevision: current.selectionRevision,
      target: null,
    },
  });
  expect(result.status()).toBe(200);
  await button(page, 'Refresh packages').click();
  await expect(page.getByRole('alert')).toContainText('selected profile has changed');
  await expect(button(page, 'Accept and next')).toBeHidden();
  await expect(button(page, 'Back to setup')).toBeVisible();
});

test.describe('guided draft recovery', () => {
  test.use({ subscriptionEnabled: true });

  test('a failed attempt needs fresh permission or a separate offline draft', async ({
    page,
    exerciseServer,
  }, info) => {
    test.setTimeout(65000);
    const store = new Store(join(exerciseServer, 'ttx.sqlite'));
    try {
      const service = new GenerationService(store, null, true);
      const send = async (action: string) => {
        await button(page, action).click();
        const queued = page.waitForResponse(
          (r) => r.url().endsWith('/api/packages') && r.request().method() === 'POST',
        );
        await approveAi(page, /Atlas Hall Bookings/);
        const response = await queued;
        expect(response.ok()).toBe(true);
        await expect(page.getByRole('heading', { name: 'Preparing the exercise' })).toBeVisible();
        const job = service.claim()!;
        expect(job.id).toBe((await response.json()).draft.id);
        return response.request().postDataJSON();
      };
      await page.goto('/?guided=1');
      await signIn(page, access('facilitator'));
      await newOrganisation(page, async (step) => {
        if (step !== 'draft-method') return;
        const initial = await send('Review AI request');
        const first = store.generation.list()[0]!;
        service.complete({
          id: first.id,
          failed: false,
          output: { invalid: 'private diagnostic' },
          inputTokens: 1,
          outputTokens: 1,
        });
        const failure = page.getByRole('heading', { name: 'The draft was not ready for review' });
        await expect(failure).toBeVisible({ timeout: 10000 });
        await expect(page.locator('main')).toContainText(
          'The AI draft did not follow the required format.',
        );
        await expect(page.locator('main')).not.toContainText('private diagnostic');
        await expect(page.locator('main')).toContainText(
          'No update from this attempt went to participants',
        );
        await fits(page);
        await page.screenshot({ path: info.outputPath('draft-recovery.png') });
        await button(page, 'Review request again').click();
        const dialog = page.getByRole('dialog', { name: 'Review AI request' });
        await expect(dialog.getByRole('button', { name: 'Send to ChatGPT' })).toBeEnabled();
        await dialog.getByRole('button', { name: 'Cancel' }).click();
        expect(store.generation.list()).toHaveLength(1);
        expect(service.claim()).toBeNull();

        const retry = await send('Review request again');
        expect(retry.commandId).not.toBe(initial.commandId);
        expect(retry).toEqual({ ...initial, commandId: retry.commandId });
        const second = store.generation.list()[1]!;
        service.complete({
          id: second.id,
          failed: true,
          output: null,
          inputTokens: -1,
          outputTokens: -1,
        });
        await expect(page.locator('main')).toContainText('AI helper did not return a draft', {
          timeout: 10000,
        });
        await page.setViewportSize({ width: 360, height: 760 });
        await fits(page);
        await page.screenshot({ path: info.outputPath('draft-recovery-mobile.png') });
        await button(page, 'Prepare without AI').click();
        await expect(button(page, 'Prepare offline draft')).toBeDisabled();
        expect(store.generation.list().map((d) => d.status)).toEqual(['failed', 'failed']);
      });
      expect(store.generation.list().map((d) => d.status)).toEqual(['failed', 'failed', 'review']);
      await button(page, 'Back to start').click();
      await expect(page.getByText('0 of 11 entries accepted', { exact: false })).toBeVisible();
      await expect(page.getByText(/Draft not ready/)).toHaveCount(2);
      await page.getByText('Earlier attempts (2)').click();
      await expect(page.getByText(/Draft not ready/).first()).toBeVisible();
      await fits(page);
    } finally {
      store.close();
    }
  });
});

test.describe('guided history', () => {
  test.use({ generationEnabled: true, subscriptionEnabled: true });

  test('completed discussions lead over earlier attempts without guessing an old failure', async ({
    page,
    exerciseServer,
  }, info) => {
    const store = new Store(join(exerciseServer, 'ttx.sqlite'));
    try {
      const actor = store.loginIdentity('facilitator')!.actor;
      const service = new GenerationService(store, generationTarget, true);
      const older = service.generate(actor, { ...generationTarget, commandId: randomUUID() }).draft;
      store.transaction(() =>
        store.generation.save(
          {
            ...older,
            revision: older.revision + 1,
            status: 'failed',
            error:
              'Generation failed or its proposal did not satisfy the profile/content rules. No automatic retry.',
          },
          'test-earlier-attempt',
        ),
      );
      prepareInterpretationRun(store, true);
      const { runId } = prepareInterpretationRun(store, true);
      const finished = store.outcomes.completion(runId)!.recordedAt;
      await page.goto('/?guided=1');
      await signIn(page, access('facilitator'));
      const reports = page.getByRole('button', { name: /^Review .*Teralqen/ });
      await expect(reports).toHaveCount(2);
      const report = reports.first();
      await expect(report).toContainText('Most recently completed');
      await expect(reports.last()).toContainText('Discussion complete');
      await expect(report).toContainText(new Date(finished).toLocaleString('en-SG'));
      await expect(page.getByRole('heading', { name: 'Continue an exercise' })).toHaveCount(0);
      await expect(page.getByText(/Draft not ready/)).toBeHidden();
      await expect(page.locator('.guide-start button').first()).toHaveAccessibleName(
        /^Review .*Teralqen/,
      );
      await page.screenshot({ path: info.outputPath('completed-first.png') });
      await report.click();
      await expect(page).toHaveURL(new RegExp('exercise=' + runId));
      await button(page, 'Back to start').click();
      await page.getByText('Earlier attempts (1)').click();
      await page.getByRole('button', { name: /Teralqen.*Draft not ready.*See options/ }).click();
      await expect(page.locator('main')).toContainText(
        'The app could not confirm why this attempt failed.',
      );
      await expect(page.locator('main')).not.toContainText('profile/content rules');
      await expect(button(page, 'Review request again')).toBeEnabled();
      await expect(button(page, 'Prepare without AI')).toHaveCount(0);
      expect(service.claim()).toBeNull();

      service.generate(actor, { ...generationTarget, commandId: randomUUID() });
      await button(page, 'Back to start').click();
      await expect(
        page.getByRole('button', { name: /Waiting to start.*Check status/ }),
      ).toBeVisible();
      await expect(report).toBeVisible();
      await page.getByText('Earlier attempts (1)').click();
      await page.getByRole('button', { name: /See options/ }).click();
      await expect(button(page, 'Review request again')).toBeDisabled();
    } finally {
      store.close();
    }
  });
});
