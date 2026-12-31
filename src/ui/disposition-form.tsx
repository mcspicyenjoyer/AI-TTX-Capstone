import { useState } from 'react';
import { useUnsavedGuard } from './unsaved-guard.js';
import { Check, CheckCircle2, MessageCircleQuestion, RefreshCw } from 'lucide-react';
import type { Run } from '../contracts/exercise.js';
import type { ResponseFit } from '../contracts/interpretation.js';
import {
  DispositionSchema,
  ClosureSchema,
  type Disposition,
  type OutcomeReview,
} from '../contracts/outcomes.js';
import type { OutcomeModel } from './use-outcomes.js';
import { OutcomeText } from './response-form.js';
import { updateName } from './exercise-format.js';

const readings: Record<ResponseFit['kind'], string> = {
  expected: 'The reply addresses the decision.',
  alternative: 'The team may have another way to handle this.',
  incomplete: 'A detail of the decision may be missing.',
  disagreement: 'The team may not agree yet.',
  'off-topic': 'The reply may answer a different question.',
  'no-fit': 'Neither follow-up may fit the reply.',
};
const replyFields = {
  actions: 'Actions',
  rationale: 'Reason for the decision',
  informationRequests: 'Questions from the team',
};

function PrivateSuggestion({ fit, clarify }: { fit: ResponseFit; clarify: (() => void) | null }) {
  const { kind, question, evidence, context } = fit;
  const heading = (
    <>
      <strong>Private AI suggestion:</strong> {readings[kind]}
    </>
  );
  const sources = (
    <>
      {evidence && (
        <blockquote>
          <cite>Current team reply / {replyFields[evidence.field]}</cite>
          <q>{evidence.quote}</q>
        </blockquote>
      )}
      {context && (
        <blockquote>
          <cite>
            Earlier team reply /{' '}
            {updateName({ injectPosition: context.update, followUp: context.followUp })} /{' '}
            {replyFields[context.field]}
          </cite>
          <q>{context.quote}</q>
        </blockquote>
      )}
      <p>
        Check the reply against the sources. This is not a grade.
        {context && ' An earlier reply gives context, not evidence of a new action.'}
      </p>
    </>
  );
  return (
    <aside className="response-fit" aria-label="Private AI suggestion" aria-live="polite">
      {!question && !context ? (
        <details>
          <summary>{heading}</summary>
          {sources}
        </details>
      ) : (
        <>
          {heading}
          {sources}
          {question && (
            <>
              <h4>Question to ask aloud</h4>
              <p className="preserve-lines">{question}</p>
              {clarify && (
                <button type="button" className="secondary" onClick={clarify}>
                  <MessageCircleQuestion size={16} /> Record a clarification
                </button>
              )}
            </>
          )}
        </>
      )}
    </aside>
  );
}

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
  guided = false,
  fit,
}: {
  position: OutcomeReview['positions'][number];
  run: Run;
  disabled: boolean;
  submit: OutcomeModel['submit'];
  guided?: boolean;
  fit?: ResponseFit | undefined;
}) {
  const [started, setStarted] = useState(false);
  const [edited, setDraft] = useState({
    observations: '',
    unresolvedGaps: '',
    decision: 'reviewed' as Disposition['decision'],
    expectedRunRevision: run.revision,
    responseId: position.response?.id ?? null,
  });
  const [rationale, setRationale] = useState('');
  const dirty = !!edited.observations || !!edited.unresolvedGaps || edited.decision !== 'reviewed';
  // Start against the visible reply. Once the facilitator types, keep the original
  // binding so a revised reply or a pause cannot silently change their review.
  const draft =
    guided && !dirty && !rationale
      ? { ...edited, expectedRunRevision: run.revision, responseId: position.response?.id ?? null }
      : edited;
  const stale =
    draft.expectedRunRevision !== run.revision ||
    draft.responseId !== (position.response?.id ?? null);
  const latest = position.dispositions.at(-1);
  const clarifying = draft.decision === 'clarification-required';
  const asked =
    latest?.decision === 'clarification-required' && latest.responseId === draft.responseId;
  const reviewed =
    latest?.decision === 'reviewed' && latest.responseId === (position.response?.id ?? null);
  const combined = guided && position.response && !reviewed && draft.decision === 'reviewed';
  useUnsavedGuard(dirty || !!rationale.trim());
  if (guided && !started && !position.response && !latest)
    return (
      <div>
        <button
          type="button"
          className="secondary"
          disabled={disabled || run.state !== 'active'}
          onClick={() => setStarted(true)}
        >
          Record no response
        </button>
      </div>
    );
  return (
    <fieldset className="record-form" disabled={disabled}>
      <legend>Facilitator review</legend>
      {fit && !stale && !asked && (
        <PrivateSuggestion
          fit={fit}
          clarify={
            clarifying ? null : () => setDraft({ ...draft, decision: 'clarification-required' })
          }
        />
      )}
      <label>
        Review decision
        <select
          aria-label="Review decision"
          value={draft.decision}
          onChange={(event) =>
            setDraft({ ...draft, decision: event.target.value as Disposition['decision'] })
          }
        >
          <option value="reviewed">
            {guided && position.response && !reviewed ? 'Review and close' : 'Reviewed'}
          </option>
          <option value="clarification-required">Ask for more information</option>
          <option value="hold">Keep open</option>
        </select>
      </label>
      {clarifying && (
        <p className="muted">
          Ask aloud. Saving this note keeps the update open without sending a message. The team can
          revise its response.
        </p>
      )}
      <OutcomeText
        label={
          clarifying
            ? 'What did you ask the team to clarify?'
            : combined
              ? 'What did the team decide, and why can you move on?'
              : guided && !position.response
                ? 'What happened instead of a team reply?'
                : 'What did the team decide?'
        }
        value={draft.observations}
        onChange={(observations) => setDraft({ ...draft, observations })}
      />
      <OutcomeText
        label="What is still unresolved?"
        description={
          position.response
            ? 'List any check or decision still open for the report. Leave blank if none.'
            : 'Note which decision is still open without a team reply.'
        }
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
          className="primary"
          disabled={
            stale ||
            run.state !== 'active' ||
            !draft.observations.trim() ||
            (!position.response && !draft.unresolvedGaps.trim())
          }
          onClick={() => {
            if (combined)
              submit(ClosureSchema, 'review-and-close', {
                expectedRunRevision: draft.expectedRunRevision,
                releaseId: position.releaseId,
                responseId: draft.responseId,
                note: draft.observations,
                unresolvedGaps: draft.unresolvedGaps,
              });
            else
              submit(DispositionSchema, 'dispositions', {
                ...draft,
                releaseId: position.releaseId,
              });
          }}
        >
          <Check size={16} />
          {combined ? 'Record review and close' : 'Save facilitator review'}
        </button>
      </div>
      {latest && (!guided || reviewed) && (
        <>
          <OutcomeText
            label="Why can you close this update?"
            value={rationale}
            onChange={(value) => {
              setDraft(draft);
              setRationale(value);
            }}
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
