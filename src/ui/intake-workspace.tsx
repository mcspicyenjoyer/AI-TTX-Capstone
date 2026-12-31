import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSearch,
  FileUp,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  ClaimSchema,
  exerciseNoteLength,
  exerciseNoteLimit,
  ProfileViewSchema,
  type Evidence,
  type ExerciseNote,
  type ProfileView,
} from '../contracts/profile.js';
import {
  ConfirmIntakeResultSchema,
  IntakeListSchema,
  IntakeViewSchema,
  intakeSourceLimit,
  type Interview,
  type Intake,
  type IntakeView,
  type PlanReview,
  type UploadSource,
} from '../contracts/intake.js';
import { PackageTargetSchema } from '../contracts/generation.js';
import { aimQuestions, notesExceedBudget } from '../contracts/intake-guidance.js';
import {
  recheckedItems,
  revisitChangedItems,
  type Suggestion,
} from '../contracts/intake-review.js';
import { claimChecks } from '../contracts/reconciliation.js';
import { decisionPassages } from '../contracts/decision-passages.js';
import { IntakeChecks, statementText } from './intake-checks.js';
import { ProfileReview, SourceMixWarning } from './profile-review.js';
import { PlanChanges } from './plan-changes.js';
import { ApiError, request } from './api.js';
import { useAiReview } from './ai-review.js';
import { AimQuestions, ExerciseNotes } from './exercise-notes.js';
import { IntakeAnswers, type AnswerFields } from './intake-answers.js';
import { IntakeInterview } from './intake-interview.js';
import { SourceEvidence, SourcePreview, quoteFor } from './source-evidence.js';
import { documentTypeLabel, optionLabel, sourceLocation, sourceTitle } from './exercise-format.js';

type Guard = 'dirty' | 'pending' | null;
type Command = { path: string; body: unknown; confirmation?: boolean; reviewHash?: string };
const sourceModes = {
  plan: 'Incident response plan',
  interview: '17 guiding questions',
  file: 'Other documents',
  answers: 'Guided answers',
  guided: 'Written account',
} as const;
type SourceMode = keyof typeof sourceModes;

const exerciseAims = [
  'Practise the incident response plan',
  'Agree who to contact first',
  'Decide who can approve isolation',
  'Keep essential work running',
  'Agree recovery priorities',
  'Verify backups before restarting',
  'Verify changes to payment details',
];

function ExerciseAim({ sharedFiles = false }: { sharedFiles?: boolean }) {
  const [chosen, setAim] = useState('');
  const aims = sharedFiles
    ? exerciseAims.filter(
        (aim) =>
          aim !== 'Practise the incident response plan' &&
          aim !== 'Verify changes to payment details',
      )
    : exerciseAims;
  const aim =
    chosen === 'other' || aims.includes(chosen)
      ? chosen
      : sharedFiles
        ? 'Keep essential work running'
        : exerciseAims[0]!;
  return (
    <>
      <label>
        What do you want the team to achieve in this exercise?
        <select name="aim" value={aim} onChange={(event) => setAim(event.target.value)}>
          {aims.map((option) => (
            <option key={option}>{option}</option>
          ))}
          <option value="other">Other</option>
        </select>
      </label>
      {aim === 'other' && (
        <label>
          Your exercise aim
          <textarea
            name="customAim"
            required
            maxLength={300}
            rows={2}
            placeholder="For example, agree who can reopen bookings and what they need to check."
            onChange={(event) =>
              event.target.setCustomValidity(
                event.target.value.trim() ? '' : 'Enter your exercise aim.',
              )
            }
          />
        </label>
      )}
    </>
  );
}

function initialMode(draft: Intake): SourceMode | null {
  if (draft.confirmedProfile || draft.interviewSourceId) return null;
  if (draft.exerciseAim && draft.interview) return 'interview';
  if (draft.sources.some((s) => s.kind === 'irp')) return null;
  return 'plan';
}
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
type Statement = Intake['claims'][number];

function reviewValues({ organisationName, entities, claims }: Intake) {
  return { organisationName, entities, claims };
}

function needsDetail(status: Statement['status']) {
  return status !== 'unknown' && status !== 'conflict';
}

function missingDetail(item: Statement) {
  if (['fact', 'proposal', 'conflict'].includes(item.status) && !item.evidence.length)
    return 'Add a source quote.';
  if (item.evidence.some((ref) => !ref.excerpt.trim())) return 'Check the empty source quote.';
  if (!item.explanation.trim()) return 'Add an explanation.';
  if (!needsDetail(item.status)) return;
  if (relations.has(item.predicate)) {
    if (!item.objectId) return 'Choose the related person or resource.';
  } else if (item.value === null || (typeof item.value === 'string' && !item.value.trim()))
    return booleans.has(item.predicate) ? 'Choose Yes or No.' : 'Enter a value.';
}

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
  guided,
}: {
  onSessionExpired: () => void;
  onGuardChange: (guard: Guard) => void;
  guided?: {
    id?: string;
    useProfile: (id: string, ref: NonNullable<Intake['confirmedProfile']>) => Promise<void>;
  };
}) {
  const [list, setList] = useState<
    { id: string; organisationName: string; revision: number; confirmed: boolean }[]
  >([]);
  const ai = useAiReview(onSessionExpired);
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
  const [pickedQuote, setPickedQuote] = useState('');
  const [linkedEvidence, setLinkedEvidence] = useState<Evidence | null>(null);
  const [preview, setPreview] = useState<Evidence | null>(null);
  const reviewing = !!guided && tab === 'review';
  const [evidenceVisit, visitEvidence] = useState(0);
  const [expandedItem, setExpandedItem] = useState('');
  const [editingSuggestion, setEditingSuggestion] = useState('');
  const planNext = useRef<HTMLDivElement>(null);
  const missingDetails = useRef<HTMLElement>(null);
  const extractionStatus = useRef<HTMLDivElement>(null);
  const questionsStart = useRef<HTMLDivElement>(null);
  const [reviewDirty, setDirty] = useState(false);
  const [answers, setAnswers] = useState<AnswerFields>({});
  const [interview, setInterview] = useState<Interview | null>(null);
  const answering = !!interview || !!Object.keys(answers).length;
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
  const [mode, setMode] = useState<SourceMode | null>(null);
  const [startingMode, setStartingMode] = useState<'answers' | 'plan'>('plan');
  const [detailsChanged, setDetailsChanged] = useState(false);
  const [otherKind, setOtherKind] = useState<UploadSource['kind']>('network');
  const sourceKind = mode === 'plan' ? 'irp' : mode === 'file' ? otherKind : 'setup';
  const sourceForm = useRef<HTMLFormElement>(null);
  const evidencePane = useRef<HTMLElement>(null);
  const [published, setPublished] = useState<ProfileView | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    if (guided?.id) void load(guided.id);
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
    onGuardChange(
      pending || reading || (guided && busy)
        ? 'pending'
        : dirty || (guided && detailsChanged)
          ? 'dirty'
          : null,
    );
    return () => onGuardChange(null);
  }, [dirty, pending, reading, busy, !!guided, detailsChanged, onGuardChange]);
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
    const latest = next.events.at(-1)?.action;
    setPreview(null);
    setEditingSuggestion('');
    if (view?.draft.id !== next.draft.id) {
      setLinkedEvidence(null);
      setPickedQuote('');
      setExpandedItem('');
      const resumeReview =
        latest === 'reviewed' ||
        (next.scenarioCheck && (latest === 'answers-reviewed' || latest === 'interview-reviewed'));
      setTab(guided && (next.draft.confirmedProfile || resumeReview) ? 'review' : 'sources');
      setMode(initialMode(next.draft));
      setOtherKind('network');
      setPublished(null);
    }
    if (guided && latest === 'proposal-added') setTab('review');
    setAnswers({});
    setDetailsChanged(false);
    setInterview(null);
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
    if (
      guided &&
      (latest === 'proposal-added' || latest === 'reviewed') &&
      [...next.draft.entities, ...next.draft.claims].some((row) => row.review === 'pending')
    ) {
      setLinkedEvidence(null);
      requestAnimationFrame(() => {
        const progress = document.querySelector<HTMLElement>('.profile-progress');
        if (!progress) return;
        window.scrollTo(0, 0);
        progress.focus({ preventScroll: true });
        const first = document.querySelector<HTMLElement>('.profile-group, .profile-separate li');
        if (first && first.getBoundingClientRect().bottom > window.innerHeight)
          progress.scrollIntoView({ block: 'start' });
      });
    }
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
  async function chooseProfile(draft: Intake) {
    if (!guided || !draft.confirmedProfile) return;
    setBusy(true);
    setError('');
    try {
      await guided.useProfile(draft.id, draft.confirmedProfile);
    } catch (cause) {
      fail(cause);
      window.scrollTo(0, 0);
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
        if (guided) {
          setPending(null);
          await chooseProfile(result.intake.draft);
          return;
        }
      } else {
        const result = await request(
          IntakeViewSchema,
          command.path,
          command.body,
          command.reviewHash,
        );
        if (!alive.current) return;
        accept(result);
        if (guided && command.path === '/api/intakes') {
          setMode(startingMode);
          window.scrollTo(0, 0);
        }
        // A retry may be the first confirmed success. Keep the selection until then.
        const imported = command.path.endsWith('/sources') && result.draft.sources.at(-1);
        if (command.path.endsWith('/interview') && !result.draft.interviewSourceId) {
          setNotice('Interview saved in the facilitator draft. No statements added.');
        } else if (command.path.endsWith('/answers') || command.path.endsWith('/interview')) {
          const source = result.draft.sources.at(-1)!;
          setSourceId(source.id);
          setUnitId(source.units[0]!.id);
          const account =
            command.path.endsWith('/interview') && result.draft.interview?.format === 'account';
          setTab(account ? 'sources' : 'review');
          if (guided) window.scrollTo(0, 0);
          setMode(null);
          setNotice(
            guided && !account
              ? 'Answers saved. Check the statements and any open questions.'
              : account
                ? 'Written account added. Review its people, resources and statements before confirmation.'
                : 'Answers accepted. Profile confirmation is separate.',
          );
        } else if (imported) {
          sourceForm.current?.reset();
          setLinkedEvidence(null);
          setPickedQuote('');
          setSourceId(imported.id);
          setUnitId(imported.units[0]?.id ?? '');
          if (imported.kind === 'irp' || guided) {
            setMode(initialMode(result.draft));
            requestAnimationFrame(() => planNext.current?.focus());
          }
          setNotice(`Imported ${sourceTitle(imported.title)}.`);
        } else if (command.path.endsWith('/extract') && result.extractionJob) {
          requestAnimationFrame(() => extractionStatus.current?.focus());
        } else {
          setNotice('Source review draft saved.');
          if (guided && command.path.endsWith('/review')) {
            setTab('review');
            window.scrollTo(0, 0);
          }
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
          setInterview(null);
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
    revisitChangedItems(edit, next);
    setEdit(next);
    setDirty(
      !guided ||
        !!rationale.trim() ||
        !view ||
        JSON.stringify(reviewValues(next)) !== JSON.stringify(reviewValues(view.draft)),
    );
    setAcknowledged(false);
    setNotice('');
    return true;
  }
  function editStatement(index: number, change: (statement: Statement) => void) {
    update((draft) => {
      const item = draft.claims[index]!;
      change(item);
      item.review = 'pending';
    });
  }
  const source = edit?.sources.find((item) => item.id === sourceId);
  const unit = source?.units.find((item) => item.id === unitId);
  const quote = useMemo(() => {
    if (!unit) return '';
    if (linkedEvidence?.sourceId === sourceId && linkedEvidence.locator === unit.locator)
      return linkedEvidence.excerpt;
    return pickedQuote && unit.text.includes(pickedQuote) ? pickedQuote : quoteFor(unit.text);
  }, [unit, sourceId, linkedEvidence, pickedQuote]);
  const selectedEvidence = (): Evidence[] =>
    source && unit && quote ? [{ sourceId: source.id, locator: unit.locator, excerpt: quote }] : [];
  const alreadyLinked = (refs: Evidence[]) =>
    refs.some(
      (e) =>
        e.sourceId === source?.id &&
        e.locator === unit?.locator &&
        e.excerpt.trim() === quote.trim(),
    );
  const hasPlan = edit?.sources.some((s) => s.kind === 'irp');
  // The helper can stop taking new requests while it works on this one.
  const extracting = ['queued', 'running'].includes(view?.extractionJob?.status ?? '');
  const planItems = edit?.entities.filter((e) => e.review === 'pending').length ?? 0;
  const missingName = edit?.entities.findIndex((e) => !e.name.trim()) ?? -1;
  const missing = edit?.claims.map(missingDetail) ?? [];
  const firstIncomplete = missing.findIndex(Boolean);
  const unavailable = busy || reading || !!pending || stale || !!edit?.confirmedProfile;
  const locked = unavailable || notes.length > 0;
  const canSaveReview = !locked && !!rationale.trim() && missingName < 0 && firstIncomplete < 0;
  const pendingDecisions = edit
    ? [...edit.entities, ...edit.claims].filter((item) => item.review === 'pending').length
    : 0;
  const reviewed = !reviewDirty && !pendingDecisions && !checks.length;
  const scenario = guided && reviewed ? view?.scenarioCheck : undefined;
  const needsDetails = scenario && scenario.status !== 'ready';
  const readyForReview =
    reviewed && (!guided || !!edit?.confirmedProfile || scenario?.status === 'ready');
  useEffect(() => {
    if (tab !== 'review' || !needsDetails) return;
    missingDetails.current?.focus({ preventScroll: true });
    missingDetails.current?.scrollIntoView({ block: 'nearest' });
  }, [tab, needsDetails, view?.draft.id]);
  const reviewLocked = unavailable || answering || !readyForReview;
  const changes = view?.planChanges ?? [];
  const completeReview = changes.every(({ original }) =>
    planReview.some((item) => item.claimId === original.id),
  );
  const prompts = view ? aimQuestions(view.draft) : [];
  const otherQuestions = view?.questions.filter(
    (question) => !prompts.some((prompt) => prompt.question === question),
  );
  const answeredNotes = prompts.every(({ topic }) =>
    notes.some(
      (note) => note.topic === topic && (note.status !== 'reported' || note.detail.trim()),
    ),
  );
  const budget = scenario?.noteBudget;
  const overBudget = budget && notesExceedBudget(notes, budget.bytes);
  const completeNotes =
    answeredNotes &&
    !(overBudget && !budget.offline) &&
    notes.every(
      (note) => note.status !== 'reported' || exerciseNoteLength(note.detail) <= exerciseNoteLimit,
    );
  function showEvidence(draft: Intake, reference: Evidence) {
    const target = draft.sources.find((item) => item.id === reference.sourceId);
    setLinkedEvidence(reference);
    visitEvidence((value) => value + 1);
    setSourceId(reference.sourceId);
    setUnitId(target?.units.find((item) => item.locator === reference.locator)?.id ?? '');
  }
  const focusEvidence = (references: Evidence[]) => {
    const reference = references[0];
    if (!reference || !edit) return;
    if (reviewing) {
      setPreview(reference);
      return;
    }
    showEvidence(edit, reference);
    requestAnimationFrame(() => {
      const reader = evidencePane.current?.querySelector('pre');
      reader?.focus({ preventScroll: true });
      reader?.scrollIntoView({ block: 'nearest' });
    });
  };
  function goToQuestions() {
    setMode('interview');
    requestAnimationFrame(() => {
      const start = questionsStart.current;
      start?.focus({ preventScroll: true });
      start?.scrollIntoView({ block: 'start' });
    });
  }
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
  function editSuggestion(row: Suggestion) {
    if (edit && row.evidence[0]) showEvidence(edit, row.evidence[0]);
    if ('name' in row) {
      setEditingSuggestion('name-' + row.id);
      setTab('entities');
      requestAnimationFrame(() => document.getElementById('name-' + row.id)?.focus());
    } else {
      setEditingSuggestion('statement-' + row.id);
      openStatement(row.id);
    }
  }
  const backToReview = (
    <button
      type="button"
      className="check-citation return-to-review"
      onClick={() => {
        setEditingSuggestion('');
        setTab('review');
        requestAnimationFrame(() => {
          const entry = document.getElementById('review-' + editingSuggestion);
          const section = entry?.closest('details');
          if (section) section.open = true;
          const target = entry ?? document.querySelector<HTMLElement>('.profile-progress');
          target?.focus({ preventScroll: true });
          target?.scrollIntoView({ block: 'center' });
        });
      }}
    >
      <ArrowLeft size={15} /> Back to review
    </button>
  );
  function addEvidence(previous: Evidence[]): Evidence[] {
    const selected = selectedEvidence()[0];
    if (!selected) {
      setError('No source passage is selected.');
      return previous;
    }
    return alreadyLinked(previous) ? previous : [...previous, selected];
  }
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || dirty || (mode !== 'plan' && mode !== 'file' && mode !== 'guided')) return;
    const form = new FormData(event.currentTarget);
    let format: UploadSource['format'] = 'guided';
    let content = String(form.get('guided') ?? '');
    const nextCommand = command('sources');
    if (mode !== 'guided') {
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
      kind: sourceKind,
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
  async function download(kind: 'profile' | 'operator') {
    if (!edit?.confirmedProfile || busy) return;
    setBusy(true);
    setError('');
    try {
      const ref = edit.confirmedProfile;
      const snapshot =
        kind === 'operator'
          ? await request(PackageTargetSchema, `/api/intakes/${edit.id}/package-target`)
          : (published ??
            (await request(
              ProfileViewSchema,
              `/api/profiles/${ref.profileId}/revisions/${ref.revisionId}`,
            )));
      if (!alive.current) return;
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }),
      );
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = kind === 'operator' ? 'package-target.json' : `${ref.profileId}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      fail(cause);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  const primarySuggestion = guided && view?.extractionAvailable && !extracting && !pendingDecisions;
  const suggestAfterImport = hasPlan && primarySuggestion;
  const offerSharedFiles =
    guided &&
    edit?.exerciseAim &&
    !edit.entities.length &&
    !edit.claims.length &&
    mode !== 'answers';
  // The full interview and resource editor still have their own tabs.
  const quickChoice = suggestAfterImport && offerSharedFiles && !edit?.interview && !interview;
  const suggestItems = (
    <button
      type="button"
      className={primarySuggestion ? 'primary' : 'secondary'}
      disabled={locked || dirty || !view?.extractionAvailable || extracting}
      title={
        extracting
          ? 'Wait for this request to finish'
          : view?.extractionAvailable
            ? 'Ask AI to suggest items from the sources'
            : 'The AI helper is not ready for a new request.'
      }
      onClick={() => {
        const next = command('extract');
        ai.open(next.path, next.body, (reviewHash) => void send({ ...next, reviewHash }));
      }}
    >
      <Sparkles size={16} />
      Suggest items with AI
    </button>
  );
  const answerForm = edit && (
    <IntakeAnswers
      draft={edit}
      answers={answers}
      awaitingStart={reviewing ? scenario?.awaitingStart : undefined}
      locked={locked || reviewDirty || planReview.length > 0}
      change={(next) => {
        setNotice('');
        setAcknowledged(false);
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
  );
  const saveReview = edit && view && reviewDirty && (
    <form
      className="intake-save intake-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSaveReview) return;
        void send(
          command('review', {
            ...reviewValues(edit),
            rechecked: recheckedItems(view.draft, edit),
            rationale,
          }),
        );
      }}
    >
      <label>
        Reason for these changes
        <textarea
          id="review-reason"
          required
          maxLength={1000}
          value={rationale}
          disabled={locked}
          onChange={(event) => setRationale(event.target.value)}
        />
      </label>
      {missingName >= 0 && (
        <p className="entity-hint" role="alert">
          People and resources: item {missingName + 1} needs a name.
        </p>
      )}
      {firstIncomplete >= 0 && (
        <div className="entity-hint" role="alert">
          {missing[firstIncomplete]}{' '}
          <button
            type="button"
            className="check-citation"
            onClick={() => openStatement(edit.claims[firstIncomplete]!.id)}
          >
            <Pencil size={14} /> Edit statement {firstIncomplete + 1}
          </button>
        </div>
      )}
      <button className="primary" disabled={!canSaveReview}>
        <Save size={16} />
        Save review
      </button>
    </form>
  );
  return (
    <section className="intake-workspace">
      {ai.dialog}
      <div className="page-heading">
        <div>
          <p className="eyebrow">{guided ? 'FICTIONAL PRACTICE' : 'PREPARATION'}</p>
          <h1>
            {guided
              ? view
                ? 'Check the organisation'
                : 'Prepare a new exercise'
              : 'Organisation sources'}
          </h1>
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
      {list.length > 0 && !guided && (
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
      {(!guided || (!view && !guided.id)) && (
        <details className="intake-create" open={!view}>
          <summary>{guided ? 'Exercise details' : 'New source review draft'}</summary>
          <form
            key={view?.draft.id ?? 'first'}
            className="intake-create-form"
            onChange={guided ? () => setDetailsChanged(true) : undefined}
            onSubmit={(event) => {
              event.preventDefault();
              if (dirty || pending || reading) return;
              const form = new FormData(event.currentTarget);
              void send({
                path: '/api/intakes',
                body: {
                  commandId: crypto.randomUUID(),
                  organisationName: String(form.get('name')),
                  exerciseAim: String(form.get('customAim') ?? form.get('aim')).trim(),
                  synthetic: true,
                },
              });
            }}
          >
            {guided && (
              <label>
                What will you start with?
                <select
                  value={startingMode}
                  disabled={busy || !!pending}
                  onChange={(e) =>
                    setStartingMode(e.target.value === 'answers' ? 'answers' : 'plan')
                  }
                >
                  <option value="plan">Fictional incident response plan</option>
                  <option value="answers">Five questions about shared files</option>
                </select>
                {startingMode === 'answers' && (
                  <span className="muted">
                    For a service that relies on shared files and an in-house IT team. This
                    practises a response without checking a written plan.
                  </span>
                )}
              </label>
            )}
            <ExerciseAim sharedFiles={!!guided && startingMode === 'answers'} />
            <label>
              Organisation name
              <input name="name" required maxLength={120} />
            </label>
            <label className="acknowledgement">
              <input type="checkbox" required />
              This is an exercise organisation, not a real company profile.
            </label>
            <button
              className={guided ? 'primary' : 'secondary'}
              disabled={busy || reading || dirty || !!pending}
            >
              {guided ? <ArrowRight size={16} /> : <Plus size={16} />}
              {guided ? 'Continue' : 'Create draft'}
            </button>
          </form>
        </details>
      )}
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
          {view.extractionJob && (extracting || tab === 'sources') && (
            <div role="status" className="intake-source-row" tabIndex={-1} ref={extractionStatus}>
              <strong>
                {extracting && <LoaderCircle className="spinner" size={16} />} AI suggestions:{' '}
                {optionLabel(view.extractionJob.status)}
              </strong>
              <span>{view.extractionJob.message}</span>
              {extracting && (
                <span>
                  Wait for the suggestions before editing. Saving changes now may prevent them from
                  being added.
                </span>
              )}
              <details className="muted">
                <summary>AI request details</summary>
                Source revision {view.extractionJob.requestedRevision} /{' '}
                {view.extractionJob.inputTokens ?? 'unavailable'} input tokens /{' '}
                {view.extractionJob.outputTokens ?? 'unavailable'} output tokens
              </details>
            </div>
          )}
          {(!guided || edit.sources.length > 0) && (
            <div className="page-tabs" role="tablist" aria-label="Source review views">
              {(['sources', 'entities', 'checks', 'claims', 'review'] as const).map((name) =>
                name === 'checks' && !checkCount && tab !== name ? null : (
                  <button
                    key={name}
                    role="tab"
                    aria-selected={tab === name}
                    className={tab === name ? 'active' : ''}
                    disabled={answering && name !== tab}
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
          )}
          <div
            className={
              reviewing ? 'guided-profile' : edit.sources.length ? 'intake-columns' : 'intake-start'
            }
          >
            <div className="intake-content">
              {tab === 'sources' && (
                <>
                  {!edit.confirmedProfile && (
                    <>
                      <h3>
                        {guided && mode === 'answers'
                          ? 'Your service and team'
                          : 'Plan and supporting information'}
                      </h3>
                      {guided && pendingDecisions > 0 && !extracting && (
                        <button
                          type="button"
                          className="primary"
                          disabled={answering}
                          onClick={() => setTab('review')}
                        >
                          Check suggestions ({pendingDecisions}) <ArrowRight size={16} />
                        </button>
                      )}
                      {hasPlan && !(guided && (extracting || pendingDecisions > 0)) && (
                        <div
                          className="plan-next"
                          tabIndex={-1}
                          ref={planNext}
                          aria-label="Next step after importing the plan"
                          role="region"
                        >
                          <strong>
                            <CheckCircle2 size={17} />{' '}
                            {guided && edit.sources.length > 1
                              ? edit.sources.length + ' sources ready'
                              : 'Plan imported'}
                          </strong>
                          <div className="run-actions">
                            {suggestAfterImport && suggestItems}
                            {offerSharedFiles && (
                              <button
                                type="button"
                                className={suggestAfterImport ? 'secondary' : 'primary'}
                                disabled={locked || dirty}
                                onClick={() => setMode('answers')}
                              >
                                Answer five questions about shared files <ArrowRight size={14} />
                              </button>
                            )}
                            {!quickChoice &&
                              edit.exerciseAim &&
                              !edit.interviewSourceId &&
                              mode !== 'interview' && (
                                <button
                                  type="button"
                                  className={guided ? 'secondary' : 'primary'}
                                  disabled={locked || dirty}
                                  onClick={goToQuestions}
                                >
                                  {edit.interview || interview
                                    ? 'Continue guiding questions'
                                    : 'Answer guiding questions'}{' '}
                                  <ArrowRight size={16} />
                                </button>
                              )}
                            {!quickChoice && (
                              <button
                                type="button"
                                className="secondary"
                                disabled={answering}
                                onClick={() =>
                                  setTab(
                                    planItems
                                      ? 'entities'
                                      : checkCount
                                        ? 'checks'
                                        : pendingDecisions
                                          ? 'claims'
                                          : edit.claims.length
                                            ? 'review'
                                            : 'entities',
                                  )
                                }
                              >
                                {planItems
                                  ? 'Review people and resources'
                                  : checkCount
                                    ? 'Check source passages'
                                    : pendingDecisions
                                      ? 'Review statements'
                                      : edit.claims.length
                                        ? 'Review profile'
                                        : 'Add people and resources'}
                                <ArrowRight size={16} />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                      {(!guided ||
                        edit.sources.length > 0 ||
                        !['plan', 'answers'].includes(mode ?? '')) && (
                        <div
                          className="page-tabs source-modes"
                          role="tablist"
                          aria-label="Source mode"
                        >
                          {(Object.keys(sourceModes) as SourceMode[]).map((choice) =>
                            ((choice === 'answers' || choice === 'interview') &&
                              !edit.exerciseAim) ||
                            (choice === 'interview' && edit.interviewSourceId) ? null : (
                              <button
                                key={choice}
                                type="button"
                                role="tab"
                                aria-selected={mode === choice}
                                className={mode === choice ? 'active' : ''}
                                disabled={locked || (dirty && mode !== choice)}
                                onClick={() => setMode(choice)}
                              >
                                {sourceModes[choice]}
                              </button>
                            ),
                          )}
                        </div>
                      )}
                    </>
                  )}
                  {mode === 'answers' && !edit.confirmedProfile && (
                    <>
                      {guided && !edit.sources.length && (
                        <button
                          type="button"
                          className="check-citation"
                          disabled={locked || dirty}
                          onClick={() => setMode('plan')}
                        >
                          Start with a response plan instead
                        </button>
                      )}
                      {answerForm}
                    </>
                  )}
                  {(mode === 'plan' || mode === 'file' || mode === 'guided') &&
                    !edit.confirmedProfile && (
                      <form
                        key={edit.id + mode}
                        ref={sourceForm}
                        className="intake-form"
                        onSubmit={(event) => void upload(event)}
                      >
                        <fieldset disabled={locked || dirty}>
                          <legend>
                            {mode === 'plan'
                              ? 'Current incident response plan (optional)'
                              : mode === 'file'
                                ? 'Supporting document (optional)'
                                : 'Reported practice'}
                          </legend>
                          {mode === 'plan' && edit.exerciseAim && (
                            <span className="muted">
                              <button
                                type="button"
                                className="check-citation"
                                onClick={guided ? () => setMode('answers') : goToQuestions}
                              >
                                Continue without an upload <ArrowRight size={14} />
                              </button>
                              {guided && !edit.sources.length && (
                                <button
                                  type="button"
                                  className="check-citation"
                                  onClick={() => setMode('file')}
                                >
                                  Start with a different document <ArrowRight size={14} />
                                </button>
                              )}
                            </span>
                          )}
                          <label>
                            Source title
                            <input name="title" required maxLength={120} />
                          </label>
                          <div className="intake-pair">
                            <label>
                              Version
                              <input
                                name="version"
                                required
                                maxLength={30}
                                defaultValue="draft-1"
                              />
                            </label>
                            {mode !== 'plan' && (
                              <label>
                                Document type
                                <select
                                  name="kind"
                                  aria-label="Document type"
                                  disabled={mode === 'guided'}
                                  value={sourceKind}
                                  onChange={(event) =>
                                    setOtherKind(event.target.value as UploadSource['kind'])
                                  }
                                >
                                  {(['network', 'bcp', 'bia', 'drp', 'setup'] as const).map(
                                    (kind) => (
                                      <option key={kind} value={kind}>
                                        {documentTypeLabel(kind)}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </label>
                            )}
                          </div>
                          <label className="acknowledgement">
                            <input type="checkbox" key={mode} required />
                            This source contains exercise material only, not real company or
                            personal information.
                          </label>
                          {mode !== 'guided' ? (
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
                      <span>Version {item.version}</span>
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
                  {edit.sources.length > 0 && !edit.confirmedProfile && !suggestAfterImport && (
                    <div className="run-actions">
                      {suggestItems}
                      {!extracting && (
                        <span className="muted">
                          {view.extractionAvailable
                            ? 'AI available through your ChatGPT subscription'
                            : 'The AI helper is not ready for a new request. You can review the sources yourself.'}
                        </span>
                      )}
                    </div>
                  )}
                  {((mode === 'interview' && !edit.confirmedProfile) ||
                    (edit.interview && (edit.confirmedProfile || edit.interviewSourceId))) && (
                    <div ref={questionsStart} className="interview-start" tabIndex={-1}>
                      <IntakeInterview
                        key={edit.id}
                        draft={edit}
                        focusEvidence={focusEvidence}
                        changes={interview}
                        locked={locked || reviewDirty || planReview.length > 0}
                        change={(value) => {
                          setNotice('');
                          setInterview(value);
                        }}
                        save={(value, reviewedAnswers) =>
                          void send(
                            command('interview', {
                              interview: value,
                              reviewedAnswers,
                              synthetic: true,
                            }),
                          )
                        }
                      />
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
                      onClick={() => {
                        const id = 'entity-' + crypto.randomUUID();
                        if (
                          update((draft) => {
                            draft.entities.push({
                              id,
                              kind: 'unclassified',
                              name: '',
                              evidence: selectedEvidence(),
                              review: 'pending',
                            });
                          })
                        ) {
                          setExpandedItem(id);
                          requestAnimationFrame(() =>
                            document.getElementById('name-' + id)?.focus(),
                          );
                        }
                      }}
                    >
                      <Plus size={16} />
                      Add a person or resource
                    </button>
                    {edit.entities.length > 0 && (
                      <button type="button" className="secondary" onClick={() => setTab('claims')}>
                        Review statements <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                  {edit.entities.map((entity, index) => (
                    <div className="intake-entity" key={entity.id}>
                      <label>
                        Item name
                        <input
                          id={'name-' + entity.id}
                          placeholder="Centre Manager or ClassHub"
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
                          aria-describedby={
                            entity.kind === 'unclassified' ? 'type-help-' + entity.id : undefined
                          }
                          value={entity.kind}
                          disabled={locked}
                          onChange={(event) =>
                            update((draft) => {
                              draft.entities[index]!.kind = event.target
                                .value as typeof entity.kind;
                              if (
                                event.target.value === 'unclassified' &&
                                entity.review === 'accepted'
                              )
                                draft.entities[index]!.review = 'pending';
                            })
                          }
                        >
                          {entityKinds.map((kind) => (
                            <option key={kind} value={kind}>
                              {kind === 'unclassified' ? 'Choose type' : optionLabel(kind)}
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
                            <option
                              key={value}
                              value={value}
                              disabled={
                                value === 'accepted' &&
                                (entity.kind === 'unclassified' || !entity.name.trim())
                              }
                            >
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="secondary entity-passages"
                        aria-controls={'evidence-' + entity.id}
                        aria-expanded={expandedItem === entity.id}
                        aria-label={`Linked evidence for item ${index + 1}`}
                        title={
                          expandedItem === entity.id
                            ? 'Hide linked evidence'
                            : 'View linked evidence'
                        }
                        onClick={() => setExpandedItem(expandedItem === entity.id ? '' : entity.id)}
                      >
                        <FileSearch size={16} /> {entity.evidence.length}{' '}
                        {entity.evidence.length === 1 ? 'quote' : 'quotes'}
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        title={
                          alreadyLinked(entity.evidence)
                            ? 'This passage is already linked'
                            : 'Add selected evidence'
                        }
                        aria-label={`Add evidence to item ${index + 1}`}
                        disabled={
                          locked ||
                          !unit ||
                          entity.evidence.length >= 10 ||
                          alreadyLinked(entity.evidence)
                        }
                        onClick={() => {
                          if (
                            update((draft) => {
                              draft.entities[index]!.evidence = addEvidence(entity.evidence);
                              draft.entities[index]!.review = 'pending';
                            })
                          )
                            setExpandedItem(entity.id);
                        }}
                      >
                        <Plus size={16} />
                      </button>
                      {entity.kind === 'unclassified' &&
                        entity.review !== 'rejected' &&
                        !locked && (
                          <p className="entity-hint" id={'type-help-' + entity.id}>
                            Choose a type before accepting this item. For example, Centre Manager is
                            a Role and ClassHub is a System.
                          </p>
                        )}
                      <div
                        hidden={expandedItem !== entity.id}
                        id={'evidence-' + entity.id}
                        className="entity-evidence"
                      >
                        {!entity.evidence.length && <p>No supporting quote linked.</p>}
                        {entity.evidence.map((ref, n) => {
                          const file = edit.sources.find((s) => s.id === ref.sourceId);
                          return (
                            <div key={n}>
                              <div className="source-reader-header">
                                <button
                                  type="button"
                                  className="check-citation"
                                  onClick={() => focusEvidence([ref])}
                                  title="View source evidence"
                                >
                                  {file ? sourceTitle(file.title) : ref.sourceId} /{' '}
                                  {sourceLocation(ref.locator)}
                                </button>
                                {!locked && entity.evidence.length > 1 && (
                                  <button
                                    type="button"
                                    className="icon-button"
                                    title="Remove linked evidence"
                                    aria-label={`Remove evidence ${n + 1} from item ${index + 1}`}
                                    onClick={() =>
                                      update((draft) => {
                                        draft.entities[index]!.evidence.splice(n, 1);
                                        draft.entities[index]!.review = 'pending';
                                      })
                                    }
                                  >
                                    <X size={15} />
                                  </button>
                                )}
                              </div>
                              <blockquote>{ref.excerpt}</blockquote>
                            </div>
                          );
                        })}
                      </div>
                      {editingSuggestion === 'name-' + entity.id && backToReview}
                      {!locked &&
                        !view.draft.entities.some((saved) => saved.id === entity.id) &&
                        !edit.claims.some(
                          (c) => c.subjectId === entity.id || c.objectId === entity.id,
                        ) && (
                          <button
                            type="button"
                            className="check-citation cancel-new-item"
                            aria-label={`Discard unsaved item ${index + 1}`}
                            onClick={() => {
                              const others = edit.entities.filter((item) => item.id !== entity.id);
                              if (
                                update((draft) => {
                                  draft.entities = others;
                                }) &&
                                JSON.stringify({ ...edit, entities: others }) ===
                                  JSON.stringify(view.draft)
                              )
                                setDirty(false);
                            }}
                          >
                            <X size={14} /> Discard item
                          </button>
                        )}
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
                                editStatement(index, (item) => {
                                  item.subjectId = event.target.value;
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
                                editStatement(index, (item) => {
                                  item.predicate = event.target.value as typeof item.predicate;
                                  item.status = 'unknown';
                                  item.value = null;
                                  item.objectId = null;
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
                                editStatement(index, (item) => {
                                  item.status = event.target.value as typeof item.status;
                                  if (!needsDetail(item.status)) {
                                    item.objectId = null;
                                    item.value = null;
                                  }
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
                          {needsDetail(claim.status) &&
                            (relations.has(claim.predicate) ? (
                              <label>
                                Related person or resource
                                <select
                                  aria-label={`Statement related item ${index + 1}`}
                                  value={claim.objectId ?? ''}
                                  onChange={(event) =>
                                    editStatement(index, (item) => {
                                      item.objectId = event.target.value || null;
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
                                    editStatement(index, (item) => {
                                      const answer = event.target.value;
                                      item.value = answer === '' ? null : answer === 'true';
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
                                    editStatement(index, (item) => {
                                      item.value = numeric.has(claim.predicate)
                                        ? event.target.value === ''
                                          ? null
                                          : Number(event.target.value)
                                        : event.target.value;
                                    })
                                  }
                                />
                              </label>
                            ))}
                          {claim.review === 'pending' && (
                            <SourceMixWarning sources={edit.sources} evidence={claim.evidence} />
                          )}
                          <label>
                            Explanation
                            <small id={'explanation-help-' + claim.id}>
                              Participants may see this in a briefing or update.
                            </small>
                            <textarea
                              aria-label={`Statement explanation ${index + 1}`}
                              aria-describedby={'explanation-help-' + claim.id}
                              maxLength={1000}
                              value={claim.explanation}
                              onChange={(event) =>
                                editStatement(index, (item) => {
                                  item.explanation = event.target.value;
                                })
                              }
                            />
                          </label>
                          <button
                            className="secondary"
                            disabled={
                              !unit || claim.evidence.length >= 10 || alreadyLinked(claim.evidence)
                            }
                            onClick={() =>
                              editStatement(index, (item) => {
                                item.evidence = addEvidence(claim.evidence);
                              })
                            }
                          >
                            <Plus size={16} />
                            {alreadyLinked(claim.evidence)
                              ? 'Passage already linked'
                              : 'Add selected evidence'}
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
                                    editStatement(index, (item) => {
                                      item.evidence[n] = {
                                        ...reference,
                                        excerpt: event.target.value,
                                      };
                                    })
                                  }
                                />
                              </label>
                              <span>{sourceLocation(reference.locator)}</span>
                              {evidenceButtons([reference])}
                              <button
                                className="icon-button"
                                title="Remove evidence reference"
                                aria-label={`Remove evidence ${n + 1} from statement ${index + 1}`}
                                disabled={locked}
                                onClick={() =>
                                  editStatement(index, (item) => {
                                    item.evidence.splice(n, 1);
                                  })
                                }
                              >
                                <X size={15} />
                              </button>
                            </li>
                          ))}
                        </ul>
                        {editingSuggestion === 'statement-' + claim.id && backToReview}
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
                              (!!missing[index] ||
                                checks.some((check) => check.claimId === claim.id))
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
                  {(!guided || !edit.entities.length || needsDetails) && (
                    <h3>
                      {!guided && view.questions.length
                        ? 'Questions still to resolve'
                        : 'Profile review'}
                    </h3>
                  )}
                  {needsDetails && (
                    <section
                      className="plan-next guide-details"
                      ref={missingDetails}
                      tabIndex={-1}
                      aria-labelledby="missing-heading"
                    >
                      <h4 id="missing-heading">Complete the exercise details</h4>
                      {scenario.status === 'needs-ai' && (
                        <p>
                          This scenario needs AI. Your draft is saved. Open it with AI on, or use
                          the offline option if your own team supports the shared files.
                        </p>
                      )}
                      {scenario.status === 'too-large' && (
                        <p>
                          This profile is too large for AI drafting. Review the statements and
                          shorten long quotes without removing important conditions. The draft is
                          still editable.
                        </p>
                      )}
                      {scenario.needsRoles && (
                        <p>
                          Check the three different roles in People and resources. Two entries for
                          the same role count once.
                        </p>
                      )}
                      {scenario.status === 'needs-details' &&
                        (!scenario.needsRoles || scenario.awaitingStart) &&
                        (edit.exerciseAim && edit.sources.length < intakeSourceLimit ? (
                          answerForm
                        ) : (
                          <p>
                            Review the people, resources and statements in the existing sources.
                          </p>
                        ))}
                      {!!scenario.gaps.length && (
                        <details>
                          <summary>What is missing for each scenario?</summary>
                          {scenario.gaps.map(({ title, unmet }) => (
                            <div key={title}>
                              <strong>{title}</strong>
                              <ul>
                                {unmet.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </details>
                      )}
                      <div className="run-actions">
                        <button
                          type="button"
                          className="secondary"
                          disabled={answering || unavailable}
                          onClick={() => setTab(scenario.needsRoles ? 'entities' : 'claims')}
                        >
                          {scenario.needsRoles ? 'Review roles' : 'Review statements'}
                        </button>
                      </div>
                    </section>
                  )}
                  {guided && edit.entities.length > 0 && (
                    <ProfileReview
                      key={edit.id + ':' + edit.revision}
                      draft={edit}
                      saved={view.draft}
                      checks={checks}
                      dirty={reviewDirty}
                      update={update}
                      locked={locked || answering}
                      focus={focusEvidence}
                      edit={editSuggestion}
                      missing={missingDetail}
                    />
                  )}
                  {guided && !pendingDecisions && checks.length > 0 && (
                    <button
                      type="button"
                      className="secondary"
                      disabled={answering}
                      onClick={() => setTab('checks')}
                    >
                      <FileSearch size={16} /> Check sources ({checks.length})
                    </button>
                  )}
                  <label>
                    Organisation name
                    <input
                      value={edit.organisationName}
                      maxLength={120}
                      disabled={locked || answering}
                      onChange={(event) =>
                        update((draft) => {
                          draft.organisationName = event.target.value;
                        })
                      }
                    />
                  </label>
                  {!reviewDirty &&
                    !needsDetails &&
                    !(guided && pendingDecisions) &&
                    !!otherQuestions?.length && (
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
                  {guided && saveReview}
                  {!reviewDirty && !pendingDecisions && changes.length > 0 && (
                    <PlanChanges
                      draft={edit}
                      changes={changes}
                      canRecordReasons={readyForReview}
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
                          next.claims[index] = {
                            ...structuredClone(original),
                            review: 'pending',
                          };
                        });
                        if (restored) openStatement(original.id);
                      }}
                      focus={focusEvidence}
                    />
                  )}
                  <ExerciseNotes notes={edit.exerciseNotes} />
                  {!edit.confirmedProfile ? (
                    <>
                      {readyForReview && completeReview && (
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
                      {guided && !reviewLocked && completeReview && !answeredNotes && (
                        <p className="intake-warning" role="status">
                          Complete each planning note or choose Unknown if you are unsure.
                        </p>
                      )}
                      {(scenario?.offlineOnly || overBudget) && (
                        <p className="intake-warning" role="status">
                          This profile is too large for AI drafting.{' '}
                          {scenario?.offlineOnly || budget?.offline
                            ? 'You can prepare the shared files exercise without AI or shorten the profile before confirming.'
                            : 'Shorten the planning notes or review the statements and quotes before confirming.'}
                        </p>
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
                                ...(guided ? { forExercise: true } : {}),
                                ...(notes.length ? { exerciseNotes: notes } : {}),
                                ...(planReview.length ? { planReview } : {}),
                              }),
                            )
                          }
                        >
                          <Check size={16} />
                          {guided ? 'Confirm and use this version' : 'Confirm profile'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      {!guided && (
                        <p>
                          For installations with a fixed profile, the operator file identifies this
                          version without including the plan or answers.
                        </p>
                      )}
                      <div className="run-actions">
                        {!guided && (
                          <a
                            className="primary guide-open"
                            href={'?guided=1&source=' + encodeURIComponent(edit.id)}
                          >
                            Open in the guided exercise <ArrowRight size={16} />
                          </a>
                        )}
                        {guided ? (
                          <button
                            className="primary"
                            disabled={busy || !!pending}
                            onClick={() => void chooseProfile(edit)}
                          >
                            <ArrowRight size={16} />
                            Use this version for the exercise
                          </button>
                        ) : (
                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={() => void download('operator')}
                          >
                            <Download size={16} />
                            Export operator file
                          </button>
                        )}
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() => void download('profile')}
                        >
                          <Download size={16} />
                          Export confirmed profile
                        </button>
                      </div>
                    </>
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
              {(!guided || tab !== 'review') && saveReview}
            </div>
            {reviewing && preview && (
              <SourcePreview
                source={edit.sources.find((s) => s.id === preview.sourceId)!}
                reference={preview}
                close={() => setPreview(null)}
              />
            )}
            {!reviewing && edit.sources.length > 0 && (
              <aside className="intake-source-pane" ref={evidencePane} aria-label="Source evidence">
                <SourceEvidence
                  key={source?.id + ':' + evidenceVisit}
                  sources={edit.sources}
                  source={source}
                  unit={unit}
                  reference={linkedEvidence}
                  quote={quote}
                  select={(id, passage, text) => {
                    setPickedQuote(text ?? '');
                    setLinkedEvidence(null);
                    setSourceId(id);
                    setUnitId(passage);
                  }}
                />
              </aside>
            )}
          </div>
        </>
      )}
    </section>
  );
}
