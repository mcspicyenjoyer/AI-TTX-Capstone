import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Plus, RefreshCw, Save, Sparkles, Trash2, X } from 'lucide-react';
import type { Static } from '@sinclair/typebox';
import type { Review } from '../contracts/exercise.js';
import { followUpTriggers } from '../contracts/generation.js';
import {
  InterpretationListSchema,
  InterpretationViewSchema,
  type InterpretationView,
  type InterpretationOutput,
  type ActionAssessment,
  type BranchCheck,
} from '../contracts/interpretation.js';
import { ApiError, request } from './api.js';
import { useAiReview } from './ai-review.js';
import { UnassessedActions } from './exercise-blocks.js';
import { date, optionLabel } from './exercise-format.js';
import {
  AssessmentReading,
  coverageWords,
  EvidenceQuotes,
  quoteFields,
  riskLabels,
} from './interpretation-reading.js';
import { useUnsavedGuard } from './unsaved-guard.js';

type Pending = { path: string; body: Record<string, unknown>; reviewHash?: string };
export function useInterpretations(enabled: boolean, root: string, onSessionExpired: () => void) {
  const [view, setView] = useState<Static<typeof InterpretationListSchema> | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ai = useAiReview(onSessionExpired);
  const [pending, setPending] = useState<Pending | null>(null);
  const generation = useRef(0),
    polling = useRef(false),
    refresh = useRef(() => {});
  async function reload() {
    if (!enabled) return;
    const current = ++generation.current;
    polling.current = true;
    try {
      const next = await request(InterpretationListSchema, root + '/interpretations');
      if (current !== generation.current) return;
      setView(next);
      setError('');
    } catch (cause) {
      if (current !== generation.current) return;
      if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
      if (cause instanceof ApiError && [401, 403, 404].includes(cause.status)) setView(null);
      setError(
        cause instanceof Error ? cause.message : 'The response assessments could not be loaded.',
      );
    } finally {
      polling.current = false;
    }
  }
  async function perform(command: Pending) {
    const current = ++generation.current;
    setBusy(true);
    setPending(command);
    setError('');
    try {
      await request(InterpretationViewSchema, command.path, command.body, command.reviewHash);
      if (current !== generation.current) return;
      setPending(null);
      await reload();
    } catch (cause) {
      if (current !== generation.current) return;
      if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
      if (cause instanceof ApiError && cause.status < 500) setPending(null);
      setError(
        cause instanceof Error
          ? cause.message
          : 'We could not confirm whether your request was saved.',
      );
    } finally {
      setBusy(false);
    }
  }
  function submit(suffix: string, body: Record<string, unknown>) {
    if (busy || pending) return;
    const command = {
      path: root + '/interpretations' + suffix,
      body: { ...body, commandId: crypto.randomUUID() },
    };
    if (!suffix && body.mode === 'ai') {
      ai.open(command.path, command.body, (reviewHash) => void perform({ ...command, reviewHash }));
    } else void perform(command);
  }
  refresh.current = () => {
    if (!busy && !pending && !polling.current && !document.hidden) void reload();
  };
  useEffect(() => {
    if (!enabled) return;
    void reload();
    const timer = window.setInterval(() => refresh.current(), 5000);
    return () => {
      generation.current++;
      window.clearInterval(timer);
    };
  }, []);
  return { view, error, busy, pending, submit, reload, perform, dialog: ai.dialog };
}
type Model = ReturnType<typeof useInterpretations>;

// Keep a fresh request visible, including a manual one. Once reviewed, use
// the latest review for this reply, even if another tab requested it first.
function currentAssessment(records: InterpretationView[], responseId: string) {
  const latest = records.at(-1);
  if (!latest?.record.review || latest.record.responseId !== responseId) return latest;
  return records
    .filter(({ record }) => record.responseId === responseId && record.review)
    .sort((a, b) => a.record.review!.recordedAt.localeCompare(b.record.review!.recordedAt))
    .at(-1);
}

// Outcomes and assessments refresh separately. A replacement reply can arrive
// before the server's stale flag, or a new manual assessment can replace the AI.
export function currentResponseFit(model: Model, releaseId: string, responseId: string) {
  if (!model.view?.supported || model.error || model.pending || model.busy) return;
  const latest = currentAssessment(
    model.view.records.filter((item) => item.record.releaseId === releaseId),
    responseId,
  );
  if (!latest || latest.stale) return;
  const record = latest.record;
  if (
    record.responseId !== responseId ||
    (record.review && record.review.decision !== 'accept') ||
    !record.proposal ||
    record.status !== 'ready'
  )
    return;
  return record.responseFit;
}

const reviewWords: Record<string, string> = {
  accept: 'Accepted',
  edit: 'Edited and saved',
  reject: 'Rejected',
  override: 'Assessed by the facilitator',
  ready: 'Ready for review',
  manual: 'Manual assessment',
  failed: 'AI assessment unavailable',
  queued: 'Waiting to start',
  running: 'In progress',
  ...coverageWords,
};
type Evidence = ActionAssessment['evidence'];
// A blank is an unfinished facilitator choice, never a coverage label in a saved assessment.
type AssessmentDraft = Omit<InterpretationOutput, 'actions'> & {
  actions: (Omit<ActionAssessment, 'label'> & { label: ActionAssessment['label'] | '' })[];
};

function EvidenceEditor({
  label,
  value,
  onChange,
  maximum = 3,
  length = 3000,
}: {
  label: string;
  value: Evidence;
  onChange: (value: Evidence) => void;
  maximum?: number;
  length?: number;
}) {
  const quotes = value === 'no supporting text' ? [] : value;
  return (
    <div className="interpretation-evidence">
      <span className="field-label">{label}</span>
      {!quotes.length && <p className="muted">No quote from the response</p>}
      {quotes.map((quote, index) => (
        <div className="interpretation-quote" key={index}>
          <select
            aria-label={label + ' field ' + (index + 1)}
            value={quote.field}
            onChange={(event) =>
              onChange(
                quotes.map((item, i) =>
                  i === index ? { ...item, field: event.target.value as typeof quote.field } : item,
                ),
              )
            }
          >
            {Object.entries(quoteFields).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
          <textarea
            aria-label={label + ' quote ' + (index + 1)}
            maxLength={length}
            rows={2}
            value={quote.quote}
            onChange={(event) =>
              onChange(
                quotes.map((item, i) =>
                  i === index ? { ...item, quote: event.target.value } : item,
                ),
              )
            }
          />
          <button
            type="button"
            className="icon-button"
            title="Remove quote"
            aria-label={label + ' remove quote ' + (index + 1)}
            onClick={() => {
              const next = quotes.filter((_, i) => i !== index);
              onChange(next.length ? next : 'no supporting text');
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="icon-button"
        title="Add quote"
        aria-label={label + ' add quote'}
        disabled={quotes.length >= maximum}
        onClick={() => onChange([...quotes, { field: 'actions', quote: '' }])}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

const branchQuestions = {
  scope: 'what to isolate or leave connected',
  authority: 'who can authorise containment',
  service: 'which service will continue',
  records: 'which records or tools it needs',
  checker: 'who will check the records or tools',
  checks: 'whether restart depends on recovery checks',
  approval: 'who can approve a restart',
  audience: 'who needs an update or should wait',
  coordinator: 'who owns the proposed update',
  bank: 'who will contact the bank if money may have moved',
};

// Keep the selector legible on a phone. The full frozen wording is available below it.
const branchLabels = new Map([
  [followUpTriggers['containment-approval-sought'], 'Scope and authority clear'],
  [followUpTriggers['containment-approval-missing'], 'Scope or authority open'],
  [followUpTriggers['working-set-agreed'], 'Minimum service defined'],
  [followUpTriggers['working-set-open'], 'Minimum service incomplete'],
  [followUpTriggers['restart-on-evidence'], 'Checks and approval required'],
  [followUpTriggers['restart-pressed'], 'Restart conditions incomplete'],
  [followUpTriggers['notices-prepared'], 'Update and bank roles clear'],
  [followUpTriggers['notices-undecided'], 'Update or bank decision open'],
]);

function BranchEvidence({ view, unchanged }: { view: InterpretationView; unchanged: boolean }) {
  const { branchChecks, proposal, review } = view.record;
  if (!branchChecks || !proposal || view.stale) return null;
  const current = unchanged && !review;
  const questions = (status: BranchCheck['status']) =>
    new Intl.ListFormat('en-GB').format(
      branchChecks
        .filter((item) => item.status === status)
        .map((item) => branchQuestions[item.key]),
    );
  const unclear = questions('unclear');
  const omitted = questions('omitted');
  const contrary = questions('contrary');
  // Meeting a follow-up trigger can coexist with a separate, rejected safeguard.
  const openChecks =
    current && proposal.recommendedFollowUpId && branchChecks.every((c) => c.status === 'supported')
      ? proposal.actions.filter((a) => a.label === 'missing' || a.label === 'unclear')
      : [];
  const gaps = [
    unclear && 'Clarify ' + unclear + '.',
    omitted && 'The response does not say ' + omitted + '.',
    contrary && 'The response contradicts the requirement about ' + contrary + '.',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <>
      {current && !proposal.recommendedFollowUpId && (
        <p className="run-notice" role="status">
          No AI recommendation. {gaps || 'The assessment does not establish one clear decision.'}
        </p>
      )}
      {openChecks.length > 0 && (
        <div className="interpretation-open-checks" role="status">
          <strong>This follow-up is not approval to proceed.</strong>
          {openChecks.map(({ actionKey, label }) => (
            <p key={actionKey}>
              <strong>{reviewWords[label]}:</strong>{' '}
              {view.record.input.expectedActions.find((a) => a.key === actionKey)?.text}
            </p>
          ))}
        </div>
      )}
      <details>
        <summary>
          {current && proposal.recommendedFollowUpId
            ? 'AI assessment: ' + (gaps || 'The response addresses ' + questions('supported') + '.')
            : 'Original AI checks'}
        </summary>
        {branchChecks.map(({ key, status, evidence }) => (
          <p key={key}>
            <strong>{optionLabel(status)}:</strong> {branchQuestions[key]}
            {evidence && (
              <>
                <br />
                <q>{evidence.quote}</q>
              </>
            )}
          </p>
        ))}
      </details>
    </>
  );
}

function AssessmentReview({
  view,
  disabled,
  submit,
  onEditing,
}: {
  view: InterpretationView;
  disabled: boolean;
  submit: Model['submit'];
  onEditing?: ((editing: boolean) => void) | undefined;
}) {
  const record = view.record;
  const initial: AssessmentDraft = record.review?.output ??
    (record.review ? null : record.proposal) ?? {
      actions: record.input.expectedActions.map((action) => ({
        actionKey: action.key,
        label: '',
        evidence: 'no supporting text',
      })),
      summary: { decision: 'no supporting text', rationale: 'no supporting text' },
      risks: [],
      recommendedFollowUpId: null,
      // An inject with approved follow-ups needs a stated recommendation or abstention.
      ...(record.input.followUps ? { followUpEvidence: 'no supporting text' as const } : {}),
    };
  const [output, setOutput] = useState<AssessmentDraft>(structuredClone(initial));
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState(false);
  // Never show a rejected proposal in place of the facilitator's assessment.
  const saved = record.proposal && (record.review ? record.review.output : record.proposal);
  const reading = editing ? null : saved;
  const recommended = record.input.followUps?.find(
    (item) => item.id === output.recommendedFollowUpId,
  );
  const changed = JSON.stringify(output) !== JSON.stringify(initial);
  useEffect(() => {
    if (!changed || !onEditing) return;
    onEditing(true);
    return () => onEditing(false);
  }, [changed, onEditing]);
  useUnsavedGuard(changed || !!notes.trim());
  const matchesProposal = JSON.stringify(output) === JSON.stringify(record.proposal);
  const assessed = output.actions.every((action) => action.label !== '');
  const finish = (decision: 'accept' | 'edit' | 'reject' | 'override') => {
    if (decision !== 'reject' && !assessed) return;
    submit('/' + record.id + '/review', {
      expectedRevision: record.revision,
      expectedHash: view.hash,
      decision,
      notes,
      output: ['edit', 'override'].includes(decision) ? output : null,
    });
  };
  const criteria = (
    <ul aria-label="Approved criteria for this update">
      {record.input.evaluationCriteria.map((criterion, index) => (
        <li key={index}>{criterion}</li>
      ))}
    </ul>
  );
  return (
    <fieldset className="interpretation-editor" disabled={disabled || view.stale}>
      <legend>Review the assessment</legend>
      {reading ? (
        <>
          <AssessmentReading input={record.input} output={reading} reviewed={!!record.review} />
          <details>
            <summary>Approved criteria for this update</summary>
            {criteria}
          </details>
        </>
      ) : (
        <>
          <h4>What to assess in this response</h4>
          {criteria}
        </>
      )}
      <details>
        <summary>What the coverage labels mean</summary>
        <ul>
          <li>
            <strong>Covered:</strong> The team addressed the action or justified waiting.
          </li>
          <li>
            <strong>Partly covered:</strong> The team addressed part of the action but left out a
            required detail.
          </li>
          <li>
            <strong>Not covered:</strong> The response omitted the action or proposed the opposite.
          </li>
          <li>
            <strong>Unclear:</strong> Conflicting or vague statements leave the team's decision in
            doubt.
          </li>
        </ul>
        <p className="muted">
          A team can make a clear decision while facts are unknown. An omission in the response does
          not mean the organisation lacks the capability.
        </p>
      </details>
      {!reading &&
        output.actions.map((action, index) => (
          <div className="interpretation-action" key={action.actionKey}>
            <label>
              {record.input.expectedActions.find((item) => item.key === action.actionKey)?.text}
              <select
                aria-label={optionLabel(action.actionKey) + ': coverage'}
                autoFocus={editing && index === 0}
                required
                value={action.label}
                onChange={(event) =>
                  setOutput({
                    ...output,
                    actions: output.actions.map((item, i) =>
                      i === index
                        ? { ...item, label: event.target.value as typeof action.label }
                        : item,
                    ),
                  })
                }
              >
                <option value="" disabled>
                  Not yet assessed
                </option>
                {['present', 'partial', 'missing', 'unclear'].map((label) => (
                  <option key={label} value={label}>
                    {reviewWords[label]}
                  </option>
                ))}
              </select>
            </label>
            <EvidenceEditor
              label={optionLabel(action.actionKey)}
              value={action.evidence}
              onChange={(evidence) =>
                setOutput({
                  ...output,
                  actions: output.actions.map((item, i) =>
                    i === index ? { ...item, evidence } : item,
                  ),
                })
              }
            />
          </div>
        ))}
      {record.input.followUps && !view.stale && (
        // ADR-051/055: the analysis may recommend one approved follow-up, or neither. The
        // facilitator still chooses on the Exercise tab after closing the update.
        <div className="interpretation-action interpretation-recommendation">
          {reading ? (
            recommended ? (
              <p>
                <strong>Suggested follow-up {recommended.option.toUpperCase()}: </strong>
                {branchLabels.get(recommended.trigger) ?? recommended.trigger}
              </p>
            ) : (
              (!record.branchChecks || record.review) && <p>No follow-up recommended.</p>
            )
          ) : (
            <label>
              Recommended follow-up
              <select
                aria-label="Recommended follow-up"
                value={output.recommendedFollowUpId ?? ''}
                onChange={(event) =>
                  setOutput({
                    ...output,
                    recommendedFollowUpId: event.target.value || null,
                    followUpEvidence: 'no supporting text',
                  })
                }
              >
                <option value="">No recommendation</option>
                {record.input.followUps.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.option.toUpperCase()}: {branchLabels.get(item.trigger) ?? item.trigger}
                  </option>
                ))}
              </select>
            </label>
          )}
          <BranchEvidence view={view} unchanged={matchesProposal} />
          <details>
            <summary>When each follow-up applies</summary>
            {record.input.followUps.map((item) => (
              <p key={item.id}>
                <strong>{item.option.toUpperCase()}:</strong> {item.trigger}
              </p>
            ))}
          </details>
          {reading && recommended && (
            <EvidenceQuotes evidence={reading.followUpEvidence ?? 'no supporting text'} />
          )}
          {!reading && output.recommendedFollowUpId && (
            <EvidenceEditor
              label="Quote supporting the recommendation"
              value={output.followUpEvidence ?? 'no supporting text'}
              maximum={record.branchChecks ? 3 : 2}
              length={500}
              onChange={(followUpEvidence) => setOutput({ ...output, followUpEvidence })}
            />
          )}
        </div>
      )}
      {!reading && (
        <details>
          <summary>What the team said and what needs checking</summary>
          <p className="muted">
            These quotes show what the team said. They do not show that an action took place.
          </p>
          <EvidenceEditor
            label="Quote about the decision"
            value={output.summary.decision}
            maximum={2}
            length={500}
            onChange={(decision) =>
              setOutput({ ...output, summary: { ...output.summary, decision } })
            }
          />
          <EvidenceEditor
            label="Quote about the reason"
            value={output.summary.rationale}
            maximum={2}
            length={500}
            onChange={(rationale) =>
              setOutput({ ...output, summary: { ...output.summary, rationale } })
            }
          />
          {output.risks.map((risk, index) => (
            <div className="interpretation-action" key={index}>
              <label>
                Flag {index + 1}
                <select
                  value={risk.kind}
                  onChange={(event) =>
                    setOutput({
                      ...output,
                      risks: output.risks.map((item, i) =>
                        i === index
                          ? { ...item, kind: event.target.value as typeof risk.kind }
                          : item,
                      ),
                    })
                  }
                >
                  {Object.entries(riskLabels).map(([key, name]) => (
                    <option key={key} value={key}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <EvidenceEditor
                label={'Flag ' + (index + 1)}
                value={risk.evidence}
                onChange={(evidence) =>
                  setOutput({
                    ...output,
                    risks: output.risks.map((item, i) =>
                      i === index
                        ? { ...item, evidence: evidence === 'no supporting text' ? [] : evidence }
                        : item,
                    ),
                  })
                }
              />
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  setOutput({ ...output, risks: output.risks.filter((_, i) => i !== index) })
                }
              >
                <Trash2 size={16} />
                Remove flag
              </button>
            </div>
          ))}
          <button
            type="button"
            className="secondary"
            disabled={output.risks.length >= 6}
            onClick={() =>
              setOutput({
                ...output,
                risks: [
                  ...output.risks,
                  { kind: 'unverified-team-claim', evidence: [{ field: 'actions', quote: '' }] },
                ],
              })
            }
          >
            <Plus size={16} />
            Add flag
          </button>
        </details>
      )}
      <label>
        Reason for your decision
        <textarea
          aria-label="Reason for the assessment decision"
          value={notes}
          maxLength={1500}
          rows={2}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      <div className="run-actions">
        <button
          className="primary"
          disabled={!notes.trim() || !record.proposal || !matchesProposal}
          onClick={() => finish('accept')}
        >
          <Check size={16} />
          Accept assessment
        </button>
        {saved && (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              if (editing) setOutput(structuredClone(initial));
              setEditing(!editing);
            }}
          >
            {editing ? <X size={16} /> : <Pencil size={16} />}
            {editing ? 'Cancel edits' : 'Edit assessment'}
          </button>
        )}
        {!reading && record.proposal && (
          <button
            className="secondary"
            disabled={!notes.trim() || !changed || !assessed}
            onClick={() => finish('edit')}
          >
            <Save size={16} />
            Save edited assessment
          </button>
        )}
        <button className="secondary" disabled={!notes.trim()} onClick={() => finish('reject')}>
          <X size={16} />
          Reject assessment
        </button>
        {!reading && (
          <button
            className="secondary"
            disabled={!notes.trim() || !assessed}
            onClick={() => finish('override')}
          >
            <Pencil size={16} />
            Save my own assessment
          </button>
        )}
      </div>
    </fieldset>
  );
}

export function InterpretationStatus({
  model,
  guided = false,
}: {
  model: Model;
  guided?: boolean;
}) {
  if (!model.view?.supported && !model.error) return null;
  return (
    <div className="interpretation-status">
      {model.dialog}
      {(!guided || model.error) && (
        <button
          className="icon-button"
          title="Refresh assessments"
          aria-label="Refresh assessments"
          disabled={model.busy || !!model.pending}
          onClick={() => void model.reload()}
        >
          <RefreshCw size={16} />
        </button>
      )}
      {model.view?.supported && (!guided || model.view.enabled) && (
        <span className="muted">AI assessments remaining: {model.view.remainingCalls}</span>
      )}
      {model.error && (
        <p className="error" role="alert">
          {model.error}
        </p>
      )}
      {model.pending && !model.busy && (
        <button className="secondary" onClick={() => void model.perform(model.pending!)}>
          <RefreshCw size={16} />
          Retry assessment request
        </button>
      )}
    </div>
  );
}
type AssessmentTarget = {
  model: Model;
  review: Review | null;
  releaseId: string;
  responseId: string;
  blocked: boolean;
  guided?: boolean;
};

function assessmentScope({ model, review, releaseId, blocked }: AssessmentTarget) {
  const release = review?.releases.find((item) => item.id === releaseId);
  const unassessed = release?.unassessedActions ?? [];
  const inject = review?.package.injects.find((item) => item.id === release?.injectId);
  const assessable = (inject?.expectedActions?.length ?? 0) > unassessed.length;
  return { unassessed, disabled: blocked || model.busy || !!model.pending || !assessable };
}

export function AskForAssessment(target: AssessmentTarget) {
  const { model, releaseId, responseId, guided } = target;
  if (!model.view?.supported || (guided && !model.view.enabled)) return null;
  const waiting = model.view.records.some(
    ({ record }) => record.releaseId === releaseId && ['queued', 'running'].includes(record.status),
  );
  const { disabled } = assessmentScope(target);
  return (
    <button
      className="secondary"
      disabled={disabled || !model.view.enabled || !model.view.remainingCalls || waiting}
      onClick={() => model.submit('', { releaseId, responseId, mode: 'ai' })}
    >
      <Sparkles size={16} />
      {guided && waiting ? 'Waiting for the AI assessment' : 'Ask AI to assess the response'}
    </button>
  );
}

export function InterpretationPanel({
  requestAbove,
  onEditing,
  ...target
}: AssessmentTarget & {
  requestAbove: boolean;
  onEditing?: ((editing: boolean) => void) | undefined;
}) {
  const { model, releaseId, responseId } = target;
  if (!model.view?.supported) return null;
  const { unassessed, disabled } = assessmentScope(target);
  const records = model.view.records.filter((item) => item.record.releaseId === releaseId);
  const current = currentAssessment(records, responseId);
  const stale = current && (current.stale || current.record.responseId !== responseId);
  return (
    <section className="interpretation-panel" aria-label="Assessment of the team response">
      <div className="section-heading">
        <h3>Assessment of the team response</h3>
        {current && (
          <span className="badge">
            {stale
              ? 'Earlier response'
              : reviewWords[current.record.review?.decision ?? current.record.status]}
          </span>
        )}
      </div>
      <UnassessedActions actions={unassessed} />
      <div className="run-actions">
        {!requestAbove && <AskForAssessment {...target} />}
        <button
          className="secondary"
          disabled={disabled}
          onClick={() => model.submit('', { releaseId, responseId, mode: 'manual' })}
        >
          <Pencil size={16} />
          Assess the response myself
        </button>
      </div>
      {current && (
        <>
          <p className="muted">Last updated: {date(current.record.updatedAt)}</p>
          {current.record.error && <p className="error">{current.record.error}</p>}
          {current.record.review && (
            <p className="run-notice">Facilitator's reason: {current.record.review.notes}</p>
          )}
          {['queued', 'running'].includes(current.record.status) ? (
            <p role="status">
              {current.record.status === 'queued'
                ? 'Waiting for the AI assessment to start.'
                : 'AI assessment in progress.'}
            </p>
          ) : (
            <AssessmentReview
              key={current.record.id + '/' + current.record.revision}
              view={stale ? { ...current, stale: true } : current}
              disabled={disabled}
              submit={model.submit}
              onEditing={onEditing}
            />
          )}
          <details>
            <summary>Assessment history ({records.length})</summary>
            {records.map((item) => (
              <p key={item.record.id}>
                {reviewWords[item.record.status]} /{' '}
                {item.record.review ? reviewWords[item.record.review.decision] : 'not yet reviewed'}{' '}
                /{' '}
                {item.stale || item.record.responseId !== responseId
                  ? 'earlier response'
                  : 'current response'}{' '}
                / {date(item.record.createdAt)}
              </p>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
