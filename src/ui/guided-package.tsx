import { ArrowLeft, ArrowRight, Check, Pencil, X } from 'lucide-react';
import type { Inject } from '../contracts/exercise.js';
import type { PackageDraftView, ReviewPosition } from '../contracts/generation.js';
import type { Profile } from '../contracts/profile.js';
import { EvidenceImages } from './artefact-images.js';
import { RoleMessages } from './exercise-blocks.js';
import { exerciseText, optionLabel, sourceTitle } from './exercise-format.js';
import { ThreatPathwayView } from './threat-pathway.js';
import './guided-package.css';

export type GuidedPackage = {
  openExercise: (runId: string) => void;
  draftId?: string | undefined;
  expectedProfileId: string;
  expectedSelectionRevision?: number | undefined;
  onSetup?: (() => void) | undefined;
};

export type ReviewEntry = {
  inject: Inject;
  main: number;
  followUp: number | null;
  decision: ReviewPosition['decision'];
};

// The saved review arrays have separate indexes. Display each pair of alternatives
// immediately after its parent without changing the order of the saved content.
export function reviewEntries({ draft, preview }: PackageDraftView): ReviewEntry[] {
  if (!draft.plan || !preview) return [];
  const result: ReviewEntry[] = [];
  for (const inject of preview.injects) {
    if (inject.followUpOf) continue;
    const main = inject.position! - 1;
    result.push({ inject, main, followUp: null, decision: draft.reviews[main] ?? 'pending' });
    draft.plan.followUps?.forEach((item, index) => {
      if (item.parent !== inject.position) return;
      const alternative = preview.injects.find(
        (entry) =>
          entry.followUpOf?.injectId === inject.id && entry.followUpOf.option === item.option,
      );
      if (alternative)
        result.push({
          inject: alternative,
          main,
          followUp: index,
          decision: draft.followUpReviews?.[index] ?? 'pending',
        });
    });
  }
  return result;
}

export function nextReviewEntry(entries: ReviewEntry[], after?: string) {
  const index = entries.findIndex((item) => item.inject.id === after);
  return (
    entries.slice(index + 1).find((item) => item.decision !== 'accepted') ??
    entries.find((item) => item.decision !== 'accepted')
  );
}

export function GuidedOverview({
  view,
  profile,
  claimDescription,
  needsPlan,
  disabled,
  editBriefing,
  start,
}: {
  view: PackageDraftView;
  profile: Profile;
  claimDescription: (id: string) => string | undefined;
  needsPlan: boolean;
  disabled: boolean;
  editBriefing: () => void;
  start: () => void;
}) {
  const preview = view.preview!;
  const plan = view.draft.plan!;
  const source = profile.sources.find(
    (item) => item.id === view.draft.preparation?.exercisedPlanSourceId,
  );
  const name = (id: string) =>
    profile.environment?.entities.find((item) => item.id === id)?.name ?? id;
  return (
    <section className="guided-overview">
      <h2>Scenario and objectives</h2>
      <p className="preserve-lines">{exerciseText(preview.scenario!)}</p>
      <ol>
        {preview.objectives?.map((objective) => (
          <li key={objective}>{objective}</li>
        ))}
      </ol>
      {view.pathway && (
        <details>
          <summary>
            Business impact and sources
            {view.pathway.gaps.length > 0 && ` (${view.pathway.gaps.length} to check)`}
          </summary>
          <ThreatPathwayView pathway={view.pathway} describeClaim={claimDescription} />
        </details>
      )}
      <details>
        <summary>Shared briefing, assumptions and open questions</summary>
        <p className="preserve-lines">{exerciseText(preview.briefing.common)}</p>
        <ul>
          {preview.briefing.references.map((item, index) => (
            <li key={index}>{exerciseText(item)}</li>
          ))}
        </ul>
        <ul>
          {preview.briefing.gaps.map((item) => (
            <li key={item.id}>
              <strong>{optionLabel(item.disposition)}:</strong> {item.description} {item.rationale}
            </li>
          ))}
        </ul>
      </details>
      <h2>Who will take part?</h2>
      {view.draft.origin === 'example' && (
        <p className="muted">
          These briefings cover selected duties. Check the original plan for any other instructions
          each role needs. Only assess decisions the team had a fair chance to make.
        </p>
      )}
      {preview.roles.map((role) => (
        <details key={role.id}>
          <summary>
            {role.name}:{' '}
            {plan.roles
              .find((item) => item.roleId === role.id)
              ?.personIds.map(name)
              .join('; ')}
          </summary>
          <p className="preserve-lines">{exerciseText(role.briefing)}</p>
        </details>
      ))}
      {!!preview.facilitatorSupplierIds?.length && (
        <p>
          Suppliers represented by the facilitator:{' '}
          {preview.facilitatorSupplierIds.map(name).join('; ')}
        </p>
      )}
      {needsPlan ? (
        <p className="run-notice">
          Choose the plan the team will practise and save the briefing before reviewing the updates.
        </p>
      ) : (
        <p>
          {source
            ? 'Plan: ' + sourceTitle(source.title) + ' / ' + source.version
            : 'Response practice. No written plan selected.'}
        </p>
      )}
      {view.draft.origin === 'template' && (needsPlan || source) && (
        <p className="muted">
          This draft uses the service and support details you confirmed. Check the original plan for
          any instructions each role needs before the discussion.
        </p>
      )}
      {!!plan.followUps?.length && (
        <p>
          Review {plan.positions.length} main updates and {plan.followUps.length} possible
          follow-ups. At each decision, you choose one follow-up to share with the team.
        </p>
      )}
      <div className="guided-review-actions">
        <button
          className={needsPlan ? 'primary' : 'secondary'}
          onClick={editBriefing}
          disabled={disabled}
        >
          <Pencil size={16} /> {needsPlan ? 'Choose a plan' : 'Edit briefing'}
        </button>
        <button className="primary" disabled={disabled || needsPlan} onClick={start}>
          Review updates <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}

function entryLabel({ inject, main }: ReviewEntry) {
  return (
    'Update ' +
    (main + 1) +
    (inject.followUpOf ? ', follow-up ' + inject.followUpOf.option.toUpperCase() : '')
  );
}

export function GuidedEntry({
  view,
  entries,
  current,
  disabled,
  show,
  edit,
  decide,
  overview,
  complete,
}: {
  view: PackageDraftView;
  entries: ReviewEntry[];
  current: ReviewEntry;
  disabled: boolean;
  show: (id: string) => void;
  edit: () => void;
  decide: (decision: 'accepted' | 'rejected') => void;
  overview: () => void;
  complete: () => void;
}) {
  const { inject, main, followUp, decision } = current;
  const accepted = entries.filter((item) => item.decision === 'accepted').length;
  const plan = view.draft.plan!;
  const content = followUp === null ? plan.positions[main]! : plan.followUps![followUp]!;
  const roles = view.preview!.roles;
  const roleName = (id: string) => roles.find((role) => role.id === id)?.name ?? id;
  const information = inject.followUpOf?.response === 'information-only';
  const bodies = inject.roleBodies ?? [];
  const lead = (body: string) =>
    /^\+\d+ elapsed minutes\r?\n([^\r\n]+)/.exec(exerciseText(body))?.[1];
  const situation = bodies.length && lead(bodies[0]!.body);
  const next = nextReviewEntry(entries, inject.id);
  return (
    <section className="guided-entry" aria-label="Current entry">
      <div className="entry-position">
        <span role="status">
          {accepted} of {entries.length} entries accepted
        </span>
        <select
          aria-label="Review entry"
          value={inject.id}
          disabled={disabled}
          onChange={(e) => show(e.target.value)}
        >
          {entries.map((row) => (
            <option key={row.inject.id} value={row.inject.id}>
              {entryLabel(row)} / {optionLabel(row.decision)}
            </option>
          ))}
        </select>
      </div>
      <div className="entry-title">
        <h2>{inject.title}</h2>
        <span>
          {content.elapsedMinutes === 0
            ? 'First report'
            : content.elapsedMinutes + ' min after the first report'}
        </span>
      </div>
      {inject.followUpOf && (
        <p className="entry-trigger">
          <strong>When to use this:</strong> {inject.followUpOf.trigger}
        </p>
      )}
      {!!situation && bodies.every(({ body }) => lead(body) === situation) && <p>{situation}</p>}
      {content.artefacts?.map((message, i) => (
        <div key={i} className="entry-message">
          <strong>{message.headline}</strong>
          <span>
            {optionLabel(message.kind)} from {message.sender} to{' '}
            {message.recipientRoleIds.map(roleName).join(', ')}
          </span>
          <p className="preserve-lines">{message.body}</p>
        </div>
      ))}
      <EvidenceImages images={inject.images} />
      {information ? (
        <p>For information only. No new team response is needed.</p>
      ) : (
        <dl className="entry-questions">
          {bodies.map(({ roleId, body }) => {
            // Story messages may quote a "Discussion:" line. Only the server's
            // verified question boundary can separate it from the role's prompt.
            const start = view.promptStarts?.find(
              (item) => item.injectId === inject.id && item.roleId === roleId,
            )?.start;
            const message =
              start === undefined
                ? exerciseText(body)
                : body.slice(start).replace(/^Discussion:\n/, '');
            return (
              <div key={roleId}>
                <dt>{roleName(roleId)}</dt>
                <dd className="preserve-lines">{message}</dd>
              </div>
            );
          })}
        </dl>
      )}
      <details>
        <summary>Full messages and evidence for each role</summary>
        <RoleMessages roles={roles} bodies={bodies} />
      </details>
      <details>
        <summary>
          {information ? 'Facilitator notes' : 'What to listen for (facilitator only)'}
        </summary>
        {inject.expectedActions && (
          <>
            <h3>Actions to look for</h3>
            <ul>
              {inject.expectedActions.map((item) => (
                <li key={item}>{exerciseText(item)}</li>
              ))}
            </ul>
          </>
        )}
        {inject.evaluationCriteria && (
          <>
            <h3>What to assess</h3>
            <ul>
              {inject.evaluationCriteria.map((item) => (
                <li key={item}>{exerciseText(item)}</li>
              ))}
            </ul>
          </>
        )}
        <p className="preserve-lines">{exerciseText(inject.facilitatorNotes)}</p>
      </details>
      {decision === 'rejected' && (
        <p className="run-notice">
          Rejected. Edit this entry and save your changes before accepting it.
        </p>
      )}
      <div className="guided-review-actions">
        <button className="secondary" disabled={disabled} onClick={overview}>
          <ArrowLeft size={16} /> Scenario
        </button>
        <button className="secondary" disabled={disabled} onClick={edit}>
          <Pencil size={16} /> Edit
        </button>
        {decision !== 'rejected' && (
          <button className="secondary" disabled={disabled} onClick={() => decide('rejected')}>
            <X size={16} /> Reject
          </button>
        )}
        {decision === 'accepted' ? (
          <button
            className="primary"
            disabled={disabled}
            onClick={() => (next ? show(next.inject.id) : complete())}
          >
            {next ? 'Next to review' : 'Package approval'} <ArrowRight size={16} />
          </button>
        ) : (
          <button
            className="primary"
            disabled={disabled || decision === 'rejected'}
            onClick={() => decide('accepted')}
          >
            <Check size={16} /> Accept and next
          </button>
        )}
      </div>
    </section>
  );
}
