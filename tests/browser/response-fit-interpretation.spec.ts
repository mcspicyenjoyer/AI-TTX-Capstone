import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { packagePlayers } from '../../src/server/generation-service.js';
import { InterpretationService } from '../../src/server/interpretation-service.js';
import { Store } from '../../src/server/storage.js';
import { withFollowUps } from '../generation-fixture.js';
import { fakeHostedInterpretation, prepareInterpretationRun } from '../interpretation-fixture.js';
import { access, approveAi, expect, fits, login, test } from './exercise-fixture.js';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const suggestion = (page: Page) =>
  page.getByRole('complementary', { name: 'Private AI suggestion' });

test.use({ subscriptionEnabled: true, generationEnabled: true });

test('an unrelated reply gives the facilitator a private question, never a new update or a team answer', async ({
  page,
  browser,
  baseURL,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  const participant = await browser.newContext({ baseURL });
  try {
    const { player, runId, release, response, outcomes, state } = prepareInterpretationRun(
      store,
      false,
      undefined,
      [],
      withFollowUps(),
    );
    const answer = outcomes.respond(player, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      previousResponseId: response.id,
      actions: 'We are choosing a caterer.',
      rationale: 'Lunch starts soon.',
      informationRequests: '',
    });
    const service = new InterpretationService(store, true);
    await page.goto('/?guided=1&exercise=' + runId);
    await page.getByLabel('Access code', { exact: true }).fill(access('facilitator'));
    await button(page, 'Sign in').click();
    const ask = button(page, 'Ask AI to assess the response');
    await expect(ask).toBeInViewport();
    await ask.click();
    await approveAi(page, /previousDecisions/);
    await expect(button(page, 'Waiting for the AI assessment')).toBeDisabled();
    const job = service.claim()!;
    const question = 'What has the team decided about the affected files?';
    const output = {
      actions: job.input.expectedActions.map(({ key }) => ({
        actionKey: key,
        label: 'missing',
        evidence: 'no supporting text',
      })),
      summary: { decision: 'no supporting text', rationale: 'no supporting text' },
      risks: [],
      branchChecks: ['scope', 'authority'].map((key) => ({
        key,
        status: 'omitted',
        evidence: null,
      })),
      responseFit: {
        kind: 'off-topic',
        question,
        evidence: { field: 'actions', quote: answer.actions },
        context: null,
      },
    };
    expect(
      service.complete({ id: job.id, failed: false, output, inputTokens: 1, outputTokens: 1 })
        .saved,
    ).toBe(true);

    const cue = suggestion(page);
    await expect(cue).toContainText(question, { timeout: 10000 });
    await expect(cue.locator('q')).toHaveText(answer.actions);
    await expect(page.getByLabel('Recommended follow-up')).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Coverage by action' })).toContainText(
      'No supporting text cited.',
    );
    await expect(page.getByLabel('Review decision')).toHaveValue('reviewed');
    await fits(page);
    await page.screenshot({ path: info.outputPath('private-question.png') });
    await button(page, 'Edit assessment').click();
    await expect(page.getByLabel('Recommended follow-up')).toHaveValue('');
    const coverage = page.getByRole('combobox', { name: /: coverage$/ }).first();
    await coverage.selectOption('partial');
    await expect(cue).toHaveCount(0);
    await coverage.selectOption('missing');
    await expect(cue).toBeVisible();
    await page
      .getByLabel('Reason for the assessment decision')
      .fill('The reply concerned another topic.');
    await button(page, 'Accept assessment').click();
    await expect(page.getByText('Accepted', { exact: true })).toBeVisible();
    await expect(cue).toContainText(question);
    await page.setViewportSize({ width: 390, height: 844 });
    await cue.scrollIntoViewIfNeeded();
    await fits(page);
    await page.screenshot({ path: info.outputPath('private-question-mobile.png') });

    await button(page, 'Record a clarification').click();
    await expect(page.getByLabel('Review decision')).toHaveValue('clarification-required');
    const note = page.getByLabel('What did you ask the team to clarify?');
    await expect(note).toHaveValue('');
    expect(store.outcomes.dispositions(release.id)).toHaveLength(0);
    const observation = 'I asked about the files rather than the lunch arrangements.';
    await note.fill(observation);
    await button(page, 'Save facilitator review').click();
    await expect(page.getByText(observation, { exact: true })).toBeVisible();
    await expect(cue).toHaveCount(0);
    expect(store.outcomes.closure(release.id)).toBeFalsy();
    expect(store.exercises.releases(runId)).toHaveLength(1);
    expect(store.exercises.followUpSelections(runId)).toHaveLength(0);
    expect(store.outcomes.responses(release.id).at(-1)?.id).toBe(answer.id);

    const other = await participant.newPage();
    await login(other, 'player-it');
    await other.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await expect(other.locator('body')).toContainText(answer.actions);
    await expect(other.locator('body')).not.toContainText(question);
    await expect(other.locator('body')).not.toContainText(observation);
    await expect(suggestion(other)).toHaveCount(0);
    expect(
      (
        await other.request.get('/api/tracks/technical/runs/' + runId + '/interpretations')
      ).status(),
    ).toBe(403);
  } finally {
    store.close();
    await participant.close();
  }
});

test('the latest review in two facilitator tabs controls the private suggestion', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { actor, runId, release, response } = prepareInterpretationRun(store);
    const service = new InterpretationService(store, true);
    const assess = () => {
      service.request(actor, runId, {
        commandId: randomUUID(),
        releaseId: release.id,
        responseId: response.id,
        mode: 'ai',
      });
      const job = service.claim()!;
      expect(
        service.complete({
          id: job.id,
          failed: false,
          output: fakeHostedInterpretation(job.input),
          inputTokens: 1,
          outputTokens: 1,
        }).saved,
      ).toBe(true);
    };
    const open = async (tab: Page) => {
      await button(tab, 'Exercises').click();
      await tab.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
      await expect(suggestion(tab)).toBeVisible();
    };
    // Neither tab polls until its own decision has been saved.
    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 60000);
    assess();
    await login(page, 'facilitator');
    await open(page);
    assess();
    const second = await page.context().newPage();
    await second.goto('/');
    await open(second);
    await second.getByLabel('Reason for the assessment decision').fill('The quote is present.');
    await button(second, 'Accept assessment').click();
    await expect(second.getByText('Accepted', { exact: true })).toBeVisible();
    await expect(suggestion(second)).toBeVisible();
    await page.getByLabel('Reason for the assessment decision').fill('The decision is unclear.');
    await button(page, 'Reject assessment').click();
    await expect(page.getByText('Rejected', { exact: true })).toBeVisible();
    await button(second, 'Refresh assessments').click();
    for (const tab of [page, second]) {
      await expect(tab.getByText('Rejected', { exact: true })).toBeVisible();
      await expect(suggestion(tab)).toHaveCount(0);
    }
    await button(second, 'Assess the response myself').click();
    await expect(second.getByText('Manual assessment', { exact: true })).toBeVisible();
    await expect(suggestion(second)).toHaveCount(0);
  } finally {
    store.close();
  }
});

test('a private clarification during an edit refreshes only the shared response and keeps the draft', async ({
  page,
  exerciseServer,
}, info) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { actor, player, outcomes, runId, release, response, state } =
      prepareInterpretationRun(store);
    // Stop the five-second poll so only the conflict itself can refresh the response.
    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 60000);
    await login(page, 'player-it');
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    await button(page, 'Edit the saved response').click();
    const actions = page.getByLabel('What will the team do, and who will do it?', { exact: true });
    const edit = 'Imran will check the two desks at 13:30.';
    await actions.fill(edit);
    const submit = button(page, 'Submit team response');
    const recheck = button(page, 'Use latest version');
    const privateNote = 'I asked which desks were affected.';
    outcomes.disposition(actor, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      responseId: response.id,
      decision: 'clarification-required',
      observations: privateNote,
      unresolvedGaps: '',
    });
    let posts = 0;
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/team-responses')) posts++;
    });
    const conflict = async () => {
      const failed = page.waitForResponse(
        (result) => result.url().endsWith('/team-responses') && result.status() === 409,
      );
      await submit.click();
      await failed;
      await expect(recheck).toBeEnabled();
      await expect(recheck).toBeInViewport({ ratio: 1 });
      await expect(actions).toHaveValue(edit);
      await expect(submit).toBeDisabled();
      await expect(page.locator('body')).not.toContainText(privateNote);
      await fits(page);
    };
    await conflict();
    await expect(page.getByText(/the saved team response is unchanged/)).toBeVisible();
    await page.screenshot({ path: info.outputPath('participant-revision.png') });
    await recheck.click();
    expect(posts).toBe(1);
    expect(store.outcomes.responses(release.id)).toHaveLength(1);

    await page.setViewportSize({ width: 390, height: 844 });
    const revised = outcomes.respond(player, 'technical', runId, {
      ...state(),
      previousResponseId: response.id,
      releaseId: release.id,
      actions: 'IT will inspect two desks.',
      rationale: 'The affected area is unclear.',
      informationRequests: '',
    });
    await conflict();
    await page.screenshot({ path: info.outputPath('participant-revision-mobile.png') });
    await expect(page.locator('.saved-response')).toContainText(revised.actions);
    await expect(page.getByText(/the saved team response is unchanged/)).toHaveCount(0);
    await recheck.click();
    await expect(actions).toHaveValue(edit);
    expect(posts).toBe(2);
    await submit.click();
    await expect(page.locator('.saved-response')).toContainText(edit);
    expect(posts).toBe(3);
    expect(store.outcomes.responses(release.id).at(-1)).toMatchObject({
      actions: edit,
      rationale: response.rationale,
      informationRequests: response.informationRequests,
    });
  } finally {
    store.close();
  }
});

test('the AI preview and private suggestion distinguish the earlier reply from current evidence', async ({
  page,
  exerciseServer,
}) => {
  const store = new Store(join(exerciseServer, 'ttx.sqlite'));
  try {
    const { actor, player, exercises, outcomes, runId, release, response, state } =
      prepareInterpretationRun(store);
    const note = 'Private facilitator note about the previous discussion.';
    outcomes.reviewAndClose(actor, 'technical', runId, {
      ...state(),
      releaseId: release.id,
      responseId: response.id,
      note,
      unresolvedGaps: '',
    });
    const current = exercises.review(actor, 'technical', runId);
    const next = current.nextInject!;
    const approved = exercises.approve(actor, 'technical', runId, {
      ...state(),
      packageHash: current.packageHash,
      injectId: next.id,
      injectRevisionId: current.package.injects.find((item) => item.id === next.id)!.revisionId,
      contentHash: next.contentHash,
      recipientIds: packagePlayers.map((p) => p.actorId),
    });
    const sent = exercises.release(actor, 'technical', runId, {
      ...state(),
      approvalId: approved.id,
    });
    const respond = (actions: string, previousResponseId: string | null) =>
      outcomes.respond(player, 'technical', runId, {
        ...state(),
        releaseId: sent.id,
        previousResponseId,
        actions,
        rationale: 'Allow time for checks.',
        informationRequests: '',
      });
    const reply = respond('Continue with the earlier hold. Imran will check at 14:00.', null);
    const service = new InterpretationService(store, true);
    await login(page, 'facilitator');
    await button(page, 'Exercises').click();
    await page.getByLabel('Exercise', { exact: true }).selectOption('technical/' + runId);
    const region = page.getByRole('region', { name: 'Update 2', exact: true });
    await region.getByRole('button', { name: 'Ask AI to assess the response' }).click();
    const preview = page.getByRole('tabpanel', { name: 'Information' });
    await expect(preview).toContainText('Earlier team replies at closure');
    await expect(preview).toContainText(response.actions);
    await expect(preview).toContainText(reply.actions);
    await expect(preview).not.toContainText(note);
    await approveAi(page, /previousDecisions/);
    await expect(region).toContainText('Waiting for the AI assessment to start.');
    const job = service.claim()!;
    const output = fakeHostedInterpretation(job.input);
    output.responseFit.kind = 'alternative';
    output.responseFit.context = {
      update: 1,
      followUp: false,
      field: 'actions',
      quote: 'Ethan proposes a hold',
    };
    expect(
      service.complete({ id: job.id, failed: false, output, inputTokens: 1, outputTokens: 1 })
        .saved,
    ).toBe(true);
    await button(page, 'Refresh assessments').click();
    const cue = suggestion(page);
    await expect(cue).toContainText('Earlier team reply / Update 1 / Actions');
    await expect(cue.locator('q')).toHaveText([reply.actions, 'Ethan proposes a hold']);
    await expect(button(page, 'Record a clarification')).toHaveCount(0);
    await region
      .getByLabel('Reason for the assessment decision')
      .fill('Check against the records first.');
    await region.getByRole('button', { name: 'Reject assessment' }).click();
    await expect(region.getByText('Rejected', { exact: true })).toBeVisible();
    await expect(cue).toHaveCount(0);

    service.request(actor, runId, {
      commandId: randomUUID(),
      releaseId: sent.id,
      responseId: reply.id,
      mode: 'ai',
    });
    const another = service.claim()!;
    expect(
      service.complete({
        id: another.id,
        failed: false,
        output: fakeHostedInterpretation(another.input),
        inputTokens: 1,
        outputTokens: 1,
      }).saved,
    ).toBe(true);
    await button(page, 'Refresh assessments').click();
    await expect(cue.getByText(/The reply addresses the decision/)).toBeVisible();
    respond('Revised decision: check the records before choosing.', reply.id);
    await button(page, 'Refresh team responses').click();
    await expect(region.getByText('Earlier response', { exact: true })).toBeVisible();
    await expect(cue).toHaveCount(0);
  } finally {
    store.close();
  }
});
