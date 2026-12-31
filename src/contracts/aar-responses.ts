import { closedReleases, hasOpenPoint } from './aar-review-checks.js';
import { closingRepliesAarVersion, timedReviewsAarVersion, type ReviewedAarOutput } from './aar.js';
import type { RecordReportView, ReportRecord } from './record-report.js';

export const firstResponsesVersion = 'final-responses-aar-1';
export const sequenceResponsesVersion = 'final-responses-aar-2';
export const challengeResponsesVersion = 'final-responses-aar-3';
export const conciseResponsesVersion = 'final-responses-aar-4';
export const scopedResponsesVersion = 'final-responses-aar-5';
export const linkedResponsesVersion = 'final-responses-aar-6';
export const strategyResponsesVersion = 'final-responses-aar-7';
export const approvalResponsesVersion = 'final-responses-aar-8';
export const responsesVersion = 'final-responses-aar-9';
export const localResponsesVersion = 'local-final-responses-aar-1';

export function checksReviewTiming(version?: string) {
  return version === timedReviewsAarVersion || version === responsesVersion;
}

export function checksClosingDecisions(version?: string) {
  return (
    version === closingRepliesAarVersion ||
    version === approvalResponsesVersion ||
    checksReviewTiming(version)
  );
}

export function isHostedResponseDraft(version: string) {
  return (
    distinguishesChallenges(version) ||
    version === sequenceResponsesVersion ||
    version === firstResponsesVersion
  );
}
export function isResponseDraft(version: string) {
  return isHostedResponseDraft(version) || version === localResponsesVersion;
}

export function usesResponseContext(version: string) {
  return (
    version === strategyResponsesVersion ||
    version === approvalResponsesVersion ||
    version === responsesVersion
  );
}

export function distinguishesChallenges(version: string) {
  return (
    usesResponseContext(version) ||
    version === linkedResponsesVersion ||
    version === scopedResponsesVersion ||
    version === conciseResponsesVersion ||
    version === challengeResponsesVersion
  );
}

export function responseDraftMethod(version: string) {
  if (usesResponseContext(version)) {
    const method =
      'The draft checks what each proposal protects, not whether it follows one approach. A reply without enough evidence for a finding stays separate and unrated.';
    return version !== strategyResponsesVersion
      ? method +
          ' This is not a score. Check who can approve each step. The wording checks can miss mistakes.'
      : method;
  }
  return distinguishesChallenges(version)
    ? 'The draft separates useful proposals from open decisions and proposals that conflict with a safeguard.'
    : 'The draft groups proposed steps as strengths and open decisions as areas for improvement.';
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

// Full and compact drafts share the same closure checks. An unanswered
// decision is legitimate, but a lost or cross-release response is not.
export function completedReleases(snapshot: RecordReportView) {
  const { records } = snapshot.report;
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
    const information = field(release, 'teamResponse')?.startsWith('Not required:');
    if (information && !field(release, 'followUpOf')) return null;
    if (response) {
      if (information || response.id !== responseId) return null;
    } else if (
      group.some((r) => r.kind === 'response') ||
      responseId !== (information ? '[no response required]' : '[unanswered]')
    ) {
      return null;
    }
  }
  return groups;
}

// The compact recipe has exactly five main decisions. Do not silently omit
// an unanswered release, a required follow-up, or a finding over the limit.
export function finalResponses(snapshot: RecordReportView): FinalResponse[] | null {
  const groups = completedReleases(snapshot);
  if (!groups) return null;
  const rows: FinalResponse[] = [];
  for (const { release, response, disposition, closure } of groups) {
    const position = closure.position;
    if (field(release!, 'followUpOf')) {
      if (!field(release!, 'teamResponse')?.startsWith('Not required:')) return null;
      continue;
    }
    if (!response || position !== rows.length + 1) return null;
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
      responseId: response.id,
      dispositionId: disposition.id,
      team: { actions, rationale, informationRequests },
      facilitator: { observations, unresolvedGaps },
    });
  }
  if (rows.length !== 5) return null;
  for (const { positions } of snapshot.report.objectives) {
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
