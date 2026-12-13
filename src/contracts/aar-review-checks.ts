import { aarActionChecks } from './aar-action-checks.js';
import type { ReviewAar, ReviewedAarOutput } from './aar.js';
import type { RecordReportView } from './record-report.js';

export type ConfirmedLink = NonNullable<ReviewAar['confirmedLinks']>[number];
type ContextCheck = {
  kind: 'context';
  findingId: string;
  index: number;
  message: string;
  context: string;
};
export type AarCheck = ContextCheck | ReturnType<typeof aarActionChecks>[number];

// Look only within the cited sentence(s). A complete second sentence should
// not trigger a warning because the first sentence describes a different gap.
const qualification =
  /\b(?:hold|wait|stop|pause|defer|delay|avoid|only|no|never|not|cannot|pending|unless|until|subject to|if|before|provided that|without|would|could|propos(?:e|es|ed)|request(?:s|ed)?|unconfirmed|unknown)\b|n['’]t\b/i;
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

// A response may have several dispositions. Only the one referenced by
// closure describes what remained open. Do not pair by update number alone.
export function responseLimits(output: ReviewedAarOutput, snapshot: RecordReportView) {
  const records = new Map(snapshot.report.records.map((r) => [r.id, r]));
  const limits = new Map<string, { id: string; text: string }>();
  const evidence = output.objectives.flatMap((o) =>
    [...o.strengths, ...o.areasForImprovement].flatMap((f) => f.evidence),
  );
  const cited = new Set(evidence.map((e) => e.recordId));
  for (const closure of records.values()) {
    if (closure.kind !== 'closure') continue;
    const disposition = records.get(
      closure.fields.find((f) => f.label === 'dispositionId')?.value ?? '',
    );
    if (disposition?.kind !== 'disposition' || disposition.position !== closure.position) continue;
    const response = records.get(
      disposition.fields.find((f) => f.label === 'responseId')?.value ?? '',
    );
    if (
      response?.kind !== 'response' ||
      response.position !== closure.position ||
      !cited.has(response.id)
    )
      continue;
    const text = disposition.fields.find((f) => f.label === 'unresolvedGaps')?.value;
    if (
      !text?.trim() ||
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
  const issues: AarCheck[] = [];
  for (const objective of output.objectives) {
    for (const finding of [...objective.strengths, ...objective.areasForImprovement]) {
      finding.evidence.forEach(({ recordId, field, quote }, index) => {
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
