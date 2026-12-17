import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  FileSearch,
  FileUp,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  ClaimSchema,
  ProfileViewSchema,
  type Evidence,
  type ExerciseNote,
  type ProfileView,
} from '../contracts/profile.js';
import {
  ConfirmIntakeResultSchema,
  IntakeListSchema,
  IntakeViewSchema,
  type GuidedAnswers,
  type Intake,
  type IntakeView,
  type PlanReview,
  type UploadSource,
} from '../contracts/intake.js';
import { aimQuestions } from '../contracts/intake-guidance.js';
import { claimChecks } from '../contracts/reconciliation.js';
import { decisionPassages } from '../contracts/decision-passages.js';
import { IntakeChecks, statementText } from './intake-checks.js';
import { PlanChanges } from './plan-changes.js';
import { ApiError, request } from './api.js';
import { AimQuestions, ExerciseNotes } from './exercise-notes.js';
import { IntakeAnswers } from './intake-answers.js';
import { documentTypeLabel, optionLabel, sourceTitle } from './exercise-format.js';

type Guard = 'dirty' | 'pending' | null;
type Command = { path: string; body: unknown; confirmation?: boolean };
const labels = { pending: 'Pending', accepted: 'Accepted', rejected: 'Rejected' };
const entityKinds = [
  'unclassified',
  'system',
  'service',
  'role',
  'third-party',
  'zone',
  'data',
] as const;
const statuses = ['fact', 'proposal', 'assumption', 'unknown', 'conflict'] as const;
const relations = new Set([
  'diagram-link',
  'connects-to',
  'depends-on',
  'owned-by',
  'supported-by',
  'backup-to',
  'identity-sync-to',
  'access-to',
  'monitored-by',
  'uses-data',
  'payment-request-via',
  'authorises-payments-for',
]);
const numeric = new Set([
  'quantity',
  'rto-hours',
  'rpo-hours',
  'recovery-priority',
  'backup-retention-days',
]);
const booleans = new Set(['mfa', 'backup-isolation', 'restore-tested']);
const predicates = ClaimSchema.properties.predicate.anyOf.map((item) => item.const);

function reviewQuestion(question: string): string {
  if (
    question ===
    'What are the proposed service RTO/RPO targets, and what evidence supports feasibility?'
  )
    return 'How quickly should work restart, how much recent work could be lost, and what suggests these targets are achievable?';
  if (
    question === 'Which business services must continue, and what is each minimum service outcome?'
  )
    return 'Which activities must continue, and what is the minimum the team needs to be able to do?';
  if (
    question ===
    'Which third parties support the services, and what authority or service limits apply?'
  )
    return 'Which outside providers help, and what can they do without asking for approval?';
  const matched =
    /^(.*): what evidence establishes (rto-hours|rpo-hours|recovery-priority|depends-on), or why should it remain unresolved\?$/.exec(
      question,
    );
  if (matched)
    return `${matched[1]}: what do the sources say about ${optionLabel(matched[2]!).toLowerCase()}? Leave this open if they do not say.`;
  return question;
}

export function IntakeWorkspace({
  onSessionExpired,
  onGuardChange,
}: {
  onSessionExpired: () => void;
  onGuardChange: (guard: Guard) => void;
}) {
  const [list, setList] = useState<
    { id: string; organisationName: string; revision: number; confirmed: boolean }[]
  >([]);
  const [view, setView] = useState<IntakeView | null>(null);
  const [edit, setEdit] = useState<Intake | null>(null);
  const [tab, setTab] = useState<'sources' | 'entities' | 'checks' | 'claims' | 'review'>(
    'sources',
  );
  const checks = useMemo(() => (edit && !edit.confirmedProfile ? claimChecks(edit) : []), [edit]);
  const passages = useMemo(() => (edit ? decisionPassages(edit) : []), [edit]);
  const checkCount = checks.length + passages.length;
  const [sourceId, setSourceId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [reviewDirty, setDirty] = useState(false);
  const [answers, setAnswers] = useState<GuidedAnswers>({});
  const answering = !!Object.keys(answers).length;
  const [notes, setNotes] = useState<ExerciseNote[]>([]);
  const [planReview, setPlanReview] = useState<PlanReview>([]);
  const dirty = reviewDirty || answering || notes.length > 0 || planReview.length > 0;
  const [pending, setPending] = useState<Command | null>(null);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rationale, setRationale] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [mode, setMode] = useState<'file' | 'guided' | 'answers' | null>(null);
  const [sourceKind, setSourceKind] = useState<UploadSource['kind']>('irp');
  const sourceForm = useRef<HTMLFormElement>(null);
  const evidencePane = useRef<HTMLElement>(null);
  const [published, setPublished] = useState<ProfileView | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    void request(IntakeListSchema, '/api/intakes')
      .then((value) => {
        if (alive.current) setList(value);
      })
      .catch(fail);
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    onGuardChange(pending || reading ? 'pending' : dirty ? 'dirty' : null);
  }, [dirty, pending, reading, onGuardChange]);
  useEffect(() => {
    if (!view || dirty || pending || busy || reading) return;
    let current = true;
    const timer = window.setInterval(() => {
      void request(IntakeViewSchema, `/api/intakes/${view.draft.id}`)
        .then((next) => {
          if (current && alive.current) {
            if (next.draft.revision !== view.draft.revision) accept(next);
            else setView(next);
            setError('');
          }
        })
        .catch((cause) => {
          if (current) fail(cause);
        });
    }, 3000);
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [view?.draft.id, view?.draft.revision, dirty, pending, busy, reading]);
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty || pending || reading) event.preventDefault();
    };
    window.addEventListener('beforeunload', before);
    return () => window.removeEventListener('beforeunload', before);
  }, [dirty, pending, reading]);
  function fail(cause: unknown) {
    if (!alive.current) return;
    if (cause instanceof ApiError && cause.status === 401) {
      onSessionExpired();
      return;
    }
    setError(cause instanceof Error ? cause.message : 'The operation failed.');
  }
  function accept(next: IntakeView) {
    if (view?.draft.id !== next.draft.id) {
      setTab('sources');
      setMode(null);
      setSourceKind('irp');
      setPublished(null);
    }
    setAnswers({});
    setNotes([]);
    setPlanReview([]);
    setView(next);
    setEdit(structuredClone(next.draft));
    setDirty(false);
    setStale(false);
    setRationale('');
    setAcknowledged(false);
    setList((items) => [
      {
        id: next.draft.id,
        organisationName: next.draft.organisationName,
        revision: next.draft.revision,
        confirmed: next.draft.confirmedProfile !== null,
      },
      ...items.filter((item) => item.id !== next.draft.id),
    ]);
    if (!next.draft.sources.some((source) => source.id === sourceId)) {
      setSourceId(next.draft.sources[0]?.id ?? '');
      setUnitId(next.draft.sources[0]?.units[0]?.id ?? '');
    }
  }
  async function load(id: string) {
    if (pending || busy || reading) return;
    if (dirty && !window.confirm('Discard your unsaved changes to the source review?')) return;
    setBusy(true);
    setError('');
    setPublished(null);
    try {
      const next = await request(IntakeViewSchema, `/api/intakes/${id}`);
      if (alive.current) accept(next);
    } catch (cause) {
      fail(cause);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function send(command: Command) {
    if (busy) return;
    setPending(command);
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (command.confirmation) {
        const result = await request(ConfirmIntakeResultSchema, command.path, command.body);
        if (!alive.current) return;
        accept(result.intake);
        setPublished(result.profile);
        setNotice('Profile confirmed.');
      } else {
        const result = await request(IntakeViewSchema, command.path, command.body);
        if (!alive.current) return;
        accept(result);
        // A retry may be the first confirmed success. Keep the selection until then.
        const imported = command.path.endsWith('/sources') && result.draft.sources.at(-1);
        if (command.path.endsWith('/answers')) {
          const source = result.draft.sources.at(-1)!;
          setSourceId(source.id);
          setUnitId(source.units[0]!.id);
          setTab('review');
          setMode(null);
          setNotice('Answers accepted. Profile confirmation is separate.');
        } else if (imported) {
          sourceForm.current?.reset();
          setSourceId(imported.id);
          setUnitId(imported.units[0]?.id ?? '');
          setNotice(`Imported ${sourceTitle(imported.title)}.`);
        } else {
          setNotice(
            result.extractionJob?.status === 'queued'
              ? 'AI suggestions requested. You decide what to keep.'
              : 'Source review draft saved.',
          );
        }
      }
      setPending(null);
    } catch (cause) {
      if (!alive.current) return;
      if (
        cause instanceof ApiError &&
        [400, 401, 403, 404, 409, 413, 429, 502, 503].includes(cause.status)
      ) {
        setPending(null);
        if (cause.status === 409) setStale(true);
        if (cause.status === 403 || cause.status === 404) {
          setView(null);
          setEdit(null);
          setAnswers({});
          setNotes([]);
          setPlanReview([]);
          setDirty(false);
          setSourceId('');
          setUnitId('');
        }
      }
      fail(cause);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  function command(action: string, extra: Record<string, unknown> = {}): Command {
    return {
      path: `/api/intakes/${view!.draft.id}/${action}`,
      body: {
        commandId: crypto.randomUUID(),
        expectedRevision: view!.draft.revision,
        expectedHash: view!.contentHash,
        ...extra,
      },
      confirmation: action === 'confirm',
    };
  }
  function update(change: (draft: Intake) => void) {
    if (!edit || pending || busy || reading || stale || edit.confirmedProfile) return false;
    if (
      planReview.length &&
      !window.confirm('Editing this draft clears the selected reasons for plan changes. Continue?')
    )
      return false;
    setPlanReview([]);
    const next = structuredClone(edit);
    change(next);
    setEdit(next);
    setDirty(true);
    setAcknowledged(false);
    setNotice('');
    return true;
  }
  const source = edit?.sources.find((item) => item.id === sourceId);
  const unit = source?.units.find((item) => item.id === unitId);
  const selectedEvidence = (): Evidence[] =>
    source && unit
      ? [{ sourceId: source.id, locator: unit.locator, excerpt: unit.text.slice(0, 1000) }]
      : [];
  const unavailable = busy || reading || !!pending || stale || !!edit?.confirmedProfile;
  const locked = unavailable || notes.length > 0;
  const pendingDecisions = edit
    ? [...edit.entities, ...edit.claims].filter((item) => item.review === 'pending').length
    : 0;
  const reviewLocked =
    unavailable || reviewDirty || answering || checks.length > 0 || pendingDecisions > 0;
  const changes = view?.planChanges ?? [];
  const completeReview = changes.every(({ original }) =>
    planReview.some((item) => item.claimId === original.id),
  );
  const prompts = view ? aimQuestions(view.draft) : [];
  const otherQuestions = view?.questions.filter(
    (question) => !prompts.some((prompt) => prompt.question === question),
  );
  const completeNotes = prompts.every(({ topic }) =>
    notes.some(
      (note) => note.topic === topic && (note.status !== 'reported' || note.detail.trim()),
    ),
  );
  const focusEvidence = (references: Evidence[]) => {
    const reference = references[0];
    if (!reference || !edit) return;
    const target = edit.sources.find((item) => item.id === reference.sourceId);
    setSourceId(reference.sourceId);
    setUnitId(target?.units.find((item) => item.locator === reference.locator)?.id ?? '');
    requestAnimationFrame(() => {
      evidencePane.current?.querySelector('pre')?.scrollIntoView({ block: 'nearest' });
    });
  };
  function openStatement(id: string) {
    setTab('claims');
    requestAnimationFrame(() => {
      const detail = document.getElementById('statement-' + id);
      if (detail instanceof HTMLDetailsElement) {
        detail.open = true;
        detail.querySelector('summary')?.focus();
        detail.scrollIntoView({ block: 'start' });
      }
    });
  }
  function addEvidence(previous: Evidence[]): Evidence[] {
    const selected = selectedEvidence()[0];
    if (!selected) {
      setError('No source passage is selected.');
      return previous;
    }
    return previous.some(
      (item) => item.sourceId === selected.sourceId && item.locator === selected.locator,
    )
      ? previous
      : [...previous, selected];
  }
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || dirty || (mode !== 'file' && mode !== 'guided')) return;
    const form = new FormData(event.currentTarget);
    let format: UploadSource['format'] = 'guided';
    let content = String(form.get('guided') ?? '');
    const nextCommand = command('sources');
    if (mode === 'file') {
      const file = form.get('file');
      if (!(file instanceof File) || !file.size || file.size > 4 * 1024 * 1024) {
        setError('Choose a supported file no larger than 4 MiB.');
        return;
      }
      const name = file.name.toLowerCase();
      format = name.endsWith('.svg')
        ? 'drawio-svg'
        : name.endsWith('.md') || name.endsWith('.txt')
          ? 'text'
          : name.endsWith('.docx')
            ? 'docx'
            : name.endsWith('.pdf')
              ? 'pdf'
              : 'drawio';
      setReading(true);
      try {
        content = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1]!);
          reader.onerror = () => reject(new Error('The source file could not be read.'));
          reader.readAsDataURL(file);
        });
      } catch (cause) {
        fail(cause);
        return;
      } finally {
        if (alive.current) setReading(false);
      }
      if (!alive.current) return;
    }
    nextCommand.body = {
      ...(nextCommand.body as Record<string, unknown>),
      title: String(form.get('title')),
      version: String(form.get('version')),
      kind: mode === 'guided' ? 'setup' : sourceKind,
      format,
      content,
      synthetic: true,
    };
    void send(nextCommand);
  }
  function evidenceButtons(references: Evidence[]) {
    return (
      <button
        type="button"
        className="icon-button"
        title="View source evidence"
        aria-label="View source evidence"
        onClick={() => focusEvidence(references)}
        disabled={!references.length}
      >
        <FileSearch size={17} />
      </button>
    );
  }
  async function download() {
    if (!edit?.confirmedProfile) return;
    try {
      const ref = edit.confirmedProfile;
      const snapshot =
        published ??
        (await request(
          ProfileViewSchema,
          `/api/profiles/${ref.profileId}/revisions/${ref.revisionId}`,
        ));
      if (!alive.current) return;
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }),
      );
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${ref.profileId}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      fail(cause);
    }
  }
  return (
    <section className="intake-workspace">
      <div className="page-heading">
        <div>
          <p className="eyebrow">PREPARATION</p>
          <h1>Organisation sources</h1>
        </div>
      </div>
      {error && (
        <div className="error" role="alert">
          <TriangleAlert size={18} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <p className="run-notice" role="status">
          <CheckCircle2 size={17} />
          {notice}
        </p>
      )}
      {pending && !busy && (
        <div className="run-actions">
          <span>Request outcome not confirmed.</span>
          <button className="secondary" onClick={() => void send(pending)}>
            <RefreshCw size={16} />
            Retry same request
          </button>
        </div>
      )}
      {list.length > 0 && (
        <div className="intake-picker">
          <label>
            Source review draft
            <select
              aria-label="Source review draft"
              value={view?.draft.id ?? ''}
              disabled={busy || !!pending}
              onChange={(event) => void load(event.target.value)}
            >
              <option value="" disabled>
                Choose a draft
              </option>
              {list.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.organisationName} / revision {item.revision}
                  {item.confirmed ? ' / confirmed' : ''}
                </option>
              ))}
            </select>
          </label>
          <button
            className="icon-button"
            title="Refresh source review draft"
            aria-label="Refresh source review draft"
            disabled={!view || busy || !!pending}
            onClick={() => void load(view!.draft.id)}
          >
            <RefreshCw size={18} />
          </button>
        </div>
      )}
      <details className="intake-create" open={!view}>
        <summary>New source review draft</summary>
        <form
          className="intake-create-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (dirty || pending || reading) return;
            const form = new FormData(event.currentTarget);
            void send({
              path: '/api/intakes',
              body: {
                commandId: crypto.randomUUID(),
                organisationName: String(form.get('name')),
                exerciseAim: String(form.get('aim')).trim(),
                synthetic: true,
              },
            });
          }}
        >
          <label>
            What do you want the team to achieve in this exercise?
            <textarea
              name="aim"
              required
              maxLength={300}
              rows={2}
              placeholder="For example, agree who can reopen bookings and what they need to check."
            />
          </label>
          <label>
            Organisation name
            <input name="name" required maxLength={120} />
          </label>
          <label className="acknowledgement">
            <input type="checkbox" required />
            This is an exercise organisation, not a real company profile.
          </label>
          <button className="secondary" disabled={busy || reading || dirty || !!pending}>
            <Plus size={16} />
            Create draft
          </button>
        </form>
      </details>
      {view && edit && (
        <>
          <div className="intake-heading">
            <h2>{edit.organisationName}</h2>
            <span className={`badge ${edit.confirmedProfile ? 'confirmed' : 'pending'}`}>
              {edit.confirmedProfile ? 'Confirmed profile' : `Revision ${view.draft.revision}`}
            </span>
            {dirty && <span className="badge pending">Unsaved review</span>}
          </div>
          {edit.exerciseAim && (
            <p>
              <strong>Exercise aim: </strong>
              {edit.exerciseAim}
            </p>
          )}
          <div className="page-tabs" role="tablist" aria-label="Source review views">
            {(['sources', 'entities', 'checks', 'claims', 'review'] as const).map((name) =>
              name === 'checks' && !checkCount && tab !== name ? null : (
                <button
                  key={name}
                  role="tab"
                  aria-selected={tab === name}
                  className={tab === name ? 'active' : ''}
                  disabled={answering && name !== 'sources'}
                  onClick={() => setTab(name)}
                >
                  {name === 'sources'
                    ? `Sources (${edit.sources.length})`
                    : name === 'entities'
                      ? `People and resources (${edit.entities.length})`
                      : name === 'checks'
                        ? `Source checks (${checkCount})`
                        : name === 'claims'
                          ? `Statements (${edit.claims.length})`
                          : 'Review'}
                </button>
              ),
            )}
          </div>
          <div className={edit.sources.length ? 'intake-columns' : 'intake-start'}>
            <div className="intake-content">
              {tab === 'sources' && (
                <>
                  {!edit.confirmedProfile && (
                    <>
                      <h3>How would you like to prepare?</h3>
                      <p>
                        A network diagram and incident response plan are both optional. Use
                        fictional details only.
                      </p>
                      <div className="page-tabs" role="tablist" aria-label="Source mode">
                        {(['answers', 'file', 'guided'] as const).map((choice) =>
                          choice === 'answers' && !edit.exerciseAim ? null : (
                            <button
                              key={choice}
                              type="button"
                              role="tab"
                              aria-selected={mode === choice}
                              className={mode === choice ? 'active' : ''}
                              disabled={locked || (dirty && mode !== choice)}
                              onClick={() => {
                                if (choice === mode) return;
                                setMode(choice);
                                setSourceKind(choice === 'file' ? 'irp' : 'setup');
                              }}
                            >
                              {choice === 'answers'
                                ? 'Guided answers: shared files'
                                : choice === 'file'
                                  ? 'Document'
                                  : 'Written account'}
                            </button>
                          ),
                        )}
                      </div>
                    </>
                  )}
                  {mode === 'answers' && !edit.confirmedProfile && (
                    <IntakeAnswers
                      draft={edit}
                      answers={answers}
                      locked={locked || reviewDirty || planReview.length > 0}
                      change={(next) => {
                        setNotice('');
                        setAnswers(next);
                      }}
                      submit={(visible) =>
                        void send(
                          command('answers', {
                            answers: visible,
                            reviewedAnswers: true,
                            synthetic: true,
                          }),
                        )
                      }
                    />
                  )}
                  {(mode === 'file' || mode === 'guided') && !edit.confirmedProfile && (
                    <form
                      key={edit.id + mode}
                      ref={sourceForm}
                      className="intake-form"
                      onSubmit={(event) => void upload(event)}
                    >
                      <fieldset disabled={locked || dirty}>
                        <legend>Add a source for this fictional organisation</legend>
                        <label>
                          Source title
                          <input name="title" required maxLength={120} />
                        </label>
                        <div className="intake-pair">
                          <label>
                            Version
                            <input name="version" required maxLength={30} defaultValue="draft-1" />
                          </label>
                          <label>
                            Document type
                            <select
                              name="kind"
                              aria-label="Document type"
                              disabled={mode === 'guided'}
                              value={sourceKind}
                              onChange={(event) =>
                                setSourceKind(event.target.value as UploadSource['kind'])
                              }
                            >
                              {(['network', 'irp', 'bcp', 'bia', 'drp', 'setup'] as const).map(
                                (kind) => (
                                  <option key={kind} value={kind}>
                                    {documentTypeLabel(kind)}
                                  </option>
                                ),
                              )}
                            </select>
                          </label>
                        </div>
                        <label className="acknowledgement">
                          <input type="checkbox" key={mode} required />
                          This source contains exercise material only, not real company or personal
                          information.
                        </label>
                        {mode === 'file' ? (
                          <label>
                            Source file
                            <span className="muted" id="source-formats">
                              {sourceKind === 'network'
                                ? 'PDF with selectable text or editable draw.io diagram'
                                : 'PDF, Word (.docx), Markdown or plain text'}{' '}
                              (up to 4 MiB)
                            </span>
                            <input
                              name="file"
                              type="file"
                              aria-label="Source file"
                              aria-describedby="source-formats"
                              required
                              accept={
                                sourceKind === 'network'
                                  ? '.drawio,.xml,.svg,.pdf'
                                  : '.docx,.pdf,.md,.txt'
                              }
                            />
                          </label>
                        ) : (
                          <label>
                            What was reported, and by whom?
                            <textarea name="guided" required maxLength={20000} rows={6} />
                          </label>
                        )}
                        <button className="primary" type="submit">
                          {busy ? (
                            <LoaderCircle className="spinner" size={17} />
                          ) : (
                            <FileUp size={17} />
                          )}
                          Import source
                        </button>
                      </fieldset>
                    </form>
                  )}
                  {edit.sources.map((item) => (
                    <div className="intake-source-row" key={item.id}>
                      <strong>{sourceTitle(item.title)}</strong>
                      <span>Document type: {documentTypeLabel(item.kind)}</span>
                      <span>
                        Version {item.version} / {item.units.length} source{' '}
                        {item.units.length === 1 ? 'passage' : 'passages'}
                      </span>
                      <details>
                        <summary>File details</summary>
                        <p>Format: {item.format}</p>
                        <p>
                          Digital fingerprint of this file:{' '}
                          <code style={{ overflowWrap: 'anywhere' }}>{item.contentHash}</code>
                        </p>
                      </details>
                    </div>
                  ))}
                  {edit.sources.length > 0 && !edit.confirmedProfile && (
                    <div className="run-actions">
                      <button
                        className="secondary"
                        disabled={
                          locked ||
                          dirty ||
                          !view.extractionAvailable ||
                          !edit.sources.length ||
                          ['queued', 'running'].includes(view.extractionJob?.status ?? '')
                        }
                        title={
                          view.extractionAvailable
                            ? 'Ask AI to suggest items from the sources'
                            : 'AI is offline. You can still review the sources yourself.'
                        }
                        onClick={() => {
                          if (
                            window.confirm(
                              `Send all ${edit.sources.length} sources to Codex using your ChatGPT subscription allowance? You must check each suggestion before it can be used.`,
                            )
                          )
                            void send(command('extract'));
                        }}
                      >
                        <Sparkles size={16} />
                        Suggest items with AI
                      </button>
                      <span className="muted">
                        {view.extractionAvailable
                          ? 'AI available through your ChatGPT subscription'
                          : 'AI is offline. Manual review is still available.'}
                      </span>
                    </div>
                  )}
                  {view.extractionJob && (
                    <div role="status" className="intake-source-row">
                      <strong>
                        {['queued', 'running'].includes(view.extractionJob.status) && (
                          <LoaderCircle size={16} />
                        )}{' '}
                        AI suggestions: {optionLabel(view.extractionJob.status)}
                      </strong>
                      <span>{view.extractionJob.message}</span>
                      <details className="muted">
                        <summary>AI request details</summary>
                        Source revision {view.extractionJob.requestedRevision} /{' '}
                        {view.extractionJob.inputTokens ?? 'unavailable'} input tokens /{' '}
                        {view.extractionJob.outputTokens ?? 'unavailable'} output tokens
                      </details>
                    </div>
                  )}
                </>
              )}
              {tab === 'entities' && (
                <>
                  <div className="run-actions">
                    <button
                      className="secondary"
                      disabled={locked || !unit}
                      onClick={() =>
                        update((draft) => {
                          draft.entities.push({
                            id: `entity-${crypto.randomUUID()}`,
                            kind: 'unclassified',
                            name: unit!.text.split('\n')[0]!.slice(0, 160),
                            evidence: selectedEvidence(),
                            review: 'pending',
                          });
                        })
                      }
                    >
                      <Plus size={16} />
                      Add a person or resource
                    </button>
                  </div>
                  {edit.entities.map((entity, index) => (
                    <div className="intake-entity" key={entity.id}>
                      <label>
                        Item name
                        <input
                          aria-label={`Item name ${index + 1}`}
                          maxLength={160}
                          value={entity.name}
                          disabled={locked}
                          onChange={(event) =>
                            update((draft) => {
                              draft.entities[index]!.name = event.target.value;
                            })
                          }
                        />
                      </label>
                      <label>
                        Type of item
                        <select
                          aria-label={`Item type ${index + 1}`}
                          value={entity.kind}
                          disabled={locked}
                          onChange={(event) =>
                            update((draft) => {
                              draft.entities[index]!.kind = event.target
                                .value as typeof entity.kind;
                            })
                          }
                        >
                          {entityKinds.map((kind) => (
                            <option key={kind} value={kind}>
                              {optionLabel(kind)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Decision
                        <select
                          aria-label={`Item review decision ${index + 1}`}
                          value={entity.review}
                          disabled={locked}
                          onChange={(event) =>
                            update((draft) => {
                              draft.entities[index]!.review = event.target
                                .value as typeof entity.review;
                            })
                          }
                        >
                          {Object.entries(labels).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {evidenceButtons(entity.evidence)}
                      <button
                        className="icon-button"
                        title="Add selected evidence"
                        aria-label={`Add evidence to item ${index + 1}`}
                        disabled={locked || !unit || entity.evidence.length >= 10}
                        onClick={() =>
                          update((draft) => {
                            draft.entities[index]!.evidence = addEvidence(entity.evidence);
                          })
                        }
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  ))}
                </>
              )}
              {tab === 'checks' && (
                <IntakeChecks
                  draft={edit}
                  checks={checks}
                  passages={passages}
                  locked={locked}
                  focus={focusEvidence}
                  update={update}
                  openStatement={openStatement}
                />
              )}
              {tab === 'claims' && (
                <>
                  <div className="run-actions">
                    <button
                      className="secondary"
                      disabled={locked || !edit.entities.length}
                      onClick={() =>
                        update((draft) => {
                          draft.claims.push({
                            id: `claim-${crypto.randomUUID()}`,
                            subjectId: draft.entities[0]!.id,
                            predicate: 'description',
                            objectId: null,
                            value: null,
                            status: 'unknown',
                            explanation: 'Not established by the supplied evidence.',
                            evidence: selectedEvidence(),
                            review: 'pending',
                          });
                        })
                      }
                    >
                      <Plus size={16} />
                      Add a statement
                    </button>
                  </div>
                  {edit.claims.map((claim, index) => (
                    <div className="statement-row" key={claim.id}>
                      <details className="intake-claim" id={'statement-' + claim.id}>
                        <summary>
                          {statementText(edit, claim)}
                          {checks.some((check) => check.claimId === claim.id) && (
                            <span className="badge pending">Check source</span>
                          )}
                        </summary>
                        <fieldset className="intake-form" disabled={locked}>
                          <label>
                            Who or what is this about?
                            <select
                              aria-label={`Statement subject ${index + 1}`}
                              value={claim.subjectId}
                              onChange={(event) =>
                                update((draft) => {
                                  draft.claims[index]!.subjectId = event.target.value;
                                })
                              }
                            >
                              {edit.entities.map((entity) => (
                                <option value={entity.id} key={entity.id}>
                                  {entity.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            What does this describe?
                            <select
                              aria-label={`Statement topic ${index + 1}`}
                              value={claim.predicate}
                              onChange={(event) =>
                                update((draft) => {
                                  const c = draft.claims[index]!;
                                  c.predicate = event.target.value as typeof c.predicate;
                                  c.status = 'unknown';
                                  c.value = null;
                                  c.objectId = null;
                                })
                              }
                            >
                              {predicates.map((predicate) => (
                                <option key={predicate} value={predicate}>
                                  {optionLabel(predicate)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            What do the sources support?
                            <select
                              aria-label={`Statement evidence status ${index + 1}`}
                              value={claim.status}
                              onChange={(event) =>
                                update((draft) => {
                                  const c = draft.claims[index]!;
                                  c.status = event.target.value as typeof c.status;
                                  c.objectId = null;
                                  c.value = null;
                                })
                              }
                            >
                              {statuses.map((status) => (
                                <option key={status} value={status}>
                                  {optionLabel(status)}
                                </option>
                              ))}
                            </select>
                          </label>
                          {!['unknown', 'conflict'].includes(claim.status) &&
                            (relations.has(claim.predicate) ? (
                              <label>
                                Related person or resource
                                <select
                                  aria-label={`Statement related item ${index + 1}`}
                                  value={claim.objectId ?? ''}
                                  onChange={(event) =>
                                    update((draft) => {
                                      draft.claims[index]!.objectId = event.target.value || null;
                                    })
                                  }
                                >
                                  <option value="">Choose a person or resource</option>
                                  {edit.entities.map((entity) => (
                                    <option key={entity.id} value={entity.id}>
                                      {entity.name}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            ) : booleans.has(claim.predicate) ? (
                              <label>
                                Answer recorded in the statement
                                <select
                                  aria-label={`Statement value ${index + 1}`}
                                  value={
                                    typeof claim.value === 'boolean' ? String(claim.value) : ''
                                  }
                                  onChange={(event) =>
                                    update((draft) => {
                                      const answer = event.target.value;
                                      draft.claims[index]!.value =
                                        answer === '' ? null : answer === 'true';
                                    })
                                  }
                                >
                                  <option value="">Choose an answer</option>
                                  <option value="true">Yes</option>
                                  <option value="false">No</option>
                                </select>
                              </label>
                            ) : (
                              <label>
                                Value
                                <input
                                  aria-label={`Statement value ${index + 1}`}
                                  type={numeric.has(claim.predicate) ? 'number' : 'text'}
                                  min={0}
                                  max={1000000}
                                  step="any"
                                  maxLength={1000}
                                  value={String(claim.value ?? '')}
                                  onChange={(event) =>
                                    update((draft) => {
                                      draft.claims[index]!.value = numeric.has(claim.predicate)
                                        ? event.target.value === ''
                                          ? null
                                          : Number(event.target.value)
                                        : event.target.value;
                                    })
                                  }
                                />
                              </label>
                            ))}
                          <label>
                            Explanation
                            <textarea
                              aria-label={`Statement explanation ${index + 1}`}
                              maxLength={1000}
                              value={claim.explanation}
                              onChange={(event) =>
                                update((draft) => {
                                  draft.claims[index]!.explanation = event.target.value;
                                })
                              }
                            />
                          </label>
                          <button
                            className="secondary"
                            disabled={!unit || claim.evidence.length >= 10}
                            onClick={() =>
                              update((draft) => {
                                draft.claims[index]!.evidence = addEvidence(claim.evidence);
                              })
                            }
                          >
                            <Plus size={16} />
                            Add selected evidence
                          </button>
                        </fieldset>
                        <ul className="intake-evidence">
                          {claim.evidence.map((reference, n) => (
                            <li key={`${reference.sourceId}-${n}`}>
                              <label>
                                Source quote
                                <textarea
                                  aria-label={`Quote ${n + 1} for statement ${index + 1}`}
                                  value={reference.excerpt}
                                  maxLength={1000}
                                  rows={3}
                                  disabled={locked}
                                  onChange={(event) =>
                                    update((draft) => {
                                      const item = draft.claims[index]!;
                                      item.evidence[n] = {
                                        ...reference,
                                        excerpt: event.target.value,
                                      };
                                      item.review = 'pending';
                                    })
                                  }
                                />
                              </label>
                              <span>{reference.locator}</span>
                              {evidenceButtons([reference])}
                              <button
                                className="icon-button"
                                title="Remove evidence reference"
                                aria-label={`Remove evidence ${n + 1} from statement ${index + 1}`}
                                disabled={locked}
                                onClick={() =>
                                  update((draft) => {
                                    draft.claims[index]!.evidence.splice(n, 1);
                                  })
                                }
                              >
                                <X size={15} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      </details>
                      <select
                        aria-label={`Statement review decision ${index + 1}`}
                        value={claim.review}
                        disabled={locked}
                        onChange={(event) =>
                          update((draft) => {
                            draft.claims[index]!.review = event.target.value as typeof claim.review;
                          })
                        }
                      >
                        {Object.entries(labels).map(([value, label]) => (
                          <option
                            key={value}
                            value={value}
                            disabled={
                              value === 'accepted' &&
                              checks.some((check) => check.claimId === claim.id)
                            }
                          >
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </>
              )}
              {tab === 'review' && (
                <>
                  <h3>{view.questions.length ? 'Questions still to resolve' : 'Profile review'}</h3>
                  <label>
                    Organisation name
                    <input
                      value={edit.organisationName}
                      maxLength={120}
                      disabled={locked}
                      onChange={(event) =>
                        update((draft) => {
                          draft.organisationName = event.target.value;
                        })
                      }
                    />
                  </label>
                  {!reviewDirty && !!otherQuestions?.length && (
                    <ul className="run-references">
                      {otherQuestions.map((question) => (
                        <li key={question}>{reviewQuestion(question)}</li>
                      ))}
                    </ul>
                  )}
                  <p className="intake-counts">
                    <span>
                      People and resources kept:{' '}
                      {edit.entities.filter((item) => item.review === 'accepted').length}
                    </span>
                    <span>
                      Statements kept:{' '}
                      {edit.claims.filter((item) => item.review === 'accepted').length}
                    </span>
                    {pendingDecisions > 0 && <strong>Awaiting review: {pendingDecisions}</strong>}
                  </p>
                  {!reviewDirty && !pendingDecisions && !checks.length && changes.length > 0 && (
                    <PlanChanges
                      draft={edit}
                      changes={changes}
                      decisions={edit.planReview ?? planReview}
                      change={(next) => {
                        setPlanReview(next);
                        setAcknowledged(false);
                      }}
                      locked={locked || answering}
                      edit={openStatement}
                      restore={(original) => {
                        const restored = update((next) => {
                          const index = next.claims.findIndex((item) => item.id === original.id);
                          next.claims[index] = { ...structuredClone(original), review: 'pending' };
                        });
                        if (restored) openStatement(original.id);
                      }}
                      focus={focusEvidence}
                    />
                  )}
                  <ExerciseNotes notes={edit.exerciseNotes} />
                  {!edit.confirmedProfile ? (
                    <>
                      {!reviewDirty && !pendingDecisions && !checks.length && completeReview && (
                        <AimQuestions
                          questions={prompts}
                          notes={notes}
                          locked={reviewLocked}
                          change={(next) => {
                            setNotes(next);
                            setAcknowledged(false);
                          }}
                        />
                      )}
                      <label className="acknowledgement">
                        <input
                          type="checkbox"
                          checked={acknowledged}
                          disabled={reviewLocked || !completeNotes || !completeReview}
                          onChange={(event) => setAcknowledged(event.target.checked)}
                        />
                        The reviewer has checked the sources, assumptions and open questions.
                        Estimates remain unconfirmed.
                        {!!prompts.length &&
                          ' The planning notes contain no real company or personal information.'}
                      </label>
                      <div className="run-actions">
                        <button
                          className="primary"
                          disabled={
                            reviewLocked || !completeReview || !completeNotes || !acknowledged
                          }
                          onClick={() =>
                            void send(
                              command('confirm', {
                                acknowledgeUncertainties: true,
                                ...(notes.length ? { exerciseNotes: notes } : {}),
                                ...(planReview.length ? { planReview } : {}),
                              }),
                            )
                          }
                        >
                          <Check size={16} />
                          Confirm profile
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="run-actions">
                      <button className="secondary" onClick={() => void download()}>
                        <Download size={16} />
                        Export confirmed profile
                      </button>
                    </div>
                  )}
                  <details className="intake-review-history">
                    <summary>Source review history</summary>
                    <ol className="intake-history">
                      {view.events.map((event) => (
                        <li key={event.revision}>
                          <strong>
                            Revision {event.revision} / {optionLabel(event.action)}
                          </strong>
                          <span>
                            {event.actorName} / {new Date(event.at).toLocaleString('en-SG')}
                          </span>
                          <p>{event.rationale}</p>
                        </li>
                      ))}
                    </ol>
                  </details>
                </>
              )}
              {reviewDirty && (
                <form
                  className="intake-save intake-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void send(
                      command('review', {
                        organisationName: edit.organisationName,
                        entities: edit.entities,
                        claims: edit.claims,
                        rationale,
                      }),
                    );
                  }}
                >
                  <label>
                    Reason for these changes
                    <textarea
                      required
                      maxLength={1000}
                      value={rationale}
                      disabled={locked}
                      onChange={(event) => setRationale(event.target.value)}
                    />
                  </label>
                  <button className="primary" disabled={locked || !rationale.trim()}>
                    <Save size={16} />
                    Save review
                  </button>
                </form>
              )}
            </div>
            {edit.sources.length > 0 && (
              <aside className="intake-source-pane" ref={evidencePane} aria-label="Source evidence">
                <h3>Source evidence</h3>
                <label>
                  Evidence source
                  <select
                    aria-label="Evidence source"
                    value={sourceId}
                    onChange={(event) => {
                      const next = edit.sources.find((item) => item.id === event.target.value);
                      setSourceId(event.target.value);
                      setUnitId(next?.units[0]?.id ?? '');
                    }}
                  >
                    <option value="">Choose source</option>
                    {edit.sources.map((item) => (
                      <option key={item.id} value={item.id}>
                        {sourceTitle(item.title)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Passage
                  <select
                    aria-label="Evidence passage"
                    value={unitId}
                    onChange={(event) => setUnitId(event.target.value)}
                  >
                    <option value="">Choose passage</option>
                    {source?.units.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.locator}
                      </option>
                    ))}
                  </select>
                </label>
                {unit && <pre aria-label={unit.locator}>{unit.text}</pre>}
                {source?.warnings.map((warning) => (
                  <p className="intake-warning" key={warning}>
                    {warning}
                  </p>
                ))}
              </aside>
            )}
          </div>
        </>
      )}
    </section>
  );
}
