import { test, expect, login, fits } from './exercise-fixture.js';
import type { Page } from '@playwright/test';
import { diagram, docxBase64, pdfFixture } from '../intake-fixtures.js';
import type { IntakeView } from '../../src/contracts/intake.js';

async function createDraft(page: Page, aim = 'Agree when to reopen bookings.') {
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  await page.getByLabel(/What do you want the team to achieve/).fill(aim);
  await page
    .getByLabel('Organisation name', { exact: true })
    .fill('Synthetic intake demonstration');
  await page
    .getByLabel('This is an exercise organisation, not a real company profile.', { exact: true })
    .check();
  await page.getByRole('button', { name: 'Create draft', exact: true }).click();
  await expect(page.getByText('Revision 1', { exact: true })).toBeVisible();
}
async function upload(page: Page, kind: string, name: string, buffer: Buffer) {
  await page.getByRole('tab', { name: 'Document', exact: true }).click();
  await page.getByLabel('Source title', { exact: true }).fill(name);
  await page.getByLabel('Document type', { exact: true }).selectOption(kind);
  await page
    .getByLabel('Source file', { exact: true })
    .setInputFiles({ name, buffer, mimeType: 'application/octet-stream' });
  await page
    .getByLabel(
      'This source contains exercise material only, not real company or personal information.',
      { exact: true },
    )
    .check();
  const imported = page.waitForResponse(
    (response) => response.url().endsWith('/sources') && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Import source', exact: true }).click();
  const response = await imported;
  expect(response.status()).toBe(200);
  await expect(page.getByRole('button', { name: 'Import source', exact: true })).toBeEnabled();
  return response.json() as Promise<IntakeView>;
}

async function answerForBookings(page: Page) {
  await page.getByRole('tab', { name: 'Guided answers' }).click();
  await expect(page.getByLabel(/Which internal role/)).toHaveCount(0);
  await page.getByLabel(/Which business service/).fill('Bookings');
  await page.getByLabel(/Which shared file system/).fill('Booking files');
  await page.getByLabel(/Which internal role/).fill('IT and security');
  await page.getByLabel(/Which role represents/).fill('Front desk');
  await page.getByLabel(/Which other role/).fill('Duty manager');
}

test('goal-first practice with no files or AI asks only for missing answers and keeps confirmation separate', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createDraft(page);
  await expect(page.getByText('Agree when to reopen bookings.', { exact: false })).toBeVisible();
  await expect(page.getByText(/both optional/)).toBeVisible();
  await answerForBookings(page);
  await page.getByLabel(/Which business service/).fill('Reservations');
  await expect(page.getByText('Reservations relies on Booking files.')).toBeVisible();
  await expect(page.getByLabel(/Which other role/)).toHaveValue('Duty manager');
  await page.getByLabel(/Which business service/).fill('Bookings');
  await expect(page.getByText('IT and security directly supports Booking files.')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Document', exact: true })).toBeDisabled();
  await fits(page);
  await page.screenshot({ path: info.outputPath('intake-answers-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  const checked = page.getByLabel(/I checked these statements/);
  await checked.check();
  await page.getByLabel(/Which other role/).fill('Duty director');
  await expect(checked).not.toBeChecked();
  await checked.check();
  await fits(page);
  await page.screenshot({ path: info.outputPath('intake-answers-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Accept answers' }).click();
  await expect(page.getByText('Revision 2', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Profile review' })).toBeVisible();
  await expect(page.getByLabel(/^Answer for /)).toHaveCount(0);
  await expect(page.locator('.intake-source-pane pre')).toHaveText(
    'Bookings relies on Booking files.',
  );
  await expect(page.getByRole('button', { name: 'Confirm profile' })).toBeDisabled();
  await page.getByLabel(/The reviewer has checked the sources/).check();
  await page.getByRole('button', { name: 'Confirm profile' }).click();
  await expect(page.getByText('Confirmed profile', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export confirmed profile' })).toBeVisible();
});

test('a recovery aim asks only about its gaps and keeps withheld detail out of confirmation', async ({
  page,
}, info) => {
  await createDraft(
    page,
    'Decide recovery priority and timing, including which services are out of scope.',
  );
  await answerForBookings(page);
  await page.getByLabel(/I checked these statements/).check();
  await page.getByRole('button', { name: 'Accept answers' }).click();
  await expect(page.getByLabel(/^Answer for /)).toHaveCount(3);
  const checked = page.getByLabel(/The reviewer has checked the sources/);
  await expect(checked).toBeDisabled();
  const priority = page.getByLabel('Which work needs to resume first?', { exact: true });
  await priority.fill('Bookings before routine enquiries.');
  const timing = page.getByLabel('What recovery target or business deadline matters?', {
    exact: true,
  });
  await timing.fill('Discard this draft answer.');
  await page.getByLabel('Answer for Scope exclusions').selectOption('not-assessed');
  await expect(page.getByText('Omitting a planning detail', { exact: false })).toBeVisible();
  await checked.check();
  await page.getByLabel('Answer for Recovery time').selectOption('private');
  await expect(timing).toHaveCount(0);
  await expect(checked).not.toBeChecked();
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({ path: info.outputPath('aim-notes-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await fits(page);
  await page.screenshot({ path: info.outputPath('aim-notes-desktop.png'), fullPage: true });
  await checked.check();
  const confirmation = page.waitForRequest(
    (request) => request.url().endsWith('/confirm') && request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Confirm profile' }).click();
  const payload = (await confirmation).postDataJSON();
  expect(JSON.stringify(payload)).not.toContain('Discard this draft answer');
  expect(payload.exerciseNotes).toContainEqual({ topic: 'timing', status: 'private' });
  const notes = page.getByRole('list', { name: 'Exercise planning notes' });
  await expect(notes).toContainText('Bookings before routine enquiries.');
  await expect(notes).toContainText('Recovery time: Keep private');
  await expect(notes).toContainText('Scope exclusions: Detail omitted');
});

test('an IRP can stand alone and a reviewed service is not requested again', async ({ page }) => {
  await createDraft(page);
  await upload(page, 'irp', 'Response.pdf', pdfFixture('Bookings must continue during an outage.'));
  await page.getByRole('tab', { name: 'People and resources (0)' }).click();
  await page.getByRole('button', { name: 'Add a person or resource' }).click();
  await page.getByLabel('Item name 1').fill('Bookings');
  await page.getByLabel('Item type 1').selectOption('service');
  await page.getByLabel('Item review decision 1').selectOption('accepted');
  await page.getByRole('tab', { name: 'Statements (0)' }).click();
  await page.getByRole('button', { name: 'Add a statement' }).click();
  await page.locator('.intake-claim summary').click();
  await page.getByLabel('Statement evidence status 1').selectOption('fact');
  await page.getByLabel('Statement value 1').fill('Bookings must continue during an outage.');
  await page
    .getByLabel('Statement explanation 1')
    .fill('The plan states a continuity requirement.');
  await page.getByLabel('Statement review decision 1').selectOption('accepted');
  await page
    .getByLabel('Reason for these changes')
    .fill('Checked the named service against the IRP.');
  await page.getByRole('button', { name: 'Save review' }).click();
  await expect(page.getByText('Revision 3', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Sources (1)', exact: true }).click();
  await page.getByRole('tab', { name: 'Guided answers' }).click();
  await expect(page.getByLabel(/Which business service/)).toHaveCount(0);
  await expect(page.getByLabel(/Which shared file system does Bookings/)).toBeVisible();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  await expect(page.getByText(/Which network diagram/)).toHaveCount(0);
  await page.getByLabel(/The reviewer has checked the sources/).check();
  await page.getByRole('button', { name: 'Confirm profile' }).click();
  await expect(page.getByText('Confirmed profile', { exact: true })).toBeVisible();
});

test('the standard two PDFs import as distinct documents without inferred links', async ({
  page,
}) => {
  await createDraft(page);
  const network = await upload(page, 'network', 'Network.pdf', pdfFixture('Records server'));
  expect(network.draft.claims).toEqual([]);
  await expect(page.getByLabel('Source title', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Source file', { exact: true })).toHaveValue('');
  await expect(page.getByLabel(/^This source contains exercise material only/)).not.toBeChecked();
  const both = await upload(
    page,
    'irp',
    'Response.pdf',
    pdfFixture('The duty manager approves reopening.'),
  );
  expect(both.draft.sources.map((s) => [s.kind, s.format])).toEqual([
    ['network', 'pdf'],
    ['irp', 'pdf'],
  ]);
  await expect(
    page.locator('.intake-source-row').filter({ hasText: 'Response.pdf' }),
  ).toContainText('Incident response plan');
  await expect(page.getByLabel('Evidence source', { exact: true })).toHaveValue(
    both.draft.sources[1]!.id,
  );
  await expect(page.locator('.intake-source-pane pre')).toContainText(
    'The duty manager approves reopening.',
  );
});

test('network and DOCX evidence become a reviewed typed snapshot, export and survive reload on desktop and mobile', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await createDraft(page);
  await page.getByRole('tab', { name: 'Document', exact: true }).click();
  await expect(page.getByLabel('Source type', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Document type', { exact: true }).locator('option')).toHaveText([
    'Network diagram',
    'Incident response plan',
    'Business continuity plan',
    'Business impact analysis',
    'Disaster recovery plan',
    'Answers about the organisation',
  ]);
  await page.getByRole('tab', { name: 'Written account', exact: true }).click();
  await expect(page.getByLabel('Document type', { exact: true })).toHaveValue('setup');
  await expect(page.getByLabel('Document type', { exact: true })).toBeDisabled();
  await page.getByRole('tab', { name: 'Document', exact: true }).click();
  const imported = await upload(page, 'network', 'Network.drawio', Buffer.from(diagram));
  expect(imported.draft.entities).toHaveLength(2);
  expect(imported.draft.claims[0]!.status).toBe('proposal');
  await expect(page.getByRole('button', { name: 'Suggest items with AI' })).toBeDisabled();
  await upload(page, 'bcp', 'BCP.docx', Buffer.from(docxBase64, 'base64'));
  await expect(
    page.locator('.intake-source-row').filter({ hasText: 'Network.drawio' }),
  ).toContainText('Document type: Network diagram');
  await expect(page.locator('.intake-source-row').filter({ hasText: 'BCP.docx' })).toContainText(
    'Document type: Business continuity plan',
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({
    path: info.outputPath('intake-document-types-mobile.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('tab', { name: 'People and resources (2)', exact: true }).click();
  for (let n = 1; n <= 2; n++) {
    await page.getByLabel(`Item type ${n}`, { exact: true }).selectOption('system');
    await page.getByLabel(`Item review decision ${n}`, { exact: true }).selectOption('accepted');
  }
  await page.getByLabel('Evidence source', { exact: true }).selectOption({ label: 'BCP.docx' });
  await expect(page.locator('.intake-source-pane pre')).toContainText(
    'Proposed engineering RTO: 4 hours.',
  );
  await page.getByRole('button', { name: 'Add a person or resource', exact: true }).click();
  await page.getByLabel('Item name 3', { exact: true }).fill('Engineering service');
  await page.getByLabel('Item type 3', { exact: true }).selectOption('service');
  await page.getByLabel('Item review decision 3', { exact: true }).selectOption('accepted');
  await fits(page);
  await page.screenshot({ path: info.outputPath('intake-entities-desktop.png'), fullPage: true });
  await page.getByRole('tab', { name: 'Statements (1)', exact: true }).click();
  await page.locator('.intake-claim summary').first().click();
  await page.getByLabel('Statement review decision 1', { exact: true }).selectOption('accepted');
  await page.getByRole('button', { name: 'Add a statement', exact: true }).click();
  await page.locator('.intake-claim summary').nth(1).click();
  await page
    .getByLabel('Statement subject 2', { exact: true })
    .selectOption({ label: 'Engineering service' });
  await page.getByLabel('Statement topic 2', { exact: true }).selectOption('rto-hours');
  await page.getByLabel('Statement evidence status 2', { exact: true }).selectOption('proposal');
  await expect(page.getByLabel('Statement value 2', { exact: true })).toHaveValue('');
  await page.getByLabel('Statement topic 2', { exact: true }).selectOption('restore-tested');
  await page.getByLabel('Statement evidence status 2', { exact: true }).selectOption('fact');
  await expect(page.getByLabel('Statement value 2', { exact: true })).toHaveValue('');
  await page.getByLabel('Statement value 2', { exact: true }).selectOption('false');
  await expect(page.getByLabel('Statement value 2', { exact: true })).toHaveValue('false');
  await page.getByLabel('Statement topic 2', { exact: true }).selectOption('rto-hours');
  await page.getByLabel('Statement evidence status 2', { exact: true }).selectOption('proposal');
  await page.getByLabel('Statement value 2', { exact: true }).fill('4');
  await page
    .getByLabel('Statement explanation 2', { exact: true })
    .fill('Proposed target from BCP; recovery capability remains unverified.');
  await page.getByLabel('Statement review decision 2', { exact: true }).selectOption('accepted');
  await page
    .getByLabel('Reason for these changes', { exact: true })
    .fill('Compared sources; retained the connector and RTO as proposals.');
  await page.getByRole('button', { name: 'Save review', exact: true }).click();
  await expect(page.getByText('Unsaved review', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  await page
    .getByLabel(
      'The reviewer has checked the sources, assumptions and open questions. Estimates remain unconfirmed.',
      {
        exact: true,
      },
    )
    .check();
  await page.getByRole('button', { name: 'Confirm profile', exact: true }).click();
  await expect(page.getByText('Confirmed profile', { exact: true })).toBeVisible();
  const draft = (await (
    await page.request.get(`/api/intakes/${imported.draft.id}`)
  ).json()) as IntakeView;
  expect(draft.draft.confirmedProfile).not.toBeNull();
  const ref = draft.draft.confirmedProfile!;
  const snapshot = await (
    await page.request.get(`/api/profiles/${ref.profileId}/revisions/${ref.revisionId}`)
  ).json();
  expect(snapshot.profile.environment.claims[1]).toMatchObject({
    predicate: 'rto-hours',
    value: 4,
    status: 'proposal',
  });
  expect(snapshot.confirmation.contentHash).toBe(snapshot.contentHash);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export confirmed profile' }).click();
  expect((await download).suggestedFilename()).toBe(`${imported.draft.id}.json`);
  // The new profile is reviewable immediately, independently of the generation target.
  await page.getByRole('button', { name: 'Organisation profile', exact: true }).click();
  const organisation = page.getByLabel('Organisation to review', { exact: true });
  await expect(organisation).toHaveValue('example-sme-01');
  await page.getByLabel('Search profile').fill('unrelated');
  await page.getByRole('checkbox').check();
  await organisation.selectOption(ref.profileId);
  await expect(page.getByRole('heading', { name: 'Synthetic intake demonstration' })).toBeVisible();
  await expect(page.getByLabel('Search profile')).toHaveValue('');
  await expect(page.getByText('Profile confirmed', { exact: true })).toBeVisible();
  await organisation.selectOption('example-sme-01');
  await expect(page.getByRole('button', { name: 'Confirm profile' })).toBeDisabled();
  await page.reload();
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  await page.getByLabel('Source review draft', { exact: true }).selectOption(imported.draft.id);
  await expect(page.getByText('Confirmed profile', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  await fits(page);
  await page.screenshot({ path: info.outputPath('intake-review-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({ path: info.outputPath('intake-review-mobile.png'), fullPage: true });
  await page.getByRole('tab', { name: 'People and resources (3)', exact: true }).click();
  await expect(page.getByLabel('Item name 1', { exact: true })).toBeDisabled();
  await fits(page);
  await page.screenshot({ path: info.outputPath('intake-entities-mobile.png'), fullPage: true });
});

test('a committed-but-lost create response is retried exactly once without duplicate drafts or unsafe navigation', async ({
  page,
}) => {
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  const bodies: string[] = [];
  await page.route('**/api/intakes', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }
    bodies.push(route.request().postData()!);
    if (bodies.length === 1) {
      const committed = await route.fetch();
      expect(committed.status()).toBe(200);
      await route.abort('failed');
    } else await route.continue();
  });
  await page.getByLabel('Organisation name', { exact: true }).fill('Lost response test');
  await page
    .getByLabel(/What do you want the team to achieve/)
    .fill('Check the response decision.');
  await page
    .getByLabel('This is an exercise organisation, not a real company profile.', { exact: true })
    .check();
  await page.getByRole('button', { name: 'Create draft', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry same request' })).toBeVisible();
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Organisation sources', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retry same request' }).click();
  await expect(page.getByText('Revision 1', { exact: true })).toBeVisible();
  expect(bodies).toHaveLength(2);
  expect(bodies[0]).toBe(bodies[1]);
  expect(await (await page.request.get('/api/intakes')).json()).toHaveLength(1);
});

test('unsaved edits need explicit discard and participants cannot see or fetch preparation evidence', async ({
  page,
  browser,
  baseURL,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createDraft(page);
  await fits(page);
  await page.screenshot({ path: info.outputPath('intake-source-mobile.png'), fullPage: true });
  const imported = await upload(page, 'network', 'Network.drawio', Buffer.from(diagram));
  await page.getByRole('tab', { name: 'People and resources (2)' }).click();
  await page.getByLabel('Item name 1', { exact: true }).fill('Unsaved name');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await expect(page.getByLabel('Item name 1', { exact: true })).toHaveValue('Unsaved name');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Organisation sources', exact: true }),
  ).toHaveCount(0);
  const context = await browser.newContext({ baseURL });
  const participant = await context.newPage();
  try {
    await login(participant, 'participant');
    await expect(
      participant.getByRole('button', { name: 'Organisation sources', exact: true }),
    ).toHaveCount(0);
    const response = await participant.request.get(`/api/intakes/${imported.draft.id}`);
    expect(response.status()).toBe(403);
    expect(await response.text()).not.toContain('File server');
  } finally {
    await context.close();
  }
});
