import { useState } from 'react';
import { useUnsavedGuard } from './unsaved-guard.js';
import { Check, CheckCircle2, RefreshCw } from 'lucide-react';
import type { Run } from '../contracts/exercise.js';
import {
  DispositionSchema,
  ClosureSchema,
  type Disposition,
  type OutcomeReview,
} from '../contracts/outcomes.js';
import type { OutcomeModel } from './use-outcomes.js';
import { OutcomeText } from './response-form.js';

// An information-only follow-up takes no team response: the facilitator records that it was
// read and noted, and that closes it (ADR-050).
export function AcknowledgeForm({
  position,
  run,
  disabled,
  submit,
}: {
  position: OutcomeReview['positions'][number];
  run: Run;
  disabled: boolean;
  submit: OutcomeModel['submit'];
}) {
  const [note, setNote] = useState('');
  useUnsavedGuard(!!note.trim());
  return (
    <fieldset className="record-form" disabled={disabled}>
      <legend>Acknowledge follow-up</legend>
      <p className="muted">
        This follow-up was for information. The team does not answer it, and it is not an unanswered
        update.
      </p>
      <OutcomeText label="What did the team note?" value={note} onChange={setNote} />
      <button
        className="primary"
        disabled={!note.trim()}
        onClick={() =>
          submit(ClosureSchema, 'acknowledgements', {
            expectedRunRevision: run.revision,
            releaseId: position.releaseId,
            note,
          })
        }
      >
        <CheckCircle2 size={16} />
        Acknowledge and close
      </button>
    </fieldset>
  );
}

export function DispositionForm({
  position,
  run,
  disabled,
  submit,
}: {
  position: OutcomeReview['positions'][number];
  run: Run;
  disabled: boolean;
  submit: OutcomeModel['submit'];
}) {
  const [draft, setDraft] = useState({
    observations: '',
    unresolvedGaps: '',
    decision: 'reviewed' as Disposition['decision'],
    expectedRunRevision: run.revision,
    responseId: position.response?.id ?? null,
  });
  const [rationale, setRationale] = useState('');
  const stale =
    draft.expectedRunRevision !== run.revision ||
    draft.responseId !== (position.response?.id ?? null);
  const latest = position.dispositions.at(-1);
  const dirty = !!draft.observations || !!draft.unresolvedGaps || draft.decision !== 'reviewed';
  useUnsavedGuard(dirty || !!rationale.trim());
  return (
    <fieldset className="record-form" disabled={disabled}>
      <legend>Facilitator review</legend>
      <p className="muted">
        {position.response
          ? `Reviewing version ${position.response.revision} of the team response`
          : 'No team response recorded.'}
      </p>
      <label>
        Review decision
        <select
          aria-label="Review decision"
          value={draft.decision}
          onChange={(event) =>
            setDraft({ ...draft, decision: event.target.value as Disposition['decision'] })
          }
        >
          <option value="reviewed">Reviewed</option>
          <option value="clarification-required">Ask for more information</option>
          <option value="hold">Keep open</option>
        </select>
      </label>
      <OutcomeText
        label="What did the team decide?"
        value={draft.observations}
        onChange={(observations) => setDraft({ ...draft, observations })}
      />
      <OutcomeText
        label="What is still unresolved?"
        value={draft.unresolvedGaps}
        onChange={(unresolvedGaps) => setDraft({ ...draft, unresolvedGaps })}
      />
      {stale && (
        <p className="run-notice" role="status">
          The exercise or response has changed. Check the latest response before saving your review.
        </p>
      )}
      <div className="run-actions">
        {stale && (
          <button
            className="secondary"
            onClick={() =>
              setDraft({
                ...draft,
                expectedRunRevision: run.revision,
                responseId: position.response?.id ?? null,
              })
            }
          >
            <RefreshCw size={16} />
            Use latest version
          </button>
        )}
        <button
          className="secondary"
          disabled={
            stale ||
            run.state !== 'active' ||
            !draft.observations.trim() ||
            (!position.response && !draft.unresolvedGaps.trim())
          }
          onClick={() =>
            submit(DispositionSchema, 'dispositions', { ...draft, releaseId: position.releaseId })
          }
        >
          <Check size={16} />
          Save facilitator review
        </button>
      </div>
      {latest && (
        <>
          <OutcomeText
            label="Why can you close this update?"
            value={rationale}
            onChange={setRationale}
          />
          <button
            className="primary"
            disabled={
              dirty ||
              stale ||
              run.state !== 'active' ||
              !rationale.trim() ||
              latest.decision !== 'reviewed' ||
              latest.responseId !== (position.response?.id ?? null)
            }
            onClick={() =>
              submit(ClosureSchema, 'closures', {
                expectedRunRevision: run.revision,
                releaseId: position.releaseId,
                dispositionId: latest.id,
                rationale,
              })
            }
          >
            <CheckCircle2 size={16} />
            Close update
          </button>
        </>
      )}
    </fieldset>
  );
}
