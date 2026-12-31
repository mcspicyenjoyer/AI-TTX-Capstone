import { expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { IntakeView } from '../../src/contracts/intake.js';

type Look = (step: string) => Promise<void>;
type Documents = { plan: string; network: string };
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export async function signIn(page: Page, code: string) {
  await expect(page.locator('.login-form')).toBeVisible();
  if (await btn(page, 'Facilitator sign-in').isVisible())
    await btn(page, 'Facilitator sign-in').click();
  await page.getByLabel('Access code', { exact: true }).fill(code);
  await btn(page, 'Sign in').click();
  await expect(page.locator('.guide-shell')).toBeVisible();
}
export async function approvePackage(page: Page, look: Look) {
  await btn(page, 'Review updates').click();
  const row = page.getByRole('region', { name: 'Current entry' });
  for (let i = 0; i < 11; i++) {
    await expect(row.getByRole('status')).toHaveText(i + ' of 11 entries accepted');
    if (i === 1 || i === 2) await look('review-' + i);
    await btn(page, 'Accept and next').click();
  }
  page.once('dialog', (dialog) => dialog.accept());
  await btn(page, 'Approve and lock package').click();
  await btn(page, 'Brief the team').click();
  await expect(btn(page, 'Confirm briefing and start')).toBeDisabled();
  await look('brief');
}

async function checkSourceLinks(page: Page) {
  await page.getByRole('tab', { name: /^Statements \(/ }).click();
  for (const [index, title, quote] of [
    [
      1,
      'Merlion network diagram',
      'Office server: ClassHub Class lists, attendance, pick-up details and shared files',
    ],
    [
      2,
      'Merlion incident response plan',
      'ClassHub Class lists, attendance, student records and authorised pick-up details Office server IT Executive',
    ],
  ] as const) {
    const statement = page.locator('.intake-claim').nth(index - 1);
    await statement.locator('summary').click();
    await page.getByLabel('Evidence source', { exact: true }).selectOption({ label: title });
    await page.getByLabel('Search this source').fill(quote);
    await statement.getByRole('button', { name: 'Add selected evidence' }).click();
    const decision = page.getByLabel('Statement review decision ' + index);
    await expect(decision).toHaveValue('pending');
    await expect(statement.getByText(/Check the explanation/)).toBeVisible();
    await expect(page.getByLabel('Statement explanation ' + index)).toHaveValue(
      /No plan passage verified/,
    );
    if (index === 1) {
      await decision.selectOption('accepted');
      await btn(page, 'Remove evidence 2 from statement 1').click();
      await expect(decision).toHaveValue('pending');
      await expect(statement.getByText(/Check the explanation/)).toHaveCount(0);
      await statement.getByRole('button', { name: 'Add selected evidence' }).click();
    }
    const cited = page.getByLabel('Quote 2 for statement ' + index);
    expect((await cited.inputValue()).replace(/\s+/g, ' ')).toContain(quote);
    await cited.fill(quote);
    await page
      .getByLabel('Statement explanation ' + index)
      .fill(
        index === 1
          ? 'The team described the service. The diagram places attendance and pick-up details on ClassHub.'
          : 'The team described IT support. The plan lists the IT Executive as managing ClassHub.',
      );
    await decision.selectOption('accepted');
    await expect(statement.getByText(/Check the explanation/)).toHaveCount(0);
    await statement.locator('summary').click();
  }
  await page
    .getByLabel('Reason for these changes')
    .fill(
      'Checked ClassHub on the network diagram and its IT Executive entry on page 3 of the plan.',
    );
  await btn(page, 'Save review').click();
  await expect(page.getByText('Source review draft saved.', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
}

export async function beginOrganisation(page: Page, look: Look, files?: Documents) {
  let intakeId: string | undefined;
  const organisation = files ? 'Merlion Education Tampines' : 'Atlas Hall Bookings';
  await btn(page, 'Prepare a new exercise').click();
  await page.getByLabel('Organisation name', { exact: true }).fill(organisation);
  await page
    .getByLabel(/What do you want the team/)
    .selectOption({ label: 'Agree who to contact first' });
  if (!files) await page.getByLabel(/What will you start with/).selectOption('answers');
  await page.getByLabel(/This is an exercise organisation/).check();
  await look('new');
  await btn(page, 'Continue').click();
  if (files) {
    for (const [kind, file, title, version] of [
      ['irp', files.plan, 'Merlion incident response plan', '1.2'],
      ['network', files.network, 'Merlion network diagram', '20 November 2026'],
    ] as const) {
      if (kind === 'network') await page.getByRole('tab', { name: 'Other documents' }).click();
      await page.getByLabel('Source title', { exact: true }).fill(title);
      await page.getByLabel('Version', { exact: true }).fill(version);
      await page.getByLabel(/^This source contains exercise material only/).check();
      await page.getByLabel('Source file', { exact: true }).setInputFiles(file);
      const saved = page.waitForResponse(
        (r) => r.url().endsWith('/sources') && r.request().method() === 'POST',
      );
      await btn(page, 'Import source').click();
      const response = await saved;
      expect(response.status()).toBe(200);
      const view = (await response.json()) as IntakeView;
      intakeId = view.draft.id;
      expect(view.draft.sources.at(-1)?.kind).toBe(kind);
      expect(view.draft.sources.at(-1)?.units.length).toBeGreaterThan(0);
      expect(view.draft.claims).toHaveLength(0);
      await expect(page.locator('.intake-source-row').filter({ hasText: title })).toBeVisible();
    }
    await look('documents');
  }
  return { intakeId, organisation };
}

export async function newOrganisation(page: Page, look: Look, files?: Documents) {
  const { intakeId, organisation } = await beginOrganisation(page, look, files);
  const leadership = files ? 'Centre Manager' : 'Duty manager';
  const operations = files ? 'Operations Executive' : 'Reception';
  if (files) await btn(page, 'Answer five questions about shared files').click();
  await page
    .getByLabel(/Which business service/)
    .fill(files ? 'Attendance and pick-up' : 'Hall bookings');
  await page.getByLabel(/Which shared file system/).fill(files ? 'ClassHub' : 'Booking files');
  await page.getByLabel(/Which internal role/).fill(files ? 'IT Executive' : 'IT support');
  await page.getByLabel(/Which role represents/).fill(operations);
  await page.getByLabel(/Which other role/).fill(leadership);
  await page.getByLabel(/I checked these statements/).check();
  await look('answers');
  await btn(page, 'Accept answers').click();
  if (files) await checkSourceLinks(page);
  await page.getByLabel('Answer for Escalation').selectOption({ label: 'Unknown' });
  await page.getByLabel(/The reviewer has checked the sources/).check();
  await look('confirm');
  await btn(page, 'Confirm and use this version').click();
  await expect(page.locator('main')).toContainText(organisation);
  await look('draft-method');
  await prepareOffline(page, look, !!files);
  return intakeId;
}

export async function prepareOffline(page: Page, look: Look, merlion: boolean, path?: string) {
  await page
    .getByLabel(/Which service relies on these shared files/)
    .selectOption(path ? { label: path } : { index: 1 });
  await page
    .getByLabel('Leadership', { exact: true })
    .selectOption({ label: merlion ? 'Centre Manager' : 'Duty manager' });
  await page
    .getByLabel('Operations', { exact: true })
    .selectOption({ label: merlion ? 'Operations Executive' : 'Reception' });
  await look('template');
  await btn(page, 'Prepare offline draft').click();
  if (merlion) {
    await expect(btn(page, 'Review updates')).toBeDisabled();
    await btn(page, 'Choose a plan').click();
    const plans = page.getByLabel('Plan being exercised', { exact: true });
    await expect(plans).toContainText('Merlion incident response plan / 1.2');
    await plans.selectOption({ index: 1 });
    await btn(page, 'Save briefing').click();
    await expect(page.locator('main')).toContainText('Plan: Merlion incident response plan / 1.2');
  } else await expect(page.locator('main')).not.toContainText(/ClassHub|Merlion/);
  await expect(btn(page, 'Review updates')).toBeEnabled();
}

// Keep the same decisions and report checks for handovers and separate laptops.
// All sign-ins, releases and responses use the UI.
export async function classHubJourney(
  page: Page,
  code: string,
  look: Look,
  files?: Documents | 'prepared',
  joinLaptop?: (seat: { role: string; value: string }, index: number) => Promise<Page>,
) {
  const click = async (name: string) => btn(page, name).click();
  const write = async (name: string, text: string) =>
    page.getByLabel(name, { exact: true }).fill(text);
  const releases: string[] = [];
  const responses: string[] = [];
  const requests: string[] = [];
  page.on('response', (response) => {
    if (response.request().method() !== 'POST' || !response.ok()) return;
    const path = new URL(response.url()).pathname;
    if (path.endsWith('/releases')) releases.push(path);
    if (path.endsWith('/team-responses')) responses.push(path);
    if (/\/preview$|\/extract$|\/interpretations$/.test(path)) requests.push(path);
  });
  let intakeId: string | undefined;
  if (files !== 'prepared') {
    await expect(btn(page, 'Try the ClassHub example')).toBeVisible();
    await look('start');
    if (files) {
      intakeId = await newOrganisation(page, look, files);
    } else {
      await click('Try the ClassHub example');
      await page.getByLabel(/I reviewed the organisation/).check();
      await look('profile');
      await click('Confirm and use this version');
    }
  }
  if (files) {
    await expect(page.locator('main')).toContainText('Cobalt Ledger');
    await expect(page.locator('main')).not.toContainText('Violet Turnstile');
  }
  await expect(btn(page, 'Review updates')).toBeVisible();
  await look('overview');
  await approvePackage(page, look);
  await click(joinLaptop ? 'Create network passes' : 'Create participant passes');
  const reveal = page.getByRole('button', { name: /^Show pass for/ });
  await expect(reveal).toHaveCount(3);
  const passes: string[] = [];
  const roles: string[] = [];
  for (let i = 0; i < 3; i++) {
    roles.push((await reveal.nth(i).getAttribute('aria-label'))!.replace('Show pass for ', ''));
    await reveal.nth(i).click();
    const value = await page.locator('.participant-access output').innerText();
    if (!/^[0-9]{8}$/.test(value)) throw new Error('Missing participant pass');
    passes.push(value);
    await page.getByRole('button', { name: /^Hide pass for/ }).click();
  }
  expect(new Set(roles).size).toBe(3);
  await click('Hide all passes');
  const laptops: Page[] = [];
  async function join(index: number) {
    if (joinLaptop) {
      if (!laptops[index]) {
        const participant = await joinLaptop({ role: roles[index]!, value: passes[index]! }, index);
        participant.on('response', (response) => {
          if (
            response.ok() &&
            response.request().method() === 'POST' &&
            response.url().endsWith('/team-responses')
          )
            responses.push(new URL(response.url()).pathname);
        });
        laptops[index] = participant;
      }
      return laptops[index]!;
    }
    await click('Hand over');
    await expect(page.locator('.login-form')).toBeVisible();
    if (await btn(page, 'Join as a participant').isVisible()) await click('Join as a participant');
    await write('Participant pass', passes[index]!);
    await click('Sign in');
    await expect(page.locator('.participant-shell')).toBeVisible();
    await expect(page.locator('.summary-role')).toHaveText(roles[index]!);
    await expect(page.locator('body')).not.toContainText(
      /Accept and next|Approve update|Follow-up conditions|Participant passes/,
    );
    return page;
  }
  async function returnToFacilitator() {
    if (joinLaptop) return;
    await click('Hand over');
    await expect(page.getByLabel('Access code', { exact: true })).toBeVisible();
    await signIn(page, code);
  }
  for (let i = 0; i < 3; i++) {
    const participant = await join(i);
    await expect(participant.getByText('Exercise briefing', { exact: true }).first()).toBeVisible();
    await expect(participant.locator('.participant-summary .badge')).toHaveText(
      'Waiting for the facilitator',
    );
    await expect(participant.locator('body')).not.toContainText('Shared files will not open');
    if (!joinLaptop && i === 0) await look('waiting');
  }
  if (joinLaptop) {
    await expect(page.locator('.network-seats .joined')).toHaveCount(3, { timeout: 12000 });
    await look('joined');
  }
  await returnToFacilitator();
  await page.getByLabel(/I have briefed the team/).check();
  await click('Confirm briefing and start');
  const replies = files
    ? ([
        [
          'The Centre Manager will check the reports in 15 minutes. IT will keep a copy for review.',
          'We cannot yet tell which files are affected.',
          'The team proposed an owner, a check and a time. The cause remains unknown.',
        ],
        [
          'Tell staff to stop using everything for now.',
          'A second report is worrying.',
          'The team did not name the affected devices or the person who can approve a wider restriction.',
          'The scope and the person responsible are both unclear.',
          'Staff received conflicting advice about connections.',
        ],
        [
          'Use the old copy until someone can find the current list.',
          'Another request is waiting.',
          'There is no check for disputed details or a priority for urgent requests.',
          'The team has not decided which records it can trust or what must continue first.',
          'Two urgent requests need the same staff.',
        ],
        [
          'Ask IT for evidence from a restore test. Operations will compare the changes on paper.',
          'Files may have changed since the last backup.',
          'The team asked for test evidence and a comparison, not a promise that recovery worked.',
        ],
        [
          'Start entering changes when the files open again.',
          'People are waiting for their records.',
          'The team has not explained how to check the files or who can authorise normal use.',
          'A colleague may treat access as permission to restart work.',
          'There is still no confirmation of permission to restart.',
        ],
      ] as const)
    : ([
        [
          'Michelle will check the scope in 15 minutes and ask IT to keep the original report.',
          'The cause is still unknown.',
          'The team named a lead and a review time. No cause was assumed.',
        ],
        [
          'Keep changes on hold until the Centre Manager approves restricting the two affected desks.',
          'An unapproved change could affect the rest of the centre.',
          'The team limited its proposal and named the approver.',
          'The team asked for approval before changing the two connections.',
          'Staff need to know which desks are available.',
        ],
        [
          'Operations will check the printed list and record changes on paper.',
          'Collection details may have changed.',
          'The team has a manual check but has not agreed how to handle a disputed collection.',
          'Operations named the minimum service and the checking role.',
          'The collector gave a different surname.',
        ],
        [
          'IT will obtain test evidence. Operations will reconcile the recent changes.',
          'The backup may be older than the last changes.',
          'The team asked for evidence. No successful test was claimed.',
        ],
        [
          'Wait until IT checks recovery, Operations reconciles changes and the Director approves normal use.',
          'A rumour is not permission to reopen.',
          'The team named the required checks and approver. Normal use is on hold.',
          'The team decided to wait for checks and authorisation.',
          'Families want a time for the next update.',
        ],
      ] as const);
  async function send() {
    await click('Approve update');
    await click('Send to selected inboxes');
  }
  async function visitAllInboxes(recorder: number, needsResponse: boolean) {
    for (const offset of [1, 2, 0]) {
      const participant = await join((recorder + offset) % 3);
      const tabs = participant.getByRole('tablist', { name: 'Exercise inbox' }).getByRole('tab');
      await expect(tabs).toHaveCount(releases.length + 1, { timeout: 15000 });
      await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
      if (needsResponse)
        await expect(btn(participant, 'Submit team response')).toBeVisible({ timeout: 12000 });
      else {
        await expect(
          participant
            .getByText(/For information only. No team response is needed/)
            .filter({ visible: true })
            .first(),
        ).toBeVisible({ timeout: 12000 });
        await expect(btn(participant, 'Submit team response')).toHaveCount(0);
      }
    }
    return laptops[recorder] ?? page;
  }
  for (const [i, reply] of replies.entries()) {
    await send();
    await expect(page.getByText('No team response recorded.', { exact: true })).toBeVisible();
    const recorder = await visitAllInboxes(i % 3, true);
    await recorder
      .getByLabel('What will the team do, and who will do it?', { exact: true })
      .fill(reply[0]);
    await recorder.getByLabel('Why did you choose this?', { exact: true }).fill(reply[1]);
    if (i === 0) {
      if (files === 'prepared') {
        // The support link was supplied separately, not attributed to the plan.
        await expect(recorder.locator('.participant-shell')).toContainText(
          'No plan passage verified',
        );
      } else if (files) {
        await expect(recorder.locator('.participant-shell')).toContainText(
          'The plan lists the IT Executive as managing ClassHub.',
        );
        await expect(recorder.locator('.participant-shell')).not.toContainText(
          'No plan passage verified',
        );
      }
      await look('participant');
    }
    await btn(recorder, 'Submit team response').click();
    await expect(recorder.getByText(reply[0], { exact: true }).first()).toBeVisible();
    if (joinLaptop)
      await expect(page.getByText(reply[0], { exact: true }).first()).toBeVisible({
        timeout: 15000,
      });
    await returnToFacilitator();
    await write('What did the team decide, and why can you move on?', reply[2]);
    await expect(btn(page, 'Use latest version')).toHaveCount(0);
    if (i === 1) await look('reply');
    await click('Record review and close');
    if (reply.length === 5) {
      await page.getByRole('radio', { name: files ? /^Follow-up B:/ : /^Follow-up A:/ }).check();
      await write('Why this follow-up?', reply[3]);
      if (i === 1) await look('decision');
      await click('Choose follow-up');
      await send();
      await expect(page.getByLabel('What did the team note?', { exact: true })).toBeVisible();
      await visitAllInboxes(i % 3, false);
      await returnToFacilitator();
      await write('What did the team note?', reply[4]);
      await click('Acknowledge and close');
    }
  }
  expect(releases).toHaveLength(8);
  expect(responses).toHaveLength(5);
  expect(requests).toEqual([]);
  if (joinLaptop) await look('inboxes');
  await write(
    'Why is the exercise ready to end?',
    'All five discussions are closed. Recovery remains unverified.',
  );
  await click('Complete exercise');
  const observation = files
    ? 'Scripted test. Staff did not explain how to check an old copy.'
    : 'Scripted test. Nobody was assigned to confirm disputed collections.';
  await write('What the facilitator observed', observation);
  await write(
    'What the exercise could not test',
    'The team discussed checks. No backup was restored.',
  );
  await click('Record debrief');
  await expect(page.getByText(observation).first()).toBeVisible();
  await look('debrief');
  await click('Save record and open report');
  await click('Write report yourself');
  for (let i = 1; i <= 5; i++) {
    await page
      .getByRole('combobox', { name: 'Finding for update ' + i, exact: true })
      .selectOption((files ? [2, 3, 5] : [3]).includes(i) ? 'areasForImprovement' : 'strengths');
  }
  const action = files
    ? 'Agree how the front desk checks an older list before relying on it.'
    : 'Agree who checks disputed collections and when to contact the Centre Manager.';
  await write('Proposed improvement for update 3', action);
  await write(
    'Reason for your report decision',
    'Checked the five scripted replies and the unresolved record check. Not a human evaluation.',
  );
  await look('draft');
  await click('Submit facilitator review');
  await expect(btn(page, 'Finish')).toBeVisible();
  await expect(page.locator('body')).toContainText(action);
  const download = page.waitForEvent('download');
  await click('Private worksheet');
  const file = await download;
  expect(await file.failure()).toBeNull();
  const worksheet = await readFile(await file.path(), 'utf8');
  for (const reply of replies) expect(worksheet).toContain(reply[0]);
  expect(worksheet).toContain(action);
  await look('reviewed');
  // Exercise the real reviewed-report print layout without opening a system dialog.
  await page.evaluate(() => {
    window.print = () => {};
  });
  await click('Print reviewed report');
  await page.emulateMedia({ media: 'print' });
  const printed = page.locator('body > .aar-print');
  await expect(printed).toBeVisible();
  await expect(printed).toContainText(action);
  await expect(page.locator('.guide-shell')).toBeHidden();
  const pdf = await page.pdf({ format: 'A4' });
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({ media: 'screen' });
  await click('Finish');
  await expect(page.getByRole('heading', { name: 'Debriefs and reports' })).toBeVisible();
  await page.getByRole('button', { name: /^Review .*Merlion/ }).click();
  await expect(page.locator('body')).toContainText(action);
  await expect(btn(page, 'Finish')).toBeVisible();
  expect(requests).toEqual([]);
  return intakeId;
}
