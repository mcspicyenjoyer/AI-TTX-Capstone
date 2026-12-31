import { useRef, useState } from 'react';
import { Check, FileSearch, Pencil, RotateCcw, Save, Undo2, X } from 'lucide-react';
import { claimWording } from '../contracts/claim-wording.js';
import type { Intake } from '../contracts/intake.js';
import { decideSuggestions, reviewQueue, type Suggestion } from '../contracts/intake-review.js';
import type { Evidence } from '../contracts/profile.js';
import { leaveUnconfirmed, type ClaimCheck } from '../contracts/reconciliation.js';
import { documentTypeLabel, optionLabel, sourceLocation, sourceTitle } from './exercise-format.js';

type Props = {
  draft: Intake;
  saved: Intake;
  checks: ClaimCheck[];
  locked: boolean;
  dirty: boolean;
  update: (change: (draft: Intake) => void) => boolean;
  edit: (row: Suggestion) => void;
  focus: (references: Evidence[]) => void;
  missing: (statement: Intake['claims'][number]) => string | undefined;
};

const groupNames = {
  service: 'services',
  system: 'systems',
  role: 'roles',
  dependencies: 'dependencies',
};

function reviewId(row: Suggestion) {
  return 'review-' + ('name' in row ? 'name-' : 'statement-') + row.id;
}

export function SourceMixWarning({
  sources,
  evidence,
}: {
  sources: Intake['sources'];
  evidence: Evidence[];
}) {
  const linked = sources.filter((s) => evidence.some((ref) => ref.sourceId === s.id));
  if (!linked.some((s) => s.format === 'guided') || !linked.some((s) => s.format !== 'guided'))
    return null;
  return (
    <p className="intake-warning" role="status">
      Check the explanation. Keep what the team reported separate from what the document says.
    </p>
  );
}

const titles = {
  service: 'Business services',
  system: 'Systems and equipment',
  role: 'People and roles',
  'third-party': 'Outside organisations',
  zone: 'Network areas',
  data: 'Data',
  dependencies: 'Service dependencies',
};

const keepLabels = {
  fact: 'Keep',
  proposal: 'Keep as proposal',
  unknown: 'Keep as unknown',
  assumption: 'Keep as assumption',
  conflict: 'Keep as conflict',
};

const questions = 'Assumptions and open questions';

// Shorten only a direct restatement of this exact link. Never discard a condition,
// infer that managing a service means supporting it, or rewrite the saved text.
function repeatsDependency(explanation: string, service: string, system: string) {
  const normal = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');
  const line = normal(explanation).replace(/\.$/, '');
  const start = normal(service) + ' ';
  const end = ' ' + normal(system);
  return (
    line.startsWith(start) &&
    line.endsWith(end) &&
    /^(?:depends? on|rel(?:y|ies) on|runs? on|resides? on|(?:is|are) hosted on)(?: the)?$/.test(
      line.slice(start.length, -end.length),
    )
  );
}

function topic(row: Suggestion) {
  if ('name' in row) return row.kind === 'unclassified' ? 'Other items' : titles[row.kind];
  if (row.status !== 'fact') return questions;
  switch (row.predicate) {
    case 'authority':
    case 'authorises-payments-for':
      return 'Who can approve or act';
    case 'rto-hours':
    case 'rpo-hours':
    case 'recovery-priority':
    case 'backup-frequency':
    case 'backup-retention-days':
    case 'backup-isolation':
    case 'restore-tested':
    case 'backup-to':
      return 'Recovery and backups';
    case 'depends-on':
      return titles.dependencies;
    case 'supported-by':
    case 'monitored-by':
    case 'owned-by':
      return 'Support and responsibilities';
    default:
      return 'Other statements';
  }
}

function Quotes({
  draft,
  row,
  focus,
  show,
}: Pick<Props, 'draft' | 'focus'> & { row: Suggestion; show: boolean }) {
  const [first] = row.evidence;
  if (!first) return <small className="muted">No source quote</small>;
  const links = row.evidence.map((ref, index) => {
    const source = draft.sources.find((s) => s.id === ref.sourceId)!;
    const label = draft.sources.some((s) => s.id !== source.id && s.kind === source.kind)
      ? sourceTitle(source.title)
      : source.kind === 'irp'
        ? 'Response plan'
        : documentTypeLabel(source.kind);
    const location = sourceLocation(ref.locator);
    return (
      <div key={index}>
        {show && <blockquote>{ref.excerpt}</blockquote>}
        <button
          type="button"
          className="check-citation"
          aria-haspopup="dialog"
          title={sourceTitle(source.title) + ', ' + location}
          onClick={() => focus([ref])}
        >
          <FileSearch size={15} /> {label}, {location}
        </button>
      </div>
    );
  });
  if (show || links.length === 1) return <div className="profile-quotes">{links}</div>;
  return (
    <details className="profile-quotes">
      <summary>{links.length} source quotes</summary>
      {links}
    </details>
  );
}

export function ProfileReview({
  draft,
  saved,
  checks,
  locked,
  dirty,
  update,
  edit,
  focus,
  missing,
}: Props) {
  const [last, setLast] = useState<Suggestion[]>([]);
  const start = useRef<HTMLDivElement>(null);
  const all = [...draft.entities, ...draft.claims];
  const kept = all.filter((row) => row.review === 'accepted');
  const excluded = all.filter((row) => row.review === 'rejected');
  const done = kept.length + excluded.length;
  const reviewing = done < all.length;
  const { groups, separate, reviewingItems, disagreements } = reviewQueue(draft, saved, checks);
  const decisions = groups.length + separate.length;
  const items = new Map(draft.entities.map((item) => [item.id, item]));
  const name = (id: string) => items.get(id)?.name || 'Unnamed item';

  function resumeAt(row?: Suggestion) {
    requestAnimationFrame(() => {
      const entry = row && document.getElementById(reviewId(row));
      const header = start.current;
      (entry || header)?.focus({ preventScroll: true });
      if (entry) entry.scrollIntoView({ block: 'nearest' });
      else if (header?.parentElement && header.parentElement.getBoundingClientRect().top < 0)
        header.parentElement.scrollIntoView({ block: 'start' });
    });
  }

  function decide(rows: Suggestion[], decision: Suggestion['review']) {
    if (locked || !update((next) => decideSuggestions(next, rows, decision))) return;
    setLast(decision === 'pending' ? [] : rows);
    const ordered = [...groups.flatMap((group) => group.rows), ...separate];
    const index = ordered.indexOf(rows[0]!);
    if (decision === 'pending') resumeAt(rows[0]);
    else if (index > 0) resumeAt(ordered[index + rows.length] ?? ordered[index - 1]);
    else resumeAt();
  }

  function problem(row: Suggestion) {
    if ('name' in row) {
      if (!row.name.trim()) return 'Enter a name.';
      if (row.kind === 'unclassified') return 'Choose the type of item.';
      return;
    }
    const absent = [row.subjectId, row.objectId].find(
      (id) => id && items.get(id)?.review !== 'accepted',
    );
    if (absent) return name(absent) + ' was left out. Change the statement or leave it out too.';
    return missing(row);
  }

  // Headings join adjacent facts visually. Order, keyboard focus and the queue of
  // individual decisions stay the same, including any warnings at the front.
  const sections: { about: string | null; rows: Suggestion[] }[] = [];
  for (const row of separate) {
    const about =
      'name' in row ||
      row.status !== 'fact' ||
      problem(row) ||
      checks.some((check) => check.claimId === row.id) ||
      disagreements.some((conflict) => conflict.ids.includes(row.id))
        ? null
        : (row.objectId ?? row.subjectId);
    const previous = sections.at(-1);
    if (previous && previous.about === about) previous.rows.push(row);
    else sections.push({ about, rows: [row] });
  }

  function entry(row: Suggestion, grouped = false) {
    const item = 'name' in row;
    const pending = row.review === 'pending';
    const check = !item && pending && checks.find((c) => c.claimId === row.id);
    const conflict = !item && pending && disagreements.find((c) => c.ids.includes(row.id));
    const incomplete = pending && problem(row);
    const warning = incomplete || (check && check.reason) || (conflict && conflict.message);
    const showQuote = !!warning || (!item && grouped);
    const repeated =
      !item &&
      showQuote &&
      row.evidence.some((ref) => ref.excerpt.trim() === row.explanation.trim());
    const subject = item ? name(row.id) : name(row.subjectId);
    const object = !item && row.objectId ? name(row.objectId) : null;
    const full = item
      ? name(row.id)
      : claimWording(repeated ? { ...row, explanation: '' } : row, subject, object);
    const compact =
      !item &&
      !showQuote &&
      row.status === 'fact' &&
      row.predicate === 'depends-on' &&
      object &&
      repeatsDependency(row.explanation, subject, object);
    const label = compact ? row.explanation.trim() : full;
    const key = reviewId(row);
    return (
      <li
        className={'profile-line' + (item && grouped ? ' profile-name' : '')}
        key={key}
        id={key}
        tabIndex={-1}
      >
        <div>
          <span className={compact ? 'profile-fact' : undefined}>{label}</span>
          {item && !grouped && <small className="muted"> / {optionLabel(row.kind)}</small>}
          {warning && <p className="intake-warning">{warning}</p>}
          {pending && !item && <SourceMixWarning sources={draft.sources} evidence={row.evidence} />}
          <div className={compact ? 'profile-fact-links' : undefined}>
            <Quotes draft={draft} row={row} focus={focus} show={showQuote} />
            {compact && (
              <details>
                <summary>Full suggestion</summary>
                <p>{full}</p>
              </details>
            )}
          </div>
          {check && !incomplete && (
            <button
              type="button"
              className="check-citation"
              disabled={locked}
              onClick={() => {
                if (
                  update((next) =>
                    leaveUnconfirmed(
                      next.claims.find((c) => c.id === row.id)!,
                      check.kind,
                    ),
                  )
                ) {
                  setLast([]);
                  resumeAt(row);
                }
              }}
            >
              {check.kind === 'restore' ? 'Mark as unknown' : 'Mark as a proposal'}
            </button>
          )}
        </div>
        {!draft.confirmedProfile && (
          <div className="profile-tools">
            {pending && !grouped && !warning && (
              <button
                type="button"
                className="secondary"
                disabled={locked}
                onClick={() => decide([row], 'accepted')}
              >
                <Check size={15} /> {item ? 'Keep' : keepLabels[row.status]}
              </button>
            )}
            <button
              type="button"
              className="icon-button"
              title={item ? 'Edit item' : 'Edit statement'}
              aria-label={'Edit ' + label}
              disabled={locked}
              onClick={() => edit(row)}
            >
              <Pencil size={16} />
            </button>
            {pending ? (
              <button
                type="button"
                className="icon-button"
                title="Leave out"
                aria-label={'Leave out ' + label}
                disabled={locked}
                onClick={() => decide([row], 'rejected')}
              >
                <X size={17} />
              </button>
            ) : (
              <button
                type="button"
                className="icon-button"
                title="Review again"
                aria-label={'Review again: ' + label}
                disabled={locked}
                onClick={() => decide([row], 'pending')}
              >
                <RotateCcw size={16} />
              </button>
            )}
          </div>
        )}
      </li>
    );
  }

  const summary = new Map<string, Suggestion[]>();
  if (kept.some((row) => topic(row) === questions)) summary.set(questions, []);
  for (const item of kept) {
    const title = topic(item);
    summary.set(title, [...(summary.get(title) ?? []), item]);
  }
  if (excluded.length) summary.set('Left out', excluded);
  return (
    <section className="profile-review" aria-label="Organisation review">
      <div ref={start} className="profile-progress" tabIndex={-1}>
        <div>
          <h3>
            {reviewing
              ? reviewingItems
                ? 'Check the names'
                : 'Check the statements'
              : 'Organisation summary'}
          </h3>
          <span role="status">
            {done} of {all.length} checked
          </span>
          {reviewing && (
            <span>
              {decisions} {reviewingItems ? 'name' : 'statement'}{' '}
              {decisions === 1 ? 'decision' : 'decisions'} left
            </span>
          )}
        </div>
        <div>
          {last.length > 0 && (
            <button
              type="button"
              className="check-citation"
              disabled={locked}
              onClick={() => decide(last, 'pending')}
            >
              <Undo2 size={15} /> Undo last decision
            </button>
          )}
          {reviewing && dirty && (
            <button
              type="button"
              className="check-citation"
              disabled={locked}
              onClick={() => document.getElementById('review-reason')?.focus()}
            >
              <Save size={15} /> Save progress
            </button>
          )}
        </div>
        {reviewing && <progress aria-label="Suggestions checked" max={all.length} value={done} />}
      </div>
      {reviewing && (
        <>
          {groups.map(({ kind, rows }) => (
            <section
              className="profile-group"
              key={kind + ':' + rows[0]!.id}
              aria-label={titles[kind]}
            >
              <h4>{titles[kind]}</h4>
              <ul>{rows.map((row) => entry(row, true))}</ul>
              <button
                type="button"
                className="primary"
                disabled={locked}
                onClick={() => decide(rows, 'accepted')}
              >
                <Check size={16} /> Keep these {rows.length} {groupNames[kind]}
              </button>
            </section>
          ))}
          {separate.length > 0 && (
            <section className="profile-separate" aria-label="Check separately">
              <h4>Check separately{groups.length > 0 && ' (' + separate.length + ')'}</h4>
              {sections.map(({ about, rows }) => (
                <div
                  key={reviewId(rows[0]!)}
                  className={about && rows.length > 1 ? 'profile-related' : undefined}
                >
                  {about && rows.length > 1 && <h5>{name(about)}</h5>}
                  <ul>{rows.map((row) => entry(row))}</ul>
                </div>
              ))}
            </section>
          )}
        </>
      )}
      {done > 0 && (
        <div className="profile-summary">
          {reviewing && <h4>Decisions so far</h4>}
          {[...summary].map(([title, rows]) => (
            <details
              key={title}
              open={
                !reviewing &&
                (title === questions ||
                  (title !== 'Left out' &&
                    (all.length <= 8 || (!('name' in rows[0]!) && rows.length <= 2))))
              }
            >
              <summary>
                {title} ({rows.length})
                {title !== 'Left out' && 'name' in rows[0]! && (
                  <span>{rows.map((row) => name(row.id)).join(', ')}</span>
                )}
              </summary>
              <ul>{rows.map((row) => entry(row))}</ul>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
