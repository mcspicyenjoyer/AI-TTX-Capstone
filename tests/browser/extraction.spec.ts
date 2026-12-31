import { access, approveAi, test, expect, login, fits } from './exercise-fixture.js';
import { Store } from '../../src/server/storage.js';
import { ExtractionJobs } from '../../src/server/extraction-jobs.js';
import { IntakeService } from '../../src/server/intake-service.js';
import { extractionPacket, extractionPrompt } from '../../src/server/extraction-prompt.js';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { diagram } from '../intake-fixtures.js';
import type { Page } from '@playwright/test';

test.use({ subscriptionEnabled: true });
async function draft(page: Page) {
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  await page.getByLabel('Organisation name', { exact: true }).fill('Subscription fixture');
  await page.getByLabel(/What do you want the team to achieve/).selectOption('other');
  await page.getByLabel('Your exercise aim').fill('Check a service dependency.');
  await page
    .getByLabel('This is an exercise organisation, not a real company profile.', { exact: true })
    .check();
  await page.getByRole('button', { name: 'Create draft', exact: true }).click();
  await page.getByRole('tab', { name: 'Other documents', exact: true }).click();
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
test('the extraction preview cannot authorise another source revision or expose facilitator data to players', async ({
  page,
  browser,
  exerciseServer,
  baseURL,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  const jobs = new ExtractionJobs(store);
  const player = await browser.newPage({ baseURL });
  try {
    await draft(page);
    const id = await page.getByLabel('Source review draft', { exact: true }).inputValue();
    const root = '/api/intakes/' + id;
    const target = root + '/extract';
    const view = await (await page.request.get(root)).json();
    const command = {
      commandId: randomUUID(),
      expectedRevision: view.draft.revision,
      expectedHash: view.contentHash,
    };
    const headers = { origin: baseURL! };
    await login(player, 'participant');
    const denied = await player.request.post(target + '/preview', { headers, data: command });
    expect(denied.status()).toBe(403);
    expect(await denied.text()).not.toContain('Synthetic diagram');
    const author = store.loginIdentity('facilitator')!.actor;
    const service = new IntakeService(store);
    const preview = await page.request.post(target + '/preview', { headers, data: command });
    expect(preview.status()).toBe(200);
    const approval = await preview.json();
    expect(approval.prompt).toBe(extractionPrompt(service.get(author, id).draft.sources));
    expect(jobs.claim()).toBeNull();
    const missing = await page.request.post(target, { headers, data: command });
    expect(missing.status()).toBe(409);
    const changed = await service.upload(author, id, {
      ...command,
      commandId: randomUUID(),
      kind: 'setup',
      synthetic: true,
      format: 'guided',
      title: 'Second source',
      version: 'one',
      content: 'Later note not yet reviewed.',
    });
    expect(jobs.claim()).toBeNull();
    for (const input of [
      command,
      { ...command, expectedRevision: changed.draft.revision, expectedHash: changed.contentHash },
    ]) {
      const response = await page.request.post(target, {
        headers: { ...headers, 'x-ttx-ai-review': approval.hash },
        data: input,
      });
      expect(response.status()).toBe(409);
    }
    expect(store.extractions.count(id)).toBe(0);
    expect(jobs.claim()).toBeNull();
  } finally {
    store.close();
    await player.close();
  }
});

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
    await page.getByRole('button', { name: 'Suggest items with AI' }).click();
    await approveAi(page, /SOURCE PACKET/);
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

test('guided intake shows the active request even when the helper cannot take another one', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const intake = new IntakeService(store);
    const actor = store.loginIdentity('facilitator')!.actor;
    const draft = intake.create(actor, {
      commandId: randomUUID(),
      organisationName: 'Atlas Hall',
      exerciseAim: 'Check booking records.',
      synthetic: true,
    });
    const id = draft.draft.id;
    await intake.upload(actor, id, {
      commandId: randomUUID(),
      expectedRevision: draft.draft.revision,
      expectedHash: draft.contentHash,
      title: 'Response plan',
      kind: 'irp',
      version: '1',
      format: 'text',
      synthetic: true,
      content: Buffer.from('The duty manager reviews changes to booking records.').toString(
        'base64',
      ),
    });
    const jobs = new ExtractionJobs(store);
    jobs.claim();
    await page.goto('/?guided=1');
    await page.getByLabel('Access code', { exact: true }).fill(access('facilitator'));
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('button', { name: /^Atlas Hall/ }).click();
    const next = page.getByRole('region', { name: 'Next step after importing the plan' });
    const suggest = page.getByRole('button', { name: 'Suggest items with AI' });
    await expect(next).toBeVisible();
    await suggest.click();
    await approveAi(page, /SOURCE PACKET/);
    await expect(page.getByText('AI suggestions: Waiting to start', { exact: true })).toBeVisible();
    await expect(next).toHaveCount(0);
    // A long request can outlast the helper's availability signal for new work.
    await page.route('**/api/intakes/' + id, async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        json: { ...(await response.json()), extractionAvailable: false },
      });
    });
    const job = jobs.claim()!;
    await expect(page.getByText('AI suggestions: In progress', { exact: true })).toBeInViewport();
    await expect(page.getByText(/Wait for the suggestions before editing/)).toBeVisible();
    await expect(page.locator('body')).not.toContainText(
      /AI is offline|not ready for a new request/,
    );
    await expect(suggest).toBeDisabled();
    await expect(suggest).toHaveAttribute('title', 'Wait for this request to finish');
    await expect(next).toHaveCount(0);
    await fits(page);
    await page.screenshot({ path: info.outputPath('guided-extraction.png') });
    jobs.complete({ id: job.id, failed: true, output: null, inputTokens: 0, outputTokens: 0 });
    await expect(page.getByText('AI suggestions: Could not finish', { exact: true })).toBeVisible();
    await expect(next).toBeVisible();
    await expect(page.getByText(/You can review the sources yourself/)).toBeVisible();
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
    await page.getByRole('button', { name: 'Suggest items with AI' }).click();
    await approveAi(page, /SOURCE PACKET/);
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

test('plan changes show edited wording and let reviewers restore or explain exclusions', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const service = new IntakeService(store);
    const actor = store.loginIdentity('facilitator')!.actor;
    const created = service.create(actor, {
      commandId: 'create',
      organisationName: 'Plan review fixture',
      exerciseAim: 'Check the booking process.',
      synthetic: true,
    });
    const { id, organisationName } = created.draft;
    const anchor = 'The Bookings service records appointment requests.';
    const revised = 'Records appointment requests.';
    const conditional = 'If the primary backup is unavailable, check the reserve copy.';
    const duty = 'The supervisor approves a return to normal use.';
    const source = await service.upload(actor, id, {
      commandId: 'upload',
      expectedRevision: 1,
      expectedHash: created.contentHash,
      title: 'Response plan',
      kind: 'irp',
      version: '1',
      format: 'text',
      content: Buffer.from([anchor, conditional, duty].join('\n')).toString('base64'),
      synthetic: true,
    });
    const sourceId = source.draft.sources[0]!.id;
    const evidence = (excerpt: string, line: number) => [
      { sourceId, locator: 'line ' + line, excerpt },
    ];
    const proposed = service.addProposal(
      actor,
      id,
      { commandId: 'extract', expectedRevision: 2, expectedHash: source.contentHash },
      {
        entities: [
          {
            id: 'service',
            kind: 'service',
            name: 'Bookings',
            evidence: evidence(anchor, 1),
            review: 'pending',
          },
          {
            id: 'lead',
            kind: 'role',
            name: 'Supervisor',
            evidence: evidence(duty, 3),
            review: 'pending',
          },
        ],
        claims: [anchor, conditional, duty].map((value, index) => ({
          id: 'fact-' + (index + 1),
          subjectId: value === duty ? 'lead' : 'service',
          predicate: value === duty ? 'authority' : 'description',
          objectId: null,
          value,
          status: 'fact',
          explanation: 'Stated in the response plan.',
          review: 'pending',
          evidence: evidence(value, index + 1),
        })),
      },
    );
    service.review(actor, id, {
      commandId: 'review',
      expectedRevision: 3,
      expectedHash: proposed.contentHash,
      organisationName,
      entities: [
        { ...proposed.draft.entities[0]!, review: 'accepted' },
        { ...proposed.draft.entities[1]!, name: 'Duty supervisor', review: 'accepted' },
      ],
      claims: [
        {
          ...proposed.draft.claims[0]!,
          value: revised,
          evidence: evidence('records appointment requests.', 1),
          review: 'accepted',
        },
        { ...proposed.draft.claims[1]!, value: 'Check the reserve copy.', review: 'rejected' },
        { ...proposed.draft.claims[2]!, review: 'accepted' },
      ],
      rationale: 'Keep the booking process only.',
    });

    const review = page.getByRole('tab', { name: 'Review', exact: true });
    const openReview = async () => {
      await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
      await page.getByLabel('Source review draft', { exact: true }).selectOption(id);
      await review.click();
    };
    await login(page, 'facilitator');
    await openReview();
    await expect(page.getByRole('tab', { name: /Source checks/ })).toHaveCount(0);
    const changes = page.getByRole('region', { name: 'Changes to plan statements' });
    await expect(changes.getByRole('status')).toContainText('Reasons selected: 0 of 3');
    await expect(changes.locator('dd').first()).toHaveCSS('text-align', 'left');
    await expect(changes.getByText('Bookings: ' + anchor)).toBeVisible();
    await expect(changes.getByText('Bookings: ' + revised)).toBeVisible();
    const renamed = changes.locator('section').filter({ hasText: duty });
    await expect(renamed.getByText(/What Supervisor can approve/)).toBeVisible();
    await expect(renamed.getByText(/What Duty supervisor can approve/)).toBeVisible();
    await expect(renamed.getByText(/The name linked to this duty changed/)).toBeVisible();
    const edited = changes.locator('section').filter({ hasText: anchor });
    await edited.getByText('Source passages', { exact: true }).click();
    await expect(edited.getByText('Suggested only')).toBeVisible();
    await expect(edited.getByText('Added', { exact: true })).toBeVisible();
    await expect(changes.getByText('Bookings: ' + conditional)).toBeVisible();
    const excluded = changes.locator('section').filter({ hasText: conditional });
    await excluded.getByText('Source passages', { exact: true }).click();
    await changes.getByRole('button', { name: 'Response plan / line 2' }).click();
    await expect(page.locator('.intake-source-pane pre')).toHaveText(conditional);
    await expect(page.getByText(/The document appears as plain text/)).toBeVisible();
    const checked = page.getByLabel(/The reviewer has checked the sources/);
    await expect(checked).toBeDisabled();
    await fits(page);
    await page.screenshot({ path: info.outputPath('plan-changes-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await fits(page);
    await page.screenshot({ path: info.outputPath('plan-changes-mobile.png'), fullPage: true });

    await excluded.getByRole('button', { name: 'Restore for review' }).click();
    const decision = page.getByLabel('Statement review decision 2', { exact: true });
    await expect(decision).toHaveValue('pending');
    await expect(page.getByLabel('Statement value 2', { exact: true })).toHaveValue(conditional);
    await decision.selectOption('rejected');
    await page.getByLabel('Reason for these changes').fill('Exclude backup procedures.');
    await page.getByRole('button', { name: 'Save review' }).click();
    await expect(page.getByText('Revision 5', { exact: true })).toBeVisible();
    await review.click();
    await expect(checked).toBeDisabled();
    await changes
      .getByRole('combobox', { name: 'Reason for statement 2' })
      .selectOption('outside-scope');
    await expect(checked).toBeDisabled();
    await changes
      .getByRole('combobox', { name: 'Reason for statement 1' })
      .selectOption('corrected');
    await expect(checked).toBeDisabled();
    await expect(changes.getByRole('status')).toContainText('Reasons selected: 2 of 3');
    await renamed
      .getByRole('combobox', { name: 'Reason for statement 3' })
      .selectOption('corrected');
    await expect(checked).toBeEnabled();
    await checked.check();
    await page.getByRole('button', { name: 'Confirm profile' }).click();
    await expect(page.getByText('Confirmed profile', { exact: true })).toBeVisible();
    await page.reload();
    await openReview();
    await expect(changes.getByText('Corrected the statement')).toHaveCount(2);
    await expect(changes.getByText('Outside this exercise')).toBeVisible();
    const history = page.getByText('Exclude backup procedures.');
    await expect(history).toBeHidden();
    await page.getByText('Source review history', { exact: true }).click();
    await expect(history).toBeVisible();
    const ref = service.get(actor, id).draft.confirmedProfile!;
    const { profile } = store.profile(ref.profileId, ref.revisionId)!;
    expect(profile.environment?.claims).toMatchObject([
      { id: 'fact-1', value: revised },
      { id: 'fact-3', subjectId: 'lead', value: duty },
    ]);
  } finally {
    store.close();
  }
});
