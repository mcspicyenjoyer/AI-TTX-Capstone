import { useEffect, useState } from 'react';
import { GitBranch } from 'lucide-react';
import { FollowUpSelectionSchema, type Review } from '../contracts/exercise.js';
import type { ResponseView } from '../contracts/outcomes.js';
import type { ExerciseWorkspaceModel } from './use-exercise-workspace.js';
import { useUnsavedGuard } from './unsaved-guard.js';
import { exerciseText } from './exercise-format.js';

// The facilitator's choice between a closed decision's two approved follow-ups (ADR-049,
// ADR-055). The choice releases nothing: the chosen follow-up is then approved and sent like
// any update. A reviewed response analysis may recommend one; the facilitator decides.
export function FollowUpChoice({
  review,
  choice,
  disabled,
  submit,
  guided,
  reply,
}: {
  review: Review;
  choice: NonNullable<Review['followUpChoice']>;
  disabled: boolean;
  submit: ExerciseWorkspaceModel['submit'];
  guided: boolean;
  reply: ResponseView | null;
}) {
  const [selected, setSelected] = useState(choice.selectedInjectId ?? '');
  const [rationale, setRationale] = useState('');
  useUnsavedGuard(!!rationale.trim());
  useEffect(() => {
    setSelected(choice.selectedInjectId ?? '');
    setRationale('');
  }, [choice.parentReleaseId, choice.selectedInjectId]);
  const options = choice.optionIds.map((id) =>
    review.package.injects.find((inject) => inject.id === id)!,
  );
  const parent = review.package.injects.find((inject) => inject.id === choice.parentInjectId);
  const name = (id: string | null) => {
    const option = options.find((item) => item.id === id);
    return option ? `Follow-up ${option.followUpOf!.option.toUpperCase()}` : '';
  };
  const recommendation = !choice.recommendation
    ? guided
      ? 'Choose the message that fits the discussion. Choosing does not send it.'
      : 'No reviewed response analysis for this update yet. Review the team response under Responses and outcomes first, or choose without it.'
    : choice.recommendation.recommendedInjectId === null
      ? 'The reviewed response analysis did not recommend either follow-up.'
      : `The reviewed response analysis recommends ${name(choice.recommendation.recommendedInjectId)}. You decide.`;
  return (
    <section className="run-section" aria-label="Choose the follow-up">
      <h3>
        {choice.selectedInjectId ? 'Change the follow-up' : 'Choose the follow-up'} after update{' '}
        {parent?.position ?? ''}
      </h3>
      {guided && reply && (
        <div className="guided-reply">
          <strong>Team reply</strong>
          <p className="preserve-lines">{reply.actions}</p>
          <p className="preserve-lines">
            <strong>Why:</strong> {reply.rationale}
          </p>
          {!!reply.informationRequests && (
            <p className="preserve-lines">
              <strong>Still needed:</strong> {reply.informationRequests}
            </p>
          )}
        </div>
      )}
      <p className="run-notice" role="status">
        {recommendation}
      </p>
      <fieldset className="record-form follow-up-choice" disabled={disabled}>
        <legend>Which follow-up should the team receive next?</legend>
        {options.map((option) => (
          <label className="follow-up-option" key={option.id}>
            <input
              type="radio"
              name={'follow-up-' + choice.parentReleaseId}
              value={option.id}
              checked={selected === option.id}
              onChange={() => setSelected(option.id)}
            />
            <div>
              <strong>
                {name(option.id)}: {option.title}
              </strong>
              <span>Choose when: {exerciseText(option.followUpOf!.trigger)}</span>
              <span>
                {option.followUpOf!.response === 'information-only'
                  ? 'For information: the team reads it and you acknowledge it.'
                  : 'Needs a team response, like a main update.'}
              </span>
            </div>
          </label>
        ))}
        <label>
          Why this follow-up?
          <textarea
            aria-label="Why this follow-up?"
            rows={3}
            maxLength={2000}
            value={rationale}
            onChange={(event) => setRationale(event.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={
            !selected ||
            !rationale.trim() ||
            review.run.state !== 'active' ||
            selected === choice.selectedInjectId
          }
          onClick={() =>
            submit(FollowUpSelectionSchema, 'follow-ups', {
              packageHash: review.packageHash,
              parentReleaseId: choice.parentReleaseId,
              injectId: selected,
              rationale,
            })
          }
        >
          <GitBranch size={17} />
          {choice.selectedInjectId ? 'Change follow-up' : 'Choose follow-up'}
        </button>
      </fieldset>
    </section>
  );
}
