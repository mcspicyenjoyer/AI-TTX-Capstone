import { useState } from 'react';
import { FileText, Inbox, List, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';
import type { Actor } from '../contracts/profile.js';
import { useExerciseWorkspace } from './use-exercise-workspace.js';
import { FacilitatorExercise } from './facilitator-exercise.js';
import { ParticipantExercise, ParticipantTechnicalExercise } from './participant-exercise.js';
import { OutcomeWorkspace } from './outcome-workspace.js';
import { RecordReportWorkspace } from './record-report-workspace.js';
import { ClarificationWorkspace } from './clarification-workspace.js';
import { demoName } from './exercise-format.js';
import { useCanLeave } from './unsaved-guard.js';

export function ExerciseWorkspace({
  actor,
  onSessionExpired,
}: {
  actor: Actor;
  onSessionExpired: () => void;
}) {
  const vm = useExerciseWorkspace(actor, onSessionExpired);
  const [tab, setTab] = useState<'run' | 'report'>('run');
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
  return (
    <section className="exercise-workspace">
      <div className="page-heading">
        <div>
          <h1>{actor.role === 'participant' ? 'Your exercise' : 'Exercises'}</h1>
        </div>
        <button
          className="icon-button"
          title="Refresh exercises"
          aria-label="Refresh exercises"
          disabled={disabled}
          onClick={() => void reload()}
        >
          <RefreshCw size={19} />
        </button>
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
      {runs.length > 0 && (
        <label className="exercise-picker">
          Exercise
          <select
            aria-label="Exercise"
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
        </label>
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
      {!loading &&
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
        {!loading && review && <FacilitatorExercise vm={vm} />}
        {!loading && review?.package.kind === 'generated-five-inject' && (
          <ClarificationWorkspace
            key={'clarifications-' + selected}
            review={review}
            onSessionExpired={onSessionExpired}
          />
        )}
        {actor.role === 'participant' &&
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
        {selected.startsWith('technical/') && actor.role !== 'participant' && (
          <OutcomeWorkspace
            key={selected}
            actor={actor}
            review={review}
            selected={selected}
            blocked={disabled}
            onChanged={() => void reload()}
            onSessionExpired={onSessionExpired}
          />
        )}
      </div>
      <div hidden={tab !== 'report'}>
        {!loading &&
          review?.run.state === 'completed' &&
          review.package.kind === 'generated-five-inject' && (
            <RecordReportWorkspace
              key={selected}
              runId={review.run.id}
              participants={review.members.filter((member) => member.kind === 'participant')}
              onSessionExpired={onSessionExpired}
            />
          )}
      </div>
    </section>
  );
}
