import { closedReleases, hasOpenPoint } from './aar-review-checks.js';
import type { ReviewedAarOutput } from './aar.js';
import type { RecordReportView, ReportRecord } from './record-report.js';

export const responsesVersion = 'final-responses-aar-1';
export const localResponsesVersion = 'local-final-responses-aar-1';
export function isResponseDraft(version: string) {
  return version === responsesVersion || version === localResponsesVersion;
}

function field(record: ReportRecord, label: string) {
  const matches = record.fields.filter((f) => f.label === label);
  return matches.length === 1 ? matches[0]!.value : undefined;
}

export type FinalResponse = {
  position: number;
  responseId: string;
  dispositionId: string;
  team: { actions: string; rationale: string; informationRequests: string };
  facilitator: { observations: string; unresolvedGaps: string };
};

// Use the same closure chain as the review checks. Do not silently omit an
// unanswered release, a required follow-up, or a finding over the section limit.
export function finalResponses(snapshot: RecordReportView): FinalResponse[] | null {
  const { records, objectives } = snapshot.report;
  const groups = [...closedReleases(snapshot)];
  const count = (kind: ReportRecord['kind']) => records.filter((r) => r.kind === kind).length;
  const completion = records.find((r) => r.kind === 'completion');
  if (
    !completion ||
    count('completion') !== 1 ||
    count('release') !== groups.length ||
    count('closure') !== groups.length ||
    field(completion, 'closureIds') !== groups.map((g) => g.closure.id).join(', ')
  )
    return null;
  const rows: FinalResponse[] = [];
  for (const { release, group, response, disposition, closure } of groups) {
    const position = closure.position;
    if (
      !position ||
      release?.position !== position ||
      field(closure, 'dispositionId') !== disposition.id ||
      field(disposition, 'decision') !== 'reviewed'
    )
      return null;
    const responseId = field(disposition, 'responseId');
    if (field(release, 'followUpOf')) {
      if (
        !field(release, 'teamResponse')?.startsWith('Not required:') ||
        responseId !== '[no response required]' ||
        group.some((r) => r.kind === 'response')
      )
        return null;
      continue;
    }
    if (!response || responseId !== response.id || position !== rows.length + 1) return null;
    const actions = field(response, 'actions');
    const rationale = field(response, 'rationale');
    const informationRequests = field(response, 'informationRequests');
    const observations = field(disposition, 'observations');
    const unresolvedGaps = field(disposition, 'unresolvedGaps');
    if (
      !actions?.trim() ||
      !rationale?.trim() ||
      !observations?.trim() ||
      informationRequests === undefined ||
      unresolvedGaps === undefined ||
      [actions, rationale, informationRequests, observations, unresolvedGaps].some(
        (s) => s.length > 3000,
      ) ||
      (unresolvedGaps.includes('EXERCISE-SURFACED:') &&
        !/^EXERCISE-SURFACED: [^\r\n]+$/.test(unresolvedGaps))
    )
      return null;
    rows.push({
      position,
      responseId,
      dispositionId: disposition.id,
      team: { actions, rationale, informationRequests },
      facilitator: { observations, unresolvedGaps },
    });
  }
  if (rows.length !== 5) return null;
  for (const { positions } of objectives) {
    const gaps = rows.filter(
      (r) => positions.includes(r.position) && hasOpenPoint(r.facilitator.unresolvedGaps),
    );
    if (positions.length + gaps.length > 4) return null;
  }
  return rows;
}

// A review without an open point is context, not an improvement finding.
// Only display it alongside a cited final response, including in print.
export function supportingNotes(
  version: string,
  snapshot: RecordReportView,
  output: ReviewedAarOutput,
) {
  const notes = new Map<string, { id: string; text: string }>();
  if (!isResponseDraft(version)) return notes;
  const cited = output.objectives.flatMap((o) =>
    [...o.strengths, ...o.areasForImprovement].flatMap((f) => f.evidence),
  );
  for (const { responseId, dispositionId, facilitator } of finalResponses(snapshot) ?? []) {
    if (hasOpenPoint(facilitator.unresolvedGaps) || !cited.some((e) => e.recordId === responseId))
      continue;
    if (!cited.some((e) => e.recordId === dispositionId && e.field === 'observations'))
      notes.set(responseId, { id: dispositionId, text: facilitator.observations });
  }
  return notes;
}
