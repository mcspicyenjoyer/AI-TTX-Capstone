import { aarActionChecks } from './aar-action-checks.js';
import type { ReviewAar, ReviewedAarOutput } from './aar.js';
import type { RecordReportView, ReportRecord } from './record-report.js';

export type ConfirmedLink = NonNullable<ReviewAar['confirmedLinks']>[number];
type ExcerptCheck = {
  findingId: string;
  index: number;
  message: string;
  context: string;
} & ({ kind: 'context' } | { kind: 'revision'; finalId: string });
export type AarCheck = ExcerptCheck | ReturnType<typeof aarActionChecks>[number];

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
export function* closedReleases(snapshot: RecordReportView) {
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

// Treat only standalone placeholders as empty. "None confirmed yet; ..."
// may still state an important qualification and must remain visible.
export function hasOpenPoint(text: string) {
  const value = text.trim();
  return (
    !!value && !/^(?:none|nil|n\/a|no (?:open|unresolved) (?:issues|points|gaps))\.?$/i.test(value)
  );
}

// A response may have several dispositions. Only the one referenced by
// closure describes what remained open. Do not pair by update number alone.
export function responseLimits(output: ReviewedAarOutput, snapshot: RecordReportView) {
  const limits = new Map<string, { id: string; text: string }>();
  const evidence = output.objectives.flatMap((o) =>
    [...o.strengths, ...o.areasForImprovement].flatMap((f) => f.evidence),
  );
  const cited = new Set(evidence.map((e) => e.recordId));
  for (const { disposition, response } of closedReleases(snapshot)) {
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
    limits.set(response.id, { id: disposition.id, text });
  }
  return limits;
}

export function aarReviewChecks(output: ReviewedAarOutput, snapshot: RecordReportView): AarCheck[] {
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
  return [...issues, ...aarActionChecks(output)];
}

export function sameLink(a: ConfirmedLink, b: ConfirmedLink) {
  return a.actionId === b.actionId && a.findingId === b.findingId;
}
