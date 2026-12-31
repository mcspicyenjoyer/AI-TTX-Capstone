import { useEffect, useState } from 'react';
import { Check, RotateCcw, Save, X } from 'lucide-react';
import {
  artefactKinds,
  draftContent,
  playerRoles,
  type GeneratedFollowUp,
  type PackageDraftView,
  type StorylineArtefact,
} from '../contracts/generation.js';
import { RoleMessages } from './exercise-blocks.js';
import { DraftFields } from './draft-fields.js';
import { exerciseText, optionLabel as label } from './exercise-format.js';

type Pending = { url: string; body: object };

// Reviews the two approved follow-ups of one decision update (ADR-055). Only one follow-up's
// editor is mounted at a time, and only when the facilitator opens it, so the main update's
// editor and preview stay the only ones on screen until then.
export function FollowUpReview({
  view,
  parent,
  claims,
  claimLabel,
  editable,
  disabled,
  send,
  onDirty,
  guided,
}: {
  view: PackageDraftView;
  parent: number;
  claims: {
    id: string;
    status: GeneratedFollowUp['messages'][number]['evidence'][number]['status'];
  }[];
  claimLabel: (id: string) => string;
  editable: boolean;
  disabled: boolean;
  send: (command: Pending) => void;
  onDirty: (dirty: boolean) => void;
  guided?: { index: number; cancel: () => void; area: string } | undefined;
}) {
  const followUps = view.draft.plan?.followUps ?? [];
  const family = draftContent(view.draft);
  const indexes = followUps.flatMap((item, index) => (item.parent === parent ? [index] : []));
  const [selected, setOpen] = useState<number | null>(null);
  const open = guided?.index ?? selected;
  const [edit, setEdit] = useState<GeneratedFollowUp | null>(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    setEdit(open === null ? null : structuredClone(followUps[open]!));
    setDirty(false);
  }, [open, view.hash]);
  useEffect(() => onDirty(dirty), [dirty]);
  useEffect(() => setOpen(null), [parent]);
  if (!indexes.length) return null;
  const reviews = view.draft.followUpReviews ?? [];
  const accepted = indexes.filter((index) => reviews[index] === 'accepted').length;
  const roleName = (id: string) => view.preview?.roles.find((role) => role.id === id)?.name ?? id;
  const inject =
    edit && view.preview?.injects.find((item) => item.id === `position-${parent}-${edit.option}`);
  const prefix = edit ? `Follow-up ${edit.option.toUpperCase()}` : '';
  const hideArea = (name: string) => !!guided && guided.area !== name;
  function change(patch: Partial<GeneratedFollowUp>) {
    if (!edit) return;
    setEdit({ ...edit, ...patch });
    setDirty(true);
  }
  function changeArtefact(index: number, patch: Partial<StorylineArtefact>) {
    if (!edit) return;
    change({
      artefacts: edit.artefacts.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    });
  }
  function setResponse(response: GeneratedFollowUp['response']) {
    if (!edit) return;
    // Information-only follow-ups carry no questions, actions or criteria.
    change(
      response === 'information-only'
        ? {
            response,
            expectedActions: [],
            evaluationCriteria: [],
            messages: edit.messages.map((message) => ({ ...message, questions: [] })),
          }
        : { response },
    );
  }
  function review(decision: 'pending' | 'accepted' | 'rejected') {
    if (!edit) return;
    send({
      url: `/api/packages/${view.draft.id}/follow-ups`,
      body: {
        commandId: crypto.randomUUID(),
        expectedRevision: view.draft.revision,
        expectedHash: view.hash,
        followUp: edit,
        decision,
      },
    });
  }
  return (
    <section
      className="run-section follow-up-review"
      aria-label={`Follow-ups after update ${parent}`}
    >
      {guided ? (
        <h2>
          {prefix}: {inject?.title}
        </h2>
      ) : (
        <>
          <div className="section-heading">
            <h3>Follow-ups after this decision</h3>
            <span className="muted">{accepted}/2 accepted</span>
          </div>
          <p className="muted">
            After the team answers this update and you close it, you choose one of these to send
            next. The other is never shown to the team.
          </p>
          <div
            className="follow-up-options"
            role="tablist"
            aria-label={`Follow-ups for update ${parent}`}
          >
            {indexes.map((index) => {
              const item = followUps[index]!;
              const card = view.preview!.injects.find(
                (entry) => entry.id === `position-${parent}-${item.option}`,
              )!;
              return (
                <button
                  key={index}
                  role="tab"
                  aria-selected={open === index}
                  disabled={disabled || dirty}
                  onClick={() => setOpen(open === index ? null : index)}
                >
                  <strong>
                    Follow-up {item.option.toUpperCase()}: {card.title}
                  </strong>
                  <span>{card.followUpOf!.trigger}</span>
                  <span>
                    {item.response === 'information-only'
                      ? 'Information only'
                      : 'Needs a team response'}
                    {' / '}
                    {label(reviews[index] ?? 'pending')}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {edit && inject && (
        <div className={editable ? 'package-editor-grid' : 'approved-update'}>
          {!editable && <p className="muted">{edit.elapsedMinutes} min after the first report</p>}
          <DraftFields editable={editable} disabled={disabled}>
            <legend>{prefix} details</legend>
            <label hidden={hideArea('timing')}>
              Team response
              <select
                aria-label={`${prefix} team response`}
                value={edit.response}
                onChange={(event) =>
                  setResponse(event.target.value as GeneratedFollowUp['response'])
                }
              >
                <option value="information-only">Information only: no team response</option>
                <option value="required">Needs a team response: brings a new action</option>
              </select>
            </label>
            <label hidden={hideArea('timing')}>
              Minutes from the start of the story
              <input
                aria-label={`${prefix} minutes from the start of the story`}
                type="number"
                min="0"
                max="240"
                value={edit.elapsedMinutes}
                onChange={(event) => change({ elapsedMinutes: Number(event.target.value) })}
              />
            </label>
            {edit.messages.map((message, index) => (
              <div className="package-role-edit" key={message.roleId} hidden={hideArea('evidence')}>
                <h4>{roleName(message.roleId)}</h4>
                <label>
                  Evidence from the organisation profile
                  <select
                    multiple
                    size={4}
                    aria-label={`${prefix} evidence for ${roleName(message.roleId)}`}
                    value={message.evidence.map((item) => item.claimId)}
                    onChange={(event) => {
                      const ids = Array.from(
                        event.target.selectedOptions,
                        (option) => option.value,
                      );
                      change({
                        messages: edit.messages.map((m, i) =>
                          i !== index
                            ? m
                            : {
                                ...m,
                                evidence: ids.map((claimId) => ({
                                  claimId,
                                  status: claims.find((claim) => claim.id === claimId)!.status,
                                })),
                              },
                        ),
                      });
                    }}
                  >
                    {claims.map((claim) => (
                      <option key={claim.id} value={claim.id}>
                        {claimLabel(claim.id)}
                      </option>
                    ))}
                  </select>
                </label>
                {edit.response === 'required' && (
                  <label>
                    Questions
                    <select
                      multiple
                      size={4}
                      aria-label={`${prefix} questions for ${roleName(message.roleId)}`}
                      value={message.questions}
                      onChange={(event) =>
                        change({
                          messages: edit.messages.map((m, i) =>
                            i !== index
                              ? m
                              : {
                                  ...m,
                                  questions: Array.from(
                                    event.target.selectedOptions,
                                    (option) => option.value as (typeof family.actions)[number],
                                  ),
                                },
                          ),
                        })
                      }
                    >
                      {family.actions.map((key) => (
                        <option key={key} value={key}>
                          {label(key)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            ))}
            {edit.artefacts.map((artefact, index) => (
              <div
                className="package-artefact-edit"
                key={'artefact-' + index}
                hidden={hideArea('messages')}
              >
                <h4>Story message {index + 1}</h4>
                <label>
                  Message type
                  <select
                    aria-label={`${prefix} story message ${index + 1} type`}
                    value={artefact.kind}
                    onChange={(event) =>
                      changeArtefact(index, {
                        kind: event.target.value as StorylineArtefact['kind'],
                      })
                    }
                  >
                    {artefactKinds.map((key) => (
                      <option key={key} value={key}>
                        {label(key)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  From
                  <input
                    aria-label={`${prefix} story message ${index + 1} sender`}
                    maxLength={120}
                    value={artefact.sender}
                    onChange={(event) => changeArtefact(index, { sender: event.target.value })}
                  />
                </label>
                <label>
                  Headline
                  <input
                    aria-label={`${prefix} story message ${index + 1} headline`}
                    maxLength={160}
                    value={artefact.headline}
                    onChange={(event) => changeArtefact(index, { headline: event.target.value })}
                  />
                </label>
                <label>
                  Message
                  <textarea
                    aria-label={`${prefix} story message ${index + 1} text`}
                    rows={4}
                    maxLength={900}
                    value={artefact.body}
                    onChange={(event) => changeArtefact(index, { body: event.target.value })}
                  />
                </label>
                <label>
                  Received by
                  <select
                    multiple
                    size={3}
                    aria-label={`${prefix} story message ${index + 1} recipients`}
                    value={artefact.recipientRoleIds}
                    onChange={(event) =>
                      changeArtefact(index, {
                        recipientRoleIds: Array.from(
                          event.target.selectedOptions,
                          (option) => option.value as (typeof playerRoles)[number],
                        ),
                      })
                    }
                  >
                    {playerRoles.map((roleId) => (
                      <option key={roleId} value={roleId}>
                        {roleName(roleId)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ))}
            {(edit.response === 'required'
              ? (['expectedActions', 'evaluationCriteria', 'facilitatorNotes'] as const)
              : (['facilitatorNotes'] as const)
            ).map((field) => (
              <label key={field} hidden={hideArea('assessment')}>
                {field === 'expectedActions'
                  ? 'Actions to look for'
                  : field === 'evaluationCriteria'
                    ? 'What to assess in the response'
                    : 'Facilitator notes'}
                <select
                  multiple
                  size={4}
                  aria-label={`${prefix} ${field === 'facilitatorNotes' ? 'facilitator notes' : field === 'expectedActions' ? 'actions to look for' : 'what to assess'}`}
                  value={edit[field]}
                  onChange={(event) =>
                    change({
                      [field]: Array.from(event.target.selectedOptions, (option) => option.value),
                    })
                  }
                >
                  {(field === 'facilitatorNotes' ? family.notes : family.actions).map((key) => (
                    <option key={key} value={key}>
                      {key === 'simulation-only' ? 'Exercise boundaries' : label(key)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </DraftFields>
          <div hidden={!!guided}>
            <h4>What each role will see if you choose it</h4>
            <RoleMessages roles={view.preview!.roles} bodies={inject.roleBodies!} />
            {inject.expectedActions && (
              <>
                <h4>Actions to look for</h4>
                <ul>
                  {inject.expectedActions.map((item) => (
                    <li key={item}>{exerciseText(item)}</li>
                  ))}
                </ul>
              </>
            )}
            <h4>Facilitator notes</h4>
            <p className="preserve-lines">{exerciseText(inject.facilitatorNotes)}</p>
          </div>
        </div>
      )}
      {edit && editable && (
        <div className="package-review-actions">
          {guided && (
            <button
              className="secondary"
              disabled={disabled}
              onClick={() => {
                if (!dirty || window.confirm('Discard your unsaved follow-up changes?'))
                  guided.cancel();
              }}
            >
              Cancel
            </button>
          )}
          <button
            className={guided ? 'primary' : 'secondary'}
            disabled={disabled || !dirty}
            onClick={() => review('pending')}
          >
            <Save size={17} />
            Save follow-up edit
          </button>
          {!guided && (
            <button
              className="primary"
              disabled={disabled || dirty}
              onClick={() => review('accepted')}
            >
              <Check size={17} />
              Accept follow-up
            </button>
          )}
          {!guided && (
            <button className="secondary" disabled={disabled} onClick={() => review('rejected')}>
              <X size={17} />
              Reject follow-up
            </button>
          )}
          {!guided && dirty && (
            <button
              className="icon-button"
              aria-label="Discard follow-up edits"
              title="Discard follow-up edits"
              disabled={disabled}
              onClick={() => {
                setEdit(structuredClone(followUps[open!]!));
                setDirty(false);
              }}
            >
              <RotateCcw size={17} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
