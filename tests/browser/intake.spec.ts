import { test, expect, login, fits } from './exercise-fixture.js';
import type { Page } from '@playwright/test';
import { diagram, docxBase64, pdfFixture } from '../intake-fixtures.js';
import type { IntakeView } from '../../src/contracts/intake.js';
import type { PackageDraftView } from '../../src/contracts/generation.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Store } from '../../src/server/storage.js';
import { ExtractionJobs } from '../../src/server/extraction-jobs.js';

async function createDraft(page: Page, aim = 'Agree when to reopen bookings.') {
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  await page.getByLabel(/What do you want the team to achieve/).selectOption('other');
  await page.getByLabel('Your exercise aim').fill(aim);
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
  await page
    .getByRole('tab', {
      name: kind === 'irp' ? 'Incident response plan' : 'Other documents',
      exact: true,
    })
    .click();
  await page.getByLabel('Source title', { exact: true }).fill(name);
  if (kind !== 'irp') await page.getByLabel('Document type', { exact: true }).selectOption(kind);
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
  const view = (await response.json()) as IntakeView;
  await expect(
    page.getByRole('tab', { name: 'Sources (' + view.draft.sources.length + ')', exact: true }),
  ).toBeVisible();
  return view;
}

async function reviewBookings(page: Page) {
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
}

test('checking the fallback contact preserves the plan wording but requires a new decision', async ({
  page,
}, info) => {
  const contact = 'If the Centre Manager cannot be reached, report to the Director.';
  await createDraft(page, 'Agree who to contact first.');
  const original = await upload(
    page,
    'irp',
    'plan.txt',
    Buffer.from('Bookings must continue during an outage.\n' + contact),
  );
  await reviewBookings(page);
  await page.getByRole('tab', { name: 'Source checks (1)' }).click();
  await page.getByLabel('Related item').selectOption({ label: 'Bookings' });
  await page.getByRole('button', { name: 'Add for review' }).click();
  await page.getByRole('tab', { name: 'Statements (2)' }).click();
  const summary = page.locator('.intake-claim summary').nth(1);
  await summary.click();
  await expect(page.getByLabel('Statement explanation 2')).toHaveAccessibleDescription(
    'Participants may see this in a briefing or update.',
  );
  const status = page.getByLabel('Statement evidence status 2');
  const value = page.getByLabel('Statement value 2');
  const quote = page.getByLabel('Quote 1 for statement 2');
  const decision = page.getByLabel('Statement review decision 2');
  const accept = decision.locator('option[value="accepted"]');
  await expect(status).toHaveValue('proposal');
  await expect(value).toHaveValue(contact);
  await decision.selectOption('accepted');
  await status.selectOption('fact');
  await expect(value).toHaveValue(contact);
  await expect(quote).toHaveValue(contact);
  await expect(decision).toHaveValue('pending');
  const save = page.getByRole('button', { name: 'Save review' });
  await page
    .getByLabel('Reason for these changes')
    .fill('Checked the fallback contact in the plan.');
  await expect(save).toBeEnabled();
  await fits(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await value.fill(' ');
  await expect(accept).toBeDisabled();
  await expect(summary).toContainText('Details for Bookings.');
  await summary.click();
  await expect(save).toBeDisabled();
  const edit = page.getByRole('button', { name: 'Edit statement 2' });
  await edit.scrollIntoViewIfNeeded();
  await fits(page);
  await page.screenshot({ path: info.outputPath('statement-correction.png') });
  await edit.click();
  await expect(value).toBeVisible();
  const detail = 'The plan names the Director if the Centre Manager cannot be reached.';
  await value.fill(detail);
  await quote.fill('');
  await expect(save).toBeDisabled();
  await expect(accept).toBeDisabled();
  await quote.fill(contact);
  await decision.selectOption('accepted');
  await status.selectOption('assumption');
  await expect(value).toHaveValue(detail);
  await expect(decision).toHaveValue('pending');
  await status.selectOption('fact');
  await decision.selectOption('accepted');
  await save.click();
  await expect(page.getByText('Revision 4', { exact: true })).toBeVisible();
  const saved = (await (
    await page.request.get('/api/intakes/' + original.draft.id)
  ).json()) as IntakeView;
  expect(saved.draft.claims[1]).toMatchObject({
    value: detail,
    status: 'fact',
    review: 'accepted',
    evidence: [{ sourceId: original.draft.sources[0]!.id, locator: 'line 2', excerpt: contact }],
  });
  expect(saved.draft.confirmedProfile).toBeNull();
});

test('Merlion opens as an offline example with all eleven entries awaiting a decision', async ({
  page,
}, info) => {
  const posts: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') posts.push(new URL(request.url()).pathname);
  });
  await login(page, 'facilitator');
  const heading = page.getByRole('heading', { name: 'Merlion Education Tampines' });
  await expect(heading).toBeVisible();
  await expect(page.getByText(/26 staff and about 520 students/).first()).toBeVisible();
  await fits(page);
  await page.screenshot({ path: info.outputPath('merlion-start.png') });
  await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
  await page.getByRole('button', { name: 'Review Merlion profile' }).click();
  await expect(heading).toBeVisible();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirm profile', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare the ClassHub example' }).click();
  const opened = page.waitForResponse((r) => r.url().endsWith('/packages/example'));
  await page.getByRole('button', { name: 'Open ClassHub example' }).click();
  const result = await opened;
  expect(result.status()).toBe(200);
  const example: PackageDraftView = await result.json();
  expect(example.coverage).toEqual([]);
  expect(example.draft.reviews).toEqual(Array(5).fill('pending'));
  expect(example.draft.followUpReviews).toEqual(Array(6).fill('pending'));
  expect(example.draft.runId).toBeNull();
  expect(example.draft.inputTokens).toBeNull();
  expect(example.draft.preparation?.exercisedPlanSourceId).toBe('irp');
  expect(example.preview?.scenario).toContain('ClassHub');
  expect(example.preview?.injects).toHaveLength(11);
  expect(JSON.stringify(example.preview)).not.toMatch(/TE-FS01|Teralqen/);
  await expect(page.getByRole('heading', { name: 'Scenario and objectives' })).toBeVisible();
  await fits(page);
  await page.screenshot({ path: info.outputPath('merlion-scenario.png') });
  const updates = page.getByRole('tab', { name: /^Exercise updates/ });
  await expect(updates).toContainText('0/11');
  await updates.click();
  await expect(page.getByLabel('Story message 1 sender', { exact: true }).first()).toHaveValue(
    'Nurul Huda Ismail',
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({ path: info.outputPath('merlion-updates-mobile.png') });
  await page.reload();
  await expect(heading).toBeVisible();
  await fits(page);
  await page.screenshot({ path: info.outputPath('merlion-start-mobile.png') });
  await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
  await expect(updates).toContainText('0/11');
  expect(posts.filter((p) => p.startsWith('/api/packages'))).toEqual(['/api/packages/example']);

  // Merlion has two story messages in update 1 and only one in update 2.
  const first = page.getByRole('tab', { name: /^1\./ });
  const second = page.getByRole('tab', { name: /^2\./ });
  const headline = page.getByLabel('Story message 1 headline', { exact: true });
  const extra = page.getByLabel('Story message 2 headline', { exact: true });
  await expect(extra).toHaveValue('Your school files');
  await page.getByRole('button', { name: 'Accept update', exact: true }).click();
  await expect(first).toContainText('Accepted');
  await second.click();
  await expect(headline).toHaveValue('A second desk');
  await expect(extra).toHaveCount(0);
  await headline.fill('Temporary change');
  await expect(first).toBeDisabled();
  await page.getByRole('button', { name: 'Discard update edits' }).click();
  await expect(headline).toHaveValue('A second desk');
  await first.click();
  await expect(extra).toHaveValue('Your school files');
  await expect(updates).toContainText('1/11');
});

test('an unavailable profile stops preparation and a successful refresh clears the error', async ({
  page,
}) => {
  await login(page, 'facilitator');
  await page.route(
    '**/api/packages',
    (route) =>
      route.fulfill({
        status: 409,
        json: { error: { code: 'PACKAGE_CONFLICT', message: 'The source review does not match.' } },
      }),
    { times: 1 },
  );
  await page.getByRole('button', { name: 'Prepare the exercise' }).click();
  await expect(page.getByRole('alert')).toContainText('The source review does not match.');
  await expect(page.getByText(/Loading the organisation profile/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Generate draft' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Review Merlion profile' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Refresh packages' }).click();
  await expect(page.getByRole('button', { name: 'Review Merlion profile' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('the Merlion plan is readable in context and the exact page stays available', async ({
  page,
}, info) => {
  await createDraft(page);
  const name = '02-Merlion-Incident-Response-Plan-v1.2.pdf';
  const result = await upload(
    page,
    'irp',
    name,
    readFileSync(join('docs', 'organisation', 'example-sme-02', name)),
  );
  const pane = page.getByRole('complementary', { name: 'Source evidence' });
  await pane.getByLabel('Search this source').fill('paper records after recovery');
  const selected = result.draft.sources[0]!.units.find((u) =>
    u.text.includes('paper records after recovery'),
  )!;
  expect(selected.locator).toBe('page 4; text segment 1');
  await expect(pane.locator('pre')).toHaveAttribute('aria-label', 'page 4');
  await expect(pane).not.toContainText(/text segment|Linked passage|Passage \d+ of/);
  await expect(pane.locator('mark')).toHaveText('paper records after recovery');
  await fits(page);
  await page.screenshot({ path: info.outputPath('merlion-plan.png') });
  await pane.getByTitle('Exact source text').click();
  expect(await pane.locator('pre').textContent()).toBe(selected.text);
  await page.getByRole('button', { name: 'Add people and resources' }).click();
  await page.getByRole('button', { name: 'Add a person or resource' }).click();
  const cited = page.locator('.entity-evidence blockquote');
  await expect(cited).toContainText('paper records after recovery');
  expect(selected.text.indexOf((await cited.textContent())!)).toBeGreaterThan(1000);
  await pane.getByTitle('Reading view').click();
  await pane.getByRole('button', { name: /Saves logs and other evidence/ }).click();
  const link = page.getByRole('button', { name: 'Add evidence to item 1' });
  await link.click();
  await expect(cited).toHaveCount(2);
  await expect(link).toBeDisabled();
  await pane.getByLabel('Search this source').fill('nothing like this [.*]');
  await expect(pane).toContainText('No matches');
  await expect(link).toBeDisabled();
  await pane.getByLabel('Search this source').fill('operations executive');
  // Several pages mention this role. Choose its actual entry, not the distribution list.
  await pane.getByLabel('Source location').selectOption({ label: 'Page 4' });
  await expect(pane.getByLabel('Source location')).toHaveValue(selected.id);
  await expect(pane.locator('mark').first()).toBeVisible();
  await page.getByRole('button', { name: 'Discard unsaved item 1' }).click();
  await expect(page.getByRole('tab', { name: 'People and resources (0)' })).toBeVisible();
  await expect(page.getByText('Unsaved review')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add a person or resource' }).click();
  await page.getByLabel('Item name 1').fill('Operations Executive');
  await page.getByLabel('Item type 1').selectOption('role');
  await pane.getByLabel('Search this source').fill('paper records after recovery');
  await link.click();
  await expect(cited).toHaveCount(2);
  await page.getByLabel('Item review decision 1').selectOption('accepted');
  await page.getByLabel('Reason for these changes').fill('Checked role and paper record handover.');
  await page.getByRole('button', { name: 'Save review' }).click();
  await expect(page.getByText('Revision 3', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  await page.getByLabel('Source review draft', { exact: true }).selectOption(result.draft.id);
  await page.getByRole('tab', { name: 'People and resources (1)' }).click();
  await page.getByRole('button', { name: 'Linked evidence for item 1' }).click();
  await expect(cited).toHaveCount(2);
  await expect(cited.nth(1)).toContainText('paper records after recovery');
  for (const text of await cited.allTextContents()) expect(selected.text).toContain(text);
});

test('preset aims and linked evidence remain clear from import to a saved item', async ({
  page,
}, info) => {
  await login(page, 'facilitator');
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  const aim = page.getByLabel(/What do you want the team to achieve/);
  const custom = page.getByLabel('Your exercise aim');
  await expect(aim).toHaveValue('Practise the incident response plan');
  await expect(custom).toHaveCount(0);
  await aim.selectOption('other');
  await custom.fill('Do not carry this text across');
  await aim.selectOption('Keep essential work running');
  await expect(custom).toHaveCount(0);
  await page.getByLabel('Organisation name', { exact: true }).fill('Fictional classes');
  await page.getByLabel(/This is an exercise organisation/).check();
  await page.getByRole('button', { name: 'Create draft' }).click();
  await expect(page.getByText(/Exercise aim: Keep essential work running/)).toBeVisible();
  const one = 'The Centre Manager checks the ClassHub register.';
  const two = 'ClassHub is supported by the IT Executive.';
  const imported = await upload(page, 'irp', 'Test plan.txt', Buffer.from(one + '\n' + two));
  expect(imported.draft.exerciseAim).toBe('Keep essential work running');
  expect(imported.draft.sources[0]!.units).toHaveLength(2);
  const next = page.getByRole('region', { name: 'Next step after importing the plan' });
  await expect(next).toBeFocused();
  await expect(page.locator('.interview-start')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('next-step.png') });
  await next.getByRole('button', { name: 'Answer guiding questions' }).click();
  await expect(page.locator('.interview-start')).toBeFocused();
  await fits(page);
  await page.screenshot({ path: info.outputPath('after-plan.png') });
  const pane = page.getByRole('complementary', { name: 'Source evidence' });
  await pane.getByLabel('Search this source').fill('executive');
  await expect(pane.locator('mark')).toHaveText('Executive');
  await expect(pane.locator('pre')).toHaveText(two);
  await pane.getByLabel('Search this source').fill('');
  await pane.getByRole('button', { name: 'Previous section' }).click();
  await pane.getByTitle('Exact source text').click();
  await expect(pane.locator('pre')).toHaveText(one);
  await next.getByRole('button', { name: /people and resources/ }).click();
  await page.getByRole('button', { name: 'Add a person or resource' }).click();
  await expect(page.getByLabel('Item name 1')).toBeFocused();
  await page.getByLabel('Item name 1').fill('ClassHub');
  const itemType = page.getByLabel('Item type 1');
  const decision = page.getByLabel('Item review decision 1');
  await expect(decision.locator('option[value=accepted]')).toHaveJSProperty('disabled', true);
  await expect(page.getByText(/Choose a type before accepting/)).toBeVisible();
  const linked = page.getByRole('button', { name: 'Linked evidence for item 1' });
  const add = page.getByRole('button', { name: 'Add evidence to item 1' });
  await expect(add).toBeDisabled();
  await expect(page.locator('.entity-evidence')).toContainText(one);
  await linked.click();
  await expect(page.locator('.entity-evidence')).toBeHidden();
  await linked.click();
  await expect(page.locator('.entity-evidence')).toBeVisible();
  await pane.getByRole('button', { name: 'Next section' }).click();
  await add.click();
  await expect(add).toBeDisabled();
  await expect(linked).toHaveText('2 quotes');
  await page
    .locator('.entity-evidence')
    .getByText(/line 1/)
    .click();
  await expect(pane.locator('pre')).toBeFocused();
  await expect(pane.locator('mark')).toHaveText(one);
  await expect(pane.getByLabel('Source location').locator('option:checked')).toHaveText('line 1');
  await expect(pane).not.toContainText('Linked passage');
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({ path: info.outputPath('linked-evidence-mobile.png'), fullPage: true });
  await page.getByLabel('Remove evidence 1 from item 1').click();
  await itemType.selectOption('system');
  await decision.selectOption('accepted');
  await itemType.selectOption('unclassified');
  await expect(decision).toHaveValue('pending');
  await itemType.selectOption('system');
  await decision.selectOption('accepted');
  await page.getByLabel('Reason for these changes').fill('Checked the exact source.');
  await page.getByRole('button', { name: 'Save review' }).click();
  await expect(page.getByText('Revision 3', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
  await page.getByLabel('Source review draft', { exact: true }).selectOption(imported.draft.id);
  await page.getByRole('tab', { name: 'People and resources (1)' }).click();
  await expect(decision).toHaveValue('accepted');
  await linked.click();
  await expect(page.locator('.entity-evidence')).toContainText(two);
  await expect(page.locator('.entity-evidence')).not.toContainText(one);
});

test.describe('Organiser interview', () => {
  test.use({ subscriptionEnabled: true });
  test('the IRP opens first; its cited facts and reviewed interview answers remain distinct', async ({
    page,
    exerciseServer,
  }, info) => {
    await createDraft(page);
    const plan = page.getByRole('tab', { name: 'Incident response plan' });
    const questions = page.getByRole('tab', { name: '17 guiding questions' });
    await expect(plan).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByLabel('Document type', { exact: true })).toHaveCount(0);
    await expect(page.getByLabel('Source file', { exact: true })).not.toHaveAttribute(
      'accept',
      /drawio/,
    );
    await fits(page);
    await page.screenshot({ path: info.outputPath('plan-first.png'), fullPage: true });
    const imported = await upload(
      page,
      'irp',
      'Response.pdf',
      pdfFixture('Bookings must continue during an outage.'),
    );
    await page.getByRole('button', { name: 'Answer guiding questions' }).click();
    await expect(questions).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText(/No IRP statements/)).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
    await page.getByLabel('Source review draft', { exact: true }).selectOption(imported.draft.id);
    await expect(page.getByRole('button', { name: 'Answer guiding questions' })).toBeVisible();
    await expect(questions).toHaveAttribute('aria-selected', 'false');
    await page.getByRole('tab', { name: 'Other documents' }).click();
    const kinds = page.getByLabel('Document type', { exact: true }).locator('option');
    expect(
      await kinds.evaluateAll((items) => items.map((item) => item.getAttribute('value'))),
    ).toEqual(['network', 'bcp', 'bia', 'drp', 'setup']);
    await questions.click();
    await reviewBookings(page);
    await page.getByText('Reviewed IRP references (1)').click();
    const citation = page.locator('.interview-plan .check-citation');
    await expect(citation).toContainText('Response.pdf');
    await expect(citation).toContainText('page 1');
    await citation.click();
    await expect(page.locator('.intake-source-pane pre')).toContainText('Bookings must continue');
    await page.getByRole('radio', { name: 'Promoter' }).check();
    await expect(page.getByLabel('Profile: Business service')).toHaveCount(0);
    await page.getByLabel('Profile: System the service relies on').fill('Booking files');
    await page.getByLabel('Profile: Internal role').fill('IT team');
    await page.getByLabel('Q3 facilitator note', { exact: true }).fill('PRIVATE-TIME');
    await page.getByLabel('Include a summary of Q3').check();
    await page.getByLabel('Q3 profile summary').fill('Use a dated printout for 30 minutes.');
    await page.setViewportSize({ width: 390, height: 844 });
    await fits(page);
    await page.screenshot({ path: info.outputPath('plan-questions-mobile.png'), fullPage: true });
    await page.getByRole('button', { name: 'Next section' }).click();
    await page.getByLabel('Profile: Role representing').fill('Reception');
    await page.getByLabel('Profile: Other role').fill('Duty supervisor');
    await page.getByRole('button', { name: 'Check profile statements' }).click();
    await expect(page.locator('.interview-summary')).not.toContainText('PRIVATE-TIME');
    const store = new Store(join(exerciseServer, 'ttx.sqlite'));
    try {
      expect(new ExtractionJobs(store).claim()).toBeNull();
    } finally {
      store.close();
    }
    await page.getByLabel(/I checked these statements/).check();
    const applied = page.waitForResponse((r) => r.url().endsWith('/interview'));
    await page.getByRole('button', { name: 'Add reviewed statements' }).click();
    const { draft } = (await (await applied).json()) as IntakeView;
    expect(draft.sources.map((s) => s.kind)).toEqual(['irp', 'setup']);
    expect(draft.entities.filter((e) => e.name === 'Bookings')).toHaveLength(1);
    expect(draft.claims[0]!.evidence[0]!.sourceId).toBe(draft.sources[0]!.id);
    expect(draft.claims.at(-1)!.evidence[0]!.locator).toContain('Interview Q3');
    await page.getByRole('tab', { name: 'Sources (2)' }).click();
    await page.getByRole('button', { name: 'Suggest items with AI' }).click();
    const preview = page.getByRole('dialog', { name: 'Review AI request' });
    await expect(preview).toContainText('Bookings must continue');
    await expect(preview).toContainText('Use a dated printout');
    await expect(preview).not.toContainText('PRIVATE-TIME');
    await page.keyboard.press('Escape');
    await expect(preview).not.toBeVisible();
    await page.getByRole('tab', { name: 'Review', exact: true }).click();
    await page.getByLabel(/The reviewer has checked the sources/).check();
    const result = page.waitForResponse((r) => r.url().endsWith('/confirm'));
    await page.getByRole('button', { name: 'Confirm profile', exact: true }).click();
    const { profile } = await (await result).json();
    expect(profile.profile.sources.map((s: { kind: string }) => s.kind)).toEqual(['irp', 'setup']);
    expect(JSON.stringify(profile)).not.toContain('PRIVATE-TIME');
  });
  test('a supplier-led interview can share just a written summary, then add an optional document', async ({
    page,
  }) => {
    await createDraft(page);
    await page.getByRole('tab', { name: '17 guiding questions' }).click();
    await page.getByRole('radio', { name: 'Not sure' }).check();
    const service = page.getByLabel('Profile: Business service');
    await service.fill('PRIVATE-SERVICE');
    await page.getByLabel('Source from this interview').selectOption('account');
    await expect(service).toHaveCount(0);
    await page.getByLabel('Q2 facilitator note', { exact: true }).fill('PRIVATE-SUPPLIER');
    await page.getByLabel('Include a summary of Q2', { exact: true }).check();
    await page.getByLabel('Q2 account summary').fill('Support is outsourced.');
    await page.getByRole('button', { name: 'Check selected summaries' }).click();
    await expect(page.locator('.interview-summary')).toHaveText('Q2 Support is outsourced.');
    await page.getByLabel(/I checked these statements/).check();
    const applied = page.waitForResponse((r) => r.url().endsWith('/interview'));
    await page.getByRole('button', { name: 'Add written account', exact: true }).click();
    const { draft } = (await (await applied).json()) as IntakeView;
    expect(draft.entities).toHaveLength(0);
    expect(draft.claims).toHaveLength(0);
    expect(JSON.stringify(draft.sources)).not.toContain('PRIVATE-');
    await expect(page.getByText(/Written account added/)).toBeVisible();
    const mixed = await upload(
      page,
      'irp',
      'Short plan.txt',
      Buffer.from('The duty lead calls the support supplier.'),
    );
    expect(mixed.draft.sources.map((s) => s.kind)).toEqual(['setup', 'irp']);
    expect(JSON.stringify(mixed.draft.sources)).not.toContain('PRIVATE-');
  });
  test('optional questions, private notes, save and reopen, review and decline, confirm without uploading', async ({
    page,
    exerciseServer,
  }, info) => {
    const store = new Store(join(exerciseServer, 'ttx.sqlite'));
    const jobs = new ExtractionJobs(store);
    const apiCalls: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST') apiCalls.push(new URL(request.url()).pathname);
    });
    try {
      await createDraft(page);
      const questions = page.getByRole('tab', { name: '17 guiding questions' });
      await questions.click();
      await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
      await page.getByRole('radio', { name: 'Not sure' }).check();
      const sections = page.getByLabel('Interview section');
      await expect(sections.locator('option')).toHaveCount(4);
      await page.getByRole('radio', { name: 'Promoter' }).check();
      await expect(sections.locator('option')).toHaveCount(4);
      await page.getByRole('radio', { name: 'Performer' }).check();
      await expect(sections.locator('option')).toHaveCount(5);
      await page.getByLabel('Profile: Business service').fill('Repair bookings');
      await page.getByLabel('Profile: System the service relies on').fill('Bookings register');
      await page.getByLabel('Profile: Internal role').fill('Support desk');
      const note = (n: number) => page.getByLabel('Q' + n + ' facilitator note', { exact: true });
      await note(1).fill('Monday intake is busiest.');
      await note(2).fill('PRIVATE-DESK');
      await note(3).fill('Use numbered paper slips. PRIVATE-COPY.');
      await page.getByLabel('Include a summary of Q3').check();
      await expect(page.getByLabel('Q3 profile summary')).toHaveValue('');
      await expect(page.getByRole('button', { name: 'Save interview' })).toBeDisabled();
      await page.getByLabel('Q3 profile summary').fill('Use numbered paper slips.');
      await fits(page);
      await page.screenshot({ path: info.outputPath('interview-desktop.png'), fullPage: true });
      await page.getByRole('button', { name: 'Next section' }).click();
      for (const n of [4, 5, 6, 7]) {
        await note(n).fill('PRIVATE-ROOM-' + n);
        await expect(page.getByLabel('Include a summary of Q' + n)).toHaveCount(0);
      }
      await page.getByLabel('Profile: Role representing').fill('Workshop desk');
      await page.getByLabel('Profile: Other role').fill('Duty lead');
      await page.getByRole('button', { name: 'Next section' }).click();
      for (const n of [8, 9, 10]) await note(n).fill('PRIVATE-PRACTICE-' + n);
      await page.getByRole('button', { name: 'Next section' }).click();
      for (const n of [11, 12, 13, 14, 15, 16]) await note(n).fill('PRIVATE-REVIEW-' + n);
      await page.getByLabel('Include a summary of Q15').check();
      await page.getByLabel('Q15 profile summary').fill('Keep the original activity log.');
      page.once('dialog', (dialog) => void dialog.dismiss());
      await page.getByRole('radio', { name: 'Promoter' }).click();
      await expect(page.getByRole('radio', { name: 'Performer' })).toBeChecked();
      await expect(note(16)).toHaveValue('PRIVATE-REVIEW-16');
      await page.getByRole('button', { name: 'Save interview' }).click();
      await expect(page.getByText('Revision 2', { exact: true })).toBeVisible();
      await expect(page.getByRole('tab', { name: 'Sources (0)', exact: true })).toBeVisible();
      const draftId = await page.getByLabel('Source review draft', { exact: true }).inputValue();
      await page.reload();
      await page.getByRole('button', { name: 'Organisation sources', exact: true }).click();
      await page.getByLabel('Source review draft', { exact: true }).selectOption(draftId);
      await questions.click();
      await expect(note(3)).toHaveValue('Use numbered paper slips. PRIVATE-COPY.');
      await expect(page.getByText('16 of 16 notes')).toBeVisible();
      await page.setViewportSize({ width: 390, height: 844 });
      await fits(page);
      await page.screenshot({ path: info.outputPath('interview-mobile.png'), fullPage: true });
      await page.getByRole('button', { name: 'Check profile statements' }).click();
      const statements = page.locator('.interview-summary');
      await expect(statements).toContainText('Repair bookings relies on Bookings register.');
      await expect(statements).toContainText('Use numbered paper slips.');
      await expect(statements).toContainText('Keep the original activity log.');
      await expect(statements).not.toContainText('PRIVATE-');
      await fits(page);
      await page.getByLabel(/I checked these statements/).check();
      await page.getByRole('button', { name: 'Add reviewed statements' }).click();
      await expect(page.getByRole('heading', { name: 'Profile review' })).toBeVisible();
      await page.getByRole('tab', { name: 'Sources (1)', exact: true }).click();
      expect(jobs.claim()).toBeNull();
      await page.getByRole('button', { name: 'Suggest items with AI' }).click();
      const dialog = page.getByRole('dialog', { name: 'Review AI request' });
      await expect(dialog).toContainText('Use numbered paper slips.');
      await expect(dialog).not.toContainText('PRIVATE-');
      await dialog.getByRole('tab', { name: 'Exact prompt' }).click();
      await expect(dialog).not.toContainText('PRIVATE-');
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
      expect(jobs.claim()).toBeNull();
      await page.getByRole('tab', { name: 'Review', exact: true }).click();
      await page.getByLabel(/The reviewer has checked the sources/).check();
      const confirm = page.waitForResponse((r) => r.url().endsWith('/confirm'));
      await page.getByRole('button', { name: 'Confirm profile', exact: true }).click();
      const result = await (await confirm).json();
      expect(result.profile.profile.sources).toHaveLength(1);
      expect(JSON.stringify(result.profile)).not.toContain('PRIVATE-');
      expect(
        apiCalls.some(
          (p) => p.endsWith('/sources') || p.endsWith('/extract') || p.endsWith('/api/packages'),
        ),
      ).toBe(false);
      await page.getByRole('tab', { name: 'Sources (1)', exact: true }).click();
      await page.getByText('Organiser interview: Performer', { exact: false }).click();
      await expect(page.getByText('PRIVATE-ROOM-4', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Save interview' })).toHaveCount(0);
    } finally {
      store.close();
    }
  });
});

async function answerForBookings(page: Page) {
  await page.getByRole('tab', { name: 'Guided answers' }).click();
  await expect(page.getByLabel(/Which internal role/)).toHaveCount(0);
  await page.getByLabel(/Which business service/).fill('Bookings');
  await page.getByLabel(/Which shared file system/).fill('Booking files');
  await page.getByLabel(/Which internal role/).fill('IT and security');
  await page.getByLabel(/Which role represents/).fill('Front desk');
  await page.getByLabel(/Which other role/).fill('Duty manager');
}

test('both editors reopen the system and its links before a same-save correction', async ({
  page,
}) => {
  await createDraft(page);
  await answerForBookings(page);
  await page.getByLabel(/I checked these statements/).check();
  const result = page.waitForResponse((r) => r.url().endsWith('/answers'));
  await page.getByRole('button', { name: 'Accept answers' }).click();
  const { draft } = (await (await result).json()) as IntakeView;
  for (const guided of [false, true]) {
    if (guided) {
      await page.goto('/?guided=1');
      await page
        .getByRole('button', { name: /Synthetic intake demonstration.*Awaiting review/ })
        .click();
    }
    await page.getByRole('tab', { name: /People and resources/ }).click();
    await page
      .getByLabel('Item name 2', { exact: true })
      .fill(guided ? 'Booking files' : 'Booking Files');
    const system = page.getByLabel('Item review decision 2', { exact: true });
    await expect(system).toHaveValue('pending');
    await expect(page.getByLabel('Item review decision 1', { exact: true })).toHaveValue(
      'accepted',
    );
    await system.selectOption('accepted');
    await page.getByRole('tab', { name: /^Statements/ }).click();
    for (const n of [1, 2]) {
      const decision = page.getByLabel('Statement review decision ' + n);
      await expect(decision).toHaveValue('pending');
      if (!guided) await decision.selectOption('accepted');
    }
    if (guided) {
      await page.getByRole('tab', { name: 'Review', exact: true }).click();
      const keep = page.getByRole('button', { name: 'Keep', exact: true });
      await expect(keep).toHaveCount(2);
      await keep.first().click();
      await keep.click();
    }
    await page
      .getByLabel('Reason for these changes')
      .fill('Checked the system name, service and IT support.');
    const save = page.waitForResponse((r) => r.url().endsWith('/review'));
    await page.getByRole('button', { name: 'Save review' }).click();
    const response = await save;
    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON().rechecked).toEqual({
      entityIds: [draft.entities[1]!.id],
      claimIds: draft.claims.map((c) => c.id),
    });
    const saved = (await response.json()) as IntakeView;
    expect(saved.draft.claims).toEqual(draft.claims);
    expect(saved.draft.confirmedProfile).toBeNull();
    await expect(page.getByText('Source review draft saved.')).toBeVisible();
  }
});

test('goal-first practice with no files or AI asks only for missing answers and keeps confirmation separate', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createDraft(page);
  await expect(page.getByText('Agree when to reopen bookings.', { exact: false })).toBeVisible();
  await expect(page.getByText(/without an upload/)).toBeVisible();
  await answerForBookings(page);
  await page.getByLabel(/Which business service/).fill('Reservations');
  await expect(page.getByText('Reservations relies on Booking files.')).toBeVisible();
  await expect(page.getByLabel(/Which other role/)).toHaveValue('Duty manager');
  await page.getByLabel(/Which business service/).fill('Bookings');
  await expect(page.getByText('IT and security directly supports Booking files.')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Other documents', exact: true })).toBeDisabled();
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
  await reviewBookings(page);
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
  await page.getByRole('tab', { name: 'Other documents', exact: true }).click();
  await expect(page.getByLabel('Source type', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Document type', { exact: true }).locator('option')).toHaveText([
    'Network diagram',
    'Business continuity plan',
    'Business impact analysis',
    'Disaster recovery plan',
    'Answers about the organisation',
  ]);
  await page.getByRole('tab', { name: 'Written account', exact: true }).click();
  await expect(page.getByLabel('Document type', { exact: true })).toHaveValue('setup');
  await expect(page.getByLabel('Document type', { exact: true })).toBeDisabled();
  await page.getByRole('tab', { name: 'Other documents', exact: true }).click();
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
  const target = page.getByLabel('Statement related item 1', { exact: true });
  const status = page.getByLabel('Statement evidence status 1', { exact: true });
  const originalLink = imported.draft.claims[0]!.objectId!;
  await status.selectOption('assumption');
  await expect(target).toHaveValue(originalLink);
  await status.selectOption('conflict');
  await expect(target).toHaveCount(0);
  await status.selectOption('proposal');
  await expect(target).toHaveValue('');
  await expect(page.getByText('Choose the related person or resource.')).toBeVisible();
  await target.selectOption(originalLink);
  await page.getByLabel('Statement review decision 1', { exact: true }).selectOption('accepted');
  await page.getByRole('button', { name: 'Add a statement', exact: true }).click();
  await page.locator('.intake-claim summary').nth(1).click();
  await page
    .getByLabel('Statement subject 2', { exact: true })
    .selectOption({ label: 'Engineering service' });
  const topic = page.getByLabel('Statement topic 2', { exact: true });
  const evidenceStatus = page.getByLabel('Statement evidence status 2', { exact: true });
  const value = page.getByLabel('Statement value 2', { exact: true });
  await topic.selectOption('rto-hours');
  await evidenceStatus.selectOption('proposal');
  await expect(value).toHaveValue('');
  await topic.selectOption('restore-tested');
  await evidenceStatus.selectOption('fact');
  await expect(value).toHaveValue('');
  await value.selectOption('false');
  await evidenceStatus.selectOption('assumption');
  await expect(value).toHaveValue('false');
  await topic.selectOption('rto-hours');
  await evidenceStatus.selectOption('proposal');
  await expect(value).toHaveValue('');
  await value.fill('0');
  await evidenceStatus.selectOption('assumption');
  await expect(value).toHaveValue('0');
  await evidenceStatus.selectOption('unknown');
  await evidenceStatus.selectOption('proposal');
  await expect(value).toHaveValue('');
  await value.fill('4');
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
  const operatorFile = page.getByRole('button', { name: 'Export operator file' });
  await expect(operatorFile).toHaveCount(0);
  const reviewed = (await (
    await page.request.get(`/api/intakes/${imported.draft.id}`)
  ).json()) as IntakeView;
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
  const profileFile = await download;
  expect(profileFile.suggestedFilename()).toBe(`${imported.draft.id}.json`);
  expect(JSON.parse(readFileSync(await profileFile.path(), 'utf8'))).toEqual(snapshot);
  async function verifyOperatorFile() {
    const pending = page.waitForEvent('download');
    await operatorFile.click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe('package-target.json');
    expect(JSON.parse(readFileSync(await file.path(), 'utf8'))).toEqual({
      profileId: ref.profileId,
      profileRevisionId: ref.revisionId,
      profileHash: snapshot.contentHash,
      reviewRevision: reviewed.draft.revision,
      reviewHash: reviewed.contentHash,
    });
  }
  await verifyOperatorFile();
  await page.getByRole('button', { name: 'Prepare the exercise', exact: true }).click();
  await expect(page.getByText(/Merlion is the offline example/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review Merlion profile' })).toBeVisible();
  // The new profile is reviewable immediately, independently of the generation target.
  await page.getByRole('button', { name: 'Organisation profile', exact: true }).click();
  const organisation = page.getByLabel('Organisation to review', { exact: true });
  await expect(organisation).toHaveValue('classhub-merlion');
  await page.getByLabel('Search profile').fill('unrelated');
  await page.getByRole('checkbox').check();
  await organisation.selectOption(ref.profileId);
  await expect(page.getByRole('heading', { name: 'Synthetic intake demonstration' })).toBeVisible();
  await expect(page.getByLabel('Search profile')).toHaveValue('');
  await expect(page.getByText('Profile confirmed', { exact: true })).toBeVisible();
  await organisation.selectOption('classhub-merlion');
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
  await verifyOperatorFile();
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
  await page.getByLabel(/What do you want the team to achieve/).selectOption('other');
  await page.getByLabel('Your exercise aim').fill('Check the response decision.');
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
