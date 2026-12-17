// node --import tsx evaluation/classhub-review-copy.mjs <closed iteration 7 archive> --out <new external file.md> [--context 2|3|5]
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';
import { argv } from 'node:process';
import { openIntegratedArchive } from './classhub-archive.mjs';
import { ExerciseService } from '../src/server/exercise-service.js';
import { ExerciseStore } from '../src/server/exercise-store.js';
import { GenerationStore } from '../src/server/generation-store.js';
import { contentHash, fingerprint } from '../src/server/integrity.js';
import { InterpretationStore } from '../src/server/interpretation-store.js';
import { OutcomeStore } from '../src/server/outcome-store.js';

const [source, flag, file, option, decision, ...extra] = argv.slice(2);
const context = option === '--context' && ['2', '3', '5'].includes(decision);
assert(
  context || option === undefined,
  'For a context sheet, specify --context followed by exactly 2, 3 or 5.',
);
assert(
  source &&
    isAbsolute(source) &&
    flag === '--out' &&
    file &&
    isAbsolute(file) &&
    /^[\w .-]+\.md$/.test(basename(file)) &&
    !extra.length,
  'Supply the absolute archive directory and --out followed by an absolute new Markdown filename.',
);
const archive = realpathSync(source);
const output = join(realpathSync(dirname(file)), basename(file));
for (const restricted of [archive, realpathSync(join(import.meta.dirname, '..'))]) {
  const path = relative(restricted, output);
  assert(
    isAbsolute(path) || path.startsWith('..' + sep),
    'Use a folder outside the archive and project.',
  );
}

const packageHash = 'b8e95bdf1d8211c24ef4f7b8bf238dc4addec6ba13e189ee14f013fc547eb521';
const blocks = context
  ? [
      '# ClassHub | Decision ' + decision + ' | Earlier information',
      '**Reviewer only.** Use this sheet after recording all three first judgements. Refer to your original decision ' +
        decision +
        ' sheet for the current update, response and choices. Do not change your first answers.',
      'The shared briefing went to all three roles. Each role received its own instructions and messages. A message sent is not proof that it was read or passed on. The staff names are fictional.',
      'Reviewer code: ______   Date and time: ______   Source versions consulted: ______',
    ]
  : [
      '# ClassHub | 14 December 2026 | Coordinator review copy',
      '**Coordinator only.** This copy reveals the route, criteria and outcomes. Keep it separate until all first and contextual judgements are recorded.',
      'Synthetic, scripted rehearsal. Review the plan against the two original PDFs, the questions against each role view and the draft AAR against the current answers. Record corrections on the private human review return. This is not a sign-off.',
    ];
blocks.push('Frozen package SHA-256: ' + packageHash);

function roleQuote(body) {
  // Keep the same fictional names and line breaks as the first-pass sheets.
  if (context)
    return body
      .split('\n')
      .map((line) => (line ? '> ' + line : '>'))
      .join('\n');
  return (
    '> ' +
    body
      .replaceAll('Nurul Huda Ismail', 'Staff A')
      .replace(/Ganesh( Raj)?/g, 'Staff B')
      .replaceAll('Michelle', 'Staff C')
      .replaceAll('Kenneth', 'Staff D')
      .replace(/\n+/g, '\n>\n> ')
  );
}

function addProfile(profile) {
  assert(profile.synthetic && profile.statements.length === 18);
  blocks.push('## Confirmed scope', profile.exerciseAim);
  for (const note of profile.exerciseNotes)
    blocks.push('Planning note (' + note.status + '): ' + note.detail);
  blocks.push('**Seven entities:** ' + profile.environment.entities.map((e) => e.name).join('; '));
  for (const s of profile.statements) {
    blocks.push('### ' + s.label + ' (' + s.status + ')', s.value ?? s.explanation);
    if (s.value && s.value !== s.explanation) blocks.push(s.explanation);
    for (const ref of s.evidence) {
      const doc = profile.sources.find((d) => d.id === ref.sourceId);
      blocks.push(
        doc.title + ' v' + doc.version + ', ' + ref.locator + ':',
        '> ' + ref.excerpt.replace(/\s+/g, ' '),
      );
    }
  }
}

function addAssessment(card, position, roleName, answers) {
  blocks.push('#### Team criteria and opportunity');
  // Actions, criteria and questions can be in different orders. Match by key.
  for (const [i, key] of position.expectedActions.entries()) {
    const criterion = card.evaluationCriteria[position.evaluationCriteria.indexOf(key)];
    const asked = position.messages.filter((m) => m.questions.includes(key));
    assert(criterion && asked.length && card.expectedActions[i]);
    blocks.push(
      '**Asked of ' +
        asked.map((m) => roleName(m.roleId)).join(', ') +
        ':** ' +
        card.expectedActions[i],
      'Criterion: ' + criterion,
    );
  }
  for (const a of answers) {
    const status =
      a === answers.at(-1) ? 'current' : 'superseded; do not use as the closing decision';
    blocks.push(
      '#### Scripted answer ' + card.position + ', revision ' + a.revision + ' (' + status + ')',
      '**Actions:** ' + a.actions,
      '**Rationale:** ' + a.rationale,
      '**Information requests:** ' + a.informationRequests,
    );
  }
}

function addComparison(job, first, card) {
  const { input, proposal } = job;
  assert(job.packageHash === packageHash && fingerprint(input) === job.inputHash);
  assert(first.revision === 1 && job.responseId === first.id);
  const { actions, rationale, informationRequests } = first;
  assert.deepEqual(input.response, { actions, rationale, informationRequests });
  assert.deepEqual(
    input.expectedActions.map((a) => a.text),
    card.expectedActions,
  );
  const choice = input.followUps.find((o) => o.id === proposal.recommendedFollowUpId);
  assert(choice || proposal.recommendedFollowUpId === null);
  const advice = choice ? 'Option ' + choice.option.toUpperCase() : 'No recommendation';
  const checks = job.branchChecks.map((c) => c.key + ': ' + c.status);
  blocks.push(
    '### Decision ' + card.position + ' | Initial answer only',
    '**Model observations:** ' + checks.join('; ') + '.',
    '**System advice:** ' + advice + '.',
  );
  const fields = {
    actions: 'Actions',
    rationale: 'Rationale',
    informationRequests: 'Information requests',
  };
  assert.equal(input.expectedActions.length, proposal.actions.length);
  for (const [index, action] of input.expectedActions.entries()) {
    const assessment = proposal.actions.find((a) => a.actionKey === action.key);
    assert(assessment);
    blocks.push(
      '**' + card.position + '.' + (index + 1) + '. ' + action.text + '**',
      'Model label: ' + assessment.label + '.',
    );
    for (const { field, quote } of assessment.evidence) {
      assert(fields[field] && input.response[field].includes(quote));
      blocks.push('> ' + fields[field] + ': ' + quote);
    }
  }
}

const db = openIntegratedArchive(archive);
try {
  const exercises = new ExerciseStore(db);
  const outcomes = new OutcomeStore(db);
  const generation = new GenerationStore(db);
  const draft = generation
    .list()
    .find((d) => d.status === 'frozen' && d.frozenPackageHash === packageHash);
  const { ownerId, runId, plan } = draft;
  const service = new ExerciseService({ exercises, outcomes, generation });
  const {
    run,
    members,
    definition: pkg,
    hash,
  } = service.context({ id: ownerId, role: 'facilitator' }, 'technical', runId, true);
  assert(run.state === 'completed' && pkg.synthetic && hash === packageHash);
  const row = db
    .prepare('SELECT payload FROM profile_revisions WHERE content_hash=?')
    .get(pkg.profileHash);
  assert(contentHash(row.payload) === pkg.profileHash);
  if (!context) addProfile(JSON.parse(row.payload));

  const releases = exercises.releases(runId);
  const players = members.filter((m) => m.kind === 'participant');
  const roleName = (id) => pkg.roles.find((r) => r.id === id).name;
  const cards = pkg.injects.toSorted((a, b) => a.position - b.position);
  assert(releases.length === 8 && cards.length === 11 && pkg.roles.length === 3);
  blocks.push(
    '## Shared briefing',
    roleQuote(pkg.briefing.common),
    ...pkg.briefing.references.map(roleQuote),
    '## Role briefings',
  );
  for (const role of pkg.roles) blocks.push('### ' + role.name, roleQuote(role.briefing));

  function addMessages(card, release) {
    assert(card.roleBodies.length === 3 && (!release || release.deliveries.length === 3));
    if (release) assert.equal(release.injectRevisionId, card.revisionId);
    for (const { roleId, body } of card.roleBodies) {
      if (release) {
        const recipient = players.find((p) => p.roleId === roleId);
        assert(release.deliveries.some((d) => d.actorId === recipient.actorId && d.body === body));
      }
      blocks.push('#### ' + roleName(roleId), roleQuote(body));
    }
  }

  if (context) {
    // Use actual release order, not the event list, which contains both alternatives.
    const index = releases.findIndex((r) => r.injectId === 'position-' + decision);
    assert.equal(index, { 2: 1, 3: 3, 5: 6 }[decision]);
    blocks.push('## Earlier messages in the order sent');
    for (const [i, release] of releases.slice(0, index).entries()) {
      const card = cards.find((c) => c.id === release.injectId);
      blocks.push('### Message ' + (i + 1));
      addMessages(card, release);
    }
    blocks.push(
      '## Contextual judgement',
      'Which information was available to each relevant role by this decision? Cite the message or plan section. Did the exercise give the team a fair opportunity to respond? ______',
      'What, if anything, changes your assessment of each action? Distinguish a plan requirement from evidence of what the team proposed. ______',
      'Choice with context (A / B / clarify / abstain): ______',
      'Reason, alternative and any remaining uncertainty: ______',
      'Return this sheet before opening any later material. Keep your first judgement separate.',
    );
  } else {
    blocks.push(
      '## Scenario and objectives',
      pkg.scenario,
      pkg.objectives.map((o) => '- ' + o).join('\n'),
      '## Master Scenario Events List',
      'Five response rounds and six prepared alternatives. Eight entries were sent to three synthetic roles each. Sent does not mean read or performed. Follow-ups are information only, not new scored rounds.',
      'Role messages use aliases for four fictional staff and normalised spacing. Source excerpts use normalised spacing. Times are simulated. Criteria, triggers and scripted decisions are reviewer context, not participant messages.',
    );
    for (const card of cards) {
      const follow = card.followUpOf;
      const label = card.position + (follow?.option.toUpperCase() ?? '');
      const release = releases.find((r) => r.injectId === card.id);
      const status = release ? 'sent' : 'alternative, not sent';
      blocks.push('### ' + label + ' | ' + card.title + ' | ' + status);
      if (follow) blocks.push('**Approved condition:** ' + follow.trigger);
      addMessages(card, release);
      if (!follow) {
        const position = plan.positions.find((p) => p.position === card.position);
        const answers = outcomes.responses(release.id);
        const closure = outcomes.closure(release.id);
        const review = outcomes
          .dispositions(release.id)
          .find((d) => d.id === closure.dispositionId);
        assert(answers.length && review.responseId === answers.at(-1).id);
        addAssessment(card, position, roleName, answers);
        blocks.push(
          '**Simulated facilitator at close:** ' + review.observations,
          '**Still unresolved:** ' + review.unresolvedGaps,
        );
      }
    }

    // Never load interpretations for a reviewer context sheet.
    const jobs = new InterpretationStore(db).list(runId);
    assert.equal(jobs.length, 3);
    blocks.push(
      '## Compare the initial responses',
      'Use only after both review passes. Match the first sheet by decision and action number. Keep the first choice, opportunity to respond and reasons separate. The labels describe what the model found in the text, not participant performance.',
      'The system used the observations to offer a follow-up or make no recommendation. The later selection was a facilitator decision. At decision 5, the revised answer replaced the disagreement. No recommendation applied to that revision.',
    );
    for (const position of [2, 3, 5]) {
      const card = cards.find((c) => c.position === position && !c.followUpOf);
      const release = releases.find((r) => r.injectId === card.id);
      const job = jobs.find((j) => j.releaseId === release.id);
      addComparison(job, outcomes.responses(release.id)[0], card);
    }
  }
} finally {
  db.close();
}
writeFileSync(output, blocks.join('\n\n') + '\n', { flag: 'wx', mode: 0o600 });
log(
  context
    ? 'Created a context sheet for decision ' +
        decision +
        '. Release in order after all first judgements.'
    : 'Created a coordinator copy. Keep it separate until both review passes are complete.',
);
