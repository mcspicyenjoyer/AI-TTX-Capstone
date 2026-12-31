import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import {
  ransomwareFamilyId,
  type GeneratePackage,
  type GenerationContext,
  type OpenTemplate,
} from '../contracts/generation.js';
import { ExerciseNotes } from './exercise-notes.js';
import { FamilyAssessmentView } from './threat-pathway.js';

export function GuidedDraft({
  context,
  disabled,
  onSetup,
  prepare,
  reviewAi,
}: {
  context: GenerationContext;
  disabled: boolean;
  onSetup?: (() => void) | undefined;
  prepare: (body: OpenTemplate) => void;
  reviewAi: (body: GeneratePackage) => void;
}) {
  const { profile, target, families } = context;
  const people = profile?.environment?.entities.filter((item) => item.kind === 'role') ?? [];
  const eligible = families.filter((item) => item.reviewed && item.applicable);
  const fileScenario = eligible.find((item) => item.familyId === ransomwareFamilyId);
  const paths = fileScenario?.targets.filter((item) => item.internalSupportRoleIds?.length) ?? [];
  const [method, setMethod] = useState<'ai' | 'offline'>('ai');
  const [selected, setSelected] = useState(paths.length === 1 ? '0' : '');
  const [leadershipId, setLead] = useState('');
  const [operationsId, setOperations] = useState('');
  const [supportId, setSupport] = useState('');
  const [familyId, setFamilyId] = useState(eligible[0]?.familyId);
  const service = paths.find((_, index) => String(index) === selected);
  const support = people.filter((item) => service?.internalSupportRoleIds?.includes(item.id));
  const itId = support.length === 1 ? support[0]!.id : supportId;
  const useAi = context.ready && !!eligible.length;
  const offline = (!useAi || method === 'offline') && !!paths.length;
  if (!profile || !target || context.example) return null;
  const { profileId, profileRevisionId, profileHash } = target;
  const binding = { profileId, profileRevisionId, profileHash };

  function roleChoice(
    name: string,
    value: string,
    update: (value: string) => void,
    options: typeof people,
    unavailable: string[],
  ) {
    return (
      <label>
        {name}
        <select aria-label={name} value={value} onChange={(e) => update(e.target.value)}>
          <option value="">Choose a role</option>
          {options.map(({ id, name }) => (
            <option key={id} value={id} disabled={unavailable.includes(id)}>
              {name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <section className="guided-draft">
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
          {people.length < 3 && (
            <p className="run-notice">
              The offline exercise needs three different roles. This version has {people.length}.
              Choose another organisation or prepare a version with the missing roles.
            </p>
          )}
          <fieldset className="draft-roles" disabled={disabled || people.length < 3}>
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
          {eligible.length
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
              !leadershipId ||
              !operationsId ||
              !itId ||
              new Set([leadershipId, operationsId, itId]).size !== 3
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
            disabled={disabled}
            onClick={() => reviewAi({ ...binding, commandId: crypto.randomUUID(), familyId })}
          >
            <Sparkles size={16} /> Review AI request
          </button>
        ) : null}
      </div>
    </section>
  );
}
