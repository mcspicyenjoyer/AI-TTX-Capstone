import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity as ActivityIcon,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileText,
  FileUp,
  Inbox,
  ListFilter,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  ActivitySchema,
  ConfirmationSchema,
  ProfileListSchema,
  ProfileViewSchema,
  type Activity,
  type Actor,
  type ProfileList,
  type ProfileView,
} from '../contracts/profile.js';
import {
  ApiError,
  loadSession,
  networkParticipant,
  pinNetworkSeat,
  request,
  signOut,
} from './api.js';
import { merlionProfileId } from '../contracts/generation.js';
import './style.css';
import { ExerciseWorkspace } from './exercise-workspace.js';
import { IntakeWorkspace } from './intake-workspace.js';
import { PackageWorkspace } from './package-workspace.js';
import { documentTypeLabel, optionLabel, sourceLocation, sourceTitle } from './exercise-format.js';
import { GuardProvider, useGuardRegistry, type GuardState } from './unsaved-guard.js';
import { GuidedWorkspace } from './guided-workspace.js';
import { PrivateView } from './session-privacy.js';
import './guided.css';

const guided = networkParticipant || new URLSearchParams(location.search).get('guided') === '1';

type Status = ProfileView['profile']['statements'][number]['status'];
const statusLabels: Record<Status, string> = {
  fact: optionLabel('fact'),
  assumption: optionLabel('assumption'),
  proposal: optionLabel('proposal'),
  unknown: optionLabel('unknown'),
  conflict: optionLabel('conflict'),
};
const statusIcons = {
  fact: CheckCircle2,
  assumption: CircleHelp,
  proposal: CircleHelp,
  unknown: CircleHelp,
  conflict: TriangleAlert,
};
const date = (value: string) =>
  new Date(value).toLocaleString('en-SG', { dateStyle: 'medium', timeStyle: 'short' });
const message = (error: unknown) =>
  error instanceof Error ? error.message : 'The operation could not be completed.';

function App() {
  const [actor, setActor] = useState<Actor | null>(null);
  const [view, setView] = useState<ProfileView | null>(null);
  const [profiles, setProfiles] = useState<ProfileList>([]);
  const [activity, setActivity] = useState<Activity>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [joiningShared, setJoining] = useState(false);
  const joining = networkParticipant || joiningShared;
  const [sharing, setSharing] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const sessionVersion = useRef(0);
  const [loginVersion, setLoginVersion] = useState(0);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'profile' | 'activity' | 'exercises' | 'intake' | 'packages'>(
    'profile',
  );
  // Unsaved input anywhere in the signed-in view, including preparation and exercise forms.
  const guard = useGuardRegistry(setError);
  const reportPreparation = useCallback(
    (state: GuardState) => guard.report('preparation', state),
    [guard],
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [source, setSource] = useState('all');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [acknowledged, setAcknowledged] = useState(false);

  const lock = useCallback(
    (reason: string, resumeExercise = false) => {
      sessionVersion.current++;
      pinNetworkSeat();
      setLoginVersion((n) => n + 1);
      setActor(null);
      setView(null);
      setProfiles([]);
      setActivity([]);
      setLoading(false);
      setSaving(false);
      setJoining(false);
      setSharing(false);
      // On expiry return to the exercise list after sign-in, never retain its data.
      setTab((previous) => (resumeExercise && previous === 'exercises' ? 'exercises' : 'profile'));
      setAcknowledged(false);
      guard.clear();
      setError(reason);
    },
    [guard],
  );
  const expireSession = useCallback(
    () =>
      lock(
        networkParticipant
          ? 'Your access has ended. Ask the facilitator for a new pass to return.'
          : 'Your session expired. Sign in again to check saved state.',
        true,
      ),
    [lock],
  );

  function navigate(next: typeof tab, profileId?: string) {
    if (next === tab || !guard.canLeave()) return;
    guard.clear();
    setError('');
    setTab(next);
    // A newly confirmed profile must also appear after a detour through preparation or play.
    if (next === 'profile' && tab !== 'activity' && actor) {
      void changeProfile(actor, profileId ?? view?.profile.profileId);
    }
  }

  async function loadProfile(currentActor: Actor, profileId?: string) {
    const version = sessionVersion.current;
    setView(null);
    setProfiles([]);
    setActivity([]);
    setAcknowledged(false);
    setExpanded(new Set());
    setSearch('');
    setCategory('all');
    setStatus('all');
    setSource('all');
    if (guided) return;
    if (currentActor.role !== 'facilitator') {
      setTab('exercises');
      return;
    }
    const available = await request(ProfileListSchema, '/api/profiles');
    if (version !== sessionVersion.current) return;
    const selected = profileId ? available.find((p) => p.profileId === profileId) : available[0];
    if (!selected) {
      setTab('exercises');
      if (profileId) setError('This organisation profile is no longer available.');
      return;
    }
    const [snapshot, events] = await Promise.all([
      request(
        ProfileViewSchema,
        `/api/profiles/${selected.profileId}/revisions/${selected.revisionId}`,
      ),
      request(ActivitySchema, `/api/profiles/${selected.profileId}/activity`),
    ]);
    if (version !== sessionVersion.current) return;
    setProfiles(available);
    setView(snapshot);
    setActivity(events);
  }

  async function changeProfile(currentActor: Actor, profileId?: string) {
    const version = sessionVersion.current;
    setLoading(true);
    setError('');
    try {
      await loadProfile(currentActor, profileId);
    } catch (error) {
      if (version !== sessionVersion.current) return;
      if (error instanceof ApiError && error.status === 401) expireSession();
      else setError(message(error));
    } finally {
      if (version === sessionVersion.current) setLoading(false);
    }
  }

  async function restoreSession() {
    if (!guard.canLeave()) return;
    const version = ++sessionVersion.current;
    guard.clear();
    setLoading(true);
    setError('');
    try {
      const session = await loadSession();
      if (version !== sessionVersion.current) return;
      pinNetworkSeat(session.revision);
      setActor(session.actor);
      await loadProfile(session.actor);
    } catch (error) {
      if (version !== sessionVersion.current) return;
      if (error instanceof ApiError && error.status === 401) {
        lock('');
      } else setError(message(error));
    } finally {
      if (version === sessionVersion.current) setLoading(false);
    }
  }

  useEffect(() => {
    void restoreSession();
    // Lock other open views on the same computer before changing hands.
    const shared = new BroadcastChannel('ttx-handover');
    shared.onmessage = (event) =>
      lock(
        networkParticipant
          ? event.data === 'signed-out'
            ? 'You signed out in another tab. Ask the facilitator for a new pass to return.'
            : 'Your sign-in changed in another tab. Continue there.'
          : 'This browser was handed over. Sign in again to continue.',
      );
    channel.current = shared;
    return () => {
      shared.close();
      channel.current = null;
    };
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const version = ++sessionVersion.current;
    setSaving(true);
    setError('');
    const form = new FormData(event.currentTarget);
    if (networkParticipant) event.currentTarget.reset();
    try {
      const session = joining
        ? await loadSession('/api/room/join', { pass: String(form.get('pass')).trim() })
        : await loadSession('/api/session', {
            username: guided ? 'facilitator' : String(form.get('username')).trim(),
            accessCode: String(form.get('accessCode')),
          });
      if (version !== sessionVersion.current) return;
      channel.current?.postMessage('lock');
      pinNetworkSeat(session.revision);
      setActor(session.actor);
      await loadProfile(session.actor);
    } catch (error) {
      if (version === sessionVersion.current) setError(message(error));
    } finally {
      if (version === sessionVersion.current) setSaving(false);
    }
  }

  async function confirm() {
    if (!view || !acknowledged) return;
    const version = sessionVersion.current;
    setSaving(true);
    setError('');
    try {
      const confirmation = await request(ConfirmationSchema, '/api/profile-confirmations', {
        profileId: view.profile.profileId,
        revisionId: view.profile.revisionId,
        contentHash: view.contentHash,
        acknowledgeUncertainties: true,
      });
      if (version !== sessionVersion.current) return;
      setView({ ...view, confirmation });
      const events = await request(
        ActivitySchema,
        `/api/profiles/${view.profile.profileId}/activity`,
      );
      if (version === sessionVersion.current) setActivity(events);
    } catch (error) {
      if (version !== sessionVersion.current) return;
      setError(message(error));
      if (error instanceof ApiError && error.status === 401) {
        expireSession();
      }
    } finally {
      if (version === sessionVersion.current) setSaving(false);
    }
  }

  async function logout() {
    if (!guard.canLeave()) return;
    const version = ++sessionVersion.current;
    setSaving(true);
    setError('');
    try {
      await signOut();
      if (version !== sessionVersion.current) return;
      channel.current?.postMessage(networkParticipant ? 'signed-out' : 'lock');
      lock('');
      setJoining(sharing && actor?.role === 'facilitator');
    } catch (error) {
      if (version !== sessionVersion.current) return;
      if (error instanceof ApiError && error.status === 401) expireSession();
      else setError(message(error));
    } finally {
      if (version === sessionVersion.current) setSaving(false);
    }
  }

  const signOutLabel =
    !networkParticipant && guided && (sharing || actor?.role === 'participant')
      ? 'Hand over'
      : 'Sign out';
  const profile = view?.profile;
  const isExample = profile?.profileId === 'example-sme-01' && profile.revisionId === 'profile-r1';
  const typed = new Map(profile?.environment?.claims.map((claim) => [claim.id, claim]));
  const peopleAndResources = new Map(
    profile?.environment?.entities.map((item) => [item.id, item.name]),
  );
  function heading(statement: ProfileView['profile']['statements'][number]) {
    const claim = typed.get(statement.id);
    if (!claim) {
      if (isExample && statement.id === 'soc' && statement.label === 'SOC operating model')
        return 'Who watches for security problems?';
      if (
        isExample &&
        statement.id === 'mssp-authority' &&
        statement.label === 'MSSP containment authority'
      )
        return 'What can the security provider disconnect?';
      if (isExample && statement.id === 'backup' && statement.label === 'Backup isolation')
        return 'Are backup accounts kept separate?';
      return statement.label;
    }
    const name = peopleAndResources.get(claim.subjectId);
    // Only translate the intake-generated heading. Keep an author's own wording intact.
    return name && statement.label === `${name}: ${claim.predicate}`.slice(0, 120)
      ? `${name}: ${optionLabel(claim.predicate)}`
      : statement.label;
  }
  const counts = Object.fromEntries(
    Object.keys(statusLabels).map((key) => [
      key,
      profile?.statements.filter((statement) => statement.status === key).length ?? 0,
    ]),
  );
  const filtered =
    profile?.statements.filter(
      (statement) =>
        (status === 'all' || statement.status === status) &&
        (category === 'all' || statement.category === category) &&
        (source === 'all' || statement.evidence.some((item) => item.sourceId === source)) &&
        `${heading(statement)} ${statement.label} ${statement.value ?? ''} ${statement.explanation}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    ) ?? [];

  const content = (
    <>
      <header className="app-header">
        <div className="brand">
          <Network size={23} strokeWidth={1.7} />
          <span>TTX Platform</span>
          <span className="environment">{guided ? 'Fictional practice' : 'Local demo'}</span>
        </div>
        {actor && (
          <div className="account">
            {actor.role !== 'participant' && (
              <span>{guided ? 'Facilitator' : actor.displayName}</span>
            )}
            <button
              className={guided ? 'secondary handover' : 'icon-button'}
              aria-label={signOutLabel}
              title={
                networkParticipant
                  ? 'Signing out ends this pass'
                  : `Sign out (${actor.displayName})`
              }
              onClick={() => void logout()}
              disabled={saving}
            >
              <LogOut size={18} />
              {guided && signOutLabel}
            </button>
          </div>
        )}
      </header>
      {loading ? (
        <main className="loading-state" aria-live="polite">
          <LoaderCircle className="spinner" size={26} />
          <p>Loading workspace...</p>
        </main>
      ) : !actor ? (
        <main className="login-layout">
          <form
            key={loginVersion + (joining ? 'participant' : 'organiser')}
            className="login-form"
            method="post"
            autoComplete={guided ? 'off' : undefined}
            onSubmit={(event) => void login(event)}
          >
            <div className="login-mark">
              <LockKeyhole size={28} />
            </div>
            <p className="eyebrow">{guided ? 'TABLETOP EXERCISE' : 'EXERCISE WORKSPACE'}</p>
            <h1>
              {joining
                ? 'Participant sign-in'
                : guided
                  ? 'Facilitator sign-in'
                  : 'Workspace sign-in'}
            </h1>
            <p className="muted">
              {networkParticipant
                ? 'Use the eight-digit pass for your role. ' +
                  (location.protocol === 'http:'
                    ? 'This connection is not encrypted. Use fictional material only.'
                    : 'Signing out ends your pass.')
                : joining
                  ? 'Use your private pass on the browser where the facilitator created it.'
                  : guided
                    ? 'Use the private code from the first time you opened TTX Platform.'
                    : 'Tabletop exercise for business teams'}
            </p>
            {error && (
              <div className="error" role="alert">
                <TriangleAlert size={18} />
                <span>{error}</span>
              </div>
            )}
            {!guided && (
              <>
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  name="username"
                  autoComplete="username"
                  required
                  maxLength={80}
                  autoFocus
                />
              </>
            )}
            {joining ? (
              <>
                <label htmlFor="pass">Participant pass</label>
                <input
                  id="pass"
                  name="pass"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  pattern="[0-9]{8}"
                  required
                  autoFocus
                  maxLength={8}
                />
              </>
            ) : (
              <>
                <label htmlFor="accessCode">Access code</label>
                <input
                  id="accessCode"
                  name="accessCode"
                  type="password"
                  autoComplete={guided ? 'off' : 'current-password'}
                  autoFocus={guided}
                  required
                  maxLength={200}
                />
              </>
            )}
            <button className="primary login-submit" disabled={saving}>
              {saving ? <LoaderCircle className="spinner" size={18} /> : <ArrowRight size={18} />}
              Sign in
            </button>
            {!networkParticipant &&
              (guided ? (
                <button
                  className="secondary guide-login-choice"
                  disabled={saving}
                  type="button"
                  onClick={() => {
                    setJoining(!joining);
                    setError('');
                  }}
                >
                  {joining ? 'Facilitator sign-in' : 'Join as a participant'}
                </button>
              ) : (
                <a href="?guided=1" className="guide-login-choice">
                  Open the guided exercise
                </a>
              ))}
          </form>
        </main>
      ) : guided && actor.role === 'facilitator' ? (
        <GuidedWorkspace
          actor={actor}
          onSharing={setSharing}
          onSessionExpired={expireSession}
          guard={guard}
          onGuardChange={reportPreparation}
          error={error}
          clearError={() => setError('')}
        />
      ) : (
        <div className={actor.role === 'participant' ? 'workspace participant-shell' : 'workspace'}>
          {actor.role !== 'participant' && (
            <nav className="sidebar" aria-label="Workspace">
              <p className="nav-heading">WORKSPACE</p>
              {actor.role === 'facilitator' && (
                <button
                  className={tab === 'intake' ? 'nav-item selected' : 'nav-item'}
                  aria-label="Organisation sources"
                  onClick={() => navigate('intake')}
                >
                  <FileUp size={18} />
                  <span>
                    <span className="wide-label">Organisation </span>sources
                  </span>
                </button>
              )}
              {actor.role === 'facilitator' && view && (
                <button
                  className={
                    tab === 'profile' || tab === 'activity' ? 'nav-item selected' : 'nav-item'
                  }
                  aria-label="Organisation profile"
                  onClick={() => navigate('profile')}
                >
                  <FileText size={18} />
                  <span>
                    <span className="wide-label">Organisation </span>profile
                  </span>
                </button>
              )}
              {actor.role === 'facilitator' && (
                <button
                  className={tab === 'packages' ? 'nav-item selected' : 'nav-item'}
                  aria-label="Prepare the exercise"
                  onClick={() => navigate('packages')}
                >
                  <ShieldCheck size={18} />
                  <span>
                    Prepare<span className="wide-label"> the exercise</span>
                  </span>
                </button>
              )}
              <button
                className={tab === 'exercises' ? 'nav-item selected' : 'nav-item'}
                onClick={() => navigate('exercises')}
              >
                <Inbox size={18} />
                <span>Exercises</span>
              </button>
            </nav>
          )}
          <main className="main-content">
            {error && (
              <div className="error" role="alert">
                <TriangleAlert size={18} />
                <span>{error}</span>
                <button
                  className="icon-button"
                  title="Refresh workspace"
                  aria-label="Refresh workspace"
                  onClick={() => void restoreSession()}
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            )}
            {actor.role === 'participant' || tab === 'exercises' ? (
              <ExerciseWorkspace key={actor.id} actor={actor} onSessionExpired={expireSession} />
            ) : tab === 'packages' ? (
              <PackageWorkspace
                key={actor.id}
                onReviewExample={() => navigate('profile', merlionProfileId)}
                onSessionExpired={expireSession}
                onGuardChange={reportPreparation}
              />
            ) : tab === 'intake' ? (
              <IntakeWorkspace
                key={actor.id}
                onSessionExpired={expireSession}
                onGuardChange={reportPreparation}
              />
            ) : !view || !profile ? (
              <section className="empty-state">
                <FileText size={32} />
                <h1>No organisation profile</h1>
                <button className="secondary" onClick={() => void restoreSession()}>
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </section>
            ) : (
              <>
                <div className="breadcrumb">
                  Preparation
                  <ChevronRight size={14} />
                  {tab === 'profile' ? 'Organisation profile' : 'Activity'}
                  {profiles.length > 1 && (
                    <select
                      aria-label="Organisation to review"
                      value={profile.profileId}
                      disabled={saving}
                      onChange={(event) => void changeProfile(actor, event.target.value)}
                    >
                      {profiles.map((item) => (
                        <option key={item.profileId} value={item.profileId}>
                          {item.organisationName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {profile.profileId === merlionProfileId && tab === 'profile' && (
                  <div className="example-summary">
                    <div>
                      <strong>Example: ClassHub is unavailable at pick-up</strong>
                      <p>One tuition centre, 26 staff and about 520 students.</p>
                    </div>
                    <button type="button" className="secondary" onClick={() => navigate('intake')}>
                      <FileUp size={16} /> Start with your own sources
                    </button>
                  </div>
                )}
                <div className="page-heading">
                  <div>
                    <div className="title-line">
                      <h1>{profile.organisationName}</h1>
                    </div>
                    <p className="muted">
                      Revision {profile.revisionNumber}
                      <span className="separator">/</span>
                      <strong>Track:</strong> Technical
                      <span className="separator">/</span>
                      {date(profile.createdAt)}
                    </p>
                  </div>
                  <span className={`badge ${view.confirmation ? 'confirmed' : 'pending'}`}>
                    {view.confirmation ? <CheckCircle2 size={15} /> : <CircleHelp size={15} />}
                    {view.confirmation ? 'Confirmed' : 'Awaiting review'}
                  </span>
                </div>
                <div className="page-tabs" role="tablist" aria-label="Profile views">
                  <button
                    role="tab"
                    aria-selected={tab === 'profile'}
                    className={tab === 'profile' ? 'active' : ''}
                    onClick={() => setTab('profile')}
                  >
                    Profile
                  </button>
                  <button
                    role="tab"
                    aria-selected={tab === 'activity'}
                    className={tab === 'activity' ? 'active' : ''}
                    onClick={() => setTab('activity')}
                  >
                    Activity<span className="tab-count">{activity.length}</span>
                  </button>
                </div>
                {tab === 'activity' ? (
                  <section className="activity-section">
                    <h2>Profile activity</h2>
                    {activity.length === 0 ? (
                      <div className="empty-inline">
                        <ActivityIcon size={24} />
                        <p>No confirmations recorded.</p>
                      </div>
                    ) : (
                      <ol className="activity-list">
                        {activity.map((event) => (
                          <li key={event.sequence}>
                            <CheckCircle2 size={20} />
                            <div>
                              <strong>Profile confirmed</strong>
                              <p>{event.actorName} confirmed this profile version.</p>
                              <details>
                                <summary>Version reference</summary>
                                <code>{event.revisionId}</code>
                              </details>
                              <time dateTime={event.occurredAt}>{date(event.occurredAt)}</time>
                            </div>
                            <span className="sequence">#{event.sequence}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                ) : (
                  <div className="review-layout">
                    <section className="profile-section" aria-label="Profile evidence">
                      <div className="evidence-summary">
                        {(Object.keys(statusLabels) as Status[]).map((key) => {
                          const Icon = statusIcons[key];
                          return (
                            <button
                              key={key}
                              aria-pressed={status === key}
                              className={`summary-item ${key} ${status === key ? 'is-filtered' : ''}`}
                              onClick={() => setStatus(status === key ? 'all' : key)}
                            >
                              <span>
                                <Icon size={16} />
                                {statusLabels[key]}
                              </span>
                              <strong>{counts[key]}</strong>
                            </button>
                          );
                        })}
                      </div>
                      <div className="section-heading">
                        <h2>What we know about the organisation</h2>
                        <span className="muted">
                          {filtered.length} of {profile.statements.length} entries
                        </span>
                      </div>
                      <div className="filters">
                        <div className="search-input">
                          <Search size={17} />
                          <input
                            aria-label="Search profile"
                            placeholder="Search profile"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                          />
                          {search && (
                            <button
                              className="icon-button"
                              title="Clear search"
                              aria-label="Clear search"
                              onClick={() => setSearch('')}
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>
                        <label className="category-select">
                          <ListFilter size={17} />
                          <select
                            aria-label="Filter category"
                            value={category}
                            onChange={(event) => setCategory(event.target.value)}
                          >
                            <option value="all">All categories</option>
                            <option value="organisation">Organisation</option>
                            <option value="network">Network</option>
                            <option value="responsibilities">Responsibilities</option>
                            <option value="continuity">Continuity</option>
                          </select>
                        </label>
                      </div>
                      {(status !== 'all' || source !== 'all') && (
                        <div className="filter-state">
                          <span>
                            {status === 'all' ? 'All statuses' : statusLabels[status as Status]}
                            {source !== 'all'
                              ? ` / ${sourceTitle(profile.sources.find((item) => item.id === source)?.title ?? '')}`
                              : ''}
                          </span>
                          <button
                            className="text-button"
                            onClick={() => {
                              setStatus('all');
                              setSource('all');
                            }}
                          >
                            <X size={14} />
                            Clear filters
                          </button>
                        </div>
                      )}
                      <div className="entry-table">
                        <div className="entry-header">
                          <span>Profile entry</span>
                          <span>Recorded value</span>
                          <span>What the sources support</span>
                          <span />
                        </div>
                        {filtered.length === 0 ? (
                          <div className="empty-inline">
                            <Search size={23} />
                            <p>No entries match these filters.</p>
                            <button
                              className="text-button"
                              onClick={() => {
                                setSearch('');
                                setStatus('all');
                                setCategory('all');
                                setSource('all');
                              }}
                            >
                              Reset filters
                            </button>
                          </div>
                        ) : (
                          filtered.map((statement) => {
                            const open = expanded.has(statement.id);
                            const Icon = statusIcons[statement.status];
                            return (
                              <article className="entry" key={statement.id}>
                                <button
                                  className="entry-row"
                                  aria-expanded={open}
                                  aria-controls={`evidence-${statement.id}`}
                                  onClick={() =>
                                    setExpanded((previous) => {
                                      const next = new Set(previous);
                                      if (open) next.delete(statement.id);
                                      else next.add(statement.id);
                                      return next;
                                    })
                                  }
                                >
                                  <span className="entry-label">
                                    <strong>{heading(statement)}</strong>
                                    <span className="category-name">
                                      {optionLabel(statement.category)}
                                    </span>
                                  </span>
                                  <span className={statement.value === null ? 'no-value' : ''}>
                                    {isExample &&
                                    statement.id === 'soc' &&
                                    statement.value ===
                                      'MSSP monitoring; internal IT coordinates response'
                                      ? 'The security provider watches for alerts. The internal IT team coordinates the response.'
                                      : typeof typed.get(statement.id)?.value === 'boolean'
                                        ? typed.get(statement.id)!.value
                                          ? 'Yes'
                                          : 'No'
                                        : (statement.value ??
                                          (statement.status === 'conflict'
                                            ? 'Conflicting source values'
                                            : 'Not supplied'))}
                                  </span>
                                  <span className={`evidence-status ${statement.status}`}>
                                    <Icon size={15} />
                                    {statusLabels[statement.status]}
                                  </span>
                                  <ChevronDown
                                    className={open ? 'chevron open' : 'chevron'}
                                    size={17}
                                  />
                                </button>
                                {open && (
                                  <div className="entry-evidence" id={`evidence-${statement.id}`}>
                                    <p>{statement.explanation}</p>
                                    {heading(statement) !== statement.label && (
                                      <p className="muted">
                                        Recorded wording: {statement.label}
                                        {statement.value === null ? '' : ` / ${statement.value}`}
                                      </p>
                                    )}
                                    {statement.evidence.map((item, index) => (
                                      <div className="source-excerpt" key={index}>
                                        <div>
                                          <FileText size={15} />
                                          <strong>
                                            {sourceTitle(
                                              profile.sources.find(
                                                (source) => source.id === item.sourceId,
                                              )?.title ?? '',
                                            )}
                                          </strong>
                                          <span>{sourceLocation(item.locator)}</span>
                                        </div>
                                        <blockquote>{item.excerpt}</blockquote>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </article>
                            );
                          })
                        )}
                      </div>
                    </section>
                    <aside className="review-sidebar" aria-label="Profile review">
                      <section className="confirmation-section">
                        <div className="section-heading">
                          <h2>Profile review</h2>
                          <ShieldCheck size={20} />
                        </div>
                        <dl className="revision-details">
                          <div>
                            <dt>Profile version</dt>
                            <dd>{profile.revisionNumber}</dd>
                          </div>
                          <div>
                            <dt>Items still uncertain</dt>
                            <dd>
                              {(counts.assumption ?? 0) +
                                (counts.unknown ?? 0) +
                                (counts.conflict ?? 0)}
                            </dd>
                          </div>
                        </dl>
                        {view.confirmation ? (
                          <div className="confirmation-receipt" role="status">
                            <CheckCircle2 size={24} />
                            <strong>Profile confirmed</strong>
                            <span>{view.confirmation.confirmedBy.displayName}</span>
                            <time dateTime={view.confirmation.confirmedAt}>
                              {date(view.confirmation.confirmedAt)}
                            </time>
                            {profile.profileId === merlionProfileId &&
                              profiles[0]?.profileId === merlionProfileId && (
                                <button className="primary" onClick={() => navigate('packages')}>
                                  Prepare the ClassHub example <ArrowRight size={16} />
                                </button>
                              )}
                          </div>
                        ) : (
                          <>
                            <label className="acknowledgement">
                              <input
                                type="checkbox"
                                checked={acknowledged}
                                onChange={(event) => setAcknowledged(event.target.checked)}
                                disabled={saving}
                              />
                              <span>
                                I reviewed {profile.organisationName}, including assumptions,
                                missing information and differences between sources.
                              </span>
                            </label>
                            <button
                              className="primary confirm-button"
                              disabled={!acknowledged || saving}
                              onClick={() => void confirm()}
                            >
                              {saving ? (
                                <LoaderCircle className="spinner" size={17} />
                              ) : (
                                <Check size={17} />
                              )}
                              {saving ? 'Saving...' : 'Confirm profile'}
                            </button>
                          </>
                        )}
                        <details>
                          <summary>Version reference and digital fingerprint</summary>
                          <p className="muted">
                            These identify the exact profile that was reviewed. Confirmation does
                            not settle any remaining unknowns.
                          </p>
                          <p>
                            Version:{' '}
                            <code style={{ overflowWrap: 'anywhere' }}>{profile.revisionId}</code>
                          </p>
                          <p>
                            Digital fingerprint:{' '}
                            <code style={{ overflowWrap: 'anywhere' }}>{view.contentHash}</code>
                          </p>
                        </details>
                      </section>
                      <section className="sources-section">
                        <h2>
                          Source documents <span className="muted">{profile.sources.length}</span>
                        </h2>
                        <ul>
                          {profile.sources.map((item) => (
                            <li key={item.id}>
                              <button
                                aria-pressed={source === item.id}
                                onClick={() => setSource(source === item.id ? 'all' : item.id)}
                              >
                                <FileText size={18} />
                                <span>
                                  <strong>{sourceTitle(item.title)}</strong>
                                  <small>Document type: {documentTypeLabel(item.kind)}</small>
                                  <small>Version {item.version}</small>
                                </span>
                                <ChevronRight size={15} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    </aside>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      )}
    </>
  );
  return (
    <GuardProvider registry={guard}>
      {actor ? (
        <PrivateView actor={actor} onLock={expireSession}>
          {content}
        </PrivateView>
      ) : (
        content
      )}
    </GuardProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
