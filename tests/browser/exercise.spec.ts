import { test, expect, login, fits } from './exercise-fixture.js';

test('brief, approve, pause, reapprove and release with uncertain-response retry and recipient isolation', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1080 });
  await login(page, 'facilitator');
  await page.getByLabel('Organisation to review').selectOption('example-sme-01');
  await expect(page.getByRole('heading', { name: 'Example SME 01' })).toBeVisible();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirm profile', exact: true }).click();
  await expect(page.getByText('Profile confirmed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Exercises', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Exercise briefing', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve update', exact: true })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Send to selected inboxes', exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Confirm briefing and start' })).toBeDisabled();
  await expect(page.locator('.run-meta')).toContainText('Exercise revision 1');
  await fits(page);
  await page.screenshot({ path: testInfo.outputPath('briefing-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({ path: testInfo.outputPath('briefing-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1080 });

  const participantContext = await browser.newContext({ baseURL });
  const observerContext = await browser.newContext({ baseURL });
  try {
    const participant = await participantContext.newPage();
    await login(participant, 'participant');
    await expect(
      participant.getByText('No updates sent to you yet.', { exact: true }),
    ).toBeVisible();
    await expect(
      participant.getByText('For the facilitator only: this check tests', { exact: false }),
    ).toHaveCount(0);
    await expect(participant.getByText('PRIVATE CONTROL NOTE', { exact: false })).toHaveCount(0);
    // The acknowledgement survives a polling interval; starting still needs it ticked.
    await page.getByLabel('I have briefed the team', { exact: false }).check();
    await page.waitForTimeout(5500);
    await expect(page.getByLabel('I have briefed the team', { exact: false })).toBeChecked();
    await page.getByRole('button', { name: 'Confirm briefing and start' }).click();
    await expect(
      page.getByText('Briefing confirmed and exercise started', { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve update', exact: true })).toBeEnabled();
    const recipient = page
      .getByRole('group', { name: 'Recipients', exact: true })
      .getByRole('checkbox');
    await recipient.uncheck();
    const polled = page.waitForResponse(
      (response) =>
        response.url().endsWith('/technical-check-01/review') &&
        response.request().method() === 'GET',
    );
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await polled;
    await expect(recipient).not.toBeChecked();
    await recipient.check();
    await page.getByRole('button', { name: 'Approve update', exact: true }).click();
    await expect(
      page.getByText(
        'This version is approved for the selected people. It has not been sent yet.',
        { exact: true },
      ),
    ).toBeVisible();
    const current = await (
      await page.request.get('/api/tracks/technical/runs/technical-check-01/review')
    ).json();
    const pause = await page.request.post('/api/tracks/technical/runs/technical-check-01/pause', {
      headers: { origin: baseURL! },
      data: { expectedRunRevision: current.run.revision, idempotencyKey: crypto.randomUUID() },
    });
    expect(pause.status()).toBe(200);
    // The facilitator learns about an external state change without pressing Refresh.
    await expect(page.getByRole('button', { name: 'Resume exercise', exact: true })).toBeVisible({
      timeout: 12000,
    });
    await expect(
      page.getByRole('button', { name: 'Send to selected inboxes', exact: true }),
    ).toBeDisabled();
    await page.getByRole('button', { name: 'Resume exercise', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Send to selected inboxes', exact: true }),
    ).toBeDisabled();
    await page.getByRole('button', { name: 'Approve update', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Send to selected inboxes', exact: true }),
    ).toBeEnabled();
    await fits(page);
    await page.screenshot({
      path: testInfo.outputPath('release-review-desktop.png'),
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await fits(page);
    await page.screenshot({
      path: testInfo.outputPath('release-review-mobile.png'),
      fullPage: true,
    });

    let releaseRequests = 0;
    await page.route('**/releases', async (route) => {
      releaseRequests++;
      const committed = await route.fetch();
      expect(committed.status()).toBe(200);
      await route.abort('failed');
    });
    await page.getByRole('button', { name: 'Send to selected inboxes', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Retry the last action', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Refresh exercises', exact: true }),
    ).toBeDisabled();
    await page.waitForTimeout(5500);
    expect(releaseRequests).toBe(1);
    await expect(
      page.getByRole('button', { name: 'Retry the last action', exact: true }),
    ).toBeVisible();
    await page.unroute('**/releases');
    await page.getByRole('button', { name: 'Retry the last action', exact: true }).click();
    await expect(
      page.getByText('All planned updates have been sent.', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Update sent to the selected inboxes', { exact: true }),
    ).toHaveCount(1);

    await expect(
      participant.getByRole('heading', { name: 'File access report', exact: true }),
    ).toBeVisible({ timeout: 12000 });
    await expect(participant.locator('.inbox-item')).toHaveCount(1);
    await participant.setViewportSize({ width: 390, height: 844 });
    await fits(participant);
    await participant.screenshot({
      path: testInfo.outputPath('participant-inbox-mobile.png'),
      fullPage: true,
    });
    const inbox = await participant.request.get(
      '/api/tracks/technical/runs/technical-check-01/inbox',
    );
    expect(await inbox.text()).not.toContain('facilitatorNotes');
    expect(await inbox.text()).not.toContain('recipientIds');
    const privateRead = await participant.request.get(
      '/api/tracks/technical/runs/technical-check-01/review',
    );
    expect(privateRead.status()).toBe(403);
    expect(await privateRead.text()).not.toContain('PRIVATE CONTROL NOTE');

    const observer = await observerContext.newPage();
    await login(observer, 'observer');
    await expect(observer.getByText('No updates sent to you yet.', { exact: true })).toBeVisible();
    await expect(observer.getByText('File access report', { exact: true })).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await participantContext.close();
    await observerContext.close();
  }
});

test('operational workspace loads its own fixture, recovers from errors and exposes no fake play controls', async ({
  page,
}, testInfo) => {
  await page.route('**/operational-dev-01/review', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'TEST_ERROR', message: 'Synthetic read failure.' } }),
    }),
  );
  await login(page, 'operational');
  await expect(page.getByRole('alert')).toContainText('Synthetic read failure.');
  await page.unroute('**/operational-dev-01/review');
  await page.getByRole('button', { name: 'Refresh exercises', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Operational exercise preview', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Preview only', { exact: true })).toBeVisible();
  await expect(
    page.getByText(
      'This is a preview. No incident or exercise has been approved for participants.',
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm briefing and start' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Approve update', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Organisation profile', exact: true })).toHaveCount(
    0,
  );
  const forbidden = await page.request.get('/api/tracks/technical/runs/technical-check-01/review');
  expect(forbidden.status()).toBe(403);
  expect(await forbidden.text()).not.toContain('PRIVATE CONTROL NOTE');
  await page.setViewportSize({ width: 1440, height: 1080 });
  await fits(page);
  await page.screenshot({ path: testInfo.outputPath('operational-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await page.screenshot({ path: testInfo.outputPath('operational-mobile.png'), fullPage: true });
});
