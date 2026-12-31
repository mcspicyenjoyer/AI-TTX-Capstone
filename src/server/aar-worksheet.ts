import type { AarView } from '../contracts/aar.js';
import {
  closedReleases,
  openPointLinks,
  pairedFindingLabel,
  relatedReplySource,
  replyCoverage,
  supersededEvidence,
} from '../contracts/aar-review-checks.js';
import type { RecordReportView, ReportRecord } from '../contracts/record-report.js';
import { recordFieldLabel, recordTitles } from '../contracts/record-language.js';

type Criterion = {
  key: string;
  action: string;
  criterion: string | undefined;
  roles: string[];
};

function value(record: ReportRecord | undefined, label: string) {
  return record?.fields.find((f) => f.label === label)?.value;
}

// Plain text only. Mark every line of supplied text, including embedded line breaks,
// so exercise content cannot create a new heading or review instruction.
const quoted = (text: string) => text.replace(/\r\n?/g, '\n').replace(/^/gm, '  | ');

function assessment(reviews: ReportRecord[], key: string) {
  const latest = reviews.at(-1);
  if (!latest) return 'No reviewed label';
  if (reviews.at(-2)?.recordedAt === latest.recordedAt)
    return 'Reviews share a timestamp. Check the saved record';
  if (value(latest, 'decision') === 'reject') return 'Review rejected. No label';
  return value(latest, 'assessment.' + key) ?? 'No reviewed label';
}

// A private working copy, not another saved review. The selected draft may cite only
// a few replies; the decision log always follows the whole played route.
export function aarWorksheet(
  snapshot: RecordReportView,
  view: AarView | undefined,
  owners: { id: string; name: string }[],
  assessmentFor: (release: ReportRecord) => {
    recipients: { name: string; prompt: string | undefined }[];
    criteria: Criterion[];
  },
) {
  const { report } = snapshot;
  const { records } = report;
  const byId = new Map(records.map((r) => [r.id, r]));
  const draft = view?.record;
  const review = draft?.review;
  const output = review ? review.output : draft?.proposal;
  const groups = [...closedReleases(snapshot)];
  const { total, cited, uncited } = replyCoverage(snapshot, output);
  const earlier = supersededEvidence(snapshot);
  const practice = value(byId.get(report.id), 'practiceLimit');
  const lines = [
    'PRIVATE / Facilitator working copy / Not an approval',
    review
      ? 'Saved report decision: ' + review.decision
      : output
        ? 'Unreviewed draft'
        : 'No report decision',
    'Discussion only. No proof of action, attendance, recovery or certification.',
    'Authorised audience: ____',
    '',
    '1. Management brief',
    quoted(value(byId.get(report.packageId), 'title') ?? 'Tabletop exercise'),
    'Service at risk and aim: ____',
    'What helped and the decision it supported (cite a finding): ____',
    'Most important open question, business impact and next decision: ____',
    '',
    '2. Exercise and limits',
    'Run: ' + report.runId,
    'Package: ' +
      report.packageId +
      ' / ' +
      report.packageRevisionId +
      ' / SHA-256 ' +
      report.packageHash,
    'Saved record: ' + report.id + ' / SHA-256 ' + snapshot.hash,
    ...(practice ? [quoted(practice)] : []),
    'Record captured: ' + report.createdAt,
    'Date, duration, channel, scope and exclusions: ____',
    'Facilitator, observer and source of responses (people, script or AI): ____',
    'Organisations, contact role and functions present, represented, simulated or absent: ____',
    'Plan edition and sections checked, reported practices, assumptions and conflicts: ____',
    '',
    '3. Evaluation method',
    'Approved criteria by delivered role. Labels refer to the discussion, not to people.',
    'Check the opening briefings and what each role knew. Delivery does not show understanding.',
    'Present: covered, including a justified hold.',
    'Partial: quote a concrete part of this action and identify the missing detail.',
    'Asking when a result is available does not assign a review or specify a check.',
    'Missing: no support or a contrary choice. Unclear: disagreement or ambiguous decision.',
    'An unanswered round or an unasked question is not a missing action.',
    'Follow-up advice suggests a discussion option, not a grade or approval.',
    'Reviewer, agreed alternatives, prompts, tools, feedback and limits: ____',
    '',
    '4. Decisions and findings',
    'Updates released: ' + groups.length + '. Final team replies: ' + total + '.',
    'Check later decisions before carrying forward earlier open points.',
  ];
  if (output)
    lines.push(
      'Final replies cited in the selected report: ' + cited + ' of ' + total + ' in findings.',
    );
  if (output?.decisionContext?.length)
    lines.push('Separate decision context, not ratings: ' + output.decisionContext.length + '.');

  const printed = new Set<string>();
  function fields(record: ReportRecord, labels: string[]) {
    const entries: string[] = [];
    for (const label of labels) {
      const text = value(record, label);
      if (!text?.trim()) continue;
      printed.add(record.id + '/' + label);
      entries.push(recordFieldLabel(label) + ':', quoted(text));
    }
    if (!entries.length) return;
    if (record.kind !== 'release') lines.push(recordTitles[record.kind] + ' / ' + record.id);
    lines.push(...entries);
  }
  for (const objective of report.objectives) {
    lines.push('', 'Objective: ' + objective.id, quoted(objective.text));
    for (const { release, response, disposition } of groups) {
      if (!release?.position || !objective.positions.includes(release.position)) continue;
      const option = value(release, 'followUpOption');
      lines.push(
        '',
        'Update ' + release.position + (option?.toUpperCase() ?? '') + ' / ' + release.id,
        quoted(value(release, 'title')!),
        'Released: ' + release.recordedAt,
      );
      fields(release, ['fictionalExerciseClock', 'recipientIds']);
      if (option) {
        const choice = records.findLast(
          (r) =>
            r.kind === 'follow-up-selection' &&
            value(r, 'chosenInjectId') === value(release, 'injectId'),
        );
        if (choice) fields(choice, ['recommendation', 'rationale']);
      }
      for (const clarification of records.filter(
        (r) => r.kind === 'clarification' && value(r, 'releaseId') === release.id,
      ))
        fields(clarification, ['question', 'text', 'knowledge']);
      if (value(release, 'teamResponse')?.startsWith('Not required:')) {
        lines.push('Information only. No team response required.');
        fields(disposition, ['observations']);
        continue;
      }
      const { recipients, criteria } = assessmentFor(release);
      for (const { name, prompt } of recipients)
        lines.push(
          'Released question set:',
          quoted(name),
          prompt ? quoted(prompt) : 'See the original role message in the saved record.',
        );
      const reviews = records
        .filter(
          (r) =>
            r.kind === 'interpretation' &&
            response &&
            value(r, 'responseId') === response.id &&
            value(r, 'releaseId') === release.id &&
            value(r, 'reviewed') === 'true',
        )
        .sort((a, b) => a.recordedAt!.localeCompare(b.recordedAt!));
      if (response) {
        fields(response, ['actions', 'rationale', 'informationRequests']);
        if (output?.decisionContext?.includes(response.id))
          lines.push('Closing statement included as separate decision context, not a rating.');
        else if (output && uncited.has(response.id))
          lines.push('Final reply not cited in the selected report findings.');
      } else lines.push('Unanswered. No team decision recorded.');
      fields(disposition, ['observations', 'unresolvedGaps']);
      if (reviews.length) {
        lines.push('Response review references: ' + reviews.map((r) => r.id).join(', '));
        const latest = reviews.at(-1)!;
        if (reviews.at(-2)?.recordedAt !== latest.recordedAt) {
          fields(latest, ['decision', 'notes']);
          if (value(latest, 'decision') !== 'reject') {
            const flags = latest.fields.filter((f) => f.label.startsWith('flag.'));
            if (flags.length) {
              lines.push('Reviewed flags to check against the team reply, not verified facts:');
              for (const flag of flags)
                lines.push(recordFieldLabel(flag.label), quoted(flag.value));
            }
          }
        }
      }
      for (const { action, criterion, key, roles } of criteria) {
        const result = !roles.length
          ? 'Not assessed: no matching question and criterion for recipients'
          : !response
            ? 'Not assessed: unanswered'
            : assessment(reviews, key);
        lines.push('Criterion / ' + key + ' / ' + result, quoted(action));
        if (criterion) lines.push(quoted(criterion));
        if (roles.length) lines.push('Asked of:', quoted(roles.join(', ')));
        if (['present', 'partial', 'missing', 'unclear'].includes(result)) {
          const prefix = 'evidence.' + key;
          for (const field of reviews.at(-1)!.fields) {
            if (field.label === prefix) lines.push('Reviewed evidence: ' + field.value);
            else if (field.label.startsWith(prefix + '.'))
              lines.push(
                'Reviewed excerpt / ' + recordFieldLabel(field.label.split('.').at(-1)!),
                quoted(field.value),
              );
          }
        }
        lines.push('Reviewer label, evidence, differing view or reason not assessed: ____');
      }
    }
    const section = output?.objectives.find((o) => o.objectiveId === objective.id);
    for (const [heading, findings] of [
      ['Strength', section?.strengths],
      ['Improvement', section?.areasForImprovement],
    ] as const) {
      for (const finding of findings ?? []) {
        lines.push(heading + ' / ' + finding.id + ' / ' + finding.category);
        const context = pairedFindingLabel(snapshot, finding);
        if (context) lines.push(context);
        for (const e of finding.evidence) {
          const source = value(byId.get(e.recordId), e.field)!;
          if (earlier.has(e.recordId))
            lines.push('Earlier version, since replaced by ' + earlier.get(e.recordId)!.id);
          lines.push(e.recordId + ' / ' + e.field);
          if (!printed.has(e.recordId + '/' + e.field)) lines.push(quoted(source));
          if (source !== e.quote) lines.push('Cited excerpt:', quoted(e.quote));
        }
      }
    }
    lines.push('Finding or reason not assessed, effect on decision and correction: ____');
  }
  lines.push('', '5. Debrief and improvement actions');
  const debriefs = records.filter((r) => r.kind === 'debrief');
  if (!debriefs.some((r) => value(r, 'participantFeedback')))
    lines.push('No participant feedback recorded in this copy.');
  for (const note of debriefs)
    fields(note, ['participantFeedback', 'facilitatorObservations', 'exerciseDesignNotes']);
  lines.push('Feedback received / invited, differing views and suggested changes: ____');
  if (output) {
    for (const point of openPointLinks(snapshot, output)) {
      if (!point.linked)
        lines.push(
          point.update +
            ' / ' +
            point.recordId +
            ' / No linked proposal. Already covered, resolved or needs follow-up: ____',
        );
    }
  }
  for (const action of output?.improvementActions ?? []) {
    const related = output && relatedReplySource(snapshot, output, action);
    const owner = owners.find((person) => person.id === action.owner);
    lines.push(
      'Action ' + action.id + ' / Findings: ' + action.findingIds.join(', '),
      quoted(action.proposal),
      ...(related
        ? [
            'Related: ' +
              related.update +
              ' / ' +
              recordFieldLabel(related.field) +
              ' / ' +
              related.recordId,
          ]
        : []),
      action.status === 'assigned'
        ? 'Assigned: ' + action.owner + ' / Due: ' + action.dueDate
        : 'Proposed only. No agreed owner or date.',
      ...(owner ? ['Owner role:', quoted(owner.name)] : []),
      'Priority, SME decision and reason, verification method and date: ____',
    );
  }
  if (!output?.improvementActions.length)
    lines.push(
      'Action and finding IDs, proposed change, priority, decision and reason: ____',
      'Owner and date if agreed, how and when to check: ____',
    );
  lines.push('', 'Report review');
  if (view)
    lines.push(
      'Report: ' +
        view.record.id +
        ' / Revision ' +
        view.record.revision +
        ' / SHA-256 ' +
        view.hash,
      'Draft source: ' +
        (draft?.proposal && output ? view.record.promptVersion : 'No AI proposal included'),
    );
  if (review)
    lines.push(
      'Facilitator decision: ' + review.decision + ' / ' + review.recordedAt,
      quoted(review.notes),
    );
  else lines.push('No facilitator report decision recorded.');
  lines.push(
    'Reviewer role, date, decision, reasons, corrections and next review: ____',
    'Report review does not commit the organisation to an improvement or establish completion.',
  );
  return lines.join('\n') + '\n';
}
