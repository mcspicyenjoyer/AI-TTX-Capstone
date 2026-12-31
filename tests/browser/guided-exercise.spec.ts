import { test, expect, access } from './exercise-fixture.js';
import { resolve } from 'node:path';
import { classHubJourney, newOrganisation, approvePackage, signIn } from './guided-journey.js';

// Temporary codes and private notes must not end up in a retained trace.
test.use({ trace: 'off', screenshot: 'off', actionTimeout: 9000 });

test.describe('AI-assisted start', () => {
  test.use({ subscriptionEnabled: true });

  test('saving an incomplete review asks only for missing support before confirmation', async ({
    page,
  }, info) => {
    test.setTimeout(60000);
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
    await page.goto('/?guided=1');
    await signIn(page, access('facilitator'));
    await click('Prepare a new exercise');
    await page.getByLabel('Organisation name').fill('Fictional Hall');
    await page.getByLabel(/What will you start with/).selectOption('answers');
    await page
      .getByLabel(/What do you want the team/)
      .selectOption({ label: 'Agree who to contact first' });
    await page.getByLabel(/This is an exercise organisation/).check();
    await click('Continue');
    await page.getByLabel(/Which business service/).fill('Hall bookings');
    await page.getByLabel(/Which shared file system/).fill('Office server');
    await page.getByLabel(/Which internal role/).fill('IT support');
    await page.getByLabel(/Which role represents/).fill('Reception');
    await page.getByLabel(/Which other role/).fill('Duty manager');
    await page.getByLabel(/I checked these statements/).check();
    await click('Accept answers');
    await expect(page.getByLabel('Answer for Escalation')).toBeVisible();
    await page.getByRole('tab', { name: /Statements/ }).click();
    await page.getByLabel('Statement review decision 2').selectOption('rejected');
    await page
      .getByLabel('Reason for these changes')
      .fill('Check the server assignment separately.');
    await click('Save review');

    const details = page.getByRole('region', { name: 'Complete the exercise details' });
    const support = details.getByLabel('Which internal role directly supports Office server?');
    const confirm = page.getByRole('button', { name: 'Confirm and use this version' });
    await expect(details).toBeFocused();
    await expect(details.getByRole('combobox')).toHaveCount(1);
    await expect(details.getByText(/suppliers?/i).filter({ visible: true })).toHaveCount(0);
    await expect(support).toHaveValue('');
    await expect(page.getByLabel('Answer for Escalation')).toHaveCount(0);
    await expect(page.getByLabel(/The reviewer has checked the sources/)).toBeDisabled();
    await expect(confirm).toBeDisabled();
    await page.screenshot({ path: info.outputPath('missing-support.png') });
    await page.reload();
    await page.getByRole('button', { name: /Fictional Hall.*Awaiting review/ }).click();
    await expect(support).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await support.fill('IT support');
    await expect(details).toContainText('IT support directly supports Office server.');
    await expect(page.getByRole('tab', { name: /Statements/ })).toBeDisabled();
    await expect(confirm).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath('check-answer.png') });
    await click('Discard answers');
    await expect(support).toHaveValue('');
    await support.fill('IT support');
    await page.getByLabel(/I checked these statements/).check();
    const added = page.waitForRequest((r) => r.url().endsWith('/answers'));
    await click('Accept answers');
    expect((await added).postDataJSON().answers).toEqual({ support: 'IT support' });
    await expect(details).toHaveCount(0);
    await expect(confirm).toBeDisabled();
    await page.getByLabel('Answer for Escalation').selectOption({ label: 'Unknown' });
    await page.getByLabel(/The reviewer has checked the sources/).check();
    const confirmation = page.waitForRequest((r) => r.url().endsWith('/confirm'));
    await click('Confirm and use this version');
    expect((await confirmation).postDataJSON().forExercise).toBe(true);
    await expect(page.getByRole('radio', { name: 'Draft with AI' })).toBeChecked();
    await expect(page.getByRole('radio', { name: /without AI/ })).toBeVisible();
  });

  test('AI leads from an empty installation but the facilitator can cancel and prepare offline', async ({
    page,
  }, info) => {
    test.setTimeout(65000);
    const requests: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST') requests.push(new URL(request.url()).pathname);
    });
    await page.goto('/?guided=1');
    await signIn(page, access('facilitator'));
    await expect(page.locator('.guide-options button').first()).toHaveAccessibleName(
      'Prepare a new exercise',
    );
    await expect(page.locator('.guide-start')).toContainText('AI assistance is on');
    await page.screenshot({ path: info.outputPath('start-with-ai.png') });
    await newOrganisation(page, async (step) => {
      if (step !== 'draft-method') return;
      const ai = page.getByRole('radio', { name: 'Draft with AI' });
      const manual = page.getByRole('radio', { name: /without AI/ });
      await expect(ai).toBeChecked();
      await expect(manual).not.toBeChecked();
      await expect(page.getByRole('radio', { name: /Use Suspected ransomware/i })).toBeChecked();
      await page.screenshot({ path: info.outputPath('draft-with-ai.png') });
      await expect(page.getByRole('button', { name: 'Prepare offline draft' })).toHaveCount(0);
      await page.getByRole('button', { name: 'Review AI request' }).click();
      const dialog = page.getByRole('dialog', { name: 'Review AI request' });
      await expect(dialog).toContainText('ChatGPT subscription via Codex');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(ai).toBeChecked();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await manual.check();
      await expect(page.getByRole('button', { name: 'Prepare offline draft' })).toBeVisible();
    });
    expect(requests).toContain('/api/packages/template');
    expect(requests).not.toContain('/api/packages');
    expect(requests.some((path) => path.endsWith('/extract'))).toBe(false);
  });
});

test('switching organisations offers both unfinished drafts again without starting duplicates', async ({
  page,
}) => {
  test.setTimeout(60000);
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  const openClassHub = async () => {
    await click('Try the ClassHub example');
    await page.getByLabel(/I reviewed the organisation/).check();
    await click('Confirm and use this version');
  };
  const created: string[] = [];
  page.on('response', (r) => {
    if (r.ok() && r.request().method() === 'POST' && r.url().endsWith('/packages/example'))
      created.push('example');
  });
  await page.goto('/?guided=1');
  await signIn(page, access('facilitator'));
  await openClassHub();
  await click('Review updates');
  await click('Accept and next');
  await expect(page.getByText('1 of 11 entries accepted', { exact: true })).toBeVisible();
  await click('Back to start');
  await newOrganisation(page, async () => {});
  await click('Back to start');
  await openClassHub();
  await expect(
    page.getByRole('heading', { name: 'Continue a draft or start another?' }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Merlion.*1 of 11 entries accepted/ }).click();
  await click('Review updates');
  await expect(page.getByText('1 of 11 entries accepted', { exact: true })).toBeVisible();
  await click('Back to start');
  await page.getByRole('button', { name: /Atlas Hall Bookings.*Confirmed/ }).click();
  await click('Use this version for the exercise');
  await expect(page.getByRole('button', { name: 'Start another draft' })).toBeVisible();
  await page.getByRole('button', { name: /Atlas Hall Bookings.*0 of 11 entries accepted/ }).click();
  await expect(page.getByRole('button', { name: 'Review updates' })).toBeEnabled();
  await expect(page.locator('main')).not.toContainText(/ClassHub|Merlion/);
  expect(created).toEqual(['example']);
});

test('guided ClassHub from first choice to a saved and reviewed report on one computer', async ({
  page,
}) => {
  test.setTimeout(150000);
  await page.goto('/?guided=1');
  const code = access('facilitator');
  await signIn(page, code);
  await classHubJourney(page, code, async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
});

test('a new fictional organisation reaches its own offline briefing without a file handoff or restart', async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.setViewportSize({ width: 390, height: 844 });
  const check = async (step: string) => {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      step,
    ).toBe(true);
  };
  await page.goto('/?guided=1');
  await signIn(page, access('facilitator'));
  await expect(page.locator('.guide-start')).toContainText('AI is off');
  await expect(page.locator('.guide-options button').first()).toHaveAccessibleName(
    'Try the ClassHub example',
  );
  await newOrganisation(page, check);
  await approvePackage(page, check);
  await expect(page.locator('body')).toContainText('Atlas Hall Bookings');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Confirm briefing and start' })).toBeDisabled();
  await page.getByRole('button', { name: 'Back to start' }).click();
  await expect(
    page.getByRole('button', { name: /^Brief team for .*Atlas Hall Bookings/ }),
  ).toBeVisible();
});

test('the two ClassHub PDFs stay distinct from reported answers and require a plan choice', async ({
  page,
}) => {
  await page.goto('/?guided=1');
  await signIn(page, access('facilitator'));
  const folder = resolve('docs/organisation/example-sme-02');
  await newOrganisation(
    page,
    async (step) => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        step,
      ).toBe(true);
    },
    {
      plan: resolve(folder, '02-Merlion-Incident-Response-Plan-v1.2.pdf'),
      network: resolve(folder, '01-Merlion-Network-Diagram.pdf'),
    },
  );
  await expect(page.getByRole('button', { name: 'Review updates' })).toBeEnabled();
  await page.getByRole('button', { name: 'Back to start' }).click();
  await page.getByRole('button', { name: /Review draft/ }).click();
  await expect(page.locator('main')).toContainText('Plan: Merlion incident response plan / 1.2');
});

test('a second facilitator tab replacing shared passes removes the previous set from view', async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  await page.goto('/?guided=1');
  await signIn(page, access('facilitator'));
  await page.getByRole('button', { name: 'Try the ClassHub example' }).click();
  await page.getByLabel(/I reviewed the organisation/).check();
  await page.getByRole('button', { name: 'Confirm and use this version' }).click();
  await approvePackage(page, async () => {});
  await page.getByRole('button', { name: 'Create participant passes' }).click();
  const reveal = page.getByRole('button', { name: /^Show pass for / });
  await expect(reveal).toHaveCount(3);
  const other = await context.newPage();
  await other.goto(page.url());
  other.once('dialog', (dialog) => dialog.accept());
  await other.getByRole('button', { name: 'Replace participant passes' }).click();
  await expect(other.getByRole('button', { name: /^Show pass for / })).toHaveCount(3);
  await expect(reveal).toHaveCount(0, { timeout: 12000 });
  await expect(page.getByRole('button', { name: 'Replace participant passes' })).toBeEnabled();
});

test('changing hands clears sign-in fields and locks existing tabs, including a delayed session check', async ({
  page,
  context,
}) => {
  const first = await context.newPage();
  await first.goto('/?guided=1');
  const field = first.getByLabel('Access code', { exact: true });
  await field.fill('unsent test value');
  await page.goto('/?guided=1');
  await signIn(page, access('facilitator'));
  await expect(field).toHaveValue('');
  await expect(first.getByRole('alert')).toContainText('handed over');
  const ordinary = await context.newPage();
  await ordinary.goto('/');
  const signOut = ordinary.getByRole('button', { name: 'Sign out', exact: true });
  await expect(signOut).toBeVisible();
  const late = await context.newPage();
  let hold!: () => void;
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    hold = resolve;
  });
  const resume = new Promise<void>((resolve) => {
    release = resolve;
  });
  await late.route('**/api/me', async (route) => {
    const response = await route.fetch();
    hold();
    await resume;
    await route.fulfill({ response });
  });
  await late.goto('/?guided=1');
  await held;
  try {
    await signOut.click();
    await expect(page.locator('.login-form')).toBeVisible();
    await expect(late.locator('.login-form')).toBeVisible();
  } finally {
    release();
  }
  await late.waitForLoadState('networkidle');
  for (const tab of [page, ordinary, late]) {
    await expect(tab.locator('.login-form')).toBeVisible();
    await expect(tab.locator('.guide-shell,.workspace')).toHaveCount(0);
  }
});

test('an earlier window hides the private view until the same account is verified again', async ({
  page,
}) => {
  await page.goto('/?guided=1');
  await signIn(page, access('facilitator'));
  await page.getByRole('button', { name: 'Prepare a new exercise' }).click();
  const name = page.getByLabel('Organisation name', { exact: true });
  await name.fill('Unsubmitted example');
  const suspend = () =>
    page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })),
    );
  const resume = () =>
    page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
    );
  await suspend();
  await expect(name).toBeHidden();
  await page.route('**/api/me', (route) => route.abort(), { times: 1 });
  await resume();
  await expect(page.getByText(/Cannot reach this exercise/)).toBeVisible();
  await expect(name).toBeHidden();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(name).toBeVisible();
  await expect(name).toHaveValue('Unsubmitted example');
  await suspend();
  await page.context().clearCookies();
  await resume();
  await expect(page.locator('.login-form')).toBeVisible();
  await expect(name).toHaveCount(0);
});
