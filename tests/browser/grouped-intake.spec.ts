import { join, resolve } from 'node:path';
import type { ExtractionOutput } from '../../src/contracts/extraction.js';
import type { Proposal } from '../../src/contracts/intake.js';
import { ExtractionJobs } from '../../src/server/extraction-jobs.js';
import { Store } from '../../src/server/storage.js';
import { IntakeService } from '../../src/server/intake-service.js';
import { access, approveAi, expect, fits, test } from './exercise-fixture.js';
import { beginOrganisation, classHubJourney, prepareOffline, signIn } from './guided-journey.js';

test.use({ subscriptionEnabled: true, trace: 'off', screenshot: 'off', actionTimeout: 9000 });

// Fixed suggestions against the two supplied PDFs, not a live model evaluation.
// The Director's proposed permission is deliberately broader than the original.
const register =
  'ClassHub Class lists, attendance, student records and authorised pick-up details Office server IT Executive';
const director = 'Director Kenneth Lau Approves disconnecting the centre from the internet.';
const target =
  "The Company's recovery target for ClassHub is 4 hours, with not more than 1 day of data loss.";
function proposal(): ExtractionOutput {
  const entity = (
    kind: ExtractionOutput['entities'][number]['kind'],
    ref: string,
    names: string[],
  ) =>
    names.map((name) => ({
      key: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name,
      kind,
      evidence: [{ ref, quote: name }],
    }));
  const link = (
    subject: string,
    object: string,
    ref: string,
    quote: string,
    explanation: string,
  ) => ({
    key: subject + '-' + object,
    predicate: 'depends-on' as const,
    subject,
    object,
    status: 'fact' as const,
    value: null,
    explanation,
    evidence: [{ ref, quote }],
  });
  return {
    entities: [
      ...entity('service', 's1u3', [
        'ClassHub',
        'Shared folders',
        'BookSlot',
        'FeeLink',
        'Microsoft 365',
        'Centre website',
      ]),
      ...entity('system', 's2u1', [
        'Office server',
        'Public web server',
        'Office switch',
        'Front-desk PCs',
        'Shared printer',
        'Centre firewall',
      ]),
      ...entity('role', 's1u4', [
        'Centre Manager',
        'Director',
        'IT Executive',
        'Operations Executive',
      ]),
    ],
    claims: [
      link('classhub', 'office-server', 's1u3', register, 'ClassHub runs on the office server.'),
      link(
        'shared-folders',
        'office-server',
        's1u3',
        'Shared folders Teaching materials, student files and admin records Office server IT Executive',
        'Shared folders reside on the office server.',
      ),
      link(
        'centre-website',
        'public-web-server',
        's2u1',
        'Public web server Centre website; links to BookSlot and FeeLink',
        'Centre website runs on the public web server. The diagram does not give an approval role.',
      ),
      {
        ...link(
          'classhub',
          'it-executive',
          's1u3',
          register,
          'The plan lists the IT Executive as managing ClassHub.',
        ),
        predicate: 'supported-by',
      },
      {
        key: 'permission',
        subject: 'director',
        predicate: 'authority',
        object: null,
        status: 'fact',
        value: 'Approves disconnection of the whole centre.',
        explanation: 'Check the scope of this permission.',
        evidence: [{ ref: 's1u4', quote: director }],
      },
      {
        key: 'hours',
        subject: 'classhub',
        predicate: 'rto-hours',
        object: null,
        status: 'fact',
        value: 4,
        explanation: 'This is a target, not a test result.',
        evidence: [{ ref: 's1u6', quote: target }],
      },
      {
        key: 'last-test',
        subject: 'office-server',
        predicate: 'restore-tested',
        object: null,
        status: 'unknown',
        value: null,
        explanation: 'The schedule does not record the last result.',
        evidence: [
          {
            ref: 's1u8',
            quote: 'The IT Executive is to test restoring data from backup at least once a year.',
          },
        ],
      },
      {
        key: 'exercise',
        subject: 'centre-manager',
        predicate: 'description',
        object: null,
        status: 'assumption',
        value: 'The Centre Manager is available.',
        explanation: 'For this discussion only.',
        evidence: [{ ref: 's1u4', quote: 'Centre Manager' }],
      },
    ],
  };
}

test('check the two documents in groups, correct a limit and confirm the exact reviewed version', async ({
  page,
  exerciseServer,
}, info) => {
  test.setTimeout(180000);
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  const jobs = new ExtractionJobs(store);
  const actor = store.loginIdentity('facilitator')!.actor;
  const service = new IntakeService(store);
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  const capture = async (name: string) => {
    await fits(page);
    await page.screenshot({ path: info.outputPath(name + '.png') });
  };
  try {
    jobs.claim();
    await page.goto('/?guided=1');
    await signIn(page, access('facilitator'));
    const folder = resolve('docs/organisation/example-sme-02');
    const { intakeId } = await beginOrganisation(page, async () => {}, {
      plan: resolve(folder, '02-Merlion-Incident-Response-Plan-v1.2.pdf'),
      network: resolve(folder, '01-Merlion-Network-Diagram.pdf'),
    });
    const current = () => service.get(actor, intakeId!).draft;
    const next = page.getByRole('region', { name: 'Next step after importing the plan' });
    await expect(next.getByRole('button').first()).toHaveAccessibleName('Suggest items with AI');
    await expect(next.locator('button.primary')).toHaveCount(1);
    await expect(next.getByRole('button')).toHaveCount(2);
    await expect(page.getByRole('tab', { name: '17 guiding questions' })).toBeEnabled();
    await expect(page.getByRole('tab', { name: 'People and resources (0)' })).toBeEnabled();
    await expect(next.getByRole('button', { name: /Answer five questions/ })).toBeEnabled();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture('00-import');
    await click('Suggest items with AI');
    const preview = page.getByRole('dialog', { name: 'Review AI request' });
    const scope = preview.getByRole('region', { name: 'Sources in this request' });
    await expect(scope).toContainText('2 sources in this request');
    await expect(scope.getByRole('listitem')).toHaveCount(2);
    for (const [index, source] of current().sources.entries()) {
      const line = scope.getByRole('listitem').nth(index);
      await expect(line).toContainText(source.title);
      await expect(line).toContainText(source.units.length + ' passage');
    }
    await expect(preview).toContainText('The original files are not included');
    await expect(scope.getByText(/PDF text order/).filter({ visible: true })).toHaveCount(1);
    await capture('00-preview');
    await page.setViewportSize({ width: 390, height: 844 });
    await capture('00-preview-mobile');
    await scope.getByText('All text and source details').click();
    const passages = scope.locator('details dt:text-is("Text") + dd');
    await expect(passages.first()).toBeVisible();
    expect(await passages.allTextContents()).toEqual(
      current().sources.flatMap((source) => source.units.map((unit) => unit.text)),
    );
    await page.keyboard.press('Escape');
    await expect(preview).toBeHidden();
    expect(jobs.claim()).toBeNull();
    await page.setViewportSize({ width: 1410, height: 970 });
    await click('Suggest items with AI');
    await approveAi(page, /SOURCE PACKET/);
    await expect(page.getByText('AI suggestions: Waiting to start')).toBeVisible();
    const job = jobs.claim()!;
    expect(
      jobs.complete({
        id: job.id,
        failed: false,
        output: proposal(),
        inputTokens: 1,
        outputTokens: 1,
      }),
    ).toEqual({ saved: true });
    const review = page.getByRole('region', { name: 'Organisation review' });
    const keep = (title: string) =>
      review
        .getByRole('region', { name: title, exact: true })
        .getByRole('button', { name: /^Keep these/ })
        .click();
    const count = (n: number) =>
      expect(review.getByRole('status')).toHaveText(n + ' of 24 checked');
    await count(0);
    await expect(review.getByText('3 name decisions left')).toBeVisible();
    await expect(page.locator('.intake-source-pane')).toHaveCount(0);
    await expect(review).not.toContainText(/text segment|Linked passage|Passage \d+ of/);
    await expect(page.getByRole('tab', { name: 'Review', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await capture('01-names');
    const first = review
      .getByRole('region', { name: 'Business services' })
      .getByRole('listitem')
      .first();
    const link = first.getByRole('button', { name: 'Response plan, page 3' });
    await link.click();
    const source = page.getByRole('dialog', { name: /Merlion incident response plan, page/ });
    await expect(source.locator('mark')).toHaveText('ClassHub');
    await expect(source).not.toContainText('text segment');
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
    await count(0);
    await keep('Business services');
    await count(6);
    await click('Undo last decision');
    await count(0);
    await expect(page.getByText('Unsaved review')).toHaveCount(0);
    await click('Leave out FeeLink');
    await keep('Business services');
    await keep('Systems and equipment');
    await count(12);
    expect(current().entities.every((row) => row.review === 'pending')).toBe(true);
    await click('Save progress');
    await expect(page.getByLabel('Reason for these changes')).toBeFocused();
    await page
      .getByLabel('Reason for these changes')
      .fill('Focus on records, not billing. Check responsibilities separately.');
    await click('Save review');
    await expect(page.getByText('Source review draft saved.')).toBeVisible();
    expect(current().entities.filter((row) => row.review === 'accepted')).toHaveLength(11);
    expect(current().entities.find((row) => row.name === 'FeeLink')?.review).toBe('rejected');
    expect(current().claims.every((row) => row.review === 'pending')).toBe(true);
    await page.reload();
    await page.getByRole('button', { name: /Merlion Education Tampines.*Awaiting review/ }).click();
    await count(12);
    await page.setViewportSize({ width: 390, height: 844 });
    await capture('02-mobile');
    await keep('People and roles');
    await count(16);
    await expect(review.getByText('8 statement decisions left')).toBeVisible();
    const separate = review.getByRole('region', { name: 'Check separately' });
    const row = (text: string) => separate.getByRole('listitem').filter({ hasText: text });
    // A table or diagram in plain text can put unrelated names next to each other.
    await expect(review.getByRole('button', { name: /^Keep these/ })).toHaveCount(0);
    await expect(separate.getByRole('listitem')).toHaveCount(8);
    await expect(separate.getByRole('heading', { name: 'Office server' })).toBeVisible();
    const dependency = row('ClassHub runs on the office server.');
    await expect(
      dependency.getByText('ClassHub runs on the office server.', { exact: true }),
    ).toBeVisible();
    await expect(dependency.getByText(/ClassHub depends on Office server/)).toBeHidden();
    await dependency.getByText('Full suggestion').click();
    await expect(
      dependency.getByText(
        'ClassHub depends on Office server. ClassHub runs on the office server.',
      ),
    ).toBeVisible();
    await dependency.getByText('Full suggestion').click();
    await expect(row('Shared folders reside').getByText('Full suggestion')).toBeVisible();
    await expect(
      row('Centre website depends on').getByText(/does not give an approval role/),
    ).toBeVisible();
    await expect(row('Centre website depends on').getByText('Full suggestion')).toHaveCount(0);
    await count(16);
    await expect(row('disconnection').getByRole('button', { name: 'Keep' })).toHaveCount(0);
    await expect(row('disconnection')).toContainText('Keep that limit');
    await expect(row('disconnection').locator('blockquote')).toHaveText(director);
    await capture('03-exceptions-mobile');
    const authoritySource = row('disconnection').getByRole('button', {
      name: 'Response plan, page 4',
    });
    await authoritySource.click();
    await expect(source.locator('mark')).toHaveText(director);
    await expect(source.locator('mark')).toBeInViewport();
    await capture('03-source-mobile');
    await click('Close source');
    await expect(authoritySource).toBeFocused();
    await row('Target time').getByRole('button', { name: 'Keep', exact: true }).click();
    await expect(row('The schedule does not record')).toBeFocused();
    await expect(row('The schedule does not record')).toBeInViewport();
    await page.setViewportSize({ width: 1410, height: 970 });
    await authoritySource.click();
    await expect(source.locator('mark')).toHaveText(director);
    await click('Close source');
    await review.evaluate((element) => element.scrollIntoView({ block: 'start' }));
    await capture('04-exceptions');
    await click('Mark as a proposal');
    await expect(row('disconnection')).toBeFocused();
    await expect(
      row('disconnection').getByRole('button', { name: 'Keep as proposal' }),
    ).toBeVisible();
    await count(17);
    await row('disconnection')
      .getByRole('button', { name: /^Edit / })
      .click();
    const correction = 'Approves disconnecting the centre from the internet.';
    await page.getByLabel('Statement evidence status 5').selectOption('fact');
    await expect(page.locator('.intake-source-pane mark')).toHaveText(director);
    await expect(page.getByLabel('Source location').locator('option:checked')).toHaveText('Page 4');
    await expect(page.locator('.intake-content')).not.toContainText('text segment');
    await page.getByLabel('Statement value 5').fill(correction);
    await page
      .getByLabel('Statement explanation 5')
      .fill('The permission is limited to the internet connection.');
    await click('Back to review');
    await expect(row('from the internet')).toBeFocused();
    for (const phrase of [
      'from the internet',
      'Support for ClassHub',
      'ClassHub depends on',
      'Shared folders depends on',
      'Centre website depends on',
    ]) {
      await row(phrase).getByRole('button', { name: 'Keep', exact: true }).click();
    }
    await click('Keep as unknown');
    await click('Keep as assumption');
    await count(24);
    await expect(review.getByText(/The schedule does not record/)).toBeVisible();
    await expect(review.getByText(/Working assumption/)).toBeVisible();
    await expect(review.getByText('Left out (1)')).toBeVisible();
    await capture('05-summary');
    const confirm = page.getByRole('button', { name: 'Confirm and use this version' });
    await expect(confirm).toBeDisabled();
    await page
      .getByLabel('Reason for these changes')
      .fill('Restored the internet limit and checked the open test result.');
    await click('Save review');
    const details = page.getByRole('region', { name: 'Complete the exercise details' });
    await page.getByLabel(/Which business service would be disrupted/).fill('ClassHub');
    await expect(details.getByText(/suppliers?/i).filter({ visible: true })).toHaveCount(0);
    await details.getByText('What is missing for each scenario?').click();
    await expect(details.getByText(/suppliers?/i).first()).toBeVisible();
    await details.getByText('What is missing for each scenario?').click();
    await page
      .getByLabel(/Which internal role directly supports Office server/)
      .fill('IT Executive');
    await page.getByLabel(/I checked these statements/).check();
    await click('Accept answers');
    await expect(page.getByLabel(/The reviewer has checked/)).toBeDisabled();
    await page.getByLabel('Reason for statement 5').selectOption('corrected');
    const note = page.getByRole('textbox', { name: /Which role should be contacted/ });
    const acknowledge = page.getByLabel(/The reviewer has checked/);
    const original =
      'Staff tell the Centre Manager immediately, in person or by phone. If the Centre Manager cannot be reached, report directly to the Director. Outside office hours, call the Centre Manager. This changes who receives the report, not who can approve a change.';
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(note).toHaveAccessibleDescription('0 / 240 characters');
    await note.focus();
    await page.keyboard.insertText(original);
    await expect(note).toHaveValue(original);
    await expect(note).toHaveAttribute('aria-invalid', 'true');
    await expect(note).toHaveAccessibleDescription(
      'Shorten this note by 14 characters. 254 / 240 characters',
    );
    await expect(acknowledge).toBeDisabled();
    await expect(confirm).toBeDisabled();
    await note.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await capture('06-note-mobile');
    await page.setViewportSize({ width: 1410, height: 970 });
    await note.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await capture('06-note');
    const revised = original.replace(
      'This changes who receives the report',
      'It changes who is told',
    );
    await note.fill(revised);
    await expect(note).toHaveAccessibleDescription('240 / 240 characters');
    await acknowledge.check();
    await note.fill(revised + '!');
    await expect(note).toHaveAccessibleDescription(
      'Shorten this note by 1 character. 241 / 240 characters',
    );
    await expect(acknowledge).not.toBeChecked();
    await expect(confirm).toBeDisabled();
    await note.fill(revised);
    await acknowledge.check();
    expect(current().confirmedProfile).toBeNull();
    expect(current().exerciseNotes).toBeUndefined();
    await capture('06-before-confirm');
    await confirm.click();
    await expect(page.getByRole('radio', { name: 'Draft with AI' })).toBeChecked();
    const final = current();
    expect(final.exerciseNotes).toEqual([
      { topic: 'escalation', status: 'reported', detail: revised },
    ]);
    const ref = final.confirmedProfile!;
    const environment = store.profile(ref.profileId, ref.revisionId)!.profile.environment!;
    expect(environment.entities).toHaveLength(15);
    expect(environment.entities.map((item) => item.name)).not.toContain('FeeLink');
    expect(environment.claims).toHaveLength(9);
    expect(environment.claims[0]).toMatchObject({
      predicate: 'depends-on',
      explanation: 'ClassHub runs on the office server.',
      evidence: [{ excerpt: register }],
    });
    expect(environment.claims[4]).toMatchObject({
      value: correction,
      status: 'fact',
      evidence: [{ excerpt: director, locator: 'page 4; text segment 1' }],
    });
    expect(environment.claims[6]?.status).toBe('unknown');
    expect(environment.claims[7]?.status).toBe('assumption');
    expect(environment.claims[8]?.evidence[0]?.sourceId).toBe(final.sources.at(-1)?.id);
    expect(final.planReview).toEqual([
      { claimId: environment.claims[4]!.id, decision: 'corrected' },
    ]);
    await page.getByRole('radio', { name: /without AI/ }).check();
    await prepareOffline(page, async () => {}, true, 'ClassHub relies on Office server');
    await classHubJourney(
      page,
      access('facilitator'),
      async (step) => {
        if (step === 'overview') await capture('07-package');
        if (step === 'waiting') await capture('07-waiting');
        if (step === 'participant') {
          await expect(page.locator('.participant-shell')).not.toContainText(
            /Focus on records|Restored the internet limit|Organisation summary|Changes to plan statements|It changes who is told/,
          );
        }
        if (step === 'reviewed') await capture('08-report');
      },
      'prepared',
    );
  } finally {
    store.close();
  }
});

// A separate volume check, not a replay of the live Merlion suggestions.
test('63 suggestions: direct links can share a decision but duties and conflicting times cannot', async ({
  page,
  exerciseServer,
}, info) => {
  test.setTimeout(60000);
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const service = new IntakeService(store);
    const actor = store.loginIdentity('facilitator')!.actor;
    const created = service.create(actor, {
      commandId: 'create',
      organisationName: 'Practice print shop',
      exerciseAim: 'Agree recovery priorities',
      synthetic: true,
    });
    const { id } = created.draft;
    const names = [
      'Estimating',
      'Design work',
      'Printing',
      'Finishing',
      'Packing',
      'Stock control',
      'Order collection',
      'Dispatch',
      'Invoicing',
      'Customer support',
      'Purchasing',
      'Payroll',
      'Quote server',
      'Design drive',
      'Print queue',
      'Production drive',
      'Label printer',
      'Stock database',
      'Collection desk',
      'Dispatch portal',
      'Accounts server',
      'Help desk',
      'Studio lead',
      'Shop manager',
      'Dispatcher',
      'Accounts lead',
      'IT lead',
      'Director',
    ];
    const statements: Omit<Proposal['claims'][number], 'review' | 'evidence' | 'status' | 'id'>[] =
      [];
    for (let i = 0; i < 12; i++) {
      const server = 12 + (i === 10 ? 5 : i === 11 ? 8 : i);
      statements.push({
        subjectId: 'n' + i,
        predicate: 'depends-on',
        objectId: 'n' + server,
        value: null,
        explanation: names[i] + ' relies on ' + names[server] + '.',
      });
      statements.push({
        subjectId: 'n' + i,
        predicate: 'rto-hours',
        objectId: null,
        value: 4,
        explanation: 'The target for ' + names[i] + ' is four hours.',
      });
      if (i < 10)
        statements.push({
          subjectId: 'n' + server,
          predicate: 'supported-by',
          objectId: 'n26',
          value: null,
          explanation: 'The IT lead supports ' + names[server] + '.',
        });
    }
    statements.push({
      subjectId: 'n0',
      predicate: 'rto-hours',
      objectId: null,
      value: 8,
      explanation: 'A previous target for Estimating was eight hours.',
    });
    const lines = [...names, ...statements.map((s) => s.explanation)];
    const source = await service.upload(actor, id, {
      commandId: 'upload',
      expectedRevision: 1,
      expectedHash: created.contentHash,
      title: 'Practice plan',
      kind: 'irp',
      version: '1',
      format: 'text',
      content: Buffer.from(lines.join('\n')).toString('base64'),
      synthetic: true,
    });
    const evidence = (i: number) => [
      { sourceId: source.draft.sources[0]!.id, locator: 'line ' + (i + 1), excerpt: lines[i]! },
    ];
    const proposed = service.addProposal(
      actor,
      id,
      {
        commandId: 'suggest',
        expectedRevision: 2,
        expectedHash: source.contentHash,
      },
      {
        entities: names.map((name, i) => ({
          id: 'n' + i,
          kind: i < 12 ? 'service' : i < 22 ? 'system' : 'role',
          name,
          review: 'pending',
          evidence: evidence(i),
        })),
        claims: statements.map((s, i) => ({
          ...s,
          id: 's' + i,
          status: 'fact',
          review: 'pending',
          evidence: evidence(i + names.length),
        })),
      },
    );
    await page.goto('/?guided=1');
    await signIn(page, access('facilitator'));
    await page.getByRole('button', { name: /Practice print shop.*Awaiting review/ }).click();
    const review = page.getByRole('region', { name: 'Organisation review' });
    const keep = review.getByRole('button', { name: /^Keep these/ });
    const progress = (n: number) =>
      expect(review.getByRole('status')).toHaveText(n + ' of 63 checked');
    await progress(0);
    await expect(keep).toHaveCount(5);
    for (const n of [6, 12, 18, 22, 28]) {
      await keep.first().click();
      await progress(n);
    }
    await expect(keep).toHaveCount(2);
    await expect(
      review
        .getByRole('region', { name: 'Service dependencies' })
        .first()
        .locator('blockquote:visible'),
    ).toHaveCount(6);
    await fits(page);
    await page.screenshot({ path: info.outputPath('09-dependencies.png') });
    await keep.first().click();
    await progress(34);
    await keep.first().click();
    await progress(40);
    await expect(keep).toHaveCount(0);
    const separate = review.getByRole('region', { name: 'Check separately' });
    await expect(separate.getByRole('listitem')).toHaveCount(23);
    await expect(separate.getByText(/entries disagree: 4 hours and 8 hours/).first()).toBeVisible();
    await page.screenshot({ path: info.outputPath('10-conflict.png') });
    await expect(
      separate.getByRole('listitem').first().getByRole('button', { name: 'Keep' }),
    ).toHaveCount(0);
    await separate.getByRole('button', { name: /^Leave out .*8 hours/ }).click();
    await expect(separate.getByText(/entries disagree/)).toHaveCount(0);
    for (let i = 0; i < 22; i++)
      await separate.getByRole('button', { name: 'Keep', exact: true }).first().click();
    await progress(63);
    await page
      .getByLabel('Reason for these changes')
      .fill('Used the current four-hour target, not the previous eight hours.');
    await page.getByRole('button', { name: 'Save review' }).click();
    await expect(page.getByText('Source review draft saved.')).toBeVisible();
    const actual = service.get(actor, id);
    expect(actual.draft.entities).toEqual(
      proposed.draft.entities.map((e) => ({ ...e, review: 'accepted' })),
    );
    expect(actual.draft.claims).toEqual(
      proposed.draft.claims.map((s, i) => ({ ...s, review: i === 34 ? 'rejected' : 'accepted' })),
    );
    expect(actual.draft.confirmedProfile).toBeNull();
    expect(actual.planChanges).toHaveLength(1);
    await expect(page.getByRole('button', { name: 'Confirm and use this version' })).toBeDisabled();
    await review.locator('summary').filter({ hasText: 'Business services (12)' }).click();
    await review.getByRole('button', { name: 'Review again: Estimating', exact: true }).click();
    await progress(60);
    await expect(keep).toHaveCount(0);
    await review.getByRole('button', { name: 'Leave out Estimating', exact: true }).click();
    await progress(61);
    await expect(separate.getByText(/Estimating was left out/)).toHaveCount(2);
    await expect(separate.getByRole('button', { name: 'Keep', exact: true })).toHaveCount(0);
    expect(service.get(actor, id).draft).toEqual(actual.draft);
  } finally {
    store.close();
  }
});

test('a clipped question stays pending when the facilitator keeps other dependencies', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const service = new IntakeService(store);
    const actor = store.loginIdentity('facilitator')!.actor;
    const created = service.create(actor, {
      commandId: 'create',
      organisationName: 'Practice office',
      exerciseAim: 'Keep essential work running',
      synthetic: true,
    });
    const { id } = created.draft;
    const names = ['Bookings', 'Payroll', 'Billing'];
    const quotes = names.map((name) => name + ' depends on Office server');
    const question = quotes[0] + '? No, bookings moved to another system.';
    const source = await service.upload(actor, id, {
      commandId: 'upload',
      expectedRevision: created.draft.revision,
      expectedHash: created.contentHash,
      title: 'Office response plan',
      kind: 'irp',
      version: '1',
      format: 'text',
      content: Buffer.from([question, ...quotes.slice(1)].join('\n')).toString('base64'),
      synthetic: true,
    });
    const evidence = (index: number, excerpt: string) => [
      { sourceId: source.draft.sources[0]!.id, locator: 'line ' + (index + 1), excerpt },
    ];
    service.review(actor, id, {
      commandId: 'review',
      expectedRevision: source.draft.revision,
      expectedHash: source.contentHash,
      organisationName: source.draft.organisationName,
      rationale: 'Checked names. The links still need review.',
      entities: [...names, 'Office server'].map((name, i) => ({
        id: 'n' + i,
        kind: i === names.length ? 'system' : 'service',
        name,
        review: 'accepted',
        evidence: evidence(i === names.length ? 1 : i, name),
      })),
      claims: quotes.map((excerpt, i) => ({
        id: 's' + i,
        subjectId: 'n' + i,
        predicate: 'depends-on',
        objectId: 'n3',
        status: 'fact',
        value: null,
        review: 'pending',
        explanation: excerpt,
        evidence: evidence(i, excerpt),
      })),
    });
    await page.goto('/?guided=1');
    await signIn(page, access('facilitator'));
    await page.getByRole('button', { name: /Practice office.*Awaiting review/ }).click();
    const group = page.getByRole('region', { name: 'Service dependencies' });
    await expect(group.locator('blockquote')).toHaveText(quotes.slice(1));
    await group.getByRole('button', { name: 'Keep these 2 dependencies' }).click();
    const separate = page.getByRole('region', { name: 'Check separately' });
    await separate.getByRole('button', { name: 'Response plan, line 1' }).click();
    await expect(page.getByRole('dialog').locator('pre')).toHaveText(question);
    await page.getByRole('button', { name: 'Close source' }).click();
    await page.getByLabel('Reason for these changes').fill('Check where bookings moved.');
    await page.getByRole('button', { name: 'Save review' }).click();
    await expect(page.getByText('Source review draft saved.')).toBeVisible();
    expect(service.get(actor, id).draft.claims.map((c) => c.review)).toEqual([
      'pending',
      'accepted',
      'accepted',
    ]);
    await separate.getByRole('button', { name: /^Leave out Bookings/ }).click();
    await expect(page.getByText('Left out (1)')).toBeVisible();
  } finally {
    store.close();
  }
});
