import { test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { ExtractionJobs } from '../../src/server/extraction-jobs.js';
import { IntakeService } from '../../src/server/intake-service.js';
import { extractionPacket } from '../../src/server/extraction-prompt.js';
import { join } from 'node:path';
import { diagram } from '../intake-fixtures.js';
import type { Page } from '@playwright/test';

test.use({ subscriptionEnabled: true });
async function draft(page: Page) {
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  await page.getByLabel('Organisation name', { exact: true }).fill('Subscription fixture');
  await page.getByLabel(/What do you want the team to achieve/).fill('Check a service dependency.');
  await page
    .getByLabel('This is an exercise organisation, not a real company profile.', { exact: true })
    .check();
  await page.getByRole('button', { name: 'Create draft', exact: true }).click();
  await page.getByRole('tab', { name: 'Document', exact: true }).click();
  await page.getByLabel('Document type', { exact: true }).selectOption('network');
  await page.getByLabel('Source title', { exact: true }).fill('Synthetic diagram');
  await page
    .getByLabel('Source file', { exact: true })
    .setInputFiles({ name: 'network.drawio', buffer: Buffer.from(diagram), mimeType: 'text/xml' });
  await page
    .getByLabel(
      'This source contains exercise material only, not real company or personal information.',
      { exact: true },
    )
    .check();
  await page.getByRole('button', { name: 'Import source', exact: true }).click();
  await expect(page.getByText('Revision 2', { exact: true })).toBeVisible();
}
test('queued subscription request survives lost response, completion polling, reload and mobile review', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  const jobs = new ExtractionJobs(store);
  try {
    await draft(page);
    jobs.claim();
    await expect(page.getByRole('button', { name: 'Suggest items with AI' })).toBeEnabled();
    let first = true;
    const bodies: string[] = [];
    await page.route('**/api/intakes/*/extract', async (route) => {
      bodies.push(route.request().postData()!);
      if (!first) {
        await route.continue();
        return;
      }
      first = false;
      const response = await route.fetch();
      expect(response.status()).toBe(200);
      await route.abort('failed');
    });
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Suggest items with AI' }).click();
    await page.getByRole('button', { name: 'Retry same request' }).click();
    await expect(page.getByText('AI suggestions: Waiting to start', { exact: true })).toBeVisible();
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toBe(bodies[1]);
    const job = jobs.claim()!;
    const unit = extractionPacket(job.sources).units[0]!;
    const evidence = [{ ref: unit.ref, quote: unit.text }];
    await expect(page.getByText('AI suggestions: In progress', { exact: true })).toBeVisible();
    expect(
      jobs.complete({
        id: job.id,
        failed: false,
        inputTokens: 100,
        outputTokens: 50,
        output: {
          entities: [{ key: 'system', kind: 'system', name: 'AI proposed system', evidence }],
          claims: [
            {
              key: 'description',
              subject: 'system',
              object: null,
              predicate: 'description',
              value: 'Candidate only',
              status: 'proposal',
              explanation: 'Needs human review.',
              evidence,
            },
          ],
        },
      }),
    ).toEqual({ saved: true });
    await expect(page.getByText('AI suggestions: Finished', { exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'People and resources (3)' })).toBeVisible();
    await fits(page);
    await page.screenshot({ path: info.outputPath('subscription-desktop.png'), fullPage: true });
    await page.reload();
    await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
    await page
      .getByLabel('Source review draft', { exact: true })
      .selectOption({ label: 'Subscription fixture / revision 3' });
    await expect(page.getByText('AI suggestions: Finished', { exact: true })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await fits(page);
    await page.screenshot({ path: info.outputPath('subscription-mobile.png'), fullPage: true });
    await page.getByRole('tab', { name: 'People and resources (3)' }).click();
    await expect(page.getByLabel('Item review decision 3', { exact: true })).toHaveValue('pending');
  } finally {
    store.close();
  }
});

test('provider failure is visible and leaves manual reconciliation available', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  const jobs = new ExtractionJobs(store);
  try {
    await draft(page);
    jobs.claim();
    await expect(page.getByRole('button', { name: 'Suggest items with AI' })).toBeEnabled();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Suggest items with AI' }).click();
    await expect(page.getByText('AI suggestions: Waiting to start', { exact: true })).toBeVisible();
    const job = jobs.claim()!;
    jobs.complete({ id: job.id, failed: true, output: null, inputTokens: 0, outputTokens: 0 });
    await expect(page.getByText('AI suggestions: Could not finish', { exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'People and resources (2)' }).click();
    await page.getByLabel('Item name 1', { exact: true }).fill('Manual correction after outage');
    await expect(page.getByLabel('Item name 1', { exact: true })).toHaveValue(
      'Manual correction after outage',
    );
  } finally {
    store.close();
  }
});

test('source checks narrow the evidence and preserve pending decisions after reload', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const service = new IntakeService(store);
    const actor = store.loginIdentity('facilitator')!.actor;
    const created = service.create(actor, {
      commandId: 'create',
      organisationName: 'Source checks fixture',
      exerciseAim: 'Test minimum service.',
      synthetic: true,
    });
    const { id } = created.draft;
    const fragment = 'Office server IT Executive';
    const row = 'Booking Class lists ' + fragment;
    const contact = 'Example ISP Internet connection problems';
    const fallback =
      'Front desk staff are to use the latest printed class lists and record attendance on paper;';
    const source = await service.upload(actor, id, {
      commandId: 'upload',
      expectedRevision: 1,
      expectedHash: created.contentHash,
      title: 'Response plan',
      kind: 'irp',
      version: '1',
      format: 'text',
      content: Buffer.from(
        [row + '; Records ' + fragment, 'External contact list: ' + contact, fallback].join('\n'),
      ).toString('base64'),
      synthetic: true,
    });
    const sourceId = source.draft.sources[0]!.id;
    const evidence = (excerpt: string, locator = 'line 1') => [{ sourceId, locator, excerpt }];
    const review = 'pending';
    service.addProposal(
      actor,
      id,
      {
        commandId: 'extract',
        expectedRevision: 2,
        expectedHash: source.contentHash,
      },
      {
        entities: [
          { id: 'system', kind: 'system', name: 'Booking', evidence: evidence(row), review },
          { id: 'role', kind: 'role', name: 'IT Executive', evidence: evidence(fragment), review },
          {
            id: 'isp',
            kind: 'third-party',
            name: 'Example ISP',
            evidence: evidence(contact, 'line 2'),
            review,
          },
        ],
        claims: ['role', 'isp'].map((objectId) => ({
          id: 'link-' + objectId,
          subjectId: 'system',
          predicate: 'supported-by',
          objectId,
          value: null,
          status: 'fact',
          explanation: 'Suggested support link.',
          review,
          evidence: objectId === 'role' ? evidence(fragment) : evidence(contact, 'line 2'),
        })),
      },
    );

    const openDraft = async (revision: number) => {
      await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
      await page
        .getByLabel('Source review draft', { exact: true })
        .selectOption({ label: 'Source checks fixture / revision ' + revision });
    };
    await login(page, 'facilitator');
    await openDraft(3);
    await page.getByRole('tab', { name: 'Source checks (3)' }).click();
    await fits(page);
    await page.screenshot({ path: info.outputPath('source-checks-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: 'Response plan / line 2' }).click();
    await expect(page.locator('.intake-source-pane pre')).toContainText(contact);
    await page.getByRole('button', { name: 'Edit statement' }).first().click();
    await expect(page.getByLabel('Quote 1 for statement 1')).toHaveValue(fragment);
    await expect(
      page.getByLabel('Statement review decision 1').locator('option[value=accepted]'),
    ).toBeDisabled();
    await page.getByRole('tab', { name: 'Source checks (3)' }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await fits(page);
    await page.screenshot({ path: info.outputPath('source-checks-mobile.png'), fullPage: true });
    await page.getByRole('button', { name: 'Use full row' }).click();
    await page.getByRole('button', { name: 'Keep as proposal' }).click();
    await expect(page.getByRole('button', { name: 'Add for review' })).toBeDisabled();
    await page.getByLabel('Related item').selectOption('system');
    await page.getByRole('button', { name: 'Add for review' }).click();
    await page
      .getByLabel('Reason for these changes')
      .fill('Checked the register and paper fallback.');
    await page.getByRole('button', { name: 'Save review' }).click();
    await expect(page.getByText('Revision 4', { exact: true })).toBeVisible();
    await page.reload();
    await openDraft(4);
    await expect(page.getByRole('tab', { name: 'Statements (3)' })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Source checks/ })).toHaveCount(0);
    const saved = service.get(actor, id).draft;
    expect(saved.claims).toMatchObject([
      { status: 'fact', review, evidence: evidence(row) },
      { status: 'proposal', review, evidence: evidence(contact, 'line 2') },
      {
        subjectId: 'system',
        status: 'proposal',
        review,
        value: fallback,
        evidence: evidence(fallback, 'line 3'),
      },
    ]);
    expect(saved.entities.every((item) => item.review === 'pending')).toBe(true);
  } finally {
    store.close();
  }
});
