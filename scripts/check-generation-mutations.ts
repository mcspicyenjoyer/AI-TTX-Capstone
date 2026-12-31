import {
  mkdtempSync,
  cpSync,
  symlinkSync,
  readFileSync,
  writeFileSync,
  rmSync,
  mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';

// Deliberate guard removal in disposable source copies, never the working checkout.
const root = resolve('.');
const temporary = mkdtempSync(join(tmpdir(), 'ttx-generation-mutations-'));
function cleanTemporaryCopy(): void {
  if (!temporary.startsWith(join(tmpdir(), 'ttx-generation-mutations-')))
    throw new Error('Unexpected cleanup path.');
  rmSync(temporary, { recursive: true, force: true });
}
// testFile defaults by name: generation/preparation tests, otherwise the exercise tests.
type Mutation = {
  name: string;
  file: string;
  test: string;
  testFile?: string;
  edit: (source: string) => string;
};
function removeRule(message: string, method?: string) {
  return (source: string) => {
    const tree = ts.createSourceFile('mutation.ts', source, ts.ScriptTarget.Latest, true);
    const matches: ts.IfStatement[] = [];
    const visit = (node: ts.Node) => {
      if (
        ts.isIfStatement(node) &&
        node.thenStatement.getText(tree).includes(message) &&
        (!method || ts.findAncestor(node, ts.isMethodDeclaration)?.name.getText(tree) === method)
      )
        matches.push(node);
      ts.forEachChild(node, visit);
    };
    visit(tree);
    if (matches.length !== 1)
      throw new Error(`Expected one rule for ${message}; found ${matches.length}`);
    const node = matches[0]!;
    return source.slice(0, node.getStart(tree)) + '{}' + source.slice(node.end);
  };
}
function replaceOnce(before: string, after: string) {
  return (source: string) => {
    if (source.split(before).length !== 2) throw new Error(`Mutation target not unique: ${before}`);
    return source.replace(before, after);
  };
}
const service = 'src/server/generation-service.ts',
  content = 'src/server/generation-content.ts',
  engine = 'src/server/exercise-service.ts';
const authority = 'generation authority requires';
const composition = 'generation enforces pathway';
const library = 'generation threat library';
const secondProfile = 'generation maps a second';
const privateReview = 'generation proposals stay private';
const selectionTests = 'tests/package-selection.test.ts';
const selectionChecks = 'selection checks the reviewer';
const selectionHelper = 'the helper uses the same confirmed version';
const templateChecks = 'local template needs matching supported files';
// ADR-055 follow-up generation, review, play and record.
const followUpTests = 'tests/follow-up-generation.test.ts';
const followUpRules = 'follow-up rules';
// ADR-054 library families.
const familyTests = 'tests/threat-families.test.ts';
const familyRules = 'a plan may use only its own family';
const chronologyTests = 'tests/generation-chronology.test.ts';
const mutations: Mutation[] = [
  {
    name: 'main event story order',
    file: content,
    testFile: chronologyTests,
    test: 'current main story',
    edit: removeRule('Use the five main updates once each'),
  },
  {
    name: 'decision evidence window',
    file: content,
    testFile: chronologyTests,
    test: 'current decisions can move',
    edit: removeRule('The decision belongs with its evidence'),
  },
  {
    name: 'preparation plan source exists and is a plan',
    file: content,
    test: 'preparation rejects invalid',
    edit: removeRule(
      'Preparation requires an existing incident response or continuity plan source',
    ),
  },
  {
    name: 'preparation shared knowledge states',
    file: content,
    test: 'preparation rejects invalid',
    edit: removeRule('Preparation shared evidence must retain'),
  },
  {
    name: 'preparation covers all roles',
    file: service,
    test: 'preparation rejects invalid',
    edit: removeRule('Preparation must cover each participant role'),
  },
  {
    name: 'preparation invalidates all inject acceptances',
    file: service,
    test: 'preparation review invalidates',
    edit: replaceOnce(
      "next.reviews = next.reviews.map(() => 'pending');",
      'next.reviews = next.reviews;',
    ),
  },
  {
    name: 'shared references exclude specialist role material',
    file: engine,
    test: 'preparation shared references',
    edit: replaceOnce(
      'references: definition.briefing.references,',
      'references: [...definition.briefing.references, ...definition.roles.map((item) => item.briefing)],',
    ),
  },
  {
    name: 'generated engine fields required',
    file: 'src/server/exercise-validation.ts',
    test: 'generation engine contract rejects',
    edit: removeRule('Generated package content is incomplete'),
  },
  {
    name: 'role bodies match recipient roles',
    file: 'src/server/exercise-validation.ts',
    test: 'generation engine contract rejects',
    edit: removeRule('Role-specific bodies must match'),
  },
  {
    name: 'locked package exact content hash',
    file: 'src/server/generation-store.ts',
    test: 'generation locked package rejects',
    edit: replaceOnce(
      "draft?.status === 'frozen' && draft.frozenPackageHash === packageHash",
      "draft?.status === 'frozen'",
    ),
  },
  {
    name: 'request exact profile binding',
    file: service,
    test: 'generation binding rejects',
    edit: removeRule('Use the confirmed organisation profile selected'),
  },
  {
    name: 'locked draft preview matches the approved package',
    file: service,
    test: 'generation locked package rejects',
    edit: removeRule('The locked package no longer matches the approved content'),
  },
  {
    name: 'a configured installation keeps its selected profile',
    file: service,
    test: selectionChecks,
    testFile: selectionTests,
    edit: replaceOnce('if (this.target) return { target: this.target };', ''),
  },
  {
    name: 'only the technical reviewer can select a profile',
    file: service,
    test: selectionChecks,
    testFile: selectionTests,
    edit: replaceOnce(
      'if (!this.store.mayReview(actor.id, merlionProfileId)) return { target: null };',
      '',
    ),
  },
  {
    name: 'selection requires the current revision',
    file: service,
    test: selectionChecks,
    testFile: selectionTests,
    edit: removeRule('The exercise profile has changed. Check the current selection'),
  },
  {
    name: 'selection requires the source review immediately before confirmation',
    file: service,
    test: selectionChecks,
    testFile: selectionTests,
    edit: removeRule('Check the source review and select the confirmed profile again'),
  },
  {
    name: 'saved selection integrity',
    file: 'src/server/generation-store.ts',
    test: 'a stale confirmation fails closed',
    testFile: selectionTests,
    edit: replaceOnce('fingerprint({ actorId, input }) !== row.content_hash', 'false'),
  },
  {
    name: 'selecting a profile again needs fresh AI exercise approval',
    file: service,
    test: selectionHelper,
    testFile: selectionTests,
    edit: replaceOnce('this.approvalCommand(actor, input)', 'input'),
  },
  {
    name: 'selecting a profile again needs fresh AI image approval',
    file: 'src/server/artefact-image-service.ts',
    test: selectionHelper,
    testFile: selectionTests,
    edit: replaceOnce('this.generation.approvalCommand(actor, { id, input })', '{ id, input }'),
  },
  {
    name: 'selection cannot change while the AI helper is working',
    file: service,
    test: selectionHelper,
    testFile: selectionTests,
    edit: removeRule('Wait for the AI helper to finish the exercise or image'),
  },
  {
    name: 'local exercise needs matching service and support evidence',
    file: 'src/server/generation-template.ts',
    test: templateChecks,
    testFile: selectionTests,
    edit: removeRule('Choose a confirmed service, its shared file system and the internal role'),
  },
  {
    name: 'local exercise needs three distinct roles',
    file: 'src/server/generation-template.ts',
    test: templateChecks,
    testFile: selectionTests,
    edit: removeRule('Choose three different roles from this profile'),
  },
  {
    name: 'current confirmed profile',
    file: service,
    test: 'generation requires the exact',
    edit: removeRule('confirm that the selected profile is still the current version'),
  },
  {
    name: 'provider exact profile binding',
    file: content,
    test: 'generation provider binding',
    edit: removeRule('Generated profile binding'),
  },
  {
    name: 'facilitator authority',
    file: service,
    test: authority,
    edit: removeRule('Package drafts are facilitator-only'),
  },
  {
    name: 'profile membership',
    file: service,
    test: authority,
    edit: removeRule('cannot use that confirmed profile'),
  },
  {
    name: 'draft ownership',
    file: service,
    test: authority,
    edit: removeRule('cannot read that package draft'),
  },
  {
    name: 'named entity existence and type',
    file: content,
    test: 'generation rejects invented',
    edit: removeRule('Unknown or incorrectly typed organisation reference'),
  },
  {
    name: 'claim lookup and knowledge-state validation',
    file: content,
    test: 'generation rejects unknown claims',
    edit: (source) =>
      removeRule('A profile knowledge state')(removeRule('Unknown profile claim.')(source)),
  },
  {
    name: 'unknown conflict proposal status preservation',
    file: content,
    test: 'generation rejects unknown claims',
    edit: removeRule('A profile knowledge state'),
  },
  {
    name: 'bounded events prose and no branches',
    file: content,
    test: 'generation bounded schema',
    edit: replaceOnce(
      'const plan = readStored(GeneratedPlanSchema, value);',
      'const plan = value as GeneratedPlan;',
    ),
  },
  {
    name: 'confirmed service-to-system pathway dependency',
    file: content,
    test: composition,
    edit: removeRule('must depend on the target system'),
  },
  {
    name: 'confirmed ISO reference time',
    file: content,
    test: composition,
    edit: removeRule('Use a confirmed reference-time claim'),
  },
  {
    name: 'three player functions',
    file: content,
    test: composition,
    edit: removeRule('Exactly the three reviewed player functions'),
  },
  {
    name: 'nonduplicated person assignments',
    file: content,
    test: composition,
    edit: removeRule('A named person cannot silently'),
  },
  {
    name: 'facilitator suppliers linked to the mapped pathway',
    file: content,
    test: composition,
    edit: removeRule('Each facilitator-played supplier needs'),
  },
  {
    name: 'no-agent-alert note only for an unmonitored target',
    file: content,
    test: composition,
    edit: removeRule('The no-agent-alert note requires'),
  },
  {
    name: 'threat family applicability before a request',
    file: service,
    test: library,
    edit: removeRule('No available scenario fits'),
  },
  {
    name: 'pathway nodes require confirmed access links',
    file: 'src/server/threat-library.ts',
    test: composition,
    edit: replaceOnce(
      "  return (profile.environment?.claims ?? []).filter((claim) => claim.status === 'fact');",
      '  return profile.environment?.claims ?? [];',
    ),
  },
  {
    name: 'prompt lists profile-computed eligible choices',
    file: content,
    test: secondProfile,
    edit: replaceOnce('${JSON.stringify({ targets, referenceClaimIds })}', '[]'),
  },
  {
    name: 'reference time rejects impossible calendar dates',
    file: 'src/server/threat-library.ts',
    test: composition,
    edit: replaceOnce('new Date(milliseconds).toISOString().slice(0, 19) !== local', 'false'),
  },
  {
    name: 'family eligibility decided before the 30-pathway cap',
    file: 'src/server/threat-library.ts',
    test: library,
    // Move the cap ahead of every eligibility filter (ADR-054 added the family filters).
    edit: replaceOnce(
      'const candidates = pathways\n',
      'const candidates = pathways.slice(0, 30)\n',
    ),
  },
  {
    name: 'internal support is not an unresolved claim',
    file: 'src/server/threat-library.ts',
    testFile: familyTests,
    test: 'direct internal support',
    edit: replaceOnce("hasConflict(profile, systemId, 'supported-by')", 'false'),
  },
  {
    name: 'internal operator is the cited system support role',
    file: content,
    testFile: familyTests,
    test: 'direct internal support',
    edit: replaceOnce('it.personIds.includes(link.objectId!)', 'true'),
  },
  {
    name: 'report clock uses the plan reference claim',
    file: 'src/server/record-report-service.ts',
    test: secondProfile,
    edit: replaceOnce(
      'releasedExerciseClocks(releases, clockReference)',
      'releasedExerciseClocks(releases, null)',
    ),
  },
  {
    name: 'no-alert note does not present unknown monitoring as absent',
    file: content,
    test: composition,
    edit: replaceOnce(
      'does not confirm any current monitoring for it.',
      'records no current monitoring for it.',
    ),
  },
  {
    name: 'containment authority expectation is profile-neutral',
    file: 'src/server/exercise-wording.ts',
    test: secondProfile,
    edit: replaceOnce(
      'Identify who can disconnect the affected equipment and who can approve wider action.',
      'Obtain server-containment approval; retain laptop-only authority.',
    ),
  },
  {
    name: 'no-alert note names the profile target',
    file: content,
    test: composition,
    edit: replaceOnce(
      ".replaceAll('{system}', name(plan.scenario.systemId))",
      ".replaceAll('{system}', 'TE-FS01')",
    ),
  },
  {
    name: 'three ordered decision points',
    file: content,
    test: composition,
    edit: removeRule('Require the three decision points'),
  },
  {
    name: 'five ordered positions and scenario clock',
    file: content,
    test: composition,
    edit: removeRule('Five ordered positions'),
  },
  {
    name: 'per-position role coverage',
    file: content,
    test: composition,
    edit: removeRule('Every position requires'),
  },
  {
    name: 'criteria linked to expected actions',
    file: content,
    test: composition,
    edit: removeRule('Criteria must evaluate'),
  },
  {
    name: 'all five accepted before freeze',
    file: service,
    test: privateReview,
    edit: removeRule('Review and accept all five'),
  },
  {
    name: 'frozen packages immutable',
    file: service,
    test: privateReview,
    edit: removeRule('Only a generated draft under review'),
  },
  {
    name: 'stale approval after edit',
    file: service,
    test: 'generation edit invalidates',
    edit: removeRule('The package changed. Review'),
  },
  {
    name: 'subscription disabled generation',
    file: service,
    test: 'generation disabled queue',
    edit: removeRule('AI drafting is off.', 'generate'),
  },
  {
    name: 'subscription disabled preview',
    file: service,
    test: 'generation disabled queue',
    edit: removeRule('AI drafting is off.', 'preview'),
  },
  {
    name: 'unpublished engine package blocked',
    file: engine,
    test: 'generation engine refuses',
    edit: removeRule('The facilitator must approve and lock'),
  },
  {
    name: 'recipient-specific inbox projection',
    file: engine,
    test: 'generation five positions deliver',
    edit: replaceOnce(
      'release.deliveries?.find((entry) => entry.actorId === actor.id)',
      'release.deliveries?.[0]',
    ),
  },
  {
    name: 'borrowed approval aligned revisions',
    file: engine,
    test: 'borrowed approval is rejected even',
    edit: replaceOnce('approval.runId !== runId ||', ''),
  },
  {
    name: 'prior position closure gate',
    file: engine,
    test: 'next inject cannot be approved or released while',
    edit: removeRule('Close the current update before you approve'),
  },
  {
    name: 'objective decision action at each decision position',
    file: content,
    test: 'generation objective coverage',
    edit: removeRule('decision) must evaluate'),
  },
  {
    name: 'objective supporting action within its positions',
    file: content,
    test: 'generation objective coverage',
    edit: removeRule('must evaluate ${rule.supporting'),
  },
  {
    name: 'every supporting action evaluated somewhere',
    file: content,
    test: 'generation objective coverage',
    edit: removeRule('No position evaluates'),
  },
  {
    name: 'objective coverage freeze gate',
    file: service,
    test: 'generation objective coverage',
    edit: removeRule('Resolve objective coverage before freezing'),
  },

  {
    name: 'follow-up a and b at each decision',
    file: content,
    test: followUpRules,
    testFile: followUpTests,
    edit: replaceOnce('if (matches.length !== 1)', 'if (false)'),
  },
  {
    name: 'follow-up event fits its decision and option',
    file: content,
    test: followUpRules,
    testFile: followUpTests,
    edit: replaceOnce(
      'if (matches[0]!.event !== followUpEvents[position.decision!][option])',
      'if (false)',
    ),
  },
  {
    name: 'follow-up parent is a decision update',
    file: content,
    test: followUpRules,
    testFile: followUpTests,
    edit: replaceOnce(
      '(followUp) => !decisionPositions.some((position) => position.position === followUp.parent),',
      '() => false,',
    ),
  },
  {
    name: 'follow-up timed between main updates',
    file: content,
    test: followUpRules,
    testFile: followUpTests,
    edit: replaceOnce(
      'followUp.elapsedMinutes <= parent.elapsedMinutes ||\n        (next && followUp.elapsedMinutes >= next.elapsedMinutes)',
      'false',
    ),
  },
  {
    name: 'information-only follow-up carries no assessment',
    file: content,
    test: followUpRules,
    testFile: followUpTests,
    edit: replaceOnce(
      'followUp.expectedActions.length ||\n          followUp.evaluationCriteria.length ||\n          followUp.messages.some((message) => message.questions.length)',
      'false',
    ),
  },
  {
    name: 'required follow-up has questions actions and criteria',
    file: content,
    test: followUpRules,
    testFile: followUpTests,
    edit: replaceOnce(
      "followUp.evaluationCriteria.some((key) => !followUp.expectedActions.includes(key))\n      )\n        throw new Error(\n          'A follow-up that needs a response",
      "false\n      )\n        throw new Error(\n          'A follow-up that needs a response",
    ),
  },
  {
    name: 'new proposals carry their follow-ups',
    file: 'src/contracts/generation.ts',
    test: 'a new proposal must carry',
    testFile: followUpTests,
    edit: replaceOnce(
      '    followUps: Type.Array(GeneratedFollowUpSchema, { minItems: 6, maxItems: 6 }),\n    positions:',
      '    positions:',
    ),
  },
  {
    name: 'freeze needs every follow-up accepted',
    file: service,
    test: 'freeze needs every follow-up accepted',
    testFile: followUpTests,
    edit: removeRule('Review and accept all six follow-ups'),
  },
  {
    name: 'decision edit returns its follow-ups to pending',
    file: service,
    test: 'generation objective coverage',
    edit: replaceOnce(
      'next.followUpReviews && fingerprint(before) !== fingerprint(input.position)',
      'false',
    ),
  },
  {
    name: 'acknowledged follow-up is not recorded as unanswered',
    file: 'src/server/record-report-service.ts',
    test: 'a branching exercise releases only chosen',
    testFile: followUpTests,
    edit: replaceOnce("'[no response required]'", "'[unanswered]'"),
  },

  {
    name: 'unreviewed family cannot be requested',
    file: service,
    test: 'a family that has not been reviewed',
    testFile: familyTests,
    edit: removeRule('waiting for its wording to be reviewed'),
  },
  {
    name: 'disputed supplier access cannot establish profile fit',
    file: 'src/server/threat-library.ts',
    test: 'supplier eligibility requires undisputed access',
    testFile: familyTests,
    edit: replaceOnce("(!current || !hasConflict(profile, claim.subjectId, 'access-to')) &&", ''),
  },
  {
    name: 'proposal family matches the request',
    file: service,
    test: 'a family that has not been reviewed',
    testFile: familyTests,
    edit: removeRule('The proposal is for another scenario'),
  },
  {
    name: 'family objectives',
    file: content,
    test: familyRules,
    testFile: familyTests,
    edit: removeRule("The objectives must be the selected family's three decisions."),
  },
  {
    name: 'family updates',
    file: content,
    test: familyRules,
    testFile: familyTests,
    edit: removeRule("Use only the selected family's updates."),
  },
  {
    name: 'family questions and actions',
    file: content,
    test: familyRules,
    testFile: familyTests,
    edit: removeRule("Use only the selected family's questions and actions."),
  },
  {
    name: 'family facilitator notes',
    file: content,
    test: familyRules,
    testFile: familyTests,
    edit: removeRule("Use only the selected family's facilitator notes."),
  },
  {
    name: 'data family plays the supplier with access',
    file: content,
    test: familyRules,
    testFile: familyTests,
    edit: removeRule('One facilitator-played supplier must be the supplier with access.'),
  },
  {
    name: 'family target structure',
    file: content,
    test: familyRules,
    testFile: familyTests,
    edit: replaceOnce('if (targetProblem) throw new Error(targetProblem);', ''),
  },
  {
    name: 'payment briefing carries the scoped decision evidence',
    file: content,
    test: 'payment players receive the channel',
    testFile: familyTests,
    edit: replaceOnce(
      'if (!links.channel.some(visible) || !links.authority.some(visible))',
      'if (false)',
    ),
  },
  {
    name: 'new families only in current wording',
    file: content,
    test: 'new families compile with their own wording',
    testFile: familyTests,
    edit: replaceOnce(
      "if (familyId !== 'suspected-ransomware-file-unavailability' && !plain)",
      'if (false)',
    ),
  },
];
const results: { rule: string; test: string; detected: boolean }[] = [];
try {
  for (const entry of ['src', 'tests', 'package.json', 'tsconfig.json'])
    cpSync(join(root, entry), join(temporary, entry), { recursive: true });
  symlinkSync(join(root, 'node_modules'), join(temporary, 'node_modules'), 'junction');
  // Check all targets before running tests so a stale or ambiguous rule fails immediately.
  const prepared = mutations.map((mutation) => {
    const path = join(temporary, mutation.file);
    const original = readFileSync(path, 'utf8');
    return { mutation, path, original, changed: mutation.edit(original) };
  });
  const baseline = spawnSync(
    process.execPath,
    [
      '--import',
      'tsx',
      '--test',
      'tests/generation.test.ts',
      'tests/exercise.test.ts',
      selectionTests,
      followUpTests,
      familyTests,
      chronologyTests,
    ],
    { cwd: temporary, encoding: 'utf8', timeout: 90_000 },
  );
  if (baseline.status !== 0)
    throw new Error(
      `Baseline failed; mutation results would be meaningless.\n${baseline.stdout}\n${baseline.stderr}`,
    );
  for (const { mutation, path, original, changed } of prepared) {
    try {
      writeFileSync(path, changed);
      const file =
        mutation.testFile ??
        (/^(generation|preparation)/.test(mutation.test)
          ? 'tests/generation.test.ts'
          : 'tests/exercise.test.ts');
      const run = spawnSync(
        process.execPath,
        [
          '--import',
          'tsx',
          '--test',
          '--test-reporter=tap',
          `--test-name-pattern=${mutation.test}`,
          file,
        ],
        { cwd: temporary, encoding: 'utf8', timeout: 30_000 },
      );
      const output = run.stdout + run.stderr;
      const detected =
        run.status === 1 &&
        output.includes('not ok') &&
        output.includes('ERR_ASSERTION') &&
        !output.includes('SyntaxError');
      results.push({ rule: mutation.name, test: mutation.test, detected });
      console.log(`${detected ? 'DETECTED' : 'NOT DETECTED'}: ${mutation.name}`);
      if (!detected) console.log(output);
    } finally {
      writeFileSync(path, original);
    }
  }
  const output = process.argv[2];
  if (output) {
    const path = resolve(output);
    if (!relative(root, path).startsWith('..'))
      throw new Error('Save mutation execution evidence outside the repository.');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      JSON.stringify({ at: new Date().toISOString(), baseline: 'passed', results }, null, 2),
    );
  }
  if (results.some((result) => !result.detected)) process.exitCode = 1;
} finally {
  cleanTemporaryCopy();
}
