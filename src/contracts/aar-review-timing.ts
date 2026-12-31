import type { ReviewedAarOutput } from './aar.js';
import type { ReportRecord } from './record-report.js';

type Decision = {
  update: string;
  release?: ReportRecord;
  disposition: ReportRecord;
  response?: ReportRecord;
};

const review =
  /\b(?:review|revisit|reassess|reconsider|check|check-in|recheck|test|meeting|meet|report back|reconvene)\b/;
const time =
  /\b(?:(\d{1,3})[ -]?(minutes?|mins?|hours?|hrs?)|([01]?\d|2[0-3]):([0-5]\d)(?: ?([ap]m))?)\b|(?<![\w+])\+(\d{1,4})\b(?!%|[ :/-]\d)/g;
const occurred =
  /\b(?:review|check|check-in|test|meeting)(?: (?:of|for|at|on|with|by|in) [\w :'-]{1,55})?(?: (?:at|by|for) \+\d{1,4})? (?:happened|took place|occurred|went ahead|(?:was|has been|had been) (?:already )?(?:held|done|completed|performed|carried out|conducted))\b/;
const completed =
  /\b(?:team|staff|we|they) (?:(?:has|have|had) )?(?:held|completed|conducted) (?:the |a )?(?:proposed |planned |scheduled )?(?:\+\d{1,4} (?:review|check|test|meeting)|(?:review|check|test|meeting) (?:at|by) \+\d{1,4})\b/;
const assumesResult =
  /\b(?:what|when|who|which|how) (?:did|was|were|had|has) [^.!?;]{0,70}\b(?:decided|agreed|approved|found|find|show|confirm|decide|conclude|agree|happen|take place)\b|\b(?:review|check|test|meeting)(?:(?: of [\w :'-]{1,55})? at \+\d{1,4})? (?:already )?(?:confirmed|established|revealed|found|showed|decided|concluded)\b|\b(?:what|which) (?:review|check|test) (?:time|timing|date) was (?:agreed|confirmed|set)\b/;
const conditional =
  /(?:^|,) *if\b|\b(?:would|could|should|might) [^,;]{0,45}\b(?:do|change|happen|decide|say|follow) if\b|\b(?:unless|never assume|do not assume|no evidence|not known|unknown|unclear|unconfirmed)\b/;
const asksWhether = /^\s*(?:did|has|was|had)\b|\b(?:whether|if|evidence that)\b/;
const setsNewTime =
  /\b(?:propose|suggest|schedule|arrange|consider|agree on|set up|would a|could a|should we)\b/;
const distinguishes =
  /\b(?:compare|distinguish|separate from|different from|instead of|same review|both decisions)\b/;

function sentences(text: string) {
  return text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\bhalf[ -](?:an )?hour\b/g, '30 minutes')
    .replace(/\bquarter[ -](?:of an )?hour\b/g, '15 minutes')
    .replace(/\b(?:an|one) hour\b/g, '60 minutes')
    .split(/[.!?;]/)
    .flatMap((s) =>
      s.includes('+')
        ? s.split(/\b(?:and|then|but) (?=(?:prepare|propose|schedule|arrange|plan|set)\b)/)
        : [s],
    )
    .filter((s) => review.test(s));
}

// +N is a point on the exercise clock, not an N-minute wait from this update.
// An ordinary wall clock time does not tell us how many minutes have elapsed.
type ReviewTime = { key: string; delay?: number; elapsed?: number };
function reviewTimes(sentence: string) {
  return [...sentence.matchAll(time)].flatMap<ReviewTime>((m) => {
    const left = sentence.slice(0, m.index).slice(-72);
    const right = sentence.slice(m.index + m[0].length, m.index + m[0].length + 40);
    const startsIn = /\bin (?:another )?$/.test(left) || /^ from now\b/.test(right);
    const scheduled = /\b(?:in|at|by|for|after|within|every|until) (?:another )?$/.test(left);
    const named = /^[, -]*(?:review|check|test|meeting|reassessment)\b/.test(right);
    if (m[6]) {
      // A separate deadline can follow in the same sentence, e.g. a public update.
      const clause = left.split(/,|\b(?:and|but|then|or|if|whether|before|after)\b/).at(-1)!;
      const tied = /\b(?:at|by|for) $/.test(clause) && review.test(clause);
      if (!tied && !(named && (!right.startsWith(',') || left.trim() === 'at'))) return [];
      const elapsed = Number(m[6]);
      return [{ key: '+' + elapsed, elapsed }];
    }
    if (!named && !(scheduled && review.test(left)) && !(startsIn && review.test(right))) return [];
    if (m[1] && m[2]) {
      const minutes = Number(m[1]) * (m[2].startsWith('h') ? 60 : 1);
      return [{ key: minutes + 'm', delay: startsIn ? minutes : undefined }];
    }
    const hour = m[5] ? (Number(m[3]) % 12) + (m[5] === 'pm' ? 12 : 0) : Number(m[3]);
    return [{ key: hour + ':' + m[4], delay: undefined }];
  });
}

function offset(release?: ReportRecord) {
  const clock = release?.fields.find((f) => f.label === 'fictionalExerciseClock')?.value;
  const minutes = /^\+(\d+) elapsed minutes \//.exec(clock ?? '');
  return minutes ? Number(minutes[1]) : NaN;
}

export function reviewTimingIssues(output: ReviewedAarOutput, decisions: Decision[]) {
  const issues = new Map<string, string>();
  const rows = decisions.map(({ update, release, response, disposition }) => {
    const sources = [
      ...disposition.fields.filter(
        (f) => f.label === 'unresolvedGaps' || f.label === 'observations',
      ),
      ...(response?.fields.filter((f) =>
        ['actions', 'rationale', 'informationRequests'].includes(f.label),
      ) ?? []),
    ];
    const times = sources.flatMap((f) => sentences(f.value).flatMap(reviewTimes));
    return {
      update,
      disposition: disposition.id,
      response: response?.id,
      release: release?.id,
      offset: offset(release),
      times,
    };
  });
  const last = rows.every(
    (row, i) => Number.isFinite(row.offset) && (!i || row.offset >= rows[i - 1]!.offset),
  )
    ? (rows.at(-1)?.offset ?? NaN)
    : NaN;
  const findings = output.objectives.flatMap((o) => o.areasForImprovement);
  for (const action of output.improvementActions) {
    const evidence = findings
      .filter((f) => action.findingIds.includes(f.id))
      .flatMap((f) => f.evidence);
    // The dated open point identifies the decision. A related team field
    // can explain it without supplying another decision's review time.
    const gaps = rows.filter((r) =>
      evidence.some((e) => e.recordId === r.disposition && e.field === 'unresolvedGaps'),
    );
    const linked = gaps.length
      ? gaps
      : rows.filter((r) =>
          evidence.some(
            (e) =>
              e.recordId === r.disposition || e.recordId === r.release || e.recordId === r.response,
          ),
        );
    for (const sentence of sentences(action.proposal)) {
      const mentions = reviewTimes(sentence);
      const past =
        occurred.test(sentence) || completed.test(sentence) || assumesResult.test(sentence);
      if (linked.length && !distinguishes.test(sentence) && (past || !setsNewTime.test(sentence))) {
        const elsewhere = mentions.filter(
          (m) => !linked.some((row) => row.times.some((t) => t.key === m.key)),
        );
        const source = rows.find((row) =>
          row.times.some((t) => elsewhere.some((m) => m.key === t.key)),
        );
        if (source) {
          issues.set(
            action.id,
            'This review time appears in ' +
              source.update +
              ', not in the cited decision. Ask when to review this decision or keep the two reviews separate.',
          );
          break;
        }
      }
      if (!past || conditional.test(sentence)) continue;
      const matching = linked.flatMap((row) =>
        row.times
          .filter((t) =>
            mentions.length
              ? mentions.some((m) => m.key === t.key)
              : t.delay !== undefined &&
                /\b(?:next|scheduled|proposed|planned|later)\b/.test(sentence),
          )
          .map((t) => t.elapsed ?? row.offset + (t.delay ?? NaN)),
      );
      if (matching.length && matching.every((due) => due > last)) {
        issues.set(
          action.id,
          'The proposed check falls after the last update. Ask what the team would check, not what happened.',
        );
        break;
      }
      if (!asksWhether.test(sentence)) {
        issues.set(
          action.id,
          'This action reads as if a check already took place. Ask what the team would check or what evidence is available.',
        );
        break;
      }
    }
  }
  return issues;
}
