import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Clock, FileText, Inbox, RefreshCw, TriangleAlert } from 'lucide-react';
import type { Actor } from '../contracts/profile.js';
import type { ExerciseWorkspaceModel } from './use-exercise-workspace.js';
import { useOutcomes, type OutcomeModel } from './use-outcomes.js';
import {
  date,
  demoName,
  exerciseText,
  optionLabel,
  parseExerciseText,
  updateName,
} from './exercise-format.js';
import { Blocks } from './exercise-blocks.js';
import { ResponseForm } from './response-form.js';
import { SavedResponse } from './outcome-workspace.js';

type InboxItem = ExerciseWorkspaceModel['inbox'][number];
// `order` is the release order; `number` and `name` show a follow-up under its parent's number.
type Entry = {
  id: string;
  order: number;
  number: string;
  name: string;
  title: string;
  item: InboxItem | null;
};
type Position = { releaseId: string; position: number; injectPosition: number; followUp: boolean };

function BriefingPanel({
  briefing,
  roleName,
}: {
  roleName: string;
  briefing: NonNullable<ExerciseWorkspaceModel['briefing']>;
}) {
  const common = parseExerciseText(exerciseText(briefing.common)).blocks;
  const role = parseExerciseText(exerciseText(briefing.role.briefing)).blocks;
  const references = briefing.references.flatMap(
    (reference) => parseExerciseText(exerciseText(reference)).blocks,
  );
  return (
    <div className="briefing-view">
      <h2>Exercise briefing</h2>
      <section className="briefing-card" aria-label="Situation">
        <h3>Situation</h3>
        <Blocks blocks={common} />
      </section>
      <section className="briefing-card" aria-label="Your role">
        <h3>Your role: {roleName}</h3>
        <Blocks blocks={role} />
      </section>
      {references.length > 0 && (
        <section className="briefing-card" aria-label="Reference material">
          <h3>Reference material</h3>
          <Blocks blocks={references} />
        </section>
      )}
    </div>
  );
}

function TeamResponsePanel({
  model,
  releaseId,
  blocked,
}: {
  model: OutcomeModel;
  releaseId: string;
  blocked: boolean;
}) {
  const { view, error, pending, busy, saved, submit } = model;
  const position = view?.positions.find((item) => item.releaseId === releaseId);
  const disabled = blocked || busy || !!pending || !!error;
  return (
    <aside className="team-response" aria-label="Team response">
      <div className="section-heading">
        <h3>Team response</h3>
        {position && (
          <span className={`badge ${position.closed ? 'confirmed' : 'pending'}`}>
            {position.closed ? 'Closed' : 'Open'}
          </span>
        )}
      </div>
      {!view ? (
        <p className="muted">{error ? 'Responses are unavailable.' : 'Loading responses...'}</p>
      ) : !position ? (
        <p className="muted">No team response is available for this update.</p>
      ) : !position.responseExpected ? (
        <p className="muted">For information only. No team response is needed.</p>
      ) : (
        <>
          {position.response ? (
            <SavedResponse response={position.response} />
          ) : (
            <p className="muted">
              {position.closed
                ? 'No team response was recorded.'
                : 'No one has submitted a team response yet.'}
            </p>
          )}
          {!position.closed && view.run.state !== 'completed' && (
            <ResponseForm
              key={`${releaseId}/${saved}`}
              position={position}
              run={view.run}
              disabled={disabled}
              submit={submit}
            />
          )}
        </>
      )}
    </aside>
  );
}

function InjectPanel({
  entry,
  outcomes,
  blocked,
}: {
  entry: Entry;
  outcomes?: OutcomeModel;
  blocked: boolean;
}) {
  const item = entry.item;
  const parsed = item ? parseExerciseText(exerciseText(item.readingBody ?? item.body)) : null;
  return (
    <div className={`inject-view${outcomes ? ' with-response' : ''}`}>
      <article className="inbox-item" aria-labelledby={`inject-title-${entry.id}`}>
        <header className="inject-head">
          <p className="inject-number">{entry.name}</p>
          <h3 id={`inject-title-${entry.id}`}>{entry.title}</h3>
          <p className="inject-meta">
            {parsed?.elapsedMinutes != null && (
              <span className="story-clock">
                <Clock size={14} />
                {parsed.elapsedMinutes} min into the exercise
              </span>
            )}
            {entry.item && (
              <time dateTime={entry.item.releasedAt}>Sent {date(entry.item.releasedAt)}</time>
            )}
          </p>
        </header>
        {parsed ? (
          <Blocks
            blocks={parsed.blocks}
            images={entry.item!.images}
            factTitle="Organisation records"
          />
        ) : (
          <p className="muted">Your role did not receive a message for this update.</p>
        )}
        {item?.readingBody !== undefined && (
          <details className="facilitator-note">
            <summary>Original update</summary>
            <p className="preserve-lines">{item.body}</p>
          </details>
        )}
      </article>
      {outcomes && <TeamResponsePanel model={outcomes} releaseId={entry.id} blocked={blocked} />}
    </div>
  );
}

function label(position: Position | undefined, order: number) {
  if (!position) return { number: String(order), name: `Update ${order}` };
  return {
    number: position.injectPosition + (position.followUp ? '+' : ''),
    name: updateName(position),
  };
}
function entriesFor(inbox: InboxItem[], positions?: Position[]) {
  const sorted = [...inbox].sort(
    (a, b) => a.releasedAt.localeCompare(b.releasedAt) || a.id.localeCompare(b.id),
  );
  const entries: Entry[] = sorted.map((item, index) => {
    const position = positions?.find((entry) => entry.releaseId === item.id);
    const order = position?.position ?? index + 1;
    return { id: item.id, order, ...label(position, order), title: item.title, item };
  });
  for (const position of positions ?? [])
    if (!entries.some((entry) => entry.id === position.releaseId)) {
      const shown = label(position, position.position);
      entries.push({
        id: position.releaseId,
        order: position.position,
        ...shown,
        title: shown.name,
        item: null,
      });
    }
  return entries.sort((a, b) => a.order - b.order);
}

// One released inject per tab, with the team's response beside it, so reading and answering
// happen on one screen. Inactive panels stay mounted (hidden) so unsaved drafts survive tab
// changes. A newly released inject opens only when the player was on the latest one and is
// not typing; otherwise its tab is marked New.
export function ParticipantExercise({
  vm,
  outcomes,
  blocked = false,
}: {
  vm: ExerciseWorkspaceModel;
  outcomes?: OutcomeModel;
  blocked?: boolean;
}) {
  const { briefing, inbox } = vm;
  const positions = outcomes?.view?.positions;
  const entries = useMemo(() => entriesFor(inbox, positions), [inbox, positions]);
  const newest = entries.at(-1)?.id ?? null;
  const [tab, setTab] = useState<string>(newest ?? 'briefing');
  const [seen, setSeen] = useState(() => new Set(entries.map((entry) => entry.id)));
  const latest = useRef(newest);
  const choose = (id: string) => {
    setTab(id);
    setSeen((current) => (current.has(id) ? current : new Set(current).add(id)));
  };
  useEffect(() => {
    if (newest === latest.current) return;
    // The view mounts before the first read finishes; what that read returns is not "new".
    if (latest.current === null)
      setSeen((current) => new Set([...current, ...entries.map((entry) => entry.id)]));
    const following = tab === 'briefing' || tab === latest.current;
    const typing = document.activeElement instanceof HTMLTextAreaElement;
    latest.current = newest;
    if (newest && following && !typing) choose(newest);
  }, [newest, tab]);
  if (!briefing) return null;
  const roleName = demoName(
    vm.runs.find((run) => run.id === briefing.runId)?.kind,
    briefing.role.name,
  );
  const active = tab === 'briefing' || entries.some((entry) => entry.id === tab) ? tab : 'briefing';
  const ids = ['briefing', ...entries.map((entry) => entry.id)];
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = ids[(ids.indexOf(active) + step + ids.length) % ids.length]!;
    choose(next);
    document.getElementById(`participant-tab-${next}`)?.focus();
  };
  const clock = entries.at(-1)?.item
    ? parseExerciseText(exerciseText(entries.at(-1)!.item!.body)).elapsedMinutes
    : null;
  return (
    <div className="participant-run">
      <div className="participant-summary">
        <div>
          <p className="summary-role">{roleName}</p>
          <p className="muted">
            {inbox.length
              ? `${inbox.length} ${inbox.length === 1 ? 'update' : 'updates'} sent to you`
              : 'Waiting for your first update'}
            {clock !== null && ` · ${clock} min into the exercise`}
          </p>
        </div>
        <span className={`badge ${briefing.state === 'active' ? 'confirmed' : 'pending'}`}>
          {optionLabel(briefing.state)}
        </span>
        {outcomes && (
          <button
            className="icon-button"
            title="Refresh team responses"
            aria-label="Refresh team responses"
            disabled={outcomes.busy || !!outcomes.pending}
            onClick={() => void outcomes.reload()}
          >
            <RefreshCw size={18} />
          </button>
        )}
      </div>
      <p className="muted">Exercise only. Do not contact real people or change systems.</p>
      {outcomes?.error && (
        <p className="error" role="alert">
          <TriangleAlert size={18} />
          {outcomes.error}
        </p>
      )}
      {outcomes?.pending && !outcomes.busy && (
        <button className="secondary" onClick={() => void outcomes.perform(outcomes.pending!)}>
          <RefreshCw size={16} />
          Retry saving the response
        </button>
      )}
      {outcomes?.view?.run.state === 'paused' && (
        <p className="run-notice" role="status">
          The exercise is paused. Your draft stays here. You can submit it when the exercise
          resumes.
        </p>
      )}
      <div
        className="workspace-tabs inject-tabs"
        role="tablist"
        aria-label="Exercise inbox"
        onKeyDown={keys}
      >
        <button
          id="participant-tab-briefing"
          role="tab"
          aria-selected={active === 'briefing'}
          aria-controls="participant-panel-briefing"
          tabIndex={active === 'briefing' ? 0 : -1}
          onClick={() => choose('briefing')}
        >
          <FileText size={17} />
          Briefing
        </button>
        {entries.map((entry) => {
          const unseen = !seen.has(entry.id) && active !== entry.id;
          return (
            <button
              key={entry.id}
              id={`participant-tab-${entry.id}`}
              role="tab"
              aria-label={`${entry.name}: ${entry.title}${unseen ? ', new' : ''}`}
              aria-selected={active === entry.id}
              aria-controls={`participant-panel-${entry.id}`}
              tabIndex={active === entry.id ? 0 : -1}
              title={entry.title}
              onClick={() => choose(entry.id)}
            >
              <span className="tab-number">{entry.number}</span>
              <span className="tab-title">{entry.title}</span>
              {unseen && <span className="tab-new">New</span>}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id="participant-panel-briefing"
        aria-labelledby="participant-tab-briefing"
        hidden={active !== 'briefing'}
      >
        <BriefingPanel briefing={briefing} roleName={roleName} />
      </div>
      <section className="participant-inbox" aria-label="Released inbox">
        {/* Team response slots stay reachable even when nothing was delivered to this player. */}
        {inbox.length === 0 && (
          <div className="empty-inline">
            <Inbox size={26} />
            <p>No updates sent to you yet.</p>
          </div>
        )}
        {entries.map((entry) => (
          <div
            key={entry.id}
            role="tabpanel"
            id={`participant-panel-${entry.id}`}
            aria-labelledby={`participant-tab-${entry.id}`}
            hidden={active !== entry.id}
          >
            <InjectPanel entry={entry} outcomes={outcomes} blocked={blocked} />
          </div>
        ))}
      </section>
    </div>
  );
}

// Technical runs pair each inject with the team's response for that inject.
export function ParticipantTechnicalExercise({
  vm,
  actor,
  selected,
  blocked,
  onChanged,
  onSessionExpired,
}: {
  vm: ExerciseWorkspaceModel;
  actor: Actor;
  selected: string;
  blocked: boolean;
  onChanged: () => void;
  onSessionExpired: () => void;
}) {
  const [track, runId] = selected.split('/');
  const outcomes = useOutcomes(
    actor,
    `/api/tracks/${track}/runs/${runId}`,
    onChanged,
    onSessionExpired,
  );
  return <ParticipantExercise vm={vm} outcomes={outcomes} blocked={blocked} />;
}
