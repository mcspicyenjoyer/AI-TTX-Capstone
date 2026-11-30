import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Plus, RefreshCw, Save, Sparkles, Trash2, X } from 'lucide-react';
import type { Static } from '@sinclair/typebox';
import {
  InterpretationListSchema,
  InterpretationViewSchema,
  type InterpretationView,
  type InterpretationOutput,
  type ActionAssessment,
} from '../contracts/interpretation.js';
import { ApiError, request } from './api.js';
import { date, optionLabel } from './exercise-format.js';
import { useUnsavedGuard } from './unsaved-guard.js';

type Pending = { path: string; body: Record<string, unknown> };
export function useInterpretations(enabled: boolean, root: string, onSessionExpired: () => void) {
  const [view, setView] = useState<Static<typeof InterpretationListSchema> | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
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
      await request(InterpretationViewSchema, command.path, command.body);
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
    void perform({
      path: root + '/interpretations' + suffix,
      body: { ...body, commandId: crypto.randomUUID() },
    });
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
  return { view, error, busy, pending, submit, reload, perform };
}
type Model = ReturnType<typeof useInterpretations>;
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
  present: 'Covered',
  partial: 'Partly covered',
  missing: 'Not covered',
  unclear: 'Unclear',
};
type Evidence = ActionAssessment['evidence'];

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
            <option value="actions">Actions</option>
            <option value="rationale">Reason for the decision</option>
            <option value="informationRequests">Questions from the team</option>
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

function AssessmentReview({
  view,
  disabled,
  submit,
}: {
  view: InterpretationView;
  disabled: boolean;
  submit: Model['submit'];
}) {
  const record = view.record;
  const initial: InterpretationOutput = record.review?.output ??
    record.proposal ?? {
      actions: record.input.expectedActions.map((action) => ({
        actionKey: action.key,
        label: 'missing',
        evidence: 'no supporting text',
      })),
      summary: { decision: 'no supporting text', rationale: 'no supporting text' },
      risks: [],
      recommendedFollowUpId: null,
      // An inject with approved follow-ups needs a stated recommendation or abstention.
      ...(record.input.followUps ? { followUpEvidence: 'no supporting text' as const } : {}),
    };
  const [output, setOutput] = useState<InterpretationOutput>(structuredClone(initial));
  const [notes, setNotes] = useState('');
  const changed = JSON.stringify(output) !== JSON.stringify(initial);
  useUnsavedGuard(changed || !!notes.trim());
  const matchesProposal = JSON.stringify(output) === JSON.stringify(record.proposal);
  const finish = (decision: 'accept' | 'edit' | 'reject' | 'override') =>
    submit('/' + record.id + '/review', {
      expectedRevision: record.revision,
      expectedHash: view.hash,
      decision,
      notes,
      output: ['edit', 'override'].includes(decision) ? output : null,
    });
  return (
    <fieldset className="interpretation-editor" disabled={disabled || view.stale}>
      <legend>Review the assessment</legend>
      {output.actions.map((action, index) => (
        <div className="interpretation-action" key={action.actionKey}>
          <label>
            {record.input.expectedActions.find((item) => item.key === action.actionKey)?.text}
            <select
              aria-label={optionLabel(action.actionKey) + ': coverage'}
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
      {record.input.followUps && (
        // ADR-051/055: the analysis may recommend one approved follow-up, or neither. The
        // facilitator still chooses on the Exercise tab after closing the update.
        <div className="interpretation-action">
          <label>
            Recommended follow-up
            <select
              aria-label="Recommended follow-up"
              value={output.recommendedFollowUpId ?? ''}
              onChange={(event) =>
                setOutput({
                  ...output,
                  recommendedFollowUpId: event.target.value || null,
                  ...(event.target.value ? {} : { followUpEvidence: 'no supporting text' }),
                })
              }
            >
              <option value="">Neither: the response does not show which applies</option>
              {record.input.followUps.map((item) => (
                <option key={item.id} value={item.id}>
                  Follow-up {item.option.toUpperCase()}: {item.trigger}
                </option>
              ))}
            </select>
          </label>
          {output.recommendedFollowUpId && (
            <EvidenceEditor
              label="Quote supporting the recommendation"
              value={output.followUpEvidence ?? 'no supporting text'}
              maximum={2}
              length={500}
              onChange={(followUpEvidence) => setOutput({ ...output, followUpEvidence })}
            />
          )}
        </div>
      )}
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
                <option value="unverified-team-claim">Unverified team claim</option>
                <option value="unresolved-disagreement">Unresolved disagreement</option>
                <option value="ai-directed-instruction">Text telling the AI what to do</option>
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
      <label>
        Why are you accepting or changing this assessment?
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
        <button
          className="secondary"
          disabled={!notes.trim() || !record.proposal || !changed}
          onClick={() => finish('edit')}
        >
          <Save size={16} />
          Save edited assessment
        </button>
        <button className="secondary" disabled={!notes.trim()} onClick={() => finish('reject')}>
          <X size={16} />
          Reject assessment
        </button>
        <button className="secondary" disabled={!notes.trim()} onClick={() => finish('override')}>
          <Pencil size={16} />
          Save my own assessment
        </button>
      </div>
    </fieldset>
  );
}

export function InterpretationStatus({ model }: { model: Model }) {
  if (!model.view?.supported && !model.error) return null;
  return (
    <div className="interpretation-status">
      <button
        className="icon-button"
        title="Refresh assessments"
        aria-label="Refresh assessments"
        disabled={model.busy || !!model.pending}
        onClick={() => void model.reload()}
      >
        <RefreshCw size={16} />
      </button>
      {model.view?.supported && (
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
export function InterpretationPanel({
  model,
  releaseId,
  responseId,
  blocked,
}: {
  model: Model;
  releaseId: string;
  responseId: string;
  blocked: boolean;
}) {
  if (!model.view?.supported) return null;
  const records = model.view.records.filter((item) => item.record.releaseId === releaseId);
  const current = records.at(-1);
  const waiting = records.some((item) => ['queued', 'running'].includes(item.record.status));
  const disabled = blocked || model.busy || !!model.pending;
  return (
    <section className="interpretation-panel" aria-label="Assessment of the team response">
      <div className="section-heading">
        <h3>Assessment of the team response</h3>
        {current && (
          <span className="badge">
            {current.stale || current.record.responseId !== responseId
              ? 'Earlier response'
              : reviewWords[current.record.review?.decision ?? current.record.status]}
          </span>
        )}
      </div>
      <div className="run-actions">
        <button
          className="secondary"
          disabled={disabled || !model.view.enabled || !model.view.remainingCalls || waiting}
          onClick={() => model.submit('', { releaseId, responseId, mode: 'ai' })}
        >
          <Sparkles size={16} />
          Ask AI to assess the response
        </button>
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
            <p className="run-notice">
              {reviewWords[current.record.review.decision]} by the facilitator:
              {current.record.review.notes}
            </p>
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
              view={current}
              disabled={disabled || current.record.responseId !== responseId}
              submit={model.submit}
            />
          )}
          <details>
            <summary>Assessment history ({records.length})</summary>
            {records.map((item) => (
              <p key={item.record.id}>
                {reviewWords[item.record.status]} /{' '}
                {item.record.review ? reviewWords[item.record.review.decision] : 'not yet reviewed'}{' '}
                / {item.stale ? 'earlier response' : 'current response'} /{' '}
                {date(item.record.createdAt)}
              </p>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
