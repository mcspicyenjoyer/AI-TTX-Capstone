import { test, expect, prepare, login, access, fits } from './exercise-fixture.js';

test('team response, exact retry, revision, private facilitator review and explicit completion', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1080 });
  await prepare(page, baseURL!);
  await page.getByRole('button', { name: 'Send to selected inboxes', exact: true }).click();
  const participantContext = await browser.newContext({ baseURL });
  const observerContext = await browser.newContext({ baseURL });
  try {
    const participant = await participantContext.newPage();
    const observer = await observerContext.newPage();
    for (const target of [participant, observer])
      target.on('pageerror', (error) => errors.push(error.message));
    await login(participant, 'participant');
    await login(observer, 'observer');
    await participant
      .getByLabel('What will the team do, and who will do it?', { exact: true })
      .fill('Compare affected project files and notify the controller.');
    await participant
      .getByLabel('Why did you choose this?', { exact: true })
      .fill('Discuss scope before proposing a change.');
    await participant
      .getByLabel('What else do you need to know? (optional)', { exact: true })
      .fill('Which other projects are affected?');
    let posts = 0;
    let original: string | null = null;
    await participant.route('**/team-responses', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }
      posts++;
      original = route.request().postData();
      expect((await route.fetch()).status()).toBe(200);
      await route.abort('failed');
    });
    await participant.getByRole('button', { name: 'Submit team response', exact: true }).click();
    await expect(
      participant.getByRole('button', { name: 'Retry saving the response', exact: true }),
    ).toBeVisible();
    await participant.waitForTimeout(5500);
    expect(posts).toBe(1);
    await participant.unroute('**/team-responses');
    await participant.route('**/team-responses', async (route) => {
      if (route.request().method() === 'POST') expect(route.request().postData()).toBe(original);
      await route.continue();
    });
    await participant
      .getByRole('button', { name: 'Retry saving the response', exact: true })
      .click();
    await expect(participant.locator('.saved-response')).toContainText(
      'Compare affected project files',
    );
    await expect(observer.locator('.saved-response')).toContainText(
      'Compare affected project files',
      { timeout: 12000 },
    );
    await expect(observer.getByText('No updates sent to you yet.', { exact: true })).toBeVisible();
    await expect(
      observer.getByRole('heading', { name: 'File access report', exact: true }),
    ).toHaveCount(0);
    await observer.getByRole('button', { name: 'Edit the saved response', exact: true }).click();
    await observer
      .getByLabel('What will the team do, and who will do it?', { exact: true })
      .fill('Compare scope and preserve the reported details for the team.');
    await observer.getByRole('button', { name: 'Submit team response', exact: true }).click();
    await expect(observer.locator('.saved-response')).toContainText('Version 2');
    await expect(
      page
        .locator('.outcomes')
        .getByText('Compare scope and preserve the reported details for the team.', { exact: true })
        .first(),
    ).toBeVisible({ timeout: 12000 });
    await expect(
      page
        .getByRole('region', { name: 'Update 1', exact: true })
        .getByRole('heading', { name: 'Update 1', exact: true }),
    ).toBeVisible();
    await participant.getByRole('button', { name: 'Refresh team responses', exact: true }).click();
    await participant.setViewportSize({ width: 1440, height: 1080 });
    await fits(participant);
    await participant
      .locator('.participant-run')
      .screenshot({ path: testInfo.outputPath('team-response-desktop.png') });
    await participant.setViewportSize({ width: 390, height: 844 });
    await fits(participant);
    await participant
      .locator('.participant-run')
      .screenshot({ path: testInfo.outputPath('team-response-mobile.png') });

    await page
      .getByLabel('What did the team decide?', { exact: true })
      .fill('PRIVATE REVIEW: the team proposed actions; none were performed.');
    await page
      .getByLabel('What is still unresolved?', { exact: true })
      .fill('Affected scope remains uncertain.');
    await page.getByRole('button', { name: 'Use latest version', exact: true }).click();
    await page.getByRole('button', { name: 'Save facilitator review', exact: true }).click();
    await expect(page.locator('.outcomes')).toContainText('PRIVATE REVIEW:');
    await page
      .getByLabel('Why can you close this update?', { exact: true })
      .fill('Close the discussion and carry the scope gap.');
    await page.getByRole('button', { name: 'Close update', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Complete exercise', exact: true }),
    ).toBeDisabled();
    await page
      .getByLabel('Why is the exercise ready to end?', { exact: true })
      .fill('One engineering position completed with a recorded gap, not a recovery verdict.');
    await page.getByRole('button', { name: 'Complete exercise', exact: true }).click();
    await expect(page.locator('.outcomes')).toContainText('Exercise completed:');
    await page.reload();
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await expect(page.locator('.outcomes')).toContainText(
      'Close the discussion and carry the scope gap.',
    );
    await expect(page.locator('.outcomes')).toContainText('Exercise completed:');
    await expect(page.getByRole('button', { name: 'Resume exercise', exact: true })).toHaveCount(0);
    for (const target of [participant, observer]) {
      await target.getByRole('button', { name: 'Refresh team responses', exact: true }).click();
      await expect(
        target.getByLabel('What will the team do, and who will do it?', { exact: true }),
      ).toHaveCount(0);
      const projection = await target.request.get(
        '/api/tracks/technical/runs/technical-check-01/team-responses',
      );
      expect(await projection.text()).not.toContain('PRIVATE REVIEW');
      expect(await projection.text()).not.toContain('dispositions');
    }
    await fits(page);
    await page
      .locator('.outcomes')
      .screenshot({ path: testInfo.outputPath('completed-outcomes-desktop.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await fits(page);
    await page
      .locator('.outcomes')
      .screenshot({ path: testInfo.outputPath('completed-outcomes-mobile.png') });
    expect(errors).toEqual([]);
  } finally {
    await participantContext.close();
    await observerContext.close();
  }
});

test('an oversized review paste leaves the draft intact and a fitting replacement keeps its ending', async ({
  page,
  baseURL,
}, testInfo) => {
  await prepare(page, baseURL!);
  await page.getByRole('button', { name: 'Send to selected inboxes', exact: true }).click();
  const observation = page.getByLabel('What did the team decide?', { exact: true });
  const limits = page.getByText('3,000-character limit reached.', { exact: true });
  const warning = page.getByText('Paste cancelled. Your text is unchanged.', { exact: false });
  // Exercise the real paste handler without reading or replacing the system clipboard.
  async function paste(text: string) {
    const allowed = await observation.evaluate((field, text) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', text);
      return field.dispatchEvent(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
      );
    }, text);
    if (allowed) await page.keyboard.insertText(text.replace(/\r\n?/g, '\n'));
    return allowed;
  }
  const original = 'Hold until the director agrees.';
  await observation.fill(original);
  await observation.press('End');
  expect(await paste('x'.repeat(3001 - original.length))).toBe(false);
  await expect(observation).toHaveValue(original);
  await expect(warning).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await observation.locator('..').screenshot({ path: testInfo.outputPath('paste-warning.png') });
  await observation.selectText();
  const prefix = 'Discuss. '.repeat(329).padEnd(2999 - original.length);
  expect(await paste(prefix + '\r\n' + original)).toBe(true);
  await expect(warning).toHaveCount(0);
  await expect(limits).toBeVisible();
  await observation.press('End');
  await observation.press('Z');
  await expect(observation).toHaveValue(prefix + '\n' + original);
  await fits(page);
  await observation.press('Backspace');
  await expect(limits).toHaveCount(0);
  await expect(observation).toHaveAccessibleDescription('1 character left');
  await observation.fill('');
  await expect(observation).toHaveAccessibleDescription('');
});

test('unsaved exercise input asks before leaving and keeps the draft when the user stays', async ({
  page,
  browser,
  baseURL,
}) => {
  await prepare(page, baseURL!);
  await page.getByRole('button', { name: 'Send to selected inboxes', exact: true }).click();
  const observations = page.getByLabel('What did the team decide?', { exact: true });
  await observations.fill('Unsaved facilitator observation.');
  let message = '';
  page.once('dialog', (dialog) => {
    message = dialog.message();
    void dialog.dismiss();
  });
  await page.getByRole('button', { name: 'Organisation profile', exact: true }).click();
  expect(message).toBe('Discard unsaved changes in this view?');
  await expect(observations).toHaveValue('Unsaved facilitator observation.');
  page.once('dialog', (dialog) => void dialog.dismiss());
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(observations).toHaveValue('Unsaved facilitator observation.');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Organisation profile', exact: true }).click();
  await expect(observations).toHaveCount(0);
  // Nothing was saved: returning shows an empty form and no warning is pending.
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await expect(page.getByLabel('What did the team decide?', { exact: true })).toHaveValue('');
  const context = await browser.newContext({ baseURL });
  try {
    const participant = await context.newPage();
    await login(participant, 'participant');
    const actions = participant.getByLabel('What will the team do, and who will do it?', {
      exact: true,
    });
    await actions.fill('Unsaved team draft.');
    participant.once('dialog', (dialog) => void dialog.dismiss());
    await participant.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(actions).toHaveValue('Unsaved team draft.');
    const unload = participant.waitForEvent('dialog');
    await participant.close({ runBeforeUnload: true });
    const dialog = await unload;
    expect(dialog.type()).toBe('beforeunload');
    await dialog.dismiss();
    await expect(actions).toHaveValue('Unsaved team draft.');
  } finally {
    await context.close();
  }
});

test('pause retains participant drafts and an obsolete mutation cannot sign out a newer login', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(45000);
  await prepare(page, baseURL!);
  await page.getByRole('button', { name: 'Send to selected inboxes', exact: true }).click();
  const context = await browser.newContext({ baseURL });
  try {
    const participant = await context.newPage();
    await login(participant, 'participant');
    await participant
      .getByLabel('What will the team do, and who will do it?', { exact: true })
      .fill('Retain this local draft during Pause.');
    await participant
      .getByLabel('Why did you choose this?', { exact: true })
      .fill('Await explicit facilitator resume.');
    await page.getByRole('button', { name: 'Pause exercise', exact: true }).click();
    await expect(participant.locator('.participant-run')).toContainText('The exercise is paused.', {
      timeout: 12000,
    });
    await expect(
      participant.getByLabel('What will the team do, and who will do it?', { exact: true }),
    ).toHaveValue('Retain this local draft during Pause.');
    await expect(
      participant.getByRole('button', { name: 'Submit team response', exact: true }),
    ).toBeDisabled();
    await page.getByRole('button', { name: 'Resume exercise', exact: true }).click();
    await expect(participant.locator('.participant-run')).not.toContainText(
      'The exercise is paused.',
      {
        timeout: 12000,
      },
    );
    await participant.getByRole('button', { name: 'Use latest version', exact: true }).click();
    await participant.getByRole('button', { name: 'Submit team response', exact: true }).click();
    await expect(participant.locator('.saved-response')).toContainText(
      'Retain this local draft during Pause.',
    );

    // UI-only delayed old-session failure, after a real logout and new login.
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let started!: () => void;
    const requested = new Promise<void>((resolve) => {
      started = resolve;
    });
    await page.route('**/pause', async (route) => {
      started();
      await held;
      await route.fulfill({ status: 401, json: { error: { message: 'Old session expired.' } } });
    });
    await page.getByRole('button', { name: 'Pause exercise', exact: true }).click();
    await requested;
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.getByLabel('Username', { exact: true }).fill('facilitator');
    await page.getByLabel('Access code', { exact: true }).fill(access('facilitator'));
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
    const oldReply = page.waitForResponse(
      (response) => response.url().endsWith('/pause') && response.status() === 401,
    );
    release();
    await oldReply;
    await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCount(0);
  } finally {
    await context.close();
  }
});
