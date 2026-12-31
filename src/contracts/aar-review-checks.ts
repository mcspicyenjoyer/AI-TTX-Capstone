import { aarActionChecks } from './aar-action-checks.js';
import { reviewTimingIssues } from './aar-review-timing.js';
import type { AarFinding, ImprovementAction, ReviewAar, ReviewedAarOutput } from './aar.js';
import type { RecordReportView, ReportRecord } from './record-report.js';

export type ConfirmedLink = NonNullable<ReviewAar['confirmedLinks']>[number];
type ExcerptCheck = {
  findingId: string;
  index: number;
  message: string;
  context: string;
} & ({ kind: 'context' } | { kind: 'revision'; finalId: string });
export type AarCheck = ExcerptCheck | ReturnType<typeof aarActionChecks>[number];

export const categoryKinds: Record<AarFinding['category'], ReportRecord['kind'][]> = {
  'team-decision': ['response'],
  'facilitator-observation': [
    'disposition',
    'closure',
    'completion',
    'clarification',
    'debrief',
    'follow-up-selection',
  ],
  'reviewed-analysis': ['interpretation'],
  'profile-gap': ['release'],
  'exercise-gap': ['disposition', 'boundary', 'debrief'],
  'origin-not-established': ['response', 'release', 'disposition', 'interpretation', 'boundary'],
};

export const teamStatementFields = ['actions', 'rationale', 'informationRequests'];
export function isReviewedAnalysis(record: ReportRecord) {
  return (
    record.kind === 'interpretation' &&
    record.fields.some((f) => f.label === 'reviewed' && f.value === 'true') &&
    !record.fields.some((f) => f.label === 'decision' && f.value === 'reject')
  );
}

// Look only within the cited sentence(s). A complete second sentence should
// not trigger a warning because the first sentence describes a different gap.
const qualification =
  /\b(?:hold|wait|stop|pause|defer|delay|avoid|only|no|never|not|cannot|pending|unless|until|subject to|if|before|provided that|without|would|could|may|must|should|where possible|from (?:the )?internet|approval|authori[sz]ation|consult(?:ation)?|propos(?:e|es|ed)|request(?:s|ed)?|unconfirmed|unknown)\b|n['’]t\b/i;
const boundary = /[.!?\r\n]/;
export function omittedContext(source: string, quote: string): string | undefined {
  quote = quote.trim();
  if (!quote || source === quote) return;
  let start = 0,
    stop = 0;
  for (let at = source.indexOf(quote); at >= 0; at = source.indexOf(quote, at + quote.length)) {
    const end = at + quote.length;
    if (at >= stop) {
      start = at;
      while (start > 0 && !boundary.test(source[start - 1]!)) start--;
    }
    stop = Math.max(stop, end);
    if (!boundary.test(source[stop - 1]!)) {
      while (stop < source.length && !boundary.test(source[stop]!)) stop++;
      if (stop < source.length) stop++;
    }
    // A suffix such as "successful" inside "unsuccessful" is a literal
    // match but cannot stand alone as evidence.
    const cutWord =
      /[a-z0-9]{2}/i.test(source.slice(Math.max(0, at - 1), at + 1)) ||
      /[a-z0-9]{2}/i.test(source.slice(end - 1, end + 1));
    if (
      cutWord ||
      qualification.test(source.slice(start, at)) ||
      qualification.test(source.slice(end, stop))
    )
      return source.slice(start, stop).trim();
    // With no qualification anywhere in the sentence, skip repeated matches
    // within it (a one-character excerpt in a long field is still valid input).
    if (!qualification.test(quote)) at = stop - quote.length;
  }
}

// Snapshot records are grouped by release, including each chosen follow-up.
// Resolve closure references within that group; parent and follow-up share a position.
export function* closedReleases(snapshot: Pick<RecordReportView, 'report'>) {
  let group: ReportRecord[] = [];
  let release: ReportRecord | undefined;
  for (const record of snapshot.report.records) {
    if (record.kind === 'release') {
      release = record;
      group = [];
    }
    if (record.kind === 'response' || record.kind === 'disposition') group.push(record);
    if (record.kind !== 'closure') continue;
    const dispositionId = record.fields.find((f) => f.label === 'dispositionId')?.value;
    const disposition = group.find(
      (r) => r.kind === 'disposition' && r.id === dispositionId && r.position === record.position,
    );
    if (!disposition) continue;
    const responseId = disposition.fields.find((f) => f.label === 'responseId')?.value;
    const response = group.find(
      (r) => r.kind === 'response' && r.id === responseId && r.position === record.position,
    );
    yield { release, group, disposition, response, closure: record };
    release = undefined;
    group = [];
  }
}

export function supersededEvidence(snapshot: RecordReportView) {
  const earlier = new Map<string, ReportRecord>();
  for (const { group, disposition, response } of closedReleases(snapshot)) {
    for (const previous of group) {
      const current = previous.kind === 'disposition' ? disposition : response;
      if (
        current?.kind === previous.kind &&
        current.position === previous.position &&
        current.id !== previous.id
      )
        earlier.set(previous.id, current);
    }
  }
  return earlier;
}

function updateLabel(response: ReportRecord, release: ReportRecord | undefined) {
  const option = release?.fields.find((f) => f.label === 'followUpOption')?.value;
  return 'Update ' + response.position + (option?.toUpperCase() ?? '');
}

// Recompute from the selected evidence after an edit. A related reply provides
// context for a dated note, not proof of the outcome or an additional rating.
export function pairedFindingLabel(snapshot: RecordReportView, finding: AarFinding) {
  if (finding.category !== 'origin-not-established') return;
  const ids = new Set(finding.evidence.map((e) => e.recordId));
  if (ids.size !== 2 || !finding.evidence.some((e) => e.field === 'unresolvedGaps')) return;
  const groups = [...closedReleases(snapshot)];
  const note = groups.findIndex((g) => ids.has(g.disposition.id));
  const reply = groups.findIndex((g) => g.response && ids.has(g.response.id));
  if (note < 0 || reply < 0) return;
  const at = updateLabel(groups[note]!.disposition, groups[note]!.release);
  const related = updateLabel(groups[reply]!.response!, groups[reply]!.release);
  const context =
    reply === note
      ? 'Team reply from the same update'
      : (reply < note ? 'Earlier' : 'Later') + ' team reply: ' + related;
  return 'Open at ' + at + '. ' + context + '. Discussion only, not proof of action.';
}

export function closingReplies(snapshot: RecordReportView) {
  const replies = [];
  for (const { response, release, disposition } of closedReleases(snapshot)) {
    if (!response) continue;
    const update = updateLabel(response, release);
    const objectiveId = snapshot.report.objectives.find((o) =>
      o.positions.includes(response.position!),
    )?.id;
    replies.push({ response, update, objectiveId, disposition });
  }
  return replies;
}

// A second objective can explain a question, but never supply the primary
// finding. Re-resolve both ends after edits; do not reveal uncited replies.
export function relatedReplySource(
  snapshot: RecordReportView,
  output: ReviewedAarOutput,
  action: ImprovementAction,
) {
  if (!action.relatedReply) return;
  const { recordId, field } = action.relatedReply;
  const rows = closingReplies(snapshot);
  const target = rows.find((row) => row.response.id === recordId);
  if (!target?.objectiveId) return;
  const quote = target.response.fields.find((f) => f.label === field)?.value;
  const objective = output.objectives.find((o) => o.objectiveId === target.objectiveId);
  if (!quote?.trim() || !objective) return;
  const quoted = [...objective.strengths, ...objective.areasForImprovement].some(
    (f) =>
      f.category === 'team-decision' &&
      f.evidence.some((e) => e.recordId === recordId && e.field === field && e.quote === quote),
  );
  if (!quoted) return;
  for (const { disposition, objectiveId } of rows) {
    if (!objectiveId || objectiveId === target.objectiveId) continue;
    const gap = disposition.fields.find((f) => f.label === 'unresolvedGaps')?.value;
    if (!gap || !hasOpenPoint(gap) || gap.startsWith('EXERCISE-SURFACED: ')) continue;
    const linked = output.objectives
      .find((o) => o.objectiveId === objectiveId)
      ?.areasForImprovement.some(
        (f) =>
          action.findingIds.includes(f.id) &&
          f.category === 'origin-not-established' &&
          f.evidence.some(
            (e) => e.recordId === disposition.id && e.field === 'unresolvedGaps' && e.quote === gap,
          ),
      );
    if (linked) return { update: target.update, recordId, field, quote };
  }
}

// Direct links only. A closing note shown beside a reply as context does
// not mean a proposal addresses it, nor does a link prove the advice fits.
export function openPointLinks(snapshot: RecordReportView, output: ReviewedAarOutput) {
  const improvements = output.objectives.flatMap((o) => o.areasForImprovement);
  return closingReplies(snapshot).flatMap(({ disposition, objectiveId, update }) => {
    const gap = disposition.fields.find((f) => f.label === 'unresolvedGaps')?.value;
    if (!objectiveId || !gap || !hasOpenPoint(gap)) return [];
    const matches = improvements.filter((f) =>
      f.evidence.some(
        (e) => e.recordId === disposition.id && e.field === 'unresolvedGaps' && e.quote === gap,
      ),
    );
    const actions = output.improvementActions.filter((a) =>
      matches.some((f) => a.findingIds.includes(f.id)),
    );
    const linked = actions.some((a) => a.proposal.trim());
    return [
      {
        update,
        objectiveId,
        gap,
        recordId: disposition.id,
        findingId: matches[0]?.id,
        linked,
        pending: actions[0]?.id,
      },
    ];
  });
}

export type OpenPointLink = ReturnType<typeof openPointLinks>[number];

// Count direct findings only. Separate, unrated context is not a model citation.
export function replyCoverage(snapshot: RecordReportView, output?: ReviewedAarOutput | null) {
  const rows = closingReplies(snapshot);
  const replies = new Map(rows.map(({ response }) => [response.id, response]));
  const uncited = new Map(rows.map(({ response, update }) => [response.id, update]));
  const actions = new Set(output?.decisionContext);
  for (const objective of output?.objectives ?? []) {
    for (const finding of [...objective.strengths, ...objective.areasForImprovement]) {
      if (!categoryKinds[finding.category].includes('response')) continue;
      for (const { recordId, field, quote } of finding.evidence) {
        if (!quote.trim() || !teamStatementFields.includes(field)) continue;
        if (
          replies.get(recordId)?.fields.some((f) => f.label === field && f.value.includes(quote))
        ) {
          uncited.delete(recordId);
          if (field === 'actions') actions.add(recordId);
        }
      }
    }
  }
  // A later reply retained as context still takes precedence in the brief.
  const latest = rows.findLast(({ response }) => actions.has(response.id));
  return { total: replies.size, cited: replies.size - uncited.size, uncited, rows, latest };
}

// Treat only standalone placeholders as empty. "None confirmed yet; ..."
// may still state an important qualification and must remain visible.
export function hasOpenPoint(text: string) {
  const value = text.trim();
  return (
    !!value && !/^(?:none|nil|n\/a|no (?:open|unresolved) (?:issues|points|gaps))\.?$/i.test(value)
  );
}

export type ResponseLimit = { id: string; text: string; update: string };

// A response may have several dispositions. Only the one referenced by
// closure describes what remained open. Do not pair by update number alone.
export function responseLimits(output: ReviewedAarOutput, snapshot: RecordReportView) {
  const limits = new Map<string, ResponseLimit>();
  const evidence = output.objectives.flatMap((o) =>
    [...o.strengths, ...o.areasForImprovement].flatMap((f) => f.evidence),
  );
  const cited = new Set(evidence.map((e) => e.recordId));
  for (const id of output.decisionContext ?? []) cited.add(id);
  for (const { disposition, response, release } of closedReleases(snapshot)) {
    if (!response || !cited.has(response.id)) continue;
    const text = disposition.fields.find((f) => f.label === 'unresolvedGaps')?.value;
    if (
      !text ||
      !hasOpenPoint(text) ||
      evidence.some(
        (e) => e.recordId === disposition.id && e.field === 'unresolvedGaps' && e.quote === text,
      )
    )
      continue;
    limits.set(response.id, { id: disposition.id, text, update: updateLabel(response, release) });
  }
  return limits;
}

export function aarReviewChecks(
  output: ReviewedAarOutput,
  snapshot: RecordReportView,
  checkApproval = false,
  checkTimes = false,
): AarCheck[] {
  const records = new Map(snapshot.report.records.map((r) => [r.id, r]));
  const earlier = supersededEvidence(snapshot);
  const issues: AarCheck[] = [];
  for (const objective of output.objectives) {
    for (const finding of [...objective.strengths, ...objective.areasForImprovement]) {
      finding.evidence.forEach(({ recordId, field, quote }, index) => {
        const final = earlier.get(recordId);
        if (
          final &&
          !finding.evidence.some(
            (e) => e.recordId === final.id && e.field === field && e.quote.trim(),
          )
        ) {
          issues.push({
            kind: 'revision',
            findingId: finding.id,
            index,
            finalId: final.id,
            context: final.fields.find((f) => f.label === field)?.value ?? '',
            message:
              'This earlier version was replaced. Cite the final wording in this finding or remove the earlier excerpt.',
          });
          return;
        }
        const source = records.get(recordId)?.fields.find((f) => f.label === field)?.value;
        const context = source && omittedContext(source, quote);
        if (context && context !== quote)
          issues.push({
            kind: 'context',
            findingId: finding.id,
            index,
            context,
            message:
              'This excerpt cuts a word or leaves out a condition. Check the original decision.',
          });
      });
    }
  }
  const timing = checkTimes
    ? reviewTimingIssues(
        output,
        [...closedReleases(snapshot)].map((group) => ({
          ...group,
          update: updateLabel(group.disposition, group.release),
        })),
      )
    : undefined;
  return [...issues, ...aarActionChecks(output, checkApproval, timing)];
}

export function sameLink(a: ConfirmedLink, b: ConfirmedLink) {
  return a.actionId === b.actionId && a.findingId === b.findingId;
}
