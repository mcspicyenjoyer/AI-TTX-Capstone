import { useEffect, useState, type ReactNode } from 'react';
import { FileText, Inbox, List, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';
import type { Actor } from '../contracts/profile.js';
import type { Review } from '../contracts/exercise.js';
import { networkParticipant } from './api.js';
import { useExerciseWorkspace } from './use-exercise-workspace.js';
import { FacilitatorExercise } from './facilitator-exercise.js';
import { ParticipantExercise, ParticipantTechnicalExercise } from './participant-exercise.js';
import { OutcomeWorkspace, type OutcomeProgress } from './outcome-workspace.js';
import { RecordReportWorkspace } from './record-report-workspace.js';
import { ClarificationWorkspace } from './clarification-workspace.js';
import { demoName } from './exercise-format.js';
import { useCanLeave, useUnsavedGuard } from './unsaved-guard.js';

export function ExerciseWorkspace({
  actor,
  onSessionExpired,
  runId,
  guided = false,
  participantAccess,
  onStageChange,
  onFinish,
}: {
  actor: Actor;
  onSessionExpired: () => void;
  runId?: string;
  guided?: boolean;
  participantAccess?: (review: Review) => ReactNode;
  onStageChange?: (stage: 'brief' | 'discuss' | 'report') => void;
  onFinish?: () => void;
}) {
  const vm = useExerciseWorkspace(actor, onSessionExpired, runId);
  const [requestedTab, setTab] = useState<'run' | 'report' | null>(null);
  const [progress, setProgress] = useState<OutcomeProgress>();
  const canLeave = useCanLeave();
  const {
    disabled,
    reload,
    error,
    refreshError,
    pending,
    busy,
    perform,
    selected,
    runs,
    loading,
    review,
  } = vm;
  const participant = actor.role === 'participant';
  const focused = guided && !participant && runId !== undefined;
  const state = review?.run.state;
  const reply = progress?.reply ?? null;
  const outcomePending = !!progress?.pending;
  // The reply and exercise views refresh separately. Do not offer a pause or a
  // release against an older revision while updating the facilitator controls.
  const behind = !!review && (progress?.revision ?? 0) > review.run.revision;
  useEffect(() => {
    if (behind && !disabled && !outcomePending) void reload(selected, true);
  }, [behind, disabled, outcomePending, selected]);
  useUnsavedGuard(false, focused && !!pending);
  // A background read may see a successful write even when its receipt was lost.
  // Keep the exact retry available before proceeding to the next step.
  const finished = state === 'completed' && !outcomePending;
  const tab = requestedTab ?? (focused && finished ? 'report' : 'run');
  const stage = state === 'draft' ? 'brief' : finished ? 'report' : 'discuss';
  useEffect(() => {
    if (focused && state) onStageChange?.(stage);
  }, [focused, state, stage, onStageChange]);
  return (
    <section className={focused ? 'exercise-workspace guided-exercise' : 'exercise-workspace'}>
      <div className="exercise-heading">
        <h1>
          {participant
            ? 'Your exercise'
            : focused && state
              ? {
                  brief: 'Brief the team',
                  discuss: 'Lead the discussion',
                  report: 'Review the exercise',
                }[stage]
              : 'Exercises'}
        </h1>
        {networkParticipant && runs[0] && (
          <span className="exercise-picker network-exercise-title">
            {demoName(runs[0].kind, runs[0].title)}
          </span>
        )}
        {!networkParticipant && runId === undefined && runs.length > 0 && (
          <select
            aria-label="Exercise"
            className="exercise-picker"
            value={selected}
            disabled={disabled}
            onChange={(event) => {
              if (!canLeave()) return;
              setTab('run');
              void reload(event.target.value);
            }}
          >
            {runs.map((run) => (
              <option key={run.id} value={`${run.track}/${run.id}`}>
                {run.track === 'technical' ? 'Technical' : 'Operational'}:{' '}
                {demoName(run.kind, run.title)}
              </option>
            ))}
          </select>
        )}
        {focused && finished && (
          <button className="secondary" onClick={() => setTab(tab === 'run' ? 'report' : 'run')}>
            {tab === 'run' ? (
              <>
                <FileText size={17} /> Back to report
              </>
            ) : (
              <>
                <List size={17} /> Discussion history
              </>
            )}
          </button>
        )}
        {(!focused || error || refreshError) && (
          <button
            className="icon-button"
            title="Refresh exercises"
            aria-label="Refresh exercises"
            disabled={disabled}
            onClick={() => {
              if (!focused || canLeave()) void reload();
            }}
          >
            <RefreshCw size={19} />
          </button>
        )}
      </div>
      {error && (
        <div className="error" role="alert">
          <TriangleAlert size={18} />
          <span>{error}</span>
        </div>
      )}
      {refreshError && (
        <div className="error" role="alert">
          <TriangleAlert size={18} />
          <span>{refreshError}</span>
        </div>
      )}
      {pending && !busy && (
        <button className="secondary" onClick={() => void perform(pending)}>
          <RefreshCw size={16} />
          Retry the last action
        </button>
      )}
      {loading ? (
        <div className="empty-inline" role="status">
          <LoaderCircle className="spinner" size={24} />
          Loading exercise...
        </div>
      ) : runs.length === 0 && !error ? (
        <div className="empty-inline">
          <Inbox size={26} />
          <p>No exercises have been assigned to you.</p>
        </div>
      ) : null}
      {!focused &&
        !loading &&
        review?.run.state === 'completed' &&
        review.package.kind === 'generated-five-inject' && (
          <div className="workspace-tabs" role="tablist" aria-label="Exercise views">
            <button
              role="tab"
              aria-selected={tab === 'run'}
              disabled={disabled}
              onClick={() => setTab('run')}
            >
              <List size={17} />
              Exercise
            </button>
            <button
              role="tab"
              aria-selected={tab === 'report'}
              disabled={disabled}
              onClick={() => setTab('report')}
            >
              <FileText size={17} />
              Exercise record
            </button>
          </div>
        )}
      <div hidden={tab !== 'run'}>
        {!loading && !outcomePending && review && (
          <FacilitatorExercise
            vm={behind ? { ...vm, disabled: true } : vm}
            guided={focused}
            closingReply={
              reply?.releaseId === review.followUpChoice?.parentReleaseId ? reply : null
            }
            participantAccess={focused ? participantAccess?.(review) : undefined}
          />
        )}
        {participant &&
          (selected.startsWith('technical/') ? (
            <ParticipantTechnicalExercise
              key={selected}
              vm={vm}
              actor={actor}
              selected={selected}
              blocked={disabled}
              onChanged={() => void reload()}
              onSessionExpired={onSessionExpired}
            />
          ) : (
            <ParticipantExercise key={selected} vm={vm} />
          ))}
        {selected.startsWith('technical/') && !participant && (
          <OutcomeWorkspace
            key={selected}
            guided={focused}
            onProgress={focused ? setProgress : undefined}
            actor={actor}
            review={review}
            selected={selected}
            blocked={disabled}
            onChanged={() => void reload()}
            onSessionExpired={onSessionExpired}
          />
        )}
        {!focused && !loading && review?.package.kind === 'generated-five-inject' && (
          <ClarificationWorkspace
            key={'clarifications-' + selected}
            review={review}
            onSessionExpired={onSessionExpired}
          />
        )}
      </div>
      <div hidden={tab !== 'report'}>
        {!loading &&
          !outcomePending &&
          review?.run.state === 'completed' &&
          review.package.kind === 'generated-five-inject' && (
            <RecordReportWorkspace
              key={selected}
              guided={focused}
              onFinish={onFinish}
              runId={review.run.id}
              participants={review.members
                .filter((member) => member.kind === 'participant')
                .map((member) => ({
                  actorId: member.actorId,
                  displayName: focused
                    ? (review.package.roles.find((role) => role.id === member.roleId)?.name ??
                      member.displayName)
                    : member.displayName,
                }))}
              onSessionExpired={onSessionExpired}
            />
          )}
      </div>
    </section>
  );
}
