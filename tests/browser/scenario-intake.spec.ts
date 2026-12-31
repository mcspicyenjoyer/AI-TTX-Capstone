import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { IntakeService } from '../../src/server/intake-service.js';
import { Store } from '../../src/server/storage.js';
import { revision, workshop } from '../scenario-fixture.js';
import { access, expect, fits, test } from './exercise-fixture.js';
import { signIn } from './guided-journey.js';

test.use({ subscriptionEnabled: true, trace: 'off', screenshot: 'off', actionTimeout: 9000 });

async function openReview(page: Page) {
  await page.goto('/?guided=1');
  await signIn(page, access('facilitator'));
  await page.getByRole('button', { name: /Fictional workshop.*Awaiting review/ }).click();
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
}

const confirm = (page: Page) => page.getByRole('button', { name: 'Confirm and use this version' });

test('a change that removes the last scenario can still be compared and restored for review', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const actor = store.loginIdentity('facilitator')!.actor;
    const service = new IntakeService(store);
    const view = await workshop(service, actor);
    const { id, organisationName, entities, claims } = view.draft;
    const changed = service.review(actor, id, {
      ...revision(view),
      organisationName,
      entities,
      rationale: 'Recheck the support assignment.',
      claims: claims.map((c) =>
        c.predicate === 'supported-by'
          ? {
              ...c,
              status: 'unknown',
              objectId: null,
              evidence: [],
              explanation: 'Check who supports this system.',
            }
          : c,
      ),
    });
    expect(changed.scenarioCheck?.status).toBe('needs-details');
    await openReview(page);
    const changes = page.getByRole('region', { name: 'Changes to plan statements' });
    await expect(changes).toContainText('IT desk supports Office server.');
    await expect(changes.getByLabel(/Reason for statement/)).toHaveCount(0);
    await expect(confirm(page)).toBeDisabled();
    await changes.getByRole('button', { name: 'Restore for review' }).click();
    await expect(page.getByLabel('Statement evidence status 2')).toHaveValue('fact');
    const decision = page.getByLabel('Statement review decision 2');
    await expect(decision).toHaveValue('pending');
    expect(service.get(actor, id).contentHash).toBe(changed.contentHash);
    await decision.selectOption('accepted');
    await page.getByLabel('Reason for these changes').fill('Confirmed the support assignment.');
    await page.getByRole('button', { name: 'Save review' }).click();
    await expect(page.getByText('Source review draft saved.')).toBeVisible();
    await expect(changes).toHaveCount(0);
    await expect(page.getByLabel(/The reviewer has checked/)).toBeEnabled();
    expect(service.get(actor, id).draft.claims).toEqual(claims);
  } finally {
    store.close();
  }
});

test('a supplier exercise asks for the clock, preserves its support links and accepts a full Unicode note', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const actor = store.loginIdentity('facilitator')!.actor;
    const service = new IntakeService(store, undefined, 5000, true);
    const view = await workshop(service, actor, { suppliers: true, aim: 'Decide who to contact.' });
    const { id, claims, entities } = view.draft;
    await openReview(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByLabel(/Which internal role/)).toHaveCount(0);
    await expect(confirm(page)).toBeDisabled();
    await page.getByLabel('Exercise start date and time').fill('2026-11-20T09:00');
    const zone = page.getByLabel(/Time zone \(UTC offset/);
    await zone.fill('+08:60');
    await expect(page.getByText(/Enter the time zone/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Accept answers' })).toHaveCount(0);
    await zone.fill('+08:00');
    await expect(page.getByText(/Bookings: The fictional exercise starts/)).toBeVisible();
    await fits(page);
    await page.getByLabel(/I checked these statements/).check();
    await page.getByRole('button', { name: 'Accept answers' }).click();
    const note = page.getByRole('textbox', { name: /Which role should be contacted/ });
    const detail = 'x'.repeat(239) + '\u{20000}';
    await note.fill(detail);
    await expect(note).toHaveAccessibleDescription('240 / 240 characters');
    await page.getByLabel(/The reviewer has checked/).check();
    await confirm(page).click();
    await expect(page.getByRole('button', { name: 'Prepare offline draft' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Review AI request' }).click();
    const dialog = page.getByRole('dialog', { name: 'Review AI request' });
    await dialog.getByRole('tab', { name: 'Exact prompt' }).click();
    await expect(dialog).toContainText('2026-11-20T09:00+08:00');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    const saved = service.get(actor, id).draft;
    expect(saved.entities).toEqual(entities);
    expect(saved.claims.slice(0, -1)).toEqual(claims);
    expect(saved.exerciseNotes).toEqual([{ topic: 'escalation', status: 'reported', detail }]);
    expect(store.generation.list()).toHaveLength(0);
  } finally {
    store.close();
  }
});

test('a supplier-only profile that is too large for AI stays editable', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const actor = store.loginIdentity('facilitator')!.actor;
    const service = new IntakeService(store, undefined, 5000, true);
    const view = await workshop(service, actor, { suppliers: true, clock: true, large: true });
    await openReview(page);
    await expect(page.getByText(/too large for AI drafting/)).toBeVisible();
    await expect(confirm(page)).toBeDisabled();
    await expect(page.getByLabel(/Which internal role/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Review statements', exact: true }).click();
    await expect(page.getByLabel('Statement review decision 1', { exact: true })).toBeEnabled();
    expect(service.get(actor, view.draft.id).draft.confirmedProfile).toBeNull();
  } finally {
    store.close();
  }
});

test('a large internal profile can still use three distinct roles without AI', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const actor = store.loginIdentity('facilitator')!.actor;
    await workshop(new IntakeService(store), actor, {
      large: true,
      roles: ['IT desk', 'Workshop foreman', 'workshop  FOREMAN', 'Director'],
    });
    await openReview(page);
    await expect(page.getByText(/too large for AI drafting/)).toBeVisible();
    await page.getByLabel(/The reviewer has checked/).check();
    await confirm(page).click();
    const lead = page.getByLabel('Leadership', { exact: true });
    await lead.selectOption('role-1');
    const ops = page.getByLabel('Operations', { exact: true });
    await expect(ops.locator('option[value="role-1"]')).toHaveJSProperty('disabled', true);
    await expect(ops.locator('option[value="role-2"]')).toHaveJSProperty('disabled', true);
    await expect(page.getByRole('button', { name: 'Review AI request' })).toHaveCount(0);
    const prepare = page.getByRole('button', { name: 'Prepare offline draft' });
    await expect(prepare).toBeDisabled();
    await ops.selectOption('role-3');
    await prepare.click();
    await expect.poll(() => store.generation.list().map((d) => d.status)).toEqual(['review']);
  } finally {
    store.close();
  }
});

test.describe('supplier review without AI', () => {
  test.use({ subscriptionEnabled: false });

  test('resolving duplicate roles does not ask for internal support or confirm the profile', async ({
    page,
    exerciseServer,
  }) => {
    const store = new Store(join(exerciseServer, 'ttx.sqlite'));
    try {
      const actor = store.loginIdentity('facilitator')!.actor;
      const service = new IntakeService(store);
      const view = await workshop(service, actor, {
        suppliers: true,
        clock: true,
        roles: ['IT desk', 'Workshop foreman', 'workshop  FOREMAN', 'Director'],
      });
      const { id, entities, claims, organisationName } = view.draft;
      const director = entities.findIndex((item) => item.name === 'Director');
      service.review(actor, id, {
        ...revision(view),
        organisationName,
        claims,
        rationale: 'Check who is available.',
        entities: entities.map((item, index) =>
          index === director ? { ...item, review: 'rejected' } : item,
        ),
      });
      await openReview(page);
      await expect(page.getByText(/Two entries for the same role count once/)).toBeVisible();
      await expect(page.getByLabel(/Which internal role/)).toHaveCount(0);
      await page.getByRole('button', { name: 'Review roles' }).click();
      await page.getByLabel('Item review decision ' + (director + 1)).selectOption('accepted');
      await page.getByLabel('Reason for these changes').fill('The Director will attend.');
      await page.getByRole('button', { name: 'Save review' }).click();
      await expect(page.getByText(/This scenario needs AI/)).toBeVisible();
      await expect(page.getByLabel(/Which internal role/)).toHaveCount(0);
      await expect(confirm(page)).toBeDisabled();
      expect(service.get(actor, id).draft.confirmedProfile).toBeNull();
    } finally {
      store.close();
    }
  });
});
