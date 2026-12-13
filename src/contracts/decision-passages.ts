import type { Intake } from './intake.js';
import { aimMentions, escalationRoles, wantsTopic } from './intake-guidance.js';
import type { Evidence } from './profile.js';

type Kind = 'fallback' | 'verification' | 'reconciliation' | 'escalation' | 'reconnection';
export type Passage = { kind: Kind; question: string; evidence: Evidence };
const normal = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();
const questions: Record<Kind, string> = {
  fallback: 'Who uses the latest paper copy and records changes?',
  verification: 'If unsure, what must wait, how do staff verify it and who must be told?',
  reconciliation: 'Who checks the restored records against changes made on paper?',
  escalation: 'Who takes the call if the first contact cannot be reached?',
  reconnection: 'Who must be consulted before reconnecting?',
};

// These are narrow cues for comparing a written decision with the draft, not
// a list of policies every organisation is expected to have.
const cues: Record<Kind, RegExp[]> = {
  fallback: [
    /\b(latest|current|up[- ]to[- ]date)\b/,
    /\b(printed|paper)\b/,
    /\b(lists?|registers?|rosters?)\b/,
    /\b(record|log|note|write)\w*\b/,
  ],
  verification: [
    /\b(unsure|uncertain|unclear|in doubt|cannot confirm)\b/,
    /\b(remain|stay|keep|hold|wait|pause|supervis|delay)\w*/,
    /\b(confirm|verif|check|call)\w*/,
    /\b(contact|number|phone|address|e-?mail|telephone|callback)\b/,
    /\b(on record|on file|registered|trusted|known)\b/,
    /\b(inform|notif|alert|tell|escalat)\w*/,
  ],
  reconciliation: [
    /\b(restor|recover)\w*/,
    /\b(check|verif|compar|reconcil)\w*/,
    /\b(updat|reconcil|appl|enter)\w*/,
    /\bpaper\b/,
    /\b(changes?|updates?|entries)\b/,
  ],
  escalation: [
    /\b(cannot be reached|unreachable|unavailable|does not answer)\b/,
    /\b(report|call|escalat|notify|contact)\w*/,
  ],
  reconnection: [/\bbefore\b/, /\breconnect\w*/, /\b(check|consult|approv|permission)\w*/],
};

function roles(kind: Kind, clause: string) {
  switch (kind) {
    case 'fallback':
    case 'reconciliation':
      return clause
        .match(/^(?:the )?(.{1,80}?) (?:are to|is to|must|will|shall|should) /)?.[1]
        ?.split(' and ')
        .map((part) => part.replace(/ staff$/, ''));
    case 'verification':
      return (
        clause.match(/(?:,? and )(?:the )?(.{1,60}?) is to be informed\b/)?.slice(1) ??
        clause.match(/\b(?:notify|inform|alert) (?:the )?([^.;]+)[.;]?$/)?.slice(1)
      );
    case 'escalation':
      return escalationRoles(clause);
    case 'reconnection':
      return clause
        .match(/\b(?:check with|consult) (?:the )?(.{1,60}?) before reconnect/)
        ?.slice(1);
  }
}

export function proposedDetail(
  id: string,
  subjectId: string,
  { evidence }: Passage,
): Intake['claims'][number] {
  return {
    id,
    subjectId,
    predicate: 'description',
    status: 'proposal',
    review: 'pending',
    value: evidence.excerpt.trim().replace(/\s+/g, ' '),
    objectId: null,
    evidence: [evidence],
    explanation: 'The plan describes this procedure. Its use in practice has not been verified.',
  };
}

// Preserve an immediately preceding condition or release restriction when
// the first line of the procedure would otherwise lose its meaning.
function withContext(kind: Kind, before: string, excerpt: string) {
  const context =
    kind === 'fallback'
      ? before.match(/\bIf [^.;:]{1,100}:\s*(?:[a-z0-9][.)]\s*)?$/i)?.[0]
      : kind === 'verification'
        ? before.match(/[^.;]{1,100}\bonly\b[^.;]{1,150}\.\s*$/i)?.[0]
        : undefined;
  if (!context || context.length + excerpt.length > 600) return excerpt;
  return context.trimStart() + excerpt;
}

export function decisionPassages(draft: Intake): Passage[] {
  if (draft.confirmedProfile) return [];
  const aim = draft.exerciseAim ?? '';
  const continuity = !aim || wantsTopic(aim, 'continuity');
  const restoration = aimMentions(
    aim,
    /\b(restoration(?! (?:time|timing|deadline|tests?|evidence))|safe to (?:restart|reopen|resume)|return to normal (?:use|operations))\b/,
  );
  const enabled: Record<Kind, boolean> = {
    fallback: continuity,
    verification:
      continuity ||
      aimMentions(
        aim,
        /\b(pick ?up|authori[sz]ed collection|collection authority|verify (?:identity|permission))\b/,
      ),
    // A backup-test result alone needs neither paper records nor device checks.
    reconciliation:
      continuity || restoration || aimMentions(aim, /\breconcil\w* .{0,40}(paper|manual)\b/),
    escalation: wantsTopic(aim, 'escalation'),
    reconnection: restoration || aimMentions(aim, /\breconnect\w*/),
  };
  const requested = (Object.keys(enabled) as Kind[]).filter((kind) => enabled[kind]);
  if (!requested.length) return [];
  const names = new Map(draft.entities.map((item) => [item.id, item.name]));
  const named = draft.entities
    .filter(
      (item) => item.review !== 'rejected' && (item.kind === 'system' || item.kind === 'service'),
    )
    .map((item) => normal(item.name))
    .filter((name) => name && normal(aim).includes(name));
  const found = new Map<Kind, Passage>();
  for (const source of draft.sources) {
    if (source.kind !== 'irp' || source.format === 'guided') continue;
    const claims = draft.claims.filter((c) => c.evidence.some((e) => e.sourceId === source.id));
    if (!claims.some((c) => c.review !== 'rejected')) continue;
    for (const unit of source.units) {
      const inScope = !named.length || named.some((name) => normal(unit.text).includes(name));
      if (!inScope && !enabled.escalation) continue;
      const here = (e: Evidence) => e.sourceId === source.id && e.locator === unit.locator;
      const local = claims.filter((c) => c.evidence.some(here));
      const active = local.filter((c) => c.review !== 'rejected' && typeof c.value === 'string');
      const value = (c: Intake['claims'][number]) =>
        normal([names.get(c.subjectId), c.value, c.explanation].join(' '));
      const values = active.map(value);
      // Older drafts have no aim. Only revisit an already identified workaround.
      if (!aim && !values.some((s) => /\b(paper|printed)\b/.test(s))) continue;
      for (const match of unit.text.matchAll(/[^.;!?]+[.;!?]?/g)) {
        // A numbered heading can share the sentence chunk with the first rule.
        const sentence = match[0].trim().replace(/^\d+ [^\n]+\n\s*(?=If )/, '');
        if (sentence.length < 20 || sentence.length > 600) continue;
        const clause = normal(sentence);
        for (const kind of requested) {
          if (found.has(kind) || (!inScope && kind !== 'escalation')) continue;
          const matches = (text: string) => cues[kind].every((cue) => cue.test(text));
          if (!matches(clause)) continue;
          const actors = roles(kind, clause);
          if (!actors) continue;
          const start = match.index + match[0].indexOf(sentence);
          const excerpt = withContext(kind, unit.text.slice(0, start), sentence);
          const covered = (v: string) => matches(v) && actors.every((role) => v.includes(role));
          if (values.some(covered)) continue;
          // Several short statements can capture one decision. Combine only
          // the same subject and clause, never unrelated text on the page.
          const parts = active.filter((c) =>
            c.evidence.some((e) => here(e) && normal(e.excerpt).includes(clause)),
          );
          if (
            parts.length > 1 &&
            parts.every((part) => part.subjectId === parts[0]!.subjectId) &&
            covered(parts.map(value).join(' '))
          )
            continue;
          // Rejecting an incomplete extraction is not a decision to skip the
          // original passage. Only the exact, deliberately set-aside proposal is.
          const dismissed = local.some(
            (c) =>
              c.review === 'rejected' &&
              c.status === 'proposal' &&
              typeof c.value === 'string' &&
              normal(c.value) === normal(excerpt) &&
              c.evidence.some((e) => here(e) && e.excerpt === excerpt),
          );
          if (!dismissed)
            found.set(kind, {
              kind,
              question: questions[kind],
              evidence: { sourceId: source.id, locator: unit.locator, excerpt },
            });
        }
      }
    }
  }
  return [...found.values()];
}
