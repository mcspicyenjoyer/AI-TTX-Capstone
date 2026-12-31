import type { GuidedAnswers, Intake } from './intake.js';
import { distinctRoleNames, nameKey as normal, type Entity, type ExerciseNote } from './profile.js';

type Key = keyof GuidedAnswers;
type Item = { name: string; kind: 'service' | 'system' | 'role'; id?: string };
type Field = { key: Key; question: string; choices: string[] };
export type GuidedLine = {
  text: string;
  items: Item[];
  predicate?: 'depends-on' | 'supported-by';
  description?: string;
  question?: number;
};
const clean = (name: string) => name.trim().replace(/\s+/g, ' ');

type Topic = ExerciseNote['topic'];

// Adding the notes to a non-empty JSON object uses a comma instead of the two braces.
export function notesExceedBudget(notes: ExerciseNote[], bytes: number) {
  return (
    notes.length > 0 &&
    new TextEncoder().encode(JSON.stringify({ exerciseNotes: notes })).length - 1 > bytes
  );
}

export const aimLabels: Record<Topic, string> = {
  priority: 'Recovery priority',
  timing: 'Recovery time',
  loss: 'Tolerable data loss',
  exclusions: 'Scope exclusions',
  escalation: 'Escalation',
  authority: 'Decision authority',
  continuity: 'Minimum service',
  restoration: 'Restoration checks',
};

// Explicit decision cues, not a general questionnaire. A match is an invitation
// to clarify, never evidence of a company policy or of a recovery capability.
const cues: Record<Topic, RegExp> = {
  priority:
    /\b(recovery priorit(?:y|ies)|prioriti[sz]\w* (?:service |system )?recovery|recovery order|(?:recover|restore|resume|restart|reopen)\w* first|(?:restore|restart) order)\b/,
  timing:
    /\b(rto|(?:recovery|restoration|restore) (?:time|timing|deadlines?)|downtime|how (?:soon|quickly|fast) .{0,50}(?:restore|recover|return|resume|restart|reopen)\w*|(?:restore|recover|resume|restart|reopen)\w* within|recovery priorit(?:y|ies) (?:and )?(?:timing|deadlines?))\b/,
  loss: /\b(rpo|recovery point|(?:tolerable|acceptable|maximum|tolerate) data loss|how much (?:work|data) .{0,30}los[et])\b/,
  exclusions:
    /\b(out of scope|scope exclusions?|(?:what|which) .{0,40}exclud(?:e|ed)|scope limits?)\b/,
  escalation: /\b(escalat\w*|call tree|who(?:m)? (?:to |should we )?(?:notify|inform|contact))\b/,
  authority:
    /\b(authority|authori[sz]ation|approvals?|who (?:can |may |will |should )?(?:approve|authori[sz]e|decide|sign off|reopen|isolate)\w*)\b/,
  continuity:
    /\b(business continuity|minimum (?:service|operations)|must continue|keep .{0,40}(?:running|working)|manual workaround|paper fallback)\b/,
  restoration:
    /\b(reconnect\w*|restoration(?! (?:time|timing|deadline))|restore checks?|restore tests?|restore evidence|recovery evidence|recovery checks?|verify .{0,30}(?:backup|restore)|safe to (?:restart|reopen|resume)|(?:reopen|restart|resume)\w* .{0,42}what (?:they |we )?(?:need to |must |should )?check)\b/,
};

export function aimMentions(aim: string, cue: RegExp): boolean {
  return normal(aim)
    .replaceAll('-', ' ')
    .replace(/(recovery priorit(?:y|ies)), /g, '$1 ')
    .split(/[,;.!?]|\bbut\b/)
    .map((part) =>
      part
        .split(
          /\b(?:not|without|exclude(?= )|excluding|ignore|skip|instead of|rather than|no)\b/,
        )[0]!
        .trim(),
    )
    .some((part) => cue.test(part));
}

export function wantsTopic(aim: string, topic: Topic): boolean {
  return aimMentions(aim, cues[topic]);
}

export function escalationRoles(text: string) {
  return normal(text)
    .match(
      /^if (?:the )?(.{1,60}?) cannot be reached, (?:.{1,50} (?:are to|must|should) )?(?:report|escalate) (?:directly )?to (?:the )?([^.;]+)[.;]?$/,
    )
    ?.slice(1);
}

// A citation alone, or an unconfirmed suggestion, cannot answer for the SME.
function hasEscalationChain(draft: Intake) {
  return draft.claims.some((c) => {
    if (c.review !== 'accepted' || c.status !== 'fact' || typeof c.value !== 'string') return false;
    const value = normal(c.value);
    return (
      escalationRoles(value) &&
      c.evidence.some(
        (e) =>
          normal(e.excerpt) === value &&
          draft.sources.some(
            (s) => s.id === e.sourceId && s.kind === 'irp' && s.format !== 'guided',
          ),
      )
    );
  });
}

export function aimQuestions(draft: Intake): { topic: Topic; question: string }[] {
  if (
    !draft.exerciseAim ||
    draft.confirmedProfile ||
    [...draft.entities, ...draft.claims].some((item) => item.review === 'pending')
  )
    return [];
  const claims = draft.claims.filter((c) => c.review === 'accepted');
  if (!claims.length) return [];
  const aim = normal(draft.exerciseAim).replaceAll('-', ' ');
  const wants = (topic: Topic) => wantsTopic(aim, topic);
  const entities = draft.entities.filter((e) => e.review === 'accepted');
  const services = entities.filter((e) => e.kind === 'service');
  const named = services.filter((s) => aim.includes(normal(s.name)));
  const focused = named.length ? named : services;
  const reviewed = claims.filter(
    (c) => c.status === 'fact' || c.status === 'unknown' || c.status === 'conflict',
  );
  const questions: { topic: Topic; question: string }[] = [];
  for (const [topic, predicate, question] of [
    ['priority', 'recovery-priority', 'Which work needs to resume first?'],
    ['timing', 'rto-hours', 'What recovery target or business deadline matters?'],
    ['loss', 'rpo-hours', 'How much recent work could be lost without stopping the service?'],
  ] as const) {
    if (!wants(topic)) continue;
    const missing = focused.filter(
      (s) => !reviewed.some((c) => c.subjectId === s.id && c.predicate === predicate),
    );
    if (focused.length && !missing.length) continue;
    const label = services.length > 1 && missing.length === 1 ? missing[0]!.name + ': ' : '';
    questions.push({ topic, question: label + question });
  }
  if (wants('exclusions'))
    questions.push({
      topic: 'exclusions',
      question: 'Which services or decisions should stay outside this exercise?',
    });
  if (wants('escalation') && !hasEscalationChain(draft))
    questions.push({
      topic: 'escalation',
      question: 'Which role should be contacted, and who covers an absence?',
    });
  if (
    wants('authority') &&
    !reviewed.some(
      (c) =>
        c.predicate === 'authority' &&
        entities.some((e) => e.id === c.subjectId && e.kind === 'role'),
    )
  )
    questions.push({
      topic: 'authority',
      question: 'Which role can approve this decision, and where does its authority end?',
    });
  if (wants('continuity'))
    questions.push({
      topic: 'continuity',
      question: 'What must continue while the service is unavailable?',
    });
  if (wants('restoration'))
    questions.push({
      topic: 'restoration',
      question: 'What would the team need to verify before resuming work?',
    });
  return questions;
}

export function supplierStartLine(service: Pick<Entity, 'id' | 'name'>, start: string): GuidedLine {
  const description = 'The fictional exercise starts at ' + start + '.';
  return {
    text: service.name + ': ' + description,
    description,
    items: [{ id: service.id, name: service.name, kind: 'service' }],
  };
}

// The form preview and the server use the same rules. Only a human can assert a
// new relationship. A known role or a system label alone never establishes one.
export function sharedFilesGuide(draft: Intake, answers: GuidedAnswers) {
  const fields: Field[] = [];
  const lines: GuidedLine[] = [];
  const result = (problem = '', service?: Item, system?: Item) => ({
    fields,
    lines,
    problem,
    service,
    system,
  });
  if ([...draft.entities, ...draft.claims].some((item) => item.review === 'pending'))
    return result('Review the pending items and statements first.');
  const known = draft.entities.filter((item) => item.review === 'accepted');
  const claims = draft.claims.filter((item) => item.review === 'accepted');
  let issue = '';
  function ask(key: Key, question: string, kind: Item['kind']): Item | undefined {
    const options = known.filter((item) => item.kind === kind);
    const choices =
      key === 'business' || key === 'decision' ? [] : options.map((item) => item.name);
    fields.push({ key, question, choices });
    const name = clean(answers[key] ?? '');
    if (!name) return;
    const matches = options.filter((item) => normal(item.name) === normal(name));
    if (matches.length > 1)
      issue = 'More than one reviewed item has that name. Check the items first.';
    return matches.length ? { kind, name: matches[0]!.name, id: matches[0]!.id } : { kind, name };
  }
  function links(subject: Item, predicate: GuidedLine['predicate'], kind: Item['kind']): Item[] {
    const related = claims.filter((c) => c.subjectId === subject.id && c.predicate === predicate);
    if (related.some((c) => c.status === 'conflict' || c.status === 'unknown'))
      issue = 'Review the unresolved relationship in Statements before adding a different account.';
    return known
      .filter(
        (item) =>
          item.kind === kind && related.some((c) => c.status === 'fact' && c.objectId === item.id),
      )
      .map(({ name, id }) => ({ kind, name, id }));
  }
  const services = known.filter((item) => item.kind === 'service');
  const service: Item | undefined =
    services.length === 1
      ? { kind: 'service', id: services[0]!.id, name: services[0]!.name }
      : ask('service', 'Which business service would be disrupted?', 'service');
  if (!service || issue) return result(issue);
  const systems = links(service, 'depends-on', 'system');
  if (issue) return result(issue);
  const system =
    systems.length === 1
      ? systems[0]
      : ask('system', 'Which shared file system does ' + service.name + ' rely on?', 'system');
  if (!system || issue) return result(issue);
  if (!systems.some((item) => item.id === system.id))
    lines.push({
      text: service.name + ' relies on ' + system.name + '.',
      items: [service, system],
      predicate: 'depends-on',
    });
  const support = links(system, 'supported-by', 'role');
  if (issue) return result(issue);
  const roles = distinctRoleNames(known);
  if (!support.length) {
    const role = ask(
      'support',
      'Which internal role directly supports ' + system.name + '?',
      'role',
    );
    if (!role || issue) return result(issue);
    roles.add(normal(role.name));
    lines.push({
      text: role.name + ' directly supports ' + system.name + '.',
      items: [system, role],
      predicate: 'supported-by',
    });
  }
  for (const [key, question] of [
    ['business', 'Which role represents the affected staff?'],
    ['decision', 'Which other role joins the discussion about whether to resume work?'],
  ] as const) {
    if (roles.size >= 3) break;
    if (key === 'business' && roles.size === 2) continue;
    const role = ask(key, question, 'role');
    if (!role) break;
    if (roles.has(normal(role.name)))
      return result('Use distinct functions, not separate names for the same role.');
    roles.add(normal(role.name));
    lines.push({
      text:
        role.name +
        (key === 'business'
          ? ' represents the affected staff.'
          : ' joins the discussion about resuming work.'),
      items: [role],
    });
  }
  return result(issue, service, system);
}
