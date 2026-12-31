import type { AarFinding, ReviewedAarOutput } from '../contracts/aar.js';
import {
  categoryKinds,
  closedReleases,
  isReviewedAnalysis,
  teamStatementFields,
  type OpenPointLink,
} from '../contracts/aar-review-checks.js';
import type { RecordReport, ReportRecord } from '../contracts/record-report.js';

// Labels are local to this version. The editor and printed report use the same order.
export function numberedFindings(output: ReviewedAarOutput) {
  const findings = output.objectives.flatMap((o) => [...o.strengths, ...o.areasForImprovement]);
  return { findings, labels: new Map(findings.map((f, i) => [f.id, 'F' + (i + 1)])) };
}

// A facilitator can restore a dropped note without inventing an action or a grade.
export function startFollowUp(output: ReviewedAarOutput, point: OpenPointLink) {
  const current = output.objectives.find((o) => o.objectiveId === point.objectiveId);
  if (
    !current ||
    point.linked ||
    point.pending ||
    output.improvementActions.length >= 12 ||
    (!point.findingId && current.areasForImprovement.length >= 4)
  )
    return;
  const next = structuredClone(output);
  const findingId = point.findingId ?? 'finding-' + crypto.randomUUID();
  if (!point.findingId) {
    next.objectives
      .find((o) => o.objectiveId === point.objectiveId)!
      .areasForImprovement.push({
        id: findingId,
        category: point.gap.startsWith('EXERCISE-SURFACED: ')
          ? 'exercise-gap'
          : 'origin-not-established',
        evidence: [{ recordId: point.recordId, field: 'unresolvedGaps', quote: point.gap }],
      });
  }
  next.improvementActions.push({
    id: 'action-' + crypto.randomUUID(),
    findingIds: [findingId],
    proposal: '',
    status: 'proposed',
    owner: '',
  });
  return next;
}

export function sourceFits(
  record: ReportRecord,
  category: AarFinding['category'],
  positions: number[],
  finalReplies?: ReadonlySet<string>,
) {
  return (
    (record.position === null || positions.includes(record.position)) &&
    categoryKinds[category].includes(record.kind) &&
    (record.kind !== 'response' || !finalReplies || finalReplies.has(record.id)) &&
    (record.kind !== 'interpretation' || isReviewedAnalysis(record))
  );
}

export function citationFields(record: ReportRecord) {
  return record.kind === 'response'
    ? record.fields.filter((field) => teamStatementFields.includes(field.label))
    : record.fields;
}

// A new finding starts from the team's own response. An objective whose positions were
// closed unanswered starts from the facilitator's record instead, never from an invented
// response. The reviewer still chooses the exact record, field and excerpt.
export function findingDefault(
  report: RecordReport,
  objectiveIndex: number,
): Omit<AarFinding, 'id'> | null {
  const positions = report.objectives[objectiveIndex]?.positions ?? [];
  const groups = [...closedReleases({ report })].filter(
    ({ release }) => release?.position && positions.includes(release.position),
  );
  const response = groups.find((group) => group.response)?.response;
  const source = response ?? groups[0]?.disposition;
  if (!source) return null;
  return {
    category: response ? 'team-decision' : 'facilitator-observation',
    evidence: [{ recordId: source.id, field: response ? 'actions' : 'observations', quote: '' }],
  };
}
