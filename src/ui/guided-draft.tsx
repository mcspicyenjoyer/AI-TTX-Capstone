import { useState } from 'react';
import { ArrowRight, FilePenLine, Sparkles } from 'lucide-react';
import {
  draftFailures,
  exerciseOptions,
  ransomwareFamilyId,
  type GeneratePackage,
  type GenerationContext,
  type OpenTemplate,
  type PackageDraft,
  type ThreatFamilyId,
} from '../contracts/generation.js';
import { distinctRoleNames, nameKey } from '../contracts/profile.js';
import { ExerciseNotes } from './exercise-notes.js';
import { FamilyAssessmentView } from './threat-pathway.js';

function failureReason(error: string | null) {
  if (error === 'The confirmed profile binding changed before generation.')
    return draftFailures.profile;
  // Older attempts combined several possible causes in a single message.
  return (
    Object.values(draftFailures).find((message) => message === error) ??
    'The app could not confirm why this attempt failed.'
  );
}

export function GuidedDraft({
  context,
  failedDraft,
  disabled,
  onSetup,
  prepare,
  reviewAi,
}: {
  context: GenerationContext;
  failedDraft: PackageDraft | null;
  disabled: boolean;
  onSetup?: (() => void) | undefined;
  prepare: (body: OpenTemplate) => void;
  reviewAi: (body: GeneratePackage) => void;
}) {
  const { profile, target, families } = context;
  const people = profile?.environment?.entities.filter((item) => item.kind === 'role') ?? [];
  const roleCount = distinctRoleNames(people).size;
  const { eligible, fileScenario, paths } = exerciseOptions(families);
  const previous = failedDraft
    ? eligible.find((family) => family.familyId === (failedDraft.familyId ?? ransomwareFamilyId))
    : undefined;
  const [method, setMethod] = useState<'ai' | 'offline' | 'retry'>(failedDraft ? 'retry' : 'ai');
  const [selected, setSelected] = useState(paths.length === 1 ? '0' : '');
  const [leadershipId, setLead] = useState('');
  const [operationsId, setOperations] = useState('');
  const [supportId, setSupport] = useState('');
  const [familyId, setFamilyId] = useState(
    failedDraft ? previous?.familyId : eligible[0]?.familyId,
  );
  const service = paths.find((_, index) => String(index) === selected);
  const support = people.filter((item) => service?.internalSupportRoleIds?.includes(item.id));
  const itId = support.length === 1 ? support[0]!.id : supportId;
  const useAi = context.ready && !!eligible.length;
  const offline = (!useAi || method === 'offline') && !!paths.length;
  if (!profile || !target || context.example) return null;
  const { profileId, profileRevisionId, profileHash } = target;
  const binding = { profileId, profileRevisionId, profileHash };
  const review = (id: ThreatFamilyId) =>
    reviewAi({ ...binding, commandId: crypto.randomUUID(), familyId: id });
  const waiting =
    !!failedDraft &&
    context.drafts.some(({ draft }) => draft.status === 'queued' || draft.status === 'running');
  const failure = failedDraft && (
    <div className="draft-failure" role="status">
      <p>{failureReason(failedDraft.error)}</p>
      <p>Your profile is saved. No update from this attempt went to participants.</p>
      {waiting && <p>Another draft is in progress. Check its status before trying again.</p>}
    </div>
  );
  if (method === 'retry' && useAi && previous) {
    return (
      <section className="guided-draft">
        {failure}
        <p>
          <strong>Scenario:</strong> {previous.title}
        </p>
        <div className="run-actions">
          <button
            className="primary"
            disabled={disabled || waiting}
            onClick={() => review(previous.familyId)}
          >
            <Sparkles size={16} /> Review request again
          </button>
          {!!paths.length && roleCount >= 3 && (
            <button className="secondary" disabled={disabled} onClick={() => setMethod('offline')}>
              <FilePenLine size={16} /> Prepare without AI
            </button>
          )}
          {eligible.length > 1 && !waiting && (
            <button className="secondary" disabled={disabled} onClick={() => setMethod('ai')}>
              Choose another scenario
            </button>
          )}
        </div>
      </section>
    );
  }

  function roleChoice(
    name: string,
    value: string,
    update: (value: string) => void,
    options: typeof people,
    unavailable: string[],
  ) {
    const taken = distinctRoleNames(people, unavailable);
    return (
      <label>
        {name}
        <select aria-label={name} value={value} onChange={(e) => update(e.target.value)}>
          <option value="">Choose a role</option>
          {options.map(({ id, name }) => (
            <option key={id} value={id} disabled={taken.has(nameKey(name))}>
              {name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <section className="guided-draft">
      {failure}
      {failedDraft && !previous && useAi && (
        <p>The earlier scenario is no longer available. Choose a different one.</p>
      )}
      {!context.ready && context.aiEnabled && offline && (
        <p className="run-notice">{context.reason}</p>
      )}
      {failedDraft && !context.aiEnabled && offline && (
        <p>AI drafting is off. You can prepare a draft without AI.</p>
      )}
      {profile.exerciseAim && (
        <p>
          <strong>Aim:</strong> {profile.exerciseAim}
        </p>
      )}
      <ExerciseNotes notes={profile.exerciseNotes} />
      {useAi && !!paths.length && (
        <fieldset className="draft-method" disabled={disabled}>
          <legend>How would you like to prepare the exercise?</legend>
          <label>
            <input type="radio" name="method" checked={!offline} onChange={() => setMethod('ai')} />
            Draft with AI
          </label>
          <label>
            <input
              type="radio"
              name="method"
              checked={offline}
              onChange={() => setMethod('offline')}
            />
            Shared files unavailable, without AI
          </label>
        </fieldset>
      )}
      {offline && fileScenario ? (
        <>
          <h2>Staff cannot open shared files</h2>
          <p>
            The team must decide what to disconnect, how to keep work going and who can approve a
            return to normal. The cause is unknown.
          </p>
          {roleCount < 3 && (
            <p className="run-notice">
              The offline exercise needs three different roles. This version has {roleCount}. Choose
              another organisation or prepare a version with the missing roles.
            </p>
          )}
          <fieldset className="draft-roles" disabled={disabled || roleCount < 3}>
            <legend>Match the exercise to the confirmed profile</legend>
            <label>
              Which service relies on these shared files?
              <select
                aria-label="Which service relies on these shared files?"
                value={selected}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setLead('');
                  setOperations('');
                  setSupport('');
                }}
              >
                <option value="">Choose the service and system</option>
                {paths.map((path, i) => (
                  <option key={i} value={i}>
                    {path.name}
                  </option>
                ))}
              </select>
            </label>
            {service && (
              <div>
                {roleChoice('Leadership', leadershipId, setLead, people, [operationsId, itId])}
                {roleChoice('Operations', operationsId, setOperations, people, [
                  leadershipId,
                  itId,
                ])}
                {roleChoice('Internal IT', itId, setSupport, support, [leadershipId, operationsId])}
              </div>
            )}
          </fieldset>
          <p className="muted">
            These roles are for the discussion. They do not grant approval to change systems.
          </p>
        </>
      ) : useAi ? (
        <fieldset className="threat-families" aria-label="Scenario fit" disabled={disabled}>
          <legend>Which situation should the team discuss?</legend>
          {eligible.map((family) => (
            <FamilyAssessmentView
              key={family.familyId}
              family={family}
              selected={family.familyId === familyId}
              onSelect={() => setFamilyId(family.familyId)}
            />
          ))}
        </fieldset>
      ) : (
        <p className="run-notice">
          {!context.ready && context.aiEnabled
            ? context.reason
            : eligible.length
              ? 'AI drafting is off. The offline exercise needs shared files supported by an internal IT team. Choose a suitable profile or try the ClassHub example.'
              : 'None of the scenarios fits this profile yet. Check the missing details below or try the ClassHub example.'}
        </p>
      )}
      <details>
        <summary>Scenario requirements and sources</summary>
        {families.map((family) => (
          <FamilyAssessmentView key={family.familyId} family={family} />
        ))}
      </details>
      <div className="guided-review-actions">
        {onSetup && (
          <button className="secondary" disabled={disabled} onClick={onSetup}>
            Back to setup
          </button>
        )}
        {offline ? (
          <button
            className="primary"
            disabled={
              disabled ||
              !service ||
              distinctRoleNames(people, [leadershipId, operationsId, itId]).size !== 3
            }
            onClick={() =>
              service &&
              prepare({
                ...binding,
                commandId: crypto.randomUUID(),
                serviceId: service.serviceId,
                systemId: service.systemId,
                leadershipId,
                operationsId,
                itId,
              })
            }
          >
            Prepare offline draft <ArrowRight size={16} />
          </button>
        ) : useAi && familyId ? (
          <button
            className="primary"
            disabled={disabled || waiting}
            onClick={() => review(familyId)}
          >
            <Sparkles size={16} /> Review AI request
          </button>
        ) : null}
      </div>
    </section>
  );
}
