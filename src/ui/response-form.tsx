import { useId, useState } from 'react';
import { useUnsavedGuard } from './unsaved-guard.js';
import { Check, Pencil, RefreshCw } from 'lucide-react';
import type { Run } from '../contracts/exercise.js';
import { ResponseViewSchema, type TeamOutcomes } from '../contracts/outcomes.js';
import type { OutcomeModel } from './use-outcomes.js';

const maxLength = 3000;

export function OutcomeText({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const hint = useId();
  const [blocked, setBlocked] = useState(false);
  const remaining = maxLength - value.length;
  return (
    <label>
      {label}
      <textarea
        aria-label={label}
        aria-describedby={blocked || remaining <= 100 ? hint : undefined}
        value={value}
        maxLength={maxLength}
        onPaste={(event) => {
          // Native maxlength can silently drop a final qualification on paste.
          const { selectionStart, selectionEnd } = event.currentTarget;
          const text = event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
          const tooLong = text.length > remaining + (selectionEnd - selectionStart);
          if (tooLong) event.preventDefault();
          setBlocked(tooLong);
        }}
        onChange={(event) => {
          setBlocked(false);
          onChange(event.target.value);
        }}
      />
      {blocked ? (
        <span id={hint} role="alert">
          Paste cancelled. Your text is unchanged. The limit is 3,000 characters.
        </span>
      ) : remaining === 0 ? (
        <span id={hint} role="status">
          3,000-character limit reached.
        </span>
      ) : remaining <= 100 ? (
        <span id={hint}>
          {remaining} {remaining === 1 ? 'character' : 'characters'} left
        </span>
      ) : null}
    </label>
  );
}

export function ResponseForm({
  position,
  run,
  disabled,
  submit,
}: {
  position: TeamOutcomes['positions'][number];
  run: Run;
  disabled: boolean;
  submit: OutcomeModel['submit'];
}) {
  const [draft, setDraft] = useState({
    actions: '',
    rationale: '',
    informationRequests: '',
    expectedRunRevision: run.revision,
    previousResponseId: position.response?.id ?? null,
  });
  const stale =
    draft.expectedRunRevision !== run.revision ||
    draft.previousResponseId !== (position.response?.id ?? null);
  const saved = position.response;
  useUnsavedGuard(
    !!(draft.actions || draft.rationale || draft.informationRequests) &&
      (!saved ||
        draft.actions !== saved.actions ||
        draft.rationale !== saved.rationale ||
        draft.informationRequests !== saved.informationRequests),
  );
  function reviewLatest() {
    setDraft((value) => ({
      ...value,
      expectedRunRevision: run.revision,
      previousResponseId: position.response?.id ?? null,
    }));
  }
  return (
    <fieldset className="record-form" disabled={disabled}>
      <legend>Your team decision</legend>
      {position.response && (
        <button
          className="secondary"
          onClick={() => {
            const response = position.response!;
            setDraft({
              actions: response.actions,
              rationale: response.rationale,
              informationRequests: response.informationRequests,
              expectedRunRevision: run.revision,
              previousResponseId: response.id,
            });
          }}
        >
          <Pencil size={16} />
          Edit the saved response
        </button>
      )}
      <OutcomeText
        label="What will the team do, and who will do it?"
        value={draft.actions}
        onChange={(actions) => setDraft({ ...draft, actions })}
      />
      <OutcomeText
        label="Why did you choose this?"
        value={draft.rationale}
        onChange={(rationale) => setDraft({ ...draft, rationale })}
      />
      <OutcomeText
        label="What else do you need to know? (optional)"
        value={draft.informationRequests}
        onChange={(informationRequests) => setDraft({ ...draft, informationRequests })}
      />
      {stale && (
        <p className="run-notice" role="status">
          The exercise or team response has changed. Your draft is still here. Check the latest
          response before submitting.
        </p>
      )}
      <div className="run-actions">
        {stale && (
          <button className="secondary" onClick={reviewLatest}>
            <RefreshCw size={16} />
            Use latest version
          </button>
        )}
        <button
          className="primary"
          disabled={
            stale || run.state !== 'active' || !draft.actions.trim() || !draft.rationale.trim()
          }
          onClick={() =>
            submit(ResponseViewSchema, 'team-responses', {
              ...draft,
              releaseId: position.releaseId,
            })
          }
        >
          <Check size={16} />
          Submit team response
        </button>
      </div>
    </fieldset>
  );
}
