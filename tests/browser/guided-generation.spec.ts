import { test, expect, access, fits } from './exercise-fixture.js';
import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import type { PackageDraftView } from '../../src/contracts/generation.js';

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
