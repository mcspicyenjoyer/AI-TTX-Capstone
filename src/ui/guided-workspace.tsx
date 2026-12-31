import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  FileCheck2,
  FilePenLine,
  FolderOpen,
  House,
  LoaderCircle,
  RefreshCw,
  School,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  GenerationContextSchema,
  merlionProfileId,
  PackageDraftViewSchema,
  PackageTargetSchema,
  ransomwareFamilyId,
  type GenerationContext,
  type PackageTarget,
  type SelectPackageTarget,
} from '../contracts/generation.js';
import { RunListSchema, type RunList } from '../contracts/exercise.js';
import { IntakeListSchema, type Intake } from '../contracts/intake.js';
import {
  ConfirmationSchema,
  ProfileListSchema,
  ProfileViewSchema,
  type Actor,
  type ProfileView,
} from '../contracts/profile.js';
import { ApiError, request } from './api.js';
import { ExerciseWorkspace } from './exercise-workspace.js';
import { IntakeWorkspace } from './intake-workspace.js';
import { PackageWorkspace } from './package-workspace.js';
import { ParticipantAccess } from './participant-access.js';
import { sourceLocation, sourceTitle } from './exercise-format.js';
import { useUnsavedGuard, type GuardRegistry, type GuardState } from './unsaved-guard.js';

const phases = {
  setup: 'Set up',
  review: 'Review',
  brief: 'Brief team',
  discuss: 'Discuss',
  report: 'Report',
};
type LiveStage = 'brief' | 'discuss' | 'report';
type Place =
  | { kind: 'home' }
  | { kind: 'example'; context: GenerationContext }
  | { kind: 'sources'; context: GenerationContext; id?: string }
  | { kind: 'drafts'; context: GenerationContext }
  | { kind: 'review'; profileId: string; revision?: number; draftId?: string }
  | { kind: 'exercise'; id: string };
type Go = (next: Place) => void;
type HomeData = {
  context: GenerationContext;
  exercises: RunList;
  sources: { id: string; organisationName: string; confirmed: boolean; revision: number }[];
};
type Fail = (cause: unknown) => void;
const explain = (cause: unknown) =>
  cause instanceof Error
    ? cause.message
    : 'This step could not be completed. Check what was saved before continuing.';

function startPlace(): Place {
  const id = new URLSearchParams(location.search).get('exercise');
  return id && /^[a-zA-Z0-9_-]{1,120}$/.test(id) ? { kind: 'exercise', id } : { kind: 'home' };
}

function reviewPlace(context: GenerationContext, draftId?: string): Place {
  if (!context.target)
    throw new Error('Choose a confirmed organisation before preparing the exercise.');
  return {
    kind: 'review',
    profileId: context.target.profileId,
    revision: context.selectionRevision,
    draftId,
  };
}

const pendingDrafts = (context: GenerationContext) =>
  context.drafts
    .filter(({ draft }) => draft.status !== 'frozen' && draft.status !== 'failed')
    .reverse();

async function openExample(context: GenerationContext, commandId: string) {
  const target = context.target;
  if (!context.example || !target || target.profileId !== merlionProfileId)
    throw new Error('Select the ClassHub example before opening a draft.');
  const result = await request(PackageDraftViewSchema, '/api/packages/example', {
    commandId,
    profileId: target.profileId,
    profileRevisionId: target.profileRevisionId,
    profileHash: target.profileHash,
    fresh: true,
  });
  return reviewPlace(context, result.draft.id);
}

function DraftRows({
  context,
  drafts,
  go,
  disabled = false,
}: {
  context: GenerationContext;
  drafts: GenerationContext['drafts'];
  go: Go;
  disabled?: boolean;
}) {
  return drafts.map(({ draft }) => {
    const decisions = [...draft.reviews, ...(draft.followUpReviews ?? [])];
    const accepted = decisions.filter((value) => value === 'accepted').length;
    const failed = draft.status === 'failed';
    const scenario = context.families.find(
      (item) => item.familyId === (draft.familyId ?? ransomwareFamilyId),
    );
    return (
      <button
        className="guide-row"
        disabled={disabled}
        key={draft.id}
        onClick={() => go(reviewPlace(context, draft.id))}
      >
        {failed ? <CircleAlert size={19} /> : <FilePenLine size={19} />}
        <span>
          <strong>
            {context.profile?.organisationName}
            {failed && context.profile && ' / Profile version ' + context.profile.revisionNumber}
          </strong>
          <small>
            {failed && scenario && scenario.title + ' / '}
            {draft.status === 'review'
              ? accepted + ' of ' + decisions.length + ' entries accepted'
              : failed
                ? 'Draft not ready'
                : draft.status === 'queued'
                  ? 'Waiting to start'
                  : 'Preparing draft'}{' '}
            / {new Date(draft.createdAt).toLocaleString('en-SG')}
          </small>
        </span>
        <b>
          {failed ? 'See options' : draft.status === 'review' ? 'Review draft' : 'Check status'}
        </b>
        <ChevronRight size={16} />
      </button>
    );
  });
}

function DraftChoice({ context, go, fail }: { context: GenerationContext; go: Go; fail: Fail }) {
  const [busy, setBusy] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());
  useUnsavedGuard(false, busy);
  async function create() {
    if (busy) return;
    setBusy(true);
    try {
      go(context.example ? await openExample(context, requestId) : reviewPlace(context));
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="guide-start">
      <p className="eyebrow">SAVED DRAFTS</p>
      <h1>Continue a draft or start another?</h1>
      <section className="guide-saved">
        <DraftRows context={context} drafts={pendingDrafts(context)} go={go} disabled={busy} />
      </section>
      <button className="secondary" disabled={busy} onClick={() => void create()}>
        <FilePenLine size={16} />
        Start another draft
      </button>
    </section>
  );
}

async function select(context: GenerationContext, target: PackageTarget | null, commandId: string) {
  if (context.selectionRevision === undefined)
    throw new Error(
      'This installation has a fixed organisation. Return to the start to use its confirmed profile.',
    );
  const choice: SelectPackageTarget = {
    commandId,
    expectedSelectionRevision: context.selectionRevision,
    target,
  };
  return request(GenerationContextSchema, '/api/packages/selection', choice);
}

// A source confirmation is not a selection. Use only the version the facilitator
// just named, and never substitute the example if the saved review has changed.
async function chooseConfirmed(
  context: GenerationContext,
  id: string,
  ref: NonNullable<Intake['confirmedProfile']>,
  commandId: string,
) {
  const target = await request(PackageTargetSchema, '/api/intakes/' + id + '/package-target');
  if (target.profileId !== ref.profileId || target.profileRevisionId !== ref.revisionId)
    throw new Error('The confirmed version has changed. Check the organisation again.');
  const selected = await select(context, target, commandId);
  if (
    !selected.target ||
    selected.target.profileId !== target.profileId ||
    selected.target.profileRevisionId !== target.profileRevisionId ||
    selected.target.profileHash !== target.profileHash ||
    selected.target.reviewHash !== target.reviewHash ||
    selected.target.reviewRevision !== target.reviewRevision
  )
    throw new Error(
      'The saved version does not match your review. Check the organisation before continuing.',
    );
  return selected;
}

function Home({ go, fail }: { go: Go; fail: Fail }) {
  const [data, setData] = useState<HomeData | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    void Promise.all([
      request(GenerationContextSchema, '/api/packages'),
      request(RunListSchema, '/api/tracks/technical/runs?include=completion-time'),
      request(IntakeListSchema, '/api/intakes'),
    ])
      .then(([context, exercises, sources]) => {
        if (!active) return;
        const source = new URLSearchParams(location.search).get('source');
        if (
          context.selectionRevision !== undefined &&
          source &&
          sources.some((item) => item.id === source && item.confirmed)
        ) {
          go({ kind: 'sources', id: source, context });
        } else
          setData({
            context,
            exercises: exercises.filter((ex) => ex.kind === 'generated-five-inject'),
            sources,
          });
      })
      .catch((cause) => {
        if (active) {
          setFailed(true);
          fail(cause);
        }
      });
    return () => {
      active = false;
    };
  }, [fail, retry]);
  if (failed)
    return (
      <button
        className="secondary"
        onClick={() => {
          setFailed(false);
          setRetry((n) => n + 1);
        }}
      >
        <RefreshCw size={16} />
        Try again
      </button>
    );
  if (!data) return <Loading />;
  const { context, exercises, sources } = data;
  const selectable = context.selectionRevision !== undefined;
  const live = exercises.filter((ex) => ex.state !== 'completed');
  const complete = exercises
    .filter((ex) => ex.state === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const pending = pendingDrafts(context);
  // A failed request has no exercise ID. Never infer a retry link from a shared profile.
  const attempts = context.drafts.filter(({ draft }) => draft.status === 'failed').reverse();
  const prepare = (
    <button
      className="guide-option"
      aria-label="Prepare a new exercise"
      onClick={() => go({ kind: 'sources', context })}
    >
      {context.aiEnabled ? <Sparkles size={23} /> : <FilePenLine size={23} />}
      <span>
        <strong>Prepare a new exercise</strong>
        <small>
          {context.aiEnabled
            ? 'Start with a fictional response plan or team answers. Review what goes to ChatGPT before each request.'
            : 'Start with a fictional response plan or answer questions about shared files and your support team.'}
        </small>
      </span>
      <ArrowRight size={18} />
    </button>
  );
  const entry = (item: RunList[number]) => {
    const action =
      item.state === 'completed'
        ? 'Review'
        : item.state === 'draft'
          ? 'Brief team for'
          : 'Continue';
    const created = context.drafts.find(({ draft }) => draft.runId === item.id)?.draft.createdAt;
    const finished = item.completedAt && new Date(item.completedAt).toLocaleString('en-SG');
    const completionLabel =
      item === complete[0] &&
      complete[1]?.completedAt &&
      item.completedAt !== complete[1].completedAt
        ? 'Most recently completed'
        : 'Discussion complete';
    return (
      <button
        key={item.id}
        className="guide-row"
        aria-label={
          action + ' ' + item.title + (finished ? ', ' + completionLabel + ' ' + finished : '')
        }
        onClick={() => go({ kind: 'exercise', id: item.id })}
      >
        {item.state === 'completed' ? <FileCheck2 size={19} /> : <Users size={19} />}
        <span>
          <strong>{item.title}</strong>
          <small>
            {item.state === 'completed'
              ? completionLabel
              : item.state === 'draft'
                ? 'Ready for briefing'
                : item.state === 'paused'
                  ? 'Paused'
                  : 'In progress'}
            {' / '}
            {finished ||
              (created
                ? 'Prepared ' + new Date(created).toLocaleString('en-SG')
                : 'Exercise ' + item.id.slice(-8))}
          </small>
        </span>
        <b>
          {item.state === 'completed'
            ? 'Review'
            : item.state === 'draft'
              ? 'Brief team'
              : 'Continue'}
        </b>
        <ChevronRight size={16} />
      </button>
    );
  };
  return (
    <section className="guide-start">
      <p className="eyebrow">
        FICTIONAL PRACTICE / {context.aiEnabled ? 'AI assistance is on' : 'AI is off'}
      </p>
      <h1>How would you like to start?</h1>
      <p className="muted">
        One person leads the discussion. The team agrees what it would do and why.
      </p>
      {(live.length > 0 || pending.length > 0) && (
        <section className="guide-saved">
          <h2>Continue an exercise</h2>
          {live.map(entry)}
          <DraftRows context={context} drafts={pending} go={go} />
        </section>
      )}
      {complete.length > 0 && (
        <section className="guide-saved">
          <h2>Debriefs and reports</h2>
          {complete.map(entry)}
        </section>
      )}
      {attempts.length > 0 && (
        <details
          className="guide-saved guide-evidence"
          open={!live.length && !pending.length && !complete.length}
        >
          <summary>Earlier attempts ({attempts.length})</summary>
          <DraftRows context={context} drafts={attempts} go={go} />
        </details>
      )}
      <div className="guide-options">
        {selectable ? (
          <>
            {context.aiEnabled && prepare}
            <button
              className="guide-option"
              aria-label="Try the ClassHub example"
              onClick={() => go({ kind: 'example', context })}
            >
              <School size={23} />
              <span>
                <strong>Try the ClassHub example</strong>
                <small>
                  Staff cannot open the student pick-up list. Five rounds, three roles. No uploads
                  or AI needed.
                </small>
              </span>
              <ArrowRight size={18} />
            </button>
            {!context.aiEnabled && prepare}
          </>
        ) : context.target && context.profile ? (
          <button className="guide-option" onClick={() => go(reviewPlace(context))}>
            <FileCheck2 size={23} />
            <span>
              <strong>Prepare an exercise for {context.profile.organisationName}</strong>
              <small>This installation uses a fixed profile.</small>
            </span>
            <ArrowRight size={18} />
          </button>
        ) : (
          <p>{context.reason}</p>
        )}
      </div>
      {selectable && sources.length > 0 && (
        <section className="guide-saved">
          <h2>Saved organisations</h2>
          {sources.map((item) => (
            <button
              key={item.id}
              className="guide-row"
              onClick={() => go({ kind: 'sources', id: item.id, context })}
            >
              <FolderOpen size={19} />
              <span>
                <strong>{item.organisationName}</strong>
                <small>
                  Version {item.revision} / {item.confirmed ? 'Confirmed' : 'Awaiting review'}
                </small>
              </span>
              <b>Open</b>
              <ChevronRight size={16} />
            </button>
          ))}
        </section>
      )}
    </section>
  );
}

function Loading() {
  return (
    <div className="loading-state" role="status">
      <LoaderCircle size={22} className="spinner" />
      Checking the saved details...
    </div>
  );
}

function Example({ context, go, fail }: { context: GenerationContext; go: Go; fail: Fail }) {
  const [view, setView] = useState<ProfileView | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());
  const [choiceId] = useState(() => crypto.randomUUID());
  useUnsavedGuard(false, busy);
  useEffect(() => {
    let active = true;
    async function load() {
      const profiles = await request(ProfileListSchema, '/api/profiles');
      const example = profiles.find((item) => item.profileId === merlionProfileId);
      if (!example)
        throw new Error('This installation has no ClassHub example. Return to the start.');
      const data = await request(
        ProfileViewSchema,
        '/api/profiles/' + example.profileId + '/revisions/' + example.revisionId,
      );
      if (active) setView(data);
    }
    void load().catch((cause) => {
      if (active) {
        fail(cause);
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [fail]);
  if (failed)
    return (
      <button className="secondary" onClick={() => go({ kind: 'home' })}>
        Back to start
      </button>
    );
  if (!view) return <Loading />;
  const { profile } = view;
  async function confirm(snapshot: ProfileView) {
    if (!acknowledged || busy) return;
    setBusy(true);
    try {
      if (!snapshot.confirmation) {
        const confirmation = await request(ConfirmationSchema, '/api/profile-confirmations', {
          profileId: profile.profileId,
          revisionId: profile.revisionId,
          contentHash: snapshot.contentHash,
          acknowledgeUncertainties: true,
        });
        setView({ ...snapshot, confirmation });
      }
      const selected = context.example
        ? await request(GenerationContextSchema, '/api/packages')
        : await select(context, null, choiceId);
      const target = selected.target;
      if (
        !selected.example ||
        !target ||
        target.profileId !== profile.profileId ||
        target.profileRevisionId !== profile.revisionId ||
        target.profileHash !== snapshot.contentHash ||
        (context.example && selected.selectionRevision !== context.selectionRevision)
      )
        throw new Error(
          'The selected organisation has changed. Return to the start and check the version again.',
        );
      go(
        pendingDrafts(selected).length
          ? { kind: 'drafts', context: selected }
          : await openExample(selected, requestId),
      );
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }
  const important = profile.statements.filter(
    (item) =>
      item.status !== 'fact' ||
      ['dependency', 'manager-authority', 'director-authority'].includes(item.id),
  );
  return (
    <section className="guide-start">
      <p className="eyebrow">CLASSHUB EXAMPLE / VERSION {profile.revisionNumber}</p>
      <h1>{profile.organisationName}</h1>
      <p>
        For this exercise, staff cannot open ClassHub during student pick-up. What can the front
        desk do while access is unavailable?
      </p>
      <div className="guide-example">
        {important.map((item) => (
          <div key={item.id}>
            <strong>{item.label}</strong>
            <span>
              {item.status === 'unknown' ? 'Not known. ' : item.value ? item.value + '. ' : ''}
              {item.explanation}
            </span>
          </div>
        ))}
      </div>
      <details className="guide-evidence">
        <summary>All {profile.statements.length} statements and their sources</summary>
        {profile.statements.map((item) => (
          <section key={item.id}>
            <h3>{item.label}</h3>
            <p>
              {item.value ?? 'Not known'} / {item.explanation}
            </p>
            {item.evidence.map((e, i) => (
              <blockquote key={i}>
                {e.excerpt}
                <cite>
                  {sourceTitle(
                    profile.sources.find((s) => s.id === e.sourceId)?.title ?? e.sourceId,
                  )}
                  , {sourceLocation(e.locator)}
                </cite>
              </blockquote>
            ))}
          </section>
        ))}
      </details>
      <label className="acknowledgement">
        <input
          type="checkbox"
          checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)}
          disabled={busy}
        />
        I reviewed the organisation, its sources and what is still unknown.
      </label>
      <div className="run-actions">
        <button
          className="primary"
          disabled={!acknowledged || busy}
          onClick={() => void confirm(view)}
        >
          {busy ? <LoaderCircle size={16} className="spinner" /> : <Check size={16} />}Confirm and
          use this version
        </button>
      </div>
      <p className="muted">Nothing has been sent to the team.</p>
    </section>
  );
}

export function GuidedWorkspace({
  actor,
  onSharing,
  onSessionExpired,
  guard,
  onGuardChange,
  error,
  clearError,
}: {
  actor: Actor;
  onSharing: (sharing: boolean) => void;
  onSessionExpired: () => void;
  guard: GuardRegistry;
  onGuardChange: (state: GuardState) => void;
  error: string;
  clearError: () => void;
}) {
  const [page, setPage] = useState<Place>(startPlace);
  const [stage, setStage] = useState<LiveStage>('brief');
  const [problem, setProblem] = useState('');
  const [choiceId, setChoiceId] = useState(() => crypto.randomUUID());
  const fail = useCallback(
    (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
      else setProblem(explain(cause));
    },
    [onSessionExpired],
  );
  const current = page.kind === 'exercise' ? stage : page.kind === 'review' ? 'review' : 'setup';
  useEffect(() => {
    if (current !== 'brief' && current !== 'discuss') onSharing(false);
  }, [current, onSharing]);
  const go: Go = (next) => {
    guard.clear();
    clearError();
    setProblem('');
    setChoiceId(crypto.randomUUID());
    setPage(next);
    setStage('brief');
    const url = new URL(location.href);
    url.searchParams.delete('source');
    if (next.kind === 'exercise') url.searchParams.set('exercise', next.id);
    else url.searchParams.delete('exercise');
    history.replaceState(null, '', url);
    window.scrollTo(0, 0);
  };
  const home = () => {
    if (guard.canLeave()) go({ kind: 'home' });
  };
  return (
    <div className="guide-shell">
      <aside className="guide-rail">
        <ol aria-label="Exercise progress">
          {Object.entries(phases).map(([key, title], n) => {
            const done = n < Object.keys(phases).indexOf(current);
            return (
              <li
                key={key}
                aria-current={current === key ? 'step' : undefined}
                className={done ? 'done' : ''}
              >
                <span>{done ? <Check size={16} /> : n + 1}</span>
                <b>{title}</b>
              </li>
            );
          })}
        </ol>
        {page.kind !== 'home' && (
          <button
            className="guide-home"
            aria-label="Back to start"
            title="Back to start"
            onClick={home}
          >
            <House size={17} />
            <span>Back to start</span>
          </button>
        )}
      </aside>
      <main className="main-content guide-main">
        {(error || problem) && (
          <div className="error" role="alert">
            <CircleAlert size={17} />
            <span>{error || problem}</span>
          </div>
        )}
        {page.kind === 'home' ? (
          <Home go={go} fail={fail} />
        ) : page.kind === 'example' ? (
          <Example go={go} fail={fail} context={page.context} />
        ) : page.kind === 'drafts' ? (
          <DraftChoice go={go} fail={fail} context={page.context} />
        ) : page.kind === 'sources' ? (
          <IntakeWorkspace
            onSessionExpired={onSessionExpired}
            onGuardChange={onGuardChange}
            guided={{
              id: page.id,
              useProfile: async (id, ref) => {
                const next = await chooseConfirmed(page.context, id, ref, choiceId);
                go(
                  pendingDrafts(next).length
                    ? { kind: 'drafts', context: next }
                    : reviewPlace(next),
                );
              },
            }}
          />
        ) : page.kind === 'review' ? (
          <PackageWorkspace
            onReviewExample={home}
            onSessionExpired={onSessionExpired}
            onGuardChange={onGuardChange}
            guided={{
              draftId: page.draftId,
              expectedProfileId: page.profileId,
              expectedSelectionRevision: page.revision,
              onSetup: home,
              openExercise: (id) => go({ kind: 'exercise', id }),
            }}
          />
        ) : (
          <ExerciseWorkspace
            key={page.id}
            actor={actor}
            runId={page.id}
            onSessionExpired={onSessionExpired}
            guided
            onFinish={home}
            onStageChange={setStage}
            participantAccess={(review) => (
              <ParticipantAccess
                key={page.id}
                review={review}
                onSharing={onSharing}
                onSessionExpired={onSessionExpired}
              />
            )}
          />
        )}
      </main>
    </div>
  );
}
