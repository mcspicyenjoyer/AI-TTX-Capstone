import { useEffect, useState } from 'react';
import { useUnsavedGuard } from './unsaved-guard.js';
import { CheckCircle2, RefreshCw, TriangleAlert } from 'lucide-react';
import type { Actor } from '../contracts/profile.js';
import type { Review } from '../contracts/exercise.js';
import { CompletionSchema, type ResponseView } from '../contracts/outcomes.js';
import { useOutcomes } from './use-outcomes.js';
import { ResponseForm, OutcomeText } from './response-form.js';
import { AcknowledgeForm, DispositionForm } from './disposition-form.js';
import { ClarificationWorkspace } from './clarification-workspace.js';
import { date, updateName } from './exercise-format.js';
import {
  AskForAssessment,
  currentResponseFit,
  useInterpretations,
  InterpretationPanel,
  InterpretationStatus,
} from './interpretation-workspace.js';

export function SavedResponse({ response }: { response: ResponseView }) {
  return (
    <div className="saved-response">
      <p className="muted">
        Version {response.revision}, saved {date(response.recordedAt)}
      </p>
      <details>
        <summary>Response details</summary>
        <p>Recorded by: {response.actorId}</p>
      </details>
      <h3>Agreed actions</h3>
      <p className="inject-body">{response.actions}</p>
      <h3>Why the team chose this</h3>
      <p className="inject-body">{response.rationale}</p>
      {response.informationRequests && (
        <>
          <h3>What the team needed to know</h3>
          <p className="inject-body">{response.informationRequests}</p>
        </>
      )}
    </div>
  );
}

export type OutcomeProgress = { reply: ResponseView | null; revision: number; pending: boolean };

export function OutcomeWorkspace({
  actor,
  review,
  selected,
  blocked,
  onChanged,
  onSessionExpired,
  guided = false,
  onProgress,
}: {
  actor: Actor;
  review: Review | null;
  selected: string;
  blocked: boolean;
  onChanged: () => void;
  onSessionExpired: () => void;
  guided?: boolean;
  onProgress?: (progress: OutcomeProgress) => void;
}) {
  const [track, runId] = selected.split('/');
  const model = useOutcomes(
    actor,
    `/api/tracks/${track}/runs/${runId}`,
    onChanged,
    onSessionExpired,
  );
  const { view, error, pending, busy, saved, submit } = model;
  const interpretations = useInterpretations(
    actor.role === 'facilitator' && track === 'technical',
    '/api/tracks/' + track + '/runs/' + runId,
    onSessionExpired,
  );
  const [rationale, setRationale] = useState('');
  const complete = !!view && 'completion' in view && !!view.completion;
  useUnsavedGuard(!complete && !!rationale.trim(), !!pending);
  const reply =
    view?.positions.find(
      (row) => row.closed && row.releaseId === review?.followUpChoice?.parentReleaseId,
    )?.response ?? null;
  useEffect(() => {
    onProgress?.({ reply, pending: !!pending, revision: view?.run.revision ?? 0 });
  }, [onProgress, pending, view?.run.revision, reply?.id]);
  useEffect(() => {
    if (guided && !pending && !busy && view && review && view.run.revision < review.run.revision)
      void model.reload();
  }, [guided, pending, busy, view?.run.revision, review?.run.revision]);
  const [editingQuestion, setEditingQuestion] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState(false);
  const disabled = blocked || busy || !!pending || !!error || editingQuestion;
  const release = review?.releases.at(-1);
  const current = release && review?.package.injects.find((item) => item.id === release.injectId);
  const followUps = review?.package.injects.flatMap(({ followUpOf }) =>
    followUpOf && followUpOf.injectId === release?.injectId ? [followUpOf] : [],
  );
  if (guided && !error && !pending && !view?.positions.length) return null;
  return (
    <section className="run-section outcomes" aria-label="Responses and outcomes">
      <div className="outcome-heading">
        <h2>Responses and outcomes</h2>
        <button
          className="icon-button"
          title="Refresh team responses"
          aria-label="Refresh team responses"
          disabled={busy || !!pending}
          onClick={() => void model.reload()}
        >
          <RefreshCw size={18} />
        </button>
        {actor.role === 'facilitator' && (
          <InterpretationStatus model={interpretations} guided={guided} />
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          <TriangleAlert size={18} />
          {error}
        </p>
      )}
      {pending && !busy && (
        <button className="secondary" onClick={() => void model.perform(pending)}>
          <RefreshCw size={16} />
          Retry saving the response or review
        </button>
      )}
      {!view && !error && <p role="status">Loading team responses...</p>}
      {view && (
        <>
          {view.run.state === 'paused' && (
            <p className="run-notice" role="status">
              The exercise is paused. Your draft is still here. Resume the exercise to submit a
              response, save a review or close an update.
            </p>
          )}
          {guided &&
            review &&
            release &&
            view.positions.some((p) => !p.closed && p.releaseId === release.id) && (
              <details key={release.id} className="guided-cue">
                <summary>Questions from the team{editingQuestion ? ' / Not saved' : ''}</summary>
                <ClarificationWorkspace
                  review={review}
                  onSessionExpired={onSessionExpired}
                  onDraftChange={setEditingQuestion}
                />
              </details>
            )}
          {!view.positions.length && <p className="muted">No exercise updates have been sent.</p>}
          {'completion' in view && view.completion && (
            <p className="run-notice" role="status">
              Exercise completed: {date(view.completion.recordedAt)}. {view.completion.rationale}
            </p>
          )}
          {'canComplete' in view && view.canComplete && (
            <fieldset className="record-form" disabled={disabled}>
              <legend>Complete exercise</legend>
              <OutcomeText
                label="Why is the exercise ready to end?"
                value={rationale}
                onChange={setRationale}
              />
              <button
                className="primary"
                disabled={!rationale.trim()}
                onClick={() =>
                  submit(CompletionSchema, 'complete', {
                    expectedRunRevision: view.run.revision,
                    rationale,
                  })
                }
              >
                <CheckCircle2 size={16} />
                Complete exercise
              </button>
            </fieldset>
          )}
          {view.positions
            .map((position) => (
              <section
                key={position.releaseId}
                className="response-review"
                aria-label={updateName(position)}
              >
                <details open={!position.closed}>
                  <summary>
                    <h3>{updateName(position)}</h3>
                    <span>
                      {review?.releases.find((item) => item.id === position.releaseId)?.title}
                    </span>
                    <span className={`badge ${position.closed ? 'confirmed' : 'pending'}`}>
                      {position.closed
                        ? 'Closed'
                        : !position.responseExpected
                          ? 'To acknowledge'
                          : position.response
                            ? 'Response received'
                            : 'Awaiting response'}
                    </span>
                  </summary>
                  <div className={position.closed ? undefined : 'review-columns'}>
                    <div>
                      {position.response ? (
                        <SavedResponse response={position.response} />
                      ) : !position.responseExpected ? (
                        <p className="muted">For information only. No team response is needed.</p>
                      ) : (
                        <p className="muted">
                          <span>No team response recorded.</span>
                          {guided &&
                            !position.closed &&
                            ' One participant records the agreed decision and the reason for it.'}
                        </p>
                      )}
                      {guided &&
                        actor.role === 'facilitator' &&
                        !position.closed &&
                        position.response && (
                          <AskForAssessment
                            guided
                            model={interpretations}
                            review={review}
                            releaseId={position.releaseId}
                            responseId={position.response.id}
                            blocked={blocked || view.run.state === 'paused' || editingAssessment}
                          />
                        )}
                      {guided &&
                        !position.closed &&
                        position.responseExpected &&
                        current &&
                        position.releaseId === release?.id && (
                          <details className="guided-cue">
                            <summary>Private discussion prompts</summary>
                            <p>
                              Ask: What would you still need to know before deciding? Who could
                              confirm it?
                            </p>
                            <p className="preserve-lines">{current.facilitatorNotes}</p>
                            {!!release.unassessedActions?.length && (
                              <div className="assessment-scope">
                                <strong>Not assessed for these recipients</strong>
                                <ul>
                                  {release.unassessedActions.map((a) => (
                                    <li key={a}>{a}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </details>
                        )}
                      {'responses' in position && (
                        <>
                          {position.responses.length > 1 && (
                            <details>
                              <summary>
                                Earlier team responses ({position.responses.length})
                              </summary>
                              {position.responses.map((response) => (
                                <SavedResponse key={response.id} response={response} />
                              ))}
                            </details>
                          )}
                          {position.dispositions.map((disposition) => (
                            <div className="run-gap" key={disposition.id}>
                              <strong>
                                {
                                  {
                                    reviewed: 'Reviewed',
                                    'clarification-required': 'More information requested',
                                    hold: 'Kept open',
                                  }[disposition.decision]
                                }{' '}
                                / {date(disposition.recordedAt)}
                              </strong>
                              <p className="inject-body">{disposition.observations}</p>
                              <p className="inject-body">{disposition.unresolvedGaps}</p>
                            </div>
                          ))}
                          {position.closure && (
                            <p className="run-notice">
                              Reason for closing this update: {position.closure.rationale}
                            </p>
                          )}
                          {!position.closed &&
                            position.releaseId === release?.id &&
                            !!followUps?.length && (
                              <section aria-label="Follow-up conditions">
                                <details>
                                  <summary>Follow-up conditions</summary>
                                  <ul>
                                    {followUps.map(({ option, trigger }) => (
                                      <li key={option}>
                                        <strong>{option.toUpperCase()}:</strong> {trigger}
                                      </li>
                                    ))}
                                  </ul>
                                  <p>
                                    If both or neither fit, keep the update open and ask what the
                                    team decided. A missing detail is not evidence that an action
                                    happened.
                                  </p>
                                </details>
                              </section>
                            )}
                        </>
                      )}
                    </div>
                    {'responses' in position && (
                      <>
                        {!position.closed &&
                          view.run.state !== 'completed' &&
                          !position.responseExpected && (
                            <AcknowledgeForm
                              key={`${position.releaseId}/${saved}`}
                              position={position}
                              run={view.run}
                              disabled={disabled}
                              submit={submit}
                            />
                          )}
                        {!position.closed &&
                          view.run.state !== 'completed' &&
                          position.responseExpected && (
                            <DispositionForm
                              key={`${position.releaseId}/${saved}`}
                              guided={guided}
                              fit={
                                actor.role === 'facilitator' &&
                                !editingAssessment &&
                                position.response
                                  ? currentResponseFit(
                                      interpretations,
                                      position.releaseId,
                                      position.response.id,
                                    )
                                  : undefined
                              }
                              position={position}
                              run={view.run}
                              disabled={disabled}
                              submit={submit}
                            />
                          )}
                      </>
                    )}
                    {actor.role === 'participant' &&
                      !position.closed &&
                      position.responseExpected &&
                      view.run.state !== 'completed' && (
                        <ResponseForm
                          key={`${position.releaseId}/${saved}`}
                          position={position}
                          run={view.run}
                          disabled={disabled}
                          submit={submit}
                        />
                      )}
                  </div>
                  {'responses' in position && position.response && (
                    <InterpretationPanel
                      guided={guided}
                      requestAbove={guided && !position.closed}
                      model={interpretations}
                      onEditing={position.closed ? undefined : setEditingAssessment}
                      review={review}
                      releaseId={position.releaseId}
                      responseId={position.response.id}
                      blocked={blocked || view.run.state === 'paused'}
                    />
                  )}
                </details>
              </section>
            ))
            .reverse()}
        </>
      )}
    </section>
  );
}
