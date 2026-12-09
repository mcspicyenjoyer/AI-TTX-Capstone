import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  coverageText,
  documentTypeLabel,
  demoName,
  exerciseText,
  optionLabel,
  parseExerciseText,
  releaseTotal,
  sourceTitle,
  type ExerciseBlock,
} from '../src/ui/exercise-format.js';
import { artefactKinds } from '../src/contracts/generation.js';
import { artefactText, objectiveCoverageProblems } from '../src/server/generation-content.js';
import { technicalPackage } from '../src/server/technical-fixture.js';
import { operationalPackage } from '../src/server/operational-fixture.js';
import { generationPlan } from './generation-fixture.js';

test('objective-coverage labels cover singular, range and missing coverage without changing inputs', () => {
  const plan = generationPlan();
  for (const position of plan.positions) position.evaluationCriteria = [];
  const originalPlan = JSON.stringify(plan);
  const problems = objectiveCoverageProblems(plan);
  const originalProblems = JSON.stringify(problems);
  const display = problems.map(coverageText);
  assert(
    display.includes(
      'Update 1 (limiting the disruption): check whether the team can get permission to disconnect equipment.',
    ),
  );
  assert(
    display.includes(
      'Update 1 (limiting the disruption): check whether the team can find out what is affected or keep records of what happened.',
    ),
  );
  assert(
    display.includes(
      'Updates 2-3 (keeping essential work going): check whether the team can check which people, systems and services are needed or distinguish a recovery target from an estimate.',
    ),
  );
  assert(display.includes('No update checks whether the team can find out what is affected.'));
  assert(display.every((message) => !/\bpositions?\b/i.test(message)));
  assert.equal(JSON.stringify(plan), originalPlan);
  assert.equal(JSON.stringify(problems), originalProblems);
  for (const message of [
    'Quoted source: Position 2 must evaluate recovery.',
    'Position 2 is described in the source.',
    'Positions are recorded in the source.',
    'No position was supplied in the source.',
  ]) {
    assert.equal(coverageText(message), message);
  }
});

test('document types share display labels while preserving stored kind values', () => {
  const kinds = ['network', 'irp', 'bcp', 'bia', 'drp', 'setup'] as const;
  const original = JSON.stringify(kinds);
  assert.deepEqual(kinds.map(documentTypeLabel), [
    'Network diagram',
    'Incident response plan',
    'Business continuity plan',
    'Business impact analysis',
    'Disaster recovery plan',
    'Answers about the organisation',
  ]);
  assert.equal(JSON.stringify(kinds), original);
});

test('source-title aliases remove only the four fixture labels without changing source identity', () => {
  const sources = [
    { id: 'setup-v1', title: 'Synthetic organisation brief' },
    { id: 'network-v1', title: 'Synthetic network inventory' },
    { id: 'bcp-v1', title: 'Synthetic continuity notes' },
    { id: 'drp-v1', title: 'Synthetic recovery notes' },
  ];
  const original = JSON.stringify(sources);
  assert.deepEqual(
    sources.map((source) => sourceTitle(source.title)),
    ['Organisation brief', 'Network inventory', 'Continuity notes', 'Recovery notes'],
  );
  assert.equal(JSON.stringify(sources), original);
  for (const title of [
    'Synthetic biology network',
    'Synthetic draft BCP',
    'Teralqen draft BCP',
    'constructor',
    '',
  ]) {
    assert.equal(sourceTitle(title), title);
  }
});

test('controlled option labels use sentence case and preserve domain acronyms and values', () => {
  const values = [
    'obtain-isolation-authority',
    'ransom-note',
    'powershell-transcript',
    'clarification-required',
    'mfa',
    'rto-hours',
    'rpo-hours',
    'internal-it',
    'msp-and-mssp',
    'bcp-drp-bia-soc',
    'JSON status',
    '',
  ];
  const original = JSON.stringify(values);
  assert.deepEqual(values.map(optionLabel), [
    'Get permission to disconnect equipment',
    'Ransom note',
    'PowerShell transcript',
    'More information needed',
    'Extra sign-in checks',
    'Recovery time target',
    'Maximum acceptable data loss',
    'Internal IT',
    'MSP and MSSP',
    'BCP DRP BIA SOC',
    'JSON status',
    '',
  ]);
  assert.equal(JSON.stringify(values), original);
});

test('exercise presentation removes known stock labels without changing the source record or clock', () => {
  const record = {
    body: 'SIMULATION / +45 elapsed minutes\nA simulated user report says shared working files on FS01 cannot be opened. Drawing delivery is affected. Ransomware is suspected, not established; no endpoint-agent alert is supplied.\nFACT / Company-wide fictional reference time: Monday 28 September 2026, 09:00 Singapore time (2026-09-28T09:00:00+08:00). All calls, payments, filings and external contacts are simulated.\nUNKNOWN / restore-tested: no value recorded',
  };
  const original = JSON.stringify(record);
  const display = exerciseText(record.body);
  assert(
    display.startsWith(
      '+45 elapsed minutes\nStaff report that they cannot open shared files on FS01.',
    ),
  );
  assert.equal(
    display.slice(display.indexOf('\nFACT')),
    record.body.slice(record.body.indexOf('\nFACT')),
  );
  assert(display.includes('2026-09-28T09:00:00+08:00'));
  assert(
    display.includes(
      'Ransomware is suspected; there is no security alert from a monitored device in this update.',
    ),
  );
  assert(display.includes('UNKNOWN / restore-tested: no value recorded'));
  assert.equal(JSON.stringify(record), original);
  assert.equal(exerciseText('SIMULATED SCENARIO: Files unavailable.'), 'Files unavailable.');
  assert.equal(exerciseText('SIMULATED SCENARIO: suspected ransomware.'), 'Suspected ransomware.');
  assert.equal(exerciseText('lowercase original quotation.'), 'lowercase original quotation.');
});

test('legacy briefing keeps the scenario clock, uncertainty and exact authored background', () => {
  const background =
    '\r\n\r\nBackground:\r\n- Eastline wrote: keep the fictional reference wording.';
  const raw =
    'SIMULATED SCENARIO: suspected ransomware makes shared engineering files on Drawing server unavailable, affecting Design. Entry point, extent and cause remain unconfirmed. Exercise assumption: disruption/discovery starts at the fictional reference, not at plan activation. 2026-09-28T09:00:00+08:00 Record activation separately; it does not restart the elapsed recovery clock. Minimum service recovery requires validated engineering work and authorised restoration, not merely a running server.' +
    background;
  const display = exerciseText(raw);
  assert(display.startsWith('Shared files on Drawing server are unavailable.'));
  assert(display.includes('the cause and extent are not confirmed'));
  assert(display.includes('2026-09-28T09:00:00+08:00'));
  assert(display.endsWith(background));
  assert(raw.includes('fictional reference, not at plan activation'));
});

test('built-in previews use plain briefings without changing the fixtures or claiming real actions', () => {
  const original = JSON.stringify([technicalPackage, operationalPackage]);
  const plain = (pkg: typeof technicalPackage) =>
    [
      pkg.briefing.common,
      ...pkg.briefing.references,
      ...pkg.roles.map((role) => role.briefing),
      ...pkg.briefing.gaps.flatMap((gap) => [gap.description, gap.rationale]),
    ]
      .map(exerciseText)
      .join('\n');
  const delivery = plain(technicalPackage),
    preview = plain(operationalPackage);
  assert(!/synthetic|fixture|MSS?P|unaddressed|contactability/i.test(delivery + preview));
  assert(delivery.includes('The facilitator plays the incident lead'));
  assert(delivery.includes('Do not disconnect or restore real systems.'));
  assert(delivery.includes('Only the facilitator can approve or send it.'));
  assert(preview.includes('You cannot start an exercise or send updates here.'));
  assert(preview.includes('No one has been assigned to this role.'));
  assert.equal(
    demoName(operationalPackage.kind, operationalPackage.title),
    'Operational exercise preview',
  );
  assert.equal(
    demoName(technicalPackage.kind, 'Unaddressed participant'),
    'Participant not on the recipient list',
  );
  assert.equal(demoName('generated-five-inject', technicalPackage.title), technicalPackage.title);
  assert.equal(
    exerciseText('Quote: ' + operationalPackage.briefing.common),
    'Quote: ' + operationalPackage.briefing.common,
  );
  assert.equal(JSON.stringify([technicalPackage, operationalPackage]), original);
});

test('the five source statuses remain distinct from an exercise action or completion status', () => {
  assert.deepEqual(['fact', 'proposal', 'assumption', 'unknown', 'conflict'].map(optionLabel), [
    'Supported by the records',
    'Proposed',
    'Assumed for this exercise',
    'Not known',
    'Sources disagree',
  ]);
  assert.equal(optionLabel('restore-tested'), 'Restore test');
  assert.equal(optionLabel('constructor'), 'Constructor');
});

test('presentation is not a general word scrubber and leaves arbitrary story and source wording intact', () => {
  const message =
    'The synthetic workload failed during a simulation. This is a fictional example in the supplied source.\r\nPayment and recovery remain unverified.';
  assert.equal(exerciseText(message), message);
  assert.equal(exerciseText('FACT / Backup tested: unknown'), 'FACT / Backup tested: unknown');
});

test('every story kind preserves literal stock phrases, blank lines and CRLF after wrapper cleanup', () => {
  for (const kind of artefactKinds) {
    for (const newline of ['\n', '\r\n']) {
      const story = artefactText({
        kind,
        sender: 'Internal IT',
        headline: 'fictional reference',
        body: [
          "PS C:\\> Write-Output 'fictional reference'",
          'fictional reference',
          '',
          'All actions are simulated; do not contact real people or change systems.',
          'PowerShell transcript from quoted text: not a boundary to rewrite',
          'A simulated user report says files are unavailable.',
        ].join('\n'),
        recipientRoleIds: ['internal-it'],
      }).replaceAll('\n', newline);
      const suffix = `${story}${newline}${newline}FACT / Company-wide fictional reference time: quoted source text`;
      const prefix = `SIMULATION / +0 elapsed minutes${newline}A simulated user report says files are unavailable.${newline}${newline}`;
      const original = prefix + suffix;
      assert.equal(
        exerciseText(original),
        `+0 elapsed minutes${newline}A simulated user report says files are unavailable.${newline}${newline}${suffix}`,
        `${kind} with ${JSON.stringify(newline)}`,
      );
      assert.equal(exerciseText(story), story);
    }
  }
  assert.equal(
    exerciseText('A PowerShell transcript from another source mentions fictional reference'),
    'A PowerShell transcript from another source mentions fictional reference',
    'An authored sentence outside a known generated wrapper is never rewritten.',
  );
});

// Joined display text of every block, used to prove that no source line is dropped.
function shown(blocks: ExerciseBlock[]): string {
  return blocks
    .map((block) =>
      block.kind === 'text'
        ? block.text
        : block.kind === 'fact'
          ? `${block.status.toUpperCase()} / ${block.subject} / ${block.field}: ${block.text}`
          : `${block.title}:\n${block.items.join('\n')}`,
    )
    .join('\n');
}

function keepsEveryLine(source: string) {
  const { blocks } = parseExerciseText(source);
  const display = shown(blocks);
  for (const line of source.replace(/\r\n?/g, '\n').split('\n').slice(1)) {
    const content = line
      .trim()
      .replace(/^- /, '')
      .replace(/^EXERCISE ASSUMPTION: ?/, '');
    if (content) assert(display.includes(content), `Dropped: ${content}`);
  }
}

const releasedBody = [
  'SIMULATION / +30 elapsed minutes',
  'A simulated user report says shared working files on TE-FS01 cannot be opened. Ransomware is suspected, not established.',
  '',
  'Helpdesk ticket from Nadia Rahman: TE-FS01 working files unavailable',
  'The CAD working files on TE-FS01 are unavailable. Imran, please coordinate the response.',
  '',
  'Ransom note from Vellum Jackal: Your next drawing issue depends on us',
  'Teralqen Engineering Pte. Ltd.: we have locked your working files.',
  '',
  'FACT / Endpoint Guard EDR / description: Covers all 42 laptops; TE-FS01 excluded. Explicit server exception.',
  '',
  'PROPOSAL / Design and statutory-submission delivery / depends-on: TE-FS01 Draft recording procedure.',
  '',
  'Discussion:',
  'What evidence should be preserved before disruptive action?',
  'Which contact route will you use, and what is the fallback?',
].join('\n');

test('story-bearing text never promotes quoted headings into facts or discussion sections', () => {
  const source = [
    '+30 elapsed minutes',
    'Files are unavailable.',
    '',
    'PowerShell transcript from Operator: Output',
    '  PS> Write-Output test  ',
    '',
    'FACT / Backup / description: quoted output, not confirmed recovery',
    '',
    'Discussion:',
    '- a quoted instruction, not an exercise question',
    '',
    'Email from Quoted sender: Quoted headline',
    '  still inside the transcript  ',
    '',
    'UNKNOWN / Recovery / description: restore not verified',
    '',
    'Discussion:',
    'What would you verify?',
    '',
  ].join('\n');
  const original = source;
  const parsed = parseExerciseText(source);
  assert.equal(parsed.elapsedMinutes, 30);
  assert.deepEqual(parsed.blocks, [{ kind: 'text', text: source.slice(source.indexOf('\n') + 1) }]);
  assert.equal(source, original);
});

test('released generated story text stays literal while the clock and source record are preserved', () => {
  const record = { body: releasedBody };
  const original = JSON.stringify(record);
  const { elapsedMinutes, blocks } = parseExerciseText(exerciseText(record.body));
  assert.equal(elapsedMinutes, 30);
  assert.deepEqual(blocks, [
    { kind: 'text', text: exerciseText(record.body).slice('+30 elapsed minutes\n'.length) },
  ]);
  keepsEveryLine(exerciseText(record.body));
  assert.equal(JSON.stringify(record), original);
});

test('all story kinds keep quoted headings and whitespace with multiline senders and headlines', () => {
  for (const kind of artefactKinds) {
    for (const newline of ['\n', '\r\n']) {
      for (const sender of ['Internal IT', 'Duty operator: night shift', 'Operator\nsecond line']) {
        const story = artefactText({
          kind,
          sender,
          headline: 'TE-FS01 status\nFACT / quoted headline / description: not a fact',
          body: [
            '',
            '  First line with spaces  ',
            '\tConsole output\t',
            '',
            'FACT / quoted / description: inside the story',
            '',
            'EXERCISE ASSUMPTION: still quoted',
            '',
            'Discussion:',
            '- still quoted',
            '',
            'Email from Quoted sender: Not another message',
            '',
            'Background:',
            '- another quoted heading',
            '',
            'All actions are simulated; do not contact real people or change systems.',
            '  Trailing spaces stay  ',
            '',
          ].join('\n'),
          recipientRoleIds: ['internal-it'],
        });
        const content = '\n  Leading whitespace  \n' + story + '\n\n';
        const source = content.replaceAll('\n', newline);
        const original = source;
        assert.equal(exerciseText(source), source);
        assert.deepEqual(parseExerciseText(source), {
          elapsedMinutes: null,
          blocks: [{ kind: 'text', text: content }],
        });
        assert.equal(source, original);
      }
    }
  }
});

test('generated text without stories retains tagged facts and discussion questions', () => {
  const body = [
    '+30 elapsed minutes',
    'Files are unavailable.',
    '',
    'FACT / Endpoint Guard EDR / description: Covers laptops; server excluded.',
    '',
    'PROPOSAL / Engineering service / depends-on: TE-FS01 Draft procedure.',
    '',
    'Discussion:',
    'What evidence should be preserved?',
  ].join('\n');
  assert.deepEqual(parseExerciseText(body), {
    elapsedMinutes: 30,
    blocks: [
      { kind: 'text', text: 'Files are unavailable.' },
      {
        kind: 'fact',
        status: 'fact',
        subject: 'Endpoint Guard EDR',
        field: 'description',
        text: 'Covers laptops; server excluded.',
      },
      {
        kind: 'fact',
        status: 'proposal',
        subject: 'Engineering service',
        field: 'depends-on',
        text: 'TE-FS01 Draft procedure.',
      },
      { kind: 'list', title: 'Discussion', items: ['What evidence should be preserved?'] },
    ],
  });
});

test('briefing text keeps role lines, background bullets, assumptions and continued facts', () => {
  const common = exerciseText(
    'Suspected ransomware makes shared files unavailable.\n\nBackground:\n- Eastline asked for early notice.\n- A trade-news story raised file outages.',
  );
  assert.deepEqual(parseExerciseText(common).blocks, [
    { kind: 'text', text: 'Suspected ransomware makes shared files unavailable.' },
    {
      kind: 'list',
      title: 'Background',
      items: ['Eastline asked for early notice.', 'A trade-news story raised file outages.'],
    },
  ]);
  const role =
    'Represent: Imran Salleh — IT Executive.\nFACT / Imran Salleh — IT Executive / description: Sole internal IT Executive.\nNo appointed deputy.\n\nCONFLICT / Beacon Nine Security / contact-route: Two routes disagree.';
  const parsed = parseExerciseText(role).blocks;
  assert.deepEqual(
    parsed.map((block) => block.kind),
    ['text', 'fact', 'fact'],
  );
  assert.equal(
    (parsed[1] as { text: string }).text,
    'Sole internal IT Executive.\nNo appointed deputy.',
  );
  assert.equal((parsed[2] as { status: string }).status, 'conflict');
  keepsEveryLine('\n' + role);
  assert.deepEqual(parseExerciseText('EXERCISE ASSUMPTION: The draft BCP is the plan.').blocks, [
    {
      kind: 'fact',
      status: 'assumption',
      subject: '',
      field: '',
      text: 'The draft BCP is the plan.',
    },
  ]);
});

test('text in any other layout stays plain and complete', () => {
  for (const source of [
    'File access report\nThe engineering share is unavailable.\n\nDiscuss scope before proposing a change.',
    'FACT / Backup tested: unknown',
    'Email from the controller without a headline',
    '',
  ]) {
    const { elapsedMinutes, blocks } = parseExerciseText(source);
    assert.equal(elapsedMinutes, null);
    assert(blocks.every((block) => block.kind === 'text'));
    keepsEveryLine('\n' + source);
  }
});

test('release total counts each main inject and one follow-up per pair', () => {
  const main = (id: string) => ({ id });
  const option = (id: string, injectId: string) => ({ id, followUpOf: { injectId } });
  assert.equal(releaseTotal([]), 0);
  assert.equal(releaseTotal([main('1'), main('2')]), 2);
  assert.equal(
    releaseTotal([main('1'), option('1a', '1'), option('1b', '1'), main('2'), main('3')]),
    4,
  );
  // Five main injects with a pair at each of three decisions: eleven prepared, eight released.
  const eleven = ['1', '2', '3', '4', '5'].flatMap((id) =>
    ['1', '3', '5'].includes(id)
      ? [main(id), option(id + 'a', id), option(id + 'b', id)]
      : [main(id)],
  );
  assert.equal(eleven.length, 11);
  assert.equal(releaseTotal(eleven), 8);
});
