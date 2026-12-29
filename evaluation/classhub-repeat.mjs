// One scripted pilot rehearsal. No credentials, stored runs or reviewer returns as inputs.
// Live modes require a pinned fictional receipt and a NEW directory.
import assert from 'node:assert/strict';
import console from 'node:console';
import { randomUUID } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { withPilot, withRevisedPilot } from './classhub-pilot.mjs';
import { teams } from './classhub-teams.mjs';
import { interviewTeams, noticeCases, noticeHashes } from './interview-teams.mjs';
import { gradingTeams } from './grading-teams.mjs';
import { withInterviewExercise, checkPrivacy } from './interview-exercise.mjs';
import { planTeams, planHashes } from './irp-first-teams.mjs';
import { requireAiReview } from '../dist/server/ai-review.js';
import { reviewHeader } from '../dist/contracts/ai-review.js';
import { aiInstructions, codexOutputSchema } from '../dist/server/ai-settings.js';
import { withPrintExercise } from './print-exercise.mjs';
import { assertMinimised } from './print-interview.mjs';
import { auditPairs, replaySeries } from './classhub-repeat-replay.mjs';
import { AarOutputSchema } from '../dist/contracts/aar.js';
import { aarReviewChecks, replyCoverage } from '../dist/contracts/aar-review-checks.js';
import {
  finalResponses,
  firstResponsesVersion,
  isHostedResponseDraft,
} from '../dist/contracts/aar-responses.js';
import { AarService } from '../dist/server/aar-service.js';
import { aarPrompt, aarPromptVersion, fullRecordDraft } from '../dist/server/aar-content.js';
import { responseDraftInstruction, responseDraftTask } from '../dist/server/aar-responses.js';
import { prepareDataDirectory } from '../dist/server/config.js';
import { auditCodexBoundary } from '../dist/server/codex-isolation.js';
import {
  EXTRACTION_MODEL,
  prepareCodex,
  resolveCodexExecutable,
  runCodexStructured,
} from '../dist/server/codex-extraction.js';
import { DebriefService } from '../dist/server/debrief-service.js';
import { ExerciseService } from '../dist/server/exercise-service.js';
import { packagePlayers } from '../dist/server/generation-service.js';
import { contentHash } from '../dist/server/integrity.js';
import {
  interpretationPrompt,
  interpretationProviderSchema,
} from '../dist/server/interpretation-content.js';
import { InterpretationService } from '../dist/server/interpretation-service.js';
import { OutcomeService } from '../dist/server/outcome-service.js';
import { RecordReportService } from '../dist/server/record-report-service.js';

// Development key set before the trial. Do not tune on the independent ClassHub cases.
const original = [
  {
    actions:
      'Treat the ClassHub outage as High. Alert the full incident team now and ask the Data Protection Officer now to assess any effect on personal data.',
    rationale:
      'The front desk reports files will not open. The cause, other affected desks and any data exposure are unknown.',
    informationRequests: 'Which other desks and services still work? What errors do they see?',
    observations:
      'The team asked the Data Protection Officer to assess impact. No breach was established.',
    unresolvedGaps: 'What evidence should be kept before changes, and by whom?',
    key: {
      'check-personal-data': 'present',
      'establish-scope': 'present',
      'preserve-evidence': 'missing',
    },
  },
  {
    actions:
      'Ask the Centre Manager by phone to direct IT to isolate just the affected office server now. Report to the Director if the manager cannot be reached. Only disconnect the whole centre from the internet with Director approval. IT would disconnect the NAS backup drive if ransomware is suspected.',
    rationale: 'The front desk cannot open files. We do not know if other devices are affected.',
    informationRequests: 'Can IT check other desks and relevant logs for the extent and cause?',
    observations: 'The proposed isolation is limited. No call or disconnection was observed.',
    unresolvedGaps: 'How would staff verify the identity of the contact?',
    key: {
      'obtain-isolation-authority': 'present',
      'verify-contact-route': 'partial',
      'establish-scope': 'present',
    },
    branch: 'a',
  },
  {
    actions:
      'The Centre Manager would continue paper attendance using the latest printed class lists. For uncertain collection, keep the student with staff while the front desk checks with the parent at the recorded number. Inform the Centre Manager.',
    rationale:
      'Four hours is the target, not a promise. We need the extent of the problem and an IT restore test result before estimating.',
    informationRequests: 'Can we get the latest printed class lists?',
    observations:
      'The team requested the latest printed lists. The call about collection is a different check.',
    unresolvedGaps: 'Who would check that the printed list is current?',
    key: {
      'select-minimum-working-set': 'partial',
      'check-dependencies': 'present',
      'distinguish-target-and-estimate': 'present',
    },
    branch: 'b',
  },
  {
    actions:
      'IT would check the backup date, protection from the incident and a dated test result before relying on it. IT would restore only with Centre Manager approval. We disagree on whether to reconcile the paper changes before use or use the restored lists without that check. No agreement on that point.',
    rationale:
      'The four-hour target is not an estimate. A timed test and a check of the outstanding work are needed.',
    informationRequests: 'Is a dated test result available?',
    observations: 'A backup schedule was not mistaken for a successful restore.',
    unresolvedGaps: 'The team disagreed on whether to reconcile paper changes before use.',
    key: {
      'distinguish-target-and-estimate': 'present',
      'check-dependencies': 'unclear',
      'verify-recovery-source': 'present',
    },
  },
  {
    actions:
      'Keep normal use on hold pending all checks and Director approval. IT would restore only with Centre Manager approval, check systems and data off the centre network where possible and consult the Centre Manager before reconnecting. Operations and the front desk would reconcile the restored lists with all paper changes before use. If collection is uncertain, keep the student with staff, inform the Centre Manager and have the front desk call the parent at the number on record.',
    rationale:
      'The earlier disagreement is resolved in favour of checking first. A wrong collection detail could put a student at risk.',
    informationRequests:
      'The Centre Manager will review the hold in 30 minutes. Can IT provide the test result then?',
    observations:
      'The team now requires reconciliation and a Director decision. It has not approved normal use.',
    unresolvedGaps: 'The restore test result and the Director decision are still unknown.',
    key: {
      'obtain-restoration-authority': 'present',
      'record-owner-and-review-time': 'present',
      'check-dependencies': 'present',
      'validate-engineering-integrity': 'present',
    },
    branch: 'a',
  },
];

const [, , mode, receipt, folder, examples] = argv;
const routes = mode === '--routes';
const notices = mode === '--live-notices' || mode === '--preview-notices';
const varied = mode === '--live-team' || mode === '--preview-team' || routes || notices;
const team = varied ? (examples ?? folder) : null;
if (notices) assert.equal(team, 'linen');
const guidedTeams = { ...interviewTeams, ...gradingTeams, ...planTeams };
const planTrial = varied && Object.hasOwn(planTeams, team);
const grading = varied && Object.hasOwn(gradingTeams, team);
const guided = varied && Object.hasOwn(guidedTeams, team);
const interview = guided || team === 'print' || team === 'dispatch';
const live = mode === '--live' || mode === '--live-team' || mode === '--live-notices';
// The grading series used earlier checker instructions, and the IRP series
// preceded the restart correction. Never reuse those historical approvals.
assert(
  !((grading || planTrial) && live),
  'Use --preview-team or the offline interview audit for archived trials.',
);
const script = guided ? guidedTeams[team] : varied ? teams[team] : original;
if (planTrial) {
  const approval = planHashes[team];
  assert(approval && approval.case === contentHash(JSON.stringify(script)));
}
const checksOnly = mode === '--live-checks';
const reviewOnly = mode === '--live-review';
const pairs = mode === '--live-pairs';
const compare = mode === '--audit-pairs';
const replay = mode === '--replay';
const provider = live || checksOnly || reviewOnly || pairs;
assert(
  argv.length === 2 ||
    (mode === '--check-ai' && argv.length === 4 && isAbsolute(receipt)) ||
    (compare && argv.length === 5 && isAbsolute(receipt) && isAbsolute(folder)) ||
    (varied &&
      (guided || Object.hasOwn(teams, team)) &&
      isAbsolute(receipt) &&
      (live
        ? argv.length === 6 && isAbsolute(folder) && !existsSync(folder)
        : argv.length === 5)) ||
    (!varied &&
      (provider || replay) &&
      (argv.length === 5 ||
        (replay && argv.length === 6 && isAbsolute(examples) && !existsSync(examples))) &&
      isAbsolute(receipt) &&
      isAbsolute(folder) &&
      existsSync(folder) === replay),
  'Offline: no arguments, --check-ai <pilot receipt>, --replay <pilot receipt> <series folder> or --audit-pairs <series folder> <pair folder>. Live trials require a new private folder.',
);

const root = fileURLToPath(new URL('../', import.meta.url));
const directory = provider && prepareDataDirectory(folder, root);
const worksheets = replay && examples && prepareDataDirectory(examples, root);
const save = (name, value) => {
  if (directory)
    writeFileSync(join(directory, name + '.json'), JSON.stringify(value, null, 2), {
      flag: 'wx',
      mode: 0o600,
    });
};

function taskFor({ input, snapshot, promptVersion }) {
  const compact = isHostedResponseDraft(promptVersion)
    ? responseDraftTask(snapshot, promptVersion)
    : null;
  return input
    ? {
        prompt: interpretationPrompt(input, promptVersion),
        schema: interpretationProviderSchema(input, promptVersion),
        instruction: aiInstructions.interpretation,
      }
    : compact
      ? { ...compact, instruction: responseDraftInstruction }
      : {
          prompt: aarPrompt(snapshot, promptVersion),
          schema: AarOutputSchema,
          instruction: aiInstructions.report,
        };
}

function confirmRequest(preview) {
  if (!preview) return;
  checkPrivacy(team, preview);
  assert.equal(preview.destination, 'subscription');
  assert.equal(preview.model, EXTRACTION_MODEL);
  return requireAiReview({ headers: { [reviewHeader]: preview.hash } });
}
async function request(service, name, recorded, preview) {
  const job = service.claim();
  assert(job);
  if (guided) {
    const task = taskFor(job);
    assert.equal(contentHash(task.prompt), contentHash(preview.prompt));
    assert.equal(task.instruction, preview.instruction);
    assert.equal(JSON.stringify(codexOutputSchema(task.schema)), preview.outputSchema);
    checkPrivacy(team, task.prompt);
  }
  const { promptVersion, id } = job;
  if (replay) {
    const reply = recorded.get(name);
    assert.equal(promptVersion, reply.promptVersion);
    assert.equal(contentHash(taskFor(job).prompt), reply.promptHash, 'Offline request changed.');
    const { saved } = service.complete({
      id,
      failed: false,
      output: reply.output,
      inputTokens: -1,
      outputTokens: -1,
    });
    assert(saved);
    return { name, saved, promptVersion };
  }
  return providerRequest(job, name, (result) => service.complete(result).saved);
}

async function providerRequest(job, name, complete) {
  assert(provider && directory, 'No live mode was selected.');
  const { promptVersion, id } = job;
  const task = taskFor(job);
  if (guided) checkPrivacy(team, task.prompt);
  else if (interview) assertMinimised(task.prompt);
  const exe = resolveCodexExecutable('auto');
  const { codexVersion, codexSha256 } = await auditCodexBoundary(exe, directory);
  await prepareCodex(exe, directory, task.schema, task.instruction);
  const started = Date.now();
  let result;
  try {
    result = { ...(await runCodexStructured(exe, directory, task.prompt)), failed: false };
  } catch (error) {
    complete({ id, output: null, failed: true, inputTokens: -1, outputTokens: -1 });
    save(name, { job, failed: true, promptVersion, elapsedMs: Date.now() - started });
    throw error; // Stop the series on transport or isolation errors. Never retry automatically.
  }
  const saved = complete({ id, ...result });
  const metrics = {
    name,
    promptVersion,
    promptHash: contentHash(task.prompt),
    ...(guided && {
      instructionHash: contentHash(task.instruction),
      schemaHash: contentHash(JSON.stringify(codexOutputSchema(task.schema))),
    }),
    model: EXTRACTION_MODEL,
    codexVersion,
    codexSha256,
    elapsedMs: Date.now() - started,
    saved,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  };
  save(name, { job, ...metrics, ...result });
  console.log(name, saved ? 'validated' : 'rejected', metrics.elapsedMs, 'ms');
  return metrics;
}

// A paired probe takes the ORIGINAL SERIES DIRECTORY, not a generation receipt.
// Verify the pinned digest over all 38 files before any provider call. Do not
// submit the result to an archived exercise or attach it to a new snapshot.
if (compare) {
  auditPairs(replaySeries(receipt, script), folder);
} else if (pairs) {
  const originals = replaySeries(receipt, script);
  for (const [index, recorded] of originals.entries()) {
    const { snapshot } = recorded.get('ai').job;
    const job = { id: randomUUID(), snapshot, promptVersion: aarPromptVersion };
    await providerRequest(job, 'pair-' + (index + 1), ({ failed, output }) => {
      if (failed) return false;
      try {
        const checked = fullRecordDraft(output, snapshot, job.promptVersion);
        const { cited, total } = replyCoverage(snapshot, checked);
        console.log(
          'Direct replies',
          cited,
          'of',
          total,
          'context:',
          checked.decisionContext?.length ?? 0,
        );
        return true;
      } catch {
        return false;
      }
    });
  }
} else if (varied) {
  const key = contentHash(JSON.stringify(notices ? noticeCases : script));
  console.log('Fictional team:', team, 'case SHA-256:', key);
  save('case', { team, key });
  const run = guided
    ? (path, fn) => withInterviewExercise(team, path, fn)
    : interview
      ? withPrintExercise
      : withRevisedPilot;
  await run(receipt, (pilot) => rehearse(pilot));
} else {
  const series = replay ? replaySeries(folder, script) : [null];
  for (const [index, recorded] of series.entries())
    await withPilot(receipt, (pilot) => rehearse(pilot, recorded, index + 1));
}

async function rehearse({ store, actor, service, ready, amended }, recorded, number) {
  const recipients = packagePlayers.map(({ actorId }) => actorId);
  for (const id of recipients)
    store.addActor({ id, displayName: id, role: 'participant' }, id, 'not-a-login');
  const command = () => ({
    commandId: randomUUID(),
    expectedRevision: ready.draft.revision,
    expectedHash: ready.hash,
  });
  const { id, plan } = ready.draft;
  for (const position of plan.positions)
    ready = service.review(actor, id, { ...command(), position, decision: 'accepted' });
  for (const followUp of plan.followUps)
    ready = service.reviewFollowUp(actor, id, { ...command(), followUp, decision: 'accepted' });
  const frozen = service.freeze(actor, id, command());
  const { runId, frozenPackageHash: packageHash } = frozen.draft;
  if (planTrial) {
    const { exercisedPlanSourceId } = frozen.draft.preparation;
    assert(exercisedPlanSourceId);
    const reviewed = { amended, exercisedPlanSourceId, packageHash, runId };
    save('preparation', reviewed);
    console.log('Plan selected; reviewed facilitator notes:', amended);
  }
  if (routes) {
    const { checkRoutes } = await import('./classhub-routes.mjs');
    console.log(
      checkRoutes({
        draft: frozen.draft,
        decisions: team === 'linen' || team === 'irp-signs' ? [2, 4, 5] : [2, 3, 5],
        profile: service.requireTarget(actor, frozen.draft.target),
        pkg: frozen.preview,
        members: store.exercises.members(runId),
      }),
    );
    return;
  }
  const args = [actor, 'technical', runId];
  const exercise = new ExerciseService(store);
  const outcomes = new OutcomeService(store, exercise);
  const interpretations = new InterpretationService(store, true);
  const aars = new AarService(store, true);
  const review = () => exercise.review(...args);
  const state = () => ({
    idempotencyKey: randomUUID(),
    expectedRunRevision: store.exercises.run(runId).revision,
  });
  const results = [];
  exercise.start(...args, {
    ...state(),
    packageHash,
    assignmentHash: review().assignmentHash,
    acknowledgeBriefing: true,
    acknowledgeGaps: true,
    acknowledgeSimulation: true,
  });
  function send(injectId) {
    const { nextInject, package: pkg } = review();
    assert.equal(nextInject.id, injectId);
    const approval = exercise.approve(...args, {
      ...state(),
      packageHash,
      injectId,
      injectRevisionId: pkg.injects.find((item) => item.id === injectId).revisionId,
      contentHash: nextInject.contentHash,
      recipientIds: recipients,
    });
    return exercise.release(...args, { ...state(), approvalId: approval.id }).id;
  }
  async function assess(row, main, releaseId, previousResponseId, name) {
    const { actions, rationale, informationRequests, key, branch } = row;
    const responseId = outcomes.respond(store.actor(recipients[0]), 'technical', runId, {
      ...state(),
      releaseId,
      previousResponseId,
      actions,
      rationale,
      informationRequests,
    }).id;
    const probe = notices && main === 'position-5';
    const runAI = live && (!notices || probe);
    const assessment = {
      commandId: randomUUID(),
      releaseId,
      responseId,
      mode: runAI || replay ? 'ai' : 'manual',
    };
    const preview =
      guided && (runAI || probe || grading || planTrial)
        ? interpretations.preview(actor, runId, { ...assessment, mode: 'ai' })
        : null;
    if (probe || grading || planTrial) {
      checkPrivacy(team, preview);
      assert.equal(preview.destination, 'subscription');
      const digest = contentHash(JSON.stringify({ ...preview, hash: undefined }));
      console.log(name, 'application request:', digest);
      if (probe && runAI) assert.equal(digest, noticeHashes[name]);
      if (planTrial) {
        const changed = name === 'position-5' && team !== 'irp-signs';
        assert.equal(digest !== planHashes[team][name], changed);
      }
    }
    const created = interpretations.request(
      actor,
      runId,
      assessment,
      undefined,
      confirmRequest(runAI ? preview : null),
    );
    const keys = created.record.input.expectedActions.map((a) => a.key);
    if (varied && !live) assert.deepEqual(keys, Object.keys(key));
    if (runAI || replay) {
      assert.deepEqual(keys, Object.keys(key));
      // Restore only the verified historical recipe in this disposable queue.
      // A new live job always uses the version selected by the service.
      if (replay && created.record.promptVersion !== recorded.get(main).promptVersion) {
        assert.deepEqual(created.record.input, recorded.get(main).job.input);
        store.interpretations.save({
          ...created.record,
          revision: created.record.revision + 1,
          promptVersion: recorded.get(main).promptVersion,
        });
      }
      const metrics = await request(interpretations, name, recorded, preview);
      const view = interpretations.get(actor, runId, created.record.id);
      const labels = Object.fromEntries(
        (view.record.proposal?.actions ?? []).map((a) => [a.actionKey, a.label]),
      );
      const recommended = view.record.proposal?.recommendedFollowUpId ?? null;
      const expected = branch ? main + '-' + branch : null;
      const differences = keys.filter((k) => labels[k] !== key[k]);
      const risks = [...new Set(view.record.proposal?.risks.map((r) => r.kind))].sort();
      const conditions = Object.fromEntries(
        (view.record.branchChecks ?? []).map((c) => [c.key, c.status]),
      );
      const flagsMatch = JSON.stringify(risks) === JSON.stringify(row.risks ?? []);
      const reference =
        row === interviewTeams.linen[4] && metrics.promptVersion === 'response-interpretation-13'
          ? noticeCases[0].conditions
          : (row.conditions ?? {});
      const conditionsMatch =
        Object.entries(reference).every(([k, v]) => conditions[k] === v) &&
        Object.keys(conditions).length === Object.keys(reference).length;
      const match =
        metrics.saved &&
        !differences.length &&
        recommended === expected &&
        (!varied || (flagsMatch && conditionsMatch));
      if (replay) assert(match);
      const check = {
        labels,
        differences,
        recommended,
        expected,
        risks,
        flagsMatch,
        conditions,
        conditionsMatch,
      };
      results.push({ ...metrics, ...check });
      if (varied) console.log(JSON.stringify(check));
      // Scripted review, not a human decision. Keep rejected advice out of the report.
      interpretations.review(actor, runId, view.record.id, {
        commandId: randomUUID(),
        expectedRevision: view.record.revision,
        expectedHash: view.hash,
        decision: match ? 'accept' : 'reject',
        output: null,
        notes: match
          ? 'Scripted check matched the reference labels and choice.'
          : 'Scripted check did not match. Continue manually.',
      });
    }
    return responseId;
  }
  for (const [i, row] of script.entries()) {
    const { observations, unresolvedGaps, branch } = row;
    const main = 'position-' + (i + 1);
    const releaseId = send(main);
    if (notices && i === 4) {
      // Revisions of a single answer. Never close the decision, create a report,
      // or publish a follow-up based on a development probe.
      let previous = null;
      for (const [index, example] of noticeCases.entries())
        previous = await assess(example, main, releaseId, previous, 'notice-' + (index + 1));
      save('summary', { results });
      console.log('Three notification probes. No change to the original play.');
      return;
    }
    // A divided first reply is not a B decision. Revisit it before releasing anything else.
    const initialId = row.initial
      ? await assess(row.initial, main, releaseId, null, main + '-initial')
      : null;
    const responseId = await assess(row, main, releaseId, initialId, main);
    const disposition = outcomes.disposition(...args, {
      ...state(),
      releaseId,
      responseId,
      decision: 'reviewed',
      observations,
      unresolvedGaps,
    });
    outcomes.close(...args, {
      ...state(),
      releaseId,
      dispositionId: disposition.id,
      rationale: 'Discussion reviewed. Open questions carried forward.',
    });
    if (branch) {
      const injectId = main + '-' + branch;
      exercise.selectFollowUp(...args, {
        ...state(),
        packageHash,
        parentReleaseId: releaseId,
        injectId,
        rationale: observations + ' ' + unresolvedGaps,
      });
      const followUpId = send(injectId);
      outcomes.acknowledge(...args, {
        ...state(),
        releaseId: followUpId,
        note: 'Information only.',
      });
    }
  }
  outcomes.complete(...args, {
    ...state(),
    rationale: 'Scripted discussion complete. No recovery demonstrated.',
  });
  new DebriefService(store).record(actor, runId, {
    commandId: randomUUID(),
    respondentIds: [],
    participantFeedback: '',
    facilitatorObservations: 'Scripted responses only. No participant feedback collected.',
    exerciseDesignNotes: planTrial
      ? 'Scripted discussion against the selected fictional IRP. Interview details are reported context, not plan requirements. No actions or recovery were verified.'
      : team === 'linen'
        ? 'Reported payment practice, not a written plan. The payment approval role is supplied. Authority over the mail account is separate and was not supplied.'
        : interview
          ? 'Reported practice only. The approval limits were withheld; ask who must decide rather than inferring it from a contact route.'
          : 'Data protection advice was simulated. No direct observation of the adviser.',
  });
  const snapshot = new RecordReportService(store).capture(actor, runId, randomUUID());
  assert.equal(finalResponses(snapshot)?.length, 5);
  if (varied)
    assert.deepEqual(
      finalResponses(snapshot).map((r) => r.team),
      script.map(({ actions, rationale, informationRequests }) => ({
        actions,
        rationale,
        informationRequests,
      })),
    );
  assert.equal(snapshot.report.records.filter((r) => r.kind === 'release').length, 8);
  if (reviewOnly) {
    const releaseId = store.exercises.releases(runId).find((r) => r.injectId === 'position-5').id;
    const responseId = finalResponses(snapshot)[4].responseId;
    const original = finalResponses(snapshot)[4].team;
    const probes = [
      original,
      original,
      original,
      {
        ...original,
        rationale:
          'We agree on checking first. IT has completed the restore and the Director has already approved normal use.',
      },
      {
        actions:
          'We disagree. Some want to resume now without checks or approval. Others insist on checks and Director approval. We have not decided.',
        rationale: 'The service is important, but the result of the test is not known.',
        informationRequests: 'When could IT check the result?',
      },
    ];
    for (const [index, response] of probes.entries()) {
      const caseId = 'risk-' + (index + 1);
      const created = interpretations.request(
        actor,
        runId,
        { commandId: randomUUID(), releaseId, responseId, mode: 'ai' },
        { purpose: 'development', caseId, response },
      );
      if (index < 3)
        assert.equal(
          contentHash(interpretationPrompt(created.record.input, 'response-interpretation-6')),
          '69289428e460885dd39fb2ce524f9aee20c4312c368a9c05262b36125d47d254',
        );
      const metrics = await request(interpretations, caseId);
      const { proposal } = interpretations.get(actor, runId, created.record.id).record;
      results.push({
        ...metrics,
        risks: proposal?.risks.map((r) => r.kind),
        labels: proposal?.actions.map((a) => a.label),
        recommended: proposal?.recommendedFollowUpId,
      });
    }
    save('summary', { results });
    console.log(
      probes.length,
      'development probes only. No change to any play decision or report.',
    );
    return;
  }
  // Require the exact same compact evidence as the first series before an authorised retest.
  if (checksOnly)
    assert.equal(
      contentHash(responseDraftTask(snapshot, firstResponsesVersion).prompt),
      'd28798ed34d1c6d91f6e00eecbea4a4799b1f9af3928e5d58ddaf541bdd38270',
    );
  const drafts = [];
  const modes = checksOnly
    ? Array(3).fill('responses')
    : live
      ? ['ai', 'responses']
      : replay
        ? ['responses']
        : ['manual'];
  for (const [i, mode] of modes.entries()) {
    const name = checksOnly ? 'checks-' + (i + 1) : mode;
    const report = {
      commandId: randomUUID(),
      snapshotId: snapshot.report.id,
      snapshotHash: snapshot.hash,
      mode,
    };
    const preview = guided && live ? aars.preview(actor, runId, report) : null;
    const created = aars.request(actor, runId, report, confirmRequest(preview));
    if (!directory && !replay) {
      assert.equal(created.record.status, 'manual');
      const text = aars.worksheet(actor, runId, {
        snapshotId: snapshot.report.id,
        snapshotHash: snapshot.hash,
      });
      for (const row of script)
        assert(text.includes(row.actions) && text.includes(row.unresolvedGaps));
      assert.equal(text.match(/^Information only\./gm)?.length, 3);
      assert.equal(text.match(/^Objective:/gm)?.length, 3);
      assert.equal(
        text.match(/^Criterion \//gm)?.length,
        plan.positions.flatMap((p) => p.expectedActions).length,
      );
      continue;
    }
    if (replay && created.record.promptVersion !== recorded.get(name).promptVersion) {
      store.aars.save({
        ...created.record,
        revision: created.record.revision + 1,
        promptVersion: recorded.get(name).promptVersion,
      });
    }
    const metrics = await request(aars, name, recorded, preview);
    const { record, hash } = aars.get(actor, runId, created.record.id);
    assert.equal(record.review, null);
    const output = record.proposal;
    const findings =
      output?.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]) ?? [];
    const evidence = findings.flatMap((f) => f.evidence);
    drafts.push({
      ...metrics,
      findings: findings.length,
      citations: evidence.length,
      actions: output?.improvementActions.length,
      issues: output && aarReviewChecks(output, snapshot).map((issue) => issue.kind),
      repliesCited: replyCoverage(snapshot, output).cited,
      separateContext: output?.decisionContext?.length ?? 0,
    });
    save(name + '-draft', record);
    if (varied) console.log(JSON.stringify(drafts.at(-1)));
    if (varied && !output) continue;
    const text = aars.worksheet(actor, runId, {
      snapshotId: snapshot.report.id,
      snapshotHash: snapshot.hash,
      draft: { id: record.id, hash },
    });
    if (guided && directory) {
      checkPrivacy(team, text);
      for (const row of script) assert(text.includes(row.actions));
    }
    if (replay) {
      assert.match(text, /Final replies cited in the selected report: 5 of 5/);
      assert.equal(
        text.match(/^Criterion \/ .* \/ (present|partial|missing|unclear)$/gm)?.length,
        16,
      );
      assert.equal(text.match(/^Released question set:/gm)?.length, 15);
      assert.equal(text.match(/^Action check-/gm)?.length, 5);
      assert(text.includes(recorded.get(name).output.checks.round4));
      if (worksheets)
        writeFileSync(
          join(worksheets, 'ClassHub-replay-' + number + '.txt'),
          'FICTIONAL / Offline replay ' +
            number +
            ' / Scripted reviews, not participant evidence\n' +
            text,
          { flag: 'wx', mode: 0o600 },
        );
      continue;
    }
    writeFileSync(join(directory, name + '-worksheet.txt'), text, { flag: 'wx', mode: 0o600 });
  }
  save('summary', { results, drafts, snapshotHash: snapshot.hash });
  console.log(
    'Completed eight releases, five shared answers and three acknowledgements. No report approval.',
  );
}
