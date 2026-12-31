import { Activity, Check, CheckCircle2, Pause, Play, Send, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ResponseView } from '../contracts/outcomes.js';
import { RunSchema, ApprovalSchema, ReleaseSchema } from '../contracts/exercise.js';
import type { ExerciseWorkspaceModel } from './use-exercise-workspace.js';
import {
  date,
  demoName,
  labels,
  exerciseText,
  optionLabel,
  parseExerciseText,
  releaseTotal,
} from './exercise-format.js';
import { EvidenceImages } from './artefact-images.js';
import { Blocks, RoleMessages, UnassessedActions } from './exercise-blocks.js';
import { FollowUpChoice } from './follow-up-choice.js';
import './facilitator.css';

export function FacilitatorExercise({
  vm,
  guided,
  participantAccess,
  closingReply,
}: {
  vm: ExerciseWorkspaceModel;
  guided: boolean;
  participantAccess?: ReactNode;
  closingReply: ResponseView | null;
}) {
  const {
    review: current,
    isSkeleton,
    disabled,
    acknowledged,
    setAcknowledged,
    submit,
    inject,
    recipients,
    setRecipients,
    approvalMatches,
    events,
  } = vm;
  if (!current) return null;
  const review = current;
  const roleName = (roleId: string | null) =>
    demoName(
      review.package.kind,
      review.package.roles.find((role) => role.id === roleId)?.name ?? '',
    );
  const latest = events.at(-1);
  const showNext =
    !isSkeleton &&
    review.run.state !== 'completed' &&
    (!guided || (review.preparation && (inject || review.followUpChoice)));
  const selectedRoles = new Set(
    review.members
      .filter((member) => recipients.includes(member.actorId))
      .map((member) => member.roleId),
  );
  const unasked = (review.nextInject?.assessment ?? [])
    .filter(({ roleIds }) => !roleIds.some((id) => selectedRoles.has(id)))
    .map(({ action }) => action);
  const briefing = (
    <section className="run-section" aria-label="Exercise briefing">
      <h2>{guided ? 'Read aloud' : 'Exercise briefing'}</h2>
      {guided && (
        <p className="guided-read">
          We will discuss what we would do. Do not make real calls, send notices or change a system.
          Agree who will record the team's decisions.
        </p>
      )}
      <Blocks blocks={parseExerciseText(exerciseText(review.package.briefing.common)).blocks} />
      <ul className="run-references">
        {review.package.briefing.references.map((reference) => (
          <li key={reference}>
            <Blocks blocks={parseExerciseText(exerciseText(reference)).blocks} />
          </li>
        ))}
      </ul>
      {guided && review.run.state !== 'completed' && participantAccess}
      {guided && <h3>Private role briefings</h3>}
      {guided &&
        review.package.roles.map((role) => (
          <details key={role.id} className="guided-role">
            <summary>{roleName(role.id)}</summary>
            <Blocks blocks={parseExerciseText(exerciseText(role.briefing)).blocks} />
          </details>
        ))}
      {!participantAccess && <h3>Assigned roles</h3>}
      {!participantAccess && (
        <table className="run-members">
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col">Exercise responsibility</th>
            </tr>
          </thead>
          <tbody>
            {review.members.map((member) => (
              <tr key={member.actorId}>
                <td>{member.displayName}</td>
                <td>
                  <strong>
                    {member.kind === 'facilitator' ? 'Facilitator' : roleName(member.roleId)}
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!!review.package.briefing.gaps.length && <h3>Assumptions and open questions</h3>}
      {review.package.briefing.gaps.map((gap) => (
        <div className="run-gap" key={gap.id}>
          <strong>{optionLabel(gap.disposition)}</strong>
          <p>{exerciseText(gap.description)}</p>
          <p className="muted">{exerciseText(gap.rationale)}</p>
        </div>
      ))}
      {!isSkeleton && !review.preparation && (
        <>
          {!review.profileConfirmed && (
            <p className="run-notice">
              Confirm this version of the organisation profile before starting.
            </p>
          )}
          <label className="acknowledgement">
            <input
              type="checkbox"
              checked={acknowledged}
              disabled={disabled}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            <span>
              I have briefed the team, reviewed what is assumed or still unknown, and agreed how we
              will communicate. This is an exercise: no real calls or system changes.
            </span>
          </label>
          <button
            className="primary"
            disabled={
              disabled || !acknowledged || !review.profileConfirmed || review.run.state !== 'draft'
            }
            onClick={() =>
              submit(RunSchema, 'start', {
                packageHash: review.packageHash,
                assignmentHash: review.assignmentHash,
                acknowledgeBriefing: true,
                acknowledgeGaps: true,
                acknowledgeSimulation: true,
              })
            }
          >
            <Play size={17} />
            Confirm briefing and start
          </button>
        </>
      )}
      {review.preparation && (
        <p className="run-notice" role="status">
          <CheckCircle2 size={17} />
          Briefing recorded: {date(review.preparation.confirmedAt)}
        </p>
      )}
    </section>
  );
  return (
    <div className="facilitator-run">
      <div className="run-heading">
        <h2>{demoName(review.package.kind, review.package.title)}</h2>
        <span className={`badge ${review.run.state === 'active' ? 'confirmed' : 'pending'}`}>
          {isSkeleton ? 'Preview only' : optionLabel(review.run.state)}
        </span>
        {!isSkeleton && (
          <span className="muted">
            {review.releases.length} of {releaseTotal(review.package.injects)} updates sent
          </span>
        )}
        {!isSkeleton && (
          <div className="run-actions">
            {review.run.state === 'active' && (
              <button
                className="secondary"
                disabled={disabled}
                onClick={() => submit(RunSchema, 'pause')}
              >
                <Pause size={17} />
                Pause exercise
              </button>
            )}
            {review.run.state === 'paused' && (
              <button
                className="secondary"
                disabled={disabled}
                onClick={() => submit(RunSchema, 'resume')}
              >
                <Play size={17} />
                Resume exercise
              </button>
            )}
          </div>
        )}
      </div>
      <div className="run-reference-bar">
        <details className="run-meta">
          <summary>Exercise details</summary>
          <strong>Track:</strong> {review.run.track === 'technical' ? 'Technical' : 'Operational'}
          <span className="separator">/</span>
          {review.package.revisionId}
          <span className="separator">/</span>Exercise revision {review.run.revision}
          <span className="separator">/</span>
          {isSkeleton
            ? 'Development preview'
            : review.package.kind === 'generated-five-inject'
              ? 'Five main exercise updates'
              : 'Engineering demonstration'}
        </details>
        {review.preparation && (
          <details>
            <summary>Briefing and roles</summary>
            {briefing}
          </details>
        )}
        {review.releases.length > 0 && (
          <details>
            <summary>Updates sent</summary>
            {review.releases.map((release) => (
              <div className="release-row" key={release.id}>
                <strong>{release.title}</strong>
                <span>
                  Sent to {release.recipientIds.length}{' '}
                  {release.recipientIds.length === 1 ? 'person' : 'people'}
                </span>
                <time dateTime={release.releasedAt}>{date(release.releasedAt)}</time>
              </div>
            ))}
          </details>
        )}
        <details>
          <summary>
            Exercise activity
            {latest && (
              <>
                : <span>{labels[latest.kind]}</span>
              </>
            )}
          </summary>
          {events.length === 0 ? (
            <p className="muted">No exercise activity recorded.</p>
          ) : (
            <ol className="run-events">
              {events
                .slice()
                .reverse()
                .map((event) => (
                  <li key={event.sequence}>
                    <Activity size={16} />
                    <div>
                      {event !== latest && <strong>{labels[event.kind]}</strong>}
                      <time dateTime={event.occurredAt}>{date(event.occurredAt)}</time>
                      <span className="muted">
                        #{event.sequence} / exercise revision {event.runRevision}
                      </span>
                    </div>
                  </li>
                ))}
            </ol>
          )}
        </details>
      </div>
      {!review.preparation && briefing}
      {showNext && (
        <section
          aria-label="Review the next update"
          className={inject || review.followUpChoice ? 'run-section next-update' : 'release-status'}
        >
          {inject ? (
            <>
              <div className="run-columns">
                <div>
                  <h2>
                    {guided && inject.position
                      ? (inject.followUpOf ? 'Follow-up to update ' : 'Update ') +
                        inject.position +
                        ' of 5'
                      : 'Review the next update'}
                  </h2>
                  <h3>{inject.title}</h3>
                  {inject.roleBodies ? (
                    <RoleMessages roles={review.package.roles} bodies={inject.roleBodies} />
                  ) : (
                    <p className="inject-body">{exerciseText(inject.body)}</p>
                  )}
                  <EvidenceImages images={inject.images} />
                  <details className="facilitator-note">
                    <summary>Facilitator notes</summary>
                    <p>{exerciseText(inject.facilitatorNotes)}</p>
                  </details>
                </div>
                <aside className="run-audit" aria-label="Approve and send">
                  <fieldset className="recipient-list" disabled={disabled}>
                    <legend>Recipients</legend>
                    {review.members
                      .filter(
                        (member) =>
                          member.kind === 'participant' &&
                          member.roleId &&
                          inject.recipientRoleIds.includes(member.roleId),
                      )
                      .map((member) => (
                        <label key={member.actorId}>
                          <input
                            type="checkbox"
                            checked={recipients.includes(member.actorId)}
                            onChange={(event) =>
                              setRecipients(
                                event.target.checked
                                  ? [...recipients, member.actorId]
                                  : recipients.filter((id) => id !== member.actorId),
                              )
                            }
                          />
                          {guided ? roleName(member.roleId) : member.displayName}
                        </label>
                      ))}
                  </fieldset>
                  {recipients.length > 0 && <UnassessedActions actions={unasked} preview />}
                  <div className="run-actions">
                    <button
                      className={guided && !approvalMatches ? 'primary' : 'secondary'}
                      disabled={
                        disabled ||
                        !review.profileConfirmed ||
                        !recipients.length ||
                        review.run.state !== 'active' ||
                        approvalMatches
                      }
                      onClick={() =>
                        submit(ApprovalSchema, 'approvals', {
                          packageHash: review.packageHash,
                          injectId: inject.id,
                          injectRevisionId: inject.revisionId,
                          contentHash: review.nextInject!.contentHash,
                          recipientIds: recipients,
                        })
                      }
                    >
                      <ShieldCheck size={17} />
                      Approve update
                    </button>
                    {(!guided || approvalMatches) && (
                      <button
                        className="primary"
                        disabled={
                          disabled ||
                          !review.profileConfirmed ||
                          !approvalMatches ||
                          review.run.state !== 'active'
                        }
                        onClick={() =>
                          submit(ReleaseSchema, 'releases', { approvalId: review.approval!.id })
                        }
                      >
                        <Send size={17} />
                        Send to selected inboxes
                      </button>
                    )}
                  </div>
                  {approvalMatches && (
                    <p className="run-notice" role="status">
                      <Check size={17} />
                      This version is approved for the selected people. It has not been sent yet.
                    </p>
                  )}
                </aside>
              </div>
              {/* A chosen follow-up can still be changed until it is sent. */}
              {review.followUpChoice && (
                <details className="facilitator-note">
                  <summary>Change the follow-up</summary>
                  <FollowUpChoice
                    review={review}
                    guided={guided}
                    reply={closingReply}
                    choice={review.followUpChoice}
                    disabled={disabled}
                    submit={submit}
                  />
                </details>
              )}
            </>
          ) : review.followUpChoice ? (
            <FollowUpChoice
              review={review}
              guided={guided}
              reply={closingReply}
              choice={review.followUpChoice}
              disabled={disabled}
              submit={submit}
            />
          ) : (
            <p className="run-notice" role="status">
              {review.releases.length === releaseTotal(review.package.injects)
                ? 'All planned updates have been sent.'
                : 'Close the current update before sending the next one.'}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
