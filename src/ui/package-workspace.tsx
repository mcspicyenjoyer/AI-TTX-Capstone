import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  LockKeyhole,
  RefreshCw,
  Save,
  Sparkles,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  GenerationContextSchema,
  PackageDraftViewSchema,
  artefactKinds,
  ctmResponseGroups,
  draftContent,
  isPlanSource,
  updateTitles,
  playerRoles,
  type ThreatFamilyId,
  type GenerationContext,
  type PackageDraftView,
  type GeneratedPosition,
  type ReviewPreparation,
  type Storyline,
  type StorylineArtefact,
} from '../contracts/generation.js';
import { ApiError, request } from './api.js';
import { useAiReview } from './ai-review.js';
import { claimWording } from '../contracts/claim-wording.js';
import { reconnectionChecks } from '../contracts/reconciliation.js';
import { FamilyAssessmentView, ThreatPathwayView } from './threat-pathway.js';
import { ArtefactImageEditor, EvidenceImages } from './artefact-images.js';
import { RoleMessages } from './exercise-blocks.js';
import { ExerciseNotes } from './exercise-notes.js';
import { FollowUpReview } from './follow-up-review.js';
import { DraftFields } from './draft-fields.js';
import './prep.css';
import {
  coverageText,
  date,
  documentTypeLabel,
  exerciseText,
  optionLabel as label,
  sourceTitle,
} from './exercise-format.js';

type Pending = { url: string; body: object; reviewHash?: string };
type Step = 'profile' | 'scenario' | 'pathway' | 'preparation' | 'injects';
type PreparationEdit = Pick<ReviewPreparation, 'preparation' | 'roles' | 'storyline'>;
function preparationEdit(view: PackageDraftView): PreparationEdit {
  const { storyline } = view.draft.plan!;
  return {
    preparation: structuredClone(
      view.draft.preparation ?? { sharedEvidence: [], exercisedPlanSourceId: null },
    ),
    roles: view.draft.plan!.roles.map(({ roleId, personIds, briefingEvidence }) => ({
      roleId,
      personIds: [...personIds],
      briefingEvidence: structuredClone(briefingEvidence),
    })),
    ...(storyline ? { storyline: structuredClone(storyline) } : {}),
  };
}

export function PackageWorkspace({
  onSessionExpired,
  onReviewExample,
  onGuardChange,
}: {
  onSessionExpired: () => void;
  onReviewExample: () => void;
  onGuardChange: (guard: 'dirty' | 'pending' | null) => void;
}) {
  const [context, setContext] = useState<GenerationContext | null>(null);
  const [selected, setSelected] = useState('');
  const [view, setView] = useState<PackageDraftView | null>(null);
  const [positionIndex, setPositionIndex] = useState(0);
  const [editedPosition, setEditedPosition] = useState<GeneratedPosition | null>(null);
  // Read the selected update in the same render as its preview and image controls.
  const edit = editedPosition ?? view?.draft.plan?.positions[positionIndex];
  const dirty = editedPosition !== null;
  const [preparation, setPreparation] = useState<PreparationEdit | null>(null);
  const [preparationDirty, setPreparationDirty] = useState(false);
  const [followUpDirty, setFollowUpDirty] = useState(false);
  // Which library family to draft (ADR-054). Only reviewed, applicable families can be chosen.
  const [familyId, setFamilyId] = useState<ThreatFamilyId>(
    'suspected-ransomware-file-unavailability',
  );
  const [busy, setBusy] = useState(false);
  const ai = useAiReview(onSessionExpired);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState('');
  // One review step on screen at a time (ADR-045). Every step stays mounted, so unsaved
  // edits and their guards behave exactly as they did on the single long page.
  const [step, setStep] = useState<Step>('profile');
  const first = useRef(true);
  const imagePending = view?.imageRequests?.some((job) =>
    ['queued', 'running'].includes(job.status),
  );
  const current = useRef({ dirty, busy, pending, selected });
  current.current = { dirty: dirty || preparationDirty || followUpDirty, busy, pending, selected };
  function failure(error: unknown) {
    if (error instanceof ApiError && error.status === 401) onSessionExpired();
    else setError(error instanceof Error ? error.message : 'The request could not be completed.');
  }
  function adopt(value: PackageDraftView) {
    setSelected(value.draft.id);
    setView(value);
    setEditedPosition(null);
    setPreparation(value.draft.plan ? preparationEdit(value) : null);
    setPreparationDirty(false);
  }
  async function refresh() {
    try {
      const value = await request(GenerationContextSchema, '/api/packages');
      setContext(value);
      const chosen =
        value.drafts.find((item) => item.draft.id === current.current.selected) ??
        value.drafts.at(-1);
      if (chosen && !current.current.dirty && !current.current.pending) adopt(chosen);
      // A draft that is already reviewable opens on its injects; nothing moves the
      // facilitator between steps after that.
      if (first.current && chosen?.preview) setStep('injects');
      first.current = false;
    } catch (error) {
      failure(error);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    onGuardChange(
      pending ? 'pending' : dirty || preparationDirty || followUpDirty ? 'dirty' : null,
    );
  }, [pending, dirty, preparationDirty, followUpDirty, onGuardChange]);
  useEffect(() => {
    if (!view || (!['queued', 'running'].includes(view.draft.status) && !imagePending)) return;
    const timer = window.setInterval(() => {
      if (
        !current.current.busy &&
        !current.current.dirty &&
        !current.current.pending &&
        document.visibilityState === 'visible'
      )
        void refresh();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [view?.draft.status, imagePending]);

  function reviewAi(command: Pending) {
    ai.open(command.url, command.body, (reviewHash) => void send({ ...command, reviewHash }));
  }
  async function send(command: Pending) {
    setBusy(true);
    setError('');
    setPending(command);
    try {
      const result = await request(
        PackageDraftViewSchema,
        command.url,
        command.body,
        command.reviewHash,
      );
      setPending(null);
      adopt(result);
      if (command.url === '/api/packages/example') setStep('scenario');
      setContext((old) =>
        old
          ? {
              ...old,
              drafts: [...old.drafts.filter((item) => item.draft.id !== result.draft.id), result],
            }
          : old,
      );
    } catch (error) {
      // A transport failure may have committed. Keep the exact command for retry.
      if (error instanceof ApiError && error.status < 500) setPending(null);
      failure(error);
    } finally {
      setBusy(false);
    }
  }
  function review(decision: 'pending' | 'accepted' | 'rejected') {
    if (!view || !edit) return;
    void send({
      url: `/api/packages/${view.draft.id}/review`,
      body: {
        commandId: crypto.randomUUID(),
        expectedRevision: view.draft.revision,
        expectedHash: view.hash,
        position: edit,
        decision,
      },
    });
  }
  function change(patch: Partial<GeneratedPosition>) {
    if (edit) setEditedPosition({ ...edit, ...patch });
  }
  function changeArtefact(index: number, patch: Partial<StorylineArtefact> | null) {
    if (!edit?.artefacts) return;
    change({
      artefacts:
        patch === null
          ? edit.artefacts.filter((_, i) => i !== index)
          : edit.artefacts.map((artefact, i) =>
              i === index ? { ...artefact, ...patch } : artefact,
            ),
    });
  }
  function changeStoryline(patch: Partial<Storyline>) {
    if (preparation?.storyline) {
      setPreparation({ ...preparation, storyline: { ...preparation.storyline, ...patch } });
      setPreparationDirty(true);
    }
  }
  const disabled = busy || !!pending;
  const unsaved = dirty || preparationDirty || followUpDirty;
  const editable = view?.draft.status === 'review';
  const boundProfile =
    context?.target &&
    view?.draft.target.profileId === context.target.profileId &&
    view.draft.target.profileRevisionId === context.target.profileRevisionId &&
    view.draft.target.profileHash === context.target.profileHash
      ? context.profile
      : null;
  const checks = editable && boundProfile ? reconnectionChecks(view.draft, boundProfile) : [];
  const inject = view?.preview?.injects[positionIndex];
  // The edited plan's own family decides the choices offered in the editors.
  const family = draftContent(view?.draft);
  const claims = context?.profile?.environment?.claims ?? [];
  const plans =
    context?.profile?.sources
      .filter(isPlanSource)
      .sort((a, b) => Number(b.kind === 'irp') - Number(a.kind === 'irp')) ?? [];
  const entities = context?.profile?.environment?.entities ?? [];
  const people = entities.filter((entity) => entity.kind === 'role');
  const roleName = (id: string) => view?.preview?.roles.find((role) => role.id === id)?.name ?? id;
  const claimDescription = (id: string) => {
    const claim = claims.find((item) => item.id === id);
    if (!claim) return undefined;
    const subject = entities.find((item) => item.id === claim.subjectId)?.name ?? claim.subjectId;
    const object = entities.find((item) => item.id === claim.objectId)?.name ?? claim.objectId;
    if (
      claim.predicate === 'restore-tested' &&
      claim.status === 'unknown' &&
      claim.value === null &&
      claim.objectId === null
    )
      return `To confirm: Restore test for ${subject}. ${claim.explanation.trim()}`.trim();
    return claimWording(claim, subject, object);
  };
  const claimLabel = (id: string) => {
    const claim = claims.find((item) => item.id === id);
    if (!claim) return id;
    // Non-factual wording already carries its status.
    const description = claimDescription(id)!;
    return claim.status === 'fact' ? `${label(claim.status)}: ${description}` : description;
  };
  const steps: { id: Step; name: string; note: string }[] = [
    { id: 'profile', name: 'Profile', note: '' },
    { id: 'scenario', name: 'Scenario', note: '' },
  ];
  if (view?.pathway)
    steps.push({
      id: 'pathway',
      name: 'Business impact',
      note: `${view.pathway.gaps.length} unconfirmed`,
    });
  if (preparation)
    steps.push({ id: 'preparation', name: 'Briefing', note: preparationDirty ? 'Unsaved' : '' });
  // Five main updates plus, in packages generated since ADR-055, six follow-ups.
  const reviewList = [...(view?.draft.reviews ?? []), ...(view?.draft.followUpReviews ?? [])];
  const accepted = reviewList.filter((item) => item === 'accepted').length;
  const reviewTotal = 5 + (view?.draft.plan?.followUps?.length ?? 0);
  steps.push({
    id: 'injects',
    name: 'Exercise updates',
    note: dirty || followUpDirty ? 'Unsaved' : `${accepted}/${reviewTotal}`,
  });
  // An older draft may lack a step the last one had.
  const shown = steps.some((item) => item.id === step) ? step : 'profile';
  return (
    <>
      {ai.dialog}
      <div className="page-heading">
        <div>
          <h1>Prepare the exercise</h1>
          <p className="muted">
            {context?.profile?.organisationName ?? 'Organisation profile'}: five main updates for
            three participant roles, with two follow-ups to choose from at each decision.
          </p>
        </div>
        <button
          className="icon-button"
          aria-label="Refresh packages"
          title="Refresh packages"
          disabled={disabled || unsaved}
          onClick={() => {
            setError('');
            void refresh();
          }}
        >
          <RefreshCw size={18} />
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {pending && (
        <div className="run-notice" role="status">
          <span>We don't yet know whether the request was saved.</span>
          <button className="secondary" disabled={busy} onClick={() => void send(pending)}>
            <RotateCcw size={16} />
            Retry the same request
          </button>
        </div>
      )}
      {!!context?.drafts.length && (
        <label className="package-picker">
          Package draft
          <select
            aria-label="Package draft"
            value={selected}
            disabled={disabled || unsaved}
            onChange={(event) => {
              setPositionIndex(0);
              adopt(context.drafts.find((item) => item.draft.id === event.target.value)!);
            }}
          >
            {context.drafts.map((item) => (
              <option key={item.draft.id} value={item.draft.id}>
                {date(item.draft.createdAt)} /{' '}
                {item.draft.status === 'frozen' ? 'Approved and locked' : label(item.draft.status)}{' '}
                / Version {item.draft.revision}
              </option>
            ))}
          </select>
        </label>
      )}
      {view && (
        <p className="run-notice" role="status">
          {view.draft.status === 'queued'
            ? 'Waiting for the exercise draft to start.'
            : view.draft.status === 'running'
              ? 'Writing a draft for review. Nothing has been sent to participants.'
              : view.draft.status === 'failed'
                ? view.draft.error
                : `${view.draft.status === 'frozen' ? 'Approved and locked' : 'Facilitator review'}: ${view.draft.reviews.filter((item) => item === 'accepted').length} of 5 main updates${
                    view.draft.followUpReviews
                      ? ` and ${view.draft.followUpReviews.filter((item) => item === 'accepted').length} of ${view.draft.followUpReviews.length} follow-ups`
                      : ''
                  } accepted.`}
        </p>
      )}
      {view?.preview && (
        <div
          className="workspace-tabs package-steps"
          role="tablist"
          aria-label="Package review steps"
        >
          {steps.map(({ id, name, note }) => (
            <button
              key={id}
              role="tab"
              id={'package-step-' + id}
              aria-selected={shown === id}
              aria-controls={'package-panel-' + id}
              onClick={() => setStep(id)}
            >
              {name}
              {note && <span className="tab-count">{note}</span>}
            </button>
          ))}
        </div>
      )}
      <div
        id="package-panel-profile"
        role={view?.preview ? 'tabpanel' : undefined}
        aria-labelledby={view?.preview ? 'package-step-profile' : undefined}
        hidden={!!view?.preview && shown !== 'profile'}
      >
        <section className="run-section package-binding">
          <h2>Organisation profile used for this exercise</h2>
          {context?.example && (
            <p>Merlion is the offline example. The operator has not selected a custom profile.</p>
          )}
          {context?.target && !context.ready && (
            <p className="muted">
              {context.reason ===
              'Subscription generation is disabled; saved packages remain available for manual review.'
                ? 'AI drafting is turned off. You can still review saved packages.'
                : context.reason}
            </p>
          )}
          {context?.target ? (
            <>
              <p>
                {context.profile?.organisationName}, confirmed version{' '}
                {context.profile?.revisionNumber}
              </p>
              {context.profile?.exerciseAim && (
                <p>
                  <strong>Exercise aim:</strong> {context.profile.exerciseAim}
                </p>
              )}
              <ExerciseNotes notes={context.profile?.exerciseNotes} />
              <details>
                <summary>Profile version and verification details</summary>
                <dl>
                  <dt>Profile ID</dt>
                  <dd>
                    <code>{context.target.profileId}</code>
                  </dd>
                  <dt>Saved version ID</dt>
                  <dd>
                    <code>{context.target.profileRevisionId}</code>
                  </dd>
                  <dt>Content fingerprint (SHA-256)</dt>
                  <dd>
                    <code>{context.target.profileHash}</code>
                  </dd>
                  {!context.example && (
                    <>
                      <dt>Source review revision</dt>
                      <dd>{context.target.reviewRevision}</dd>
                      <dt>Source review fingerprint (SHA-256)</dt>
                      <dd>
                        <code>{context.target.reviewHash}</code>
                      </dd>
                    </>
                  )}
                </dl>
              </details>
              <fieldset className="threat-families" aria-label="Scenario fit">
                <legend>Scenario</legend>
                {context.families.map((family) => (
                  <FamilyAssessmentView
                    key={family.familyId}
                    family={family}
                    selected={family.familyId === familyId}
                    onSelect={
                      context.families.length > 1 ? () => setFamilyId(family.familyId) : undefined
                    }
                  />
                ))}
              </fieldset>
            </>
          ) : (
            <p className="muted">
              {context?.reason === 'No confirmed generation target is configured.'
                ? 'No confirmed profile has been selected for exercise drafting.'
                : (context?.reason ??
                  (error
                    ? 'No organisation profile loaded.'
                    : 'Loading the organisation profile...'))}
            </p>
          )}
          {context?.example ? (
            !view && (
              <button
                className="primary"
                disabled={disabled || unsaved}
                onClick={() => {
                  if (!context.target) return onReviewExample();
                  const { profileId, profileRevisionId, profileHash } = context.target;
                  void send({
                    url: '/api/packages/example',
                    body: {
                      commandId: crypto.randomUUID(),
                      profileId,
                      profileRevisionId,
                      profileHash,
                    },
                  });
                }}
              >
                {context.target ? 'Open ClassHub example' : 'Review Merlion profile'}{' '}
                <ArrowRight size={16} />
              </button>
            )
          ) : (
            <button
              className="primary"
              disabled={
                !context?.ready ||
                !context.families.some(
                  (family) => family.familyId === familyId && family.applicable && family.reviewed,
                ) ||
                disabled ||
                unsaved ||
                (!!view && ['queued', 'running'].includes(view.draft.status))
              }
              onClick={() => {
                if (!context?.target) return;
                const { profileId, profileRevisionId, profileHash } = context.target;
                reviewAi({
                  url: '/api/packages',
                  body: {
                    commandId: crypto.randomUUID(),
                    profileId,
                    profileRevisionId,
                    profileHash,
                    familyId,
                  },
                });
              }}
            >
              <Sparkles size={17} />
              Generate draft
            </button>
          )}
        </section>
      </div>
      {view?.preview && (
        <>
          <section
            className="run-section"
            id="package-panel-scenario"
            role="tabpanel"
            aria-labelledby="package-step-scenario"
            hidden={shown !== 'scenario'}
          >
            <h2>Scenario and objectives</h2>
            <p className="preserve-lines">{exerciseText(view.preview.scenario!)}</p>
            <ol>
              {view.preview.objectives!.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ol>
            {view.draft.plan?.storyline && (
              <>
                <h3>Background shared with participants</h3>
                <ul>
                  {view.draft.plan.storyline.background.map((item, index) => (
                    <li key={`${index}-${item}`}>{item}</li>
                  ))}
                </ul>
              </>
            )}
            <h3>Participant roles</h3>
            {view.preview.roles.map((role) => (
              <details key={role.id}>
                <summary>
                  <strong>{role.name}</strong>
                </summary>
                <p className="preserve-lines">{exerciseText(role.briefing)}</p>
              </details>
            ))}
            <p>
              <strong>Suppliers represented by the facilitator:</strong>{' '}
              {view.preview
                .facilitatorSupplierIds!.map(
                  (id) => entities.find((entity) => entity.id === id)?.name,
                )
                .join('; ') || 'None. Internal IT supports the affected system.'}
            </p>
          </section>
          {view.pathway && (
            <div
              id="package-panel-pathway"
              role="tabpanel"
              aria-labelledby="package-step-pathway"
              hidden={shown !== 'pathway'}
            >
              <ThreatPathwayView
                pathway={view.pathway}
                describeClaim={boundProfile ? claimDescription : undefined}
              />
            </div>
          )}
          {preparation && (
            <section
              className="run-section package-preparation"
              id="package-panel-preparation"
              role="tabpanel"
              aria-labelledby="package-step-preparation"
              hidden={shown !== 'preparation'}
            >
              <h2>Briefing for participants</h2>
              <details className="briefing-coverage">
                <summary>Who decides, who advises and who shares updates?</summary>
                <p>
                  Who needs to be involved at this level of disruption? Check the response plan. For
                  each decision, identify who can approve it, who will act and whose advice is
                  needed. Will each person have the right information in time?
                </p>
                <p>
                  <a
                    href="https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=107"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Cyber Trust B.21.3
                  </a>{' '}
                  covers checking that responders can be reached. Examples include:
                </p>
                <ul>
                  {ctmResponseGroups.map((group) => (
                    <li key={group}>{group}</li>
                  ))}
                </ul>
                <p>
                  For{' '}
                  <a
                    href="https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=108"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Cyber Trust B.21.4
                  </a>{' '}
                  (Promoter, H224), note who took part and what they could explain or decide. One
                  person can cover several duties. Record separately any role that was simulated or
                  not tested.
                </p>
              </details>
              {!editable && (
                <>
                  <h3>Situation</h3>
                  <p className="preserve-lines">{exerciseText(view.preview.briefing.common)}</p>
                  <h3>Role briefings</h3>
                  <dl className="approved-roles">
                    {view.preview.roles.map((role) => (
                      <div key={role.id}>
                        <dt>{role.name}</dt>
                        <dd className="preserve-lines">{exerciseText(role.briefing)}</dd>
                      </div>
                    ))}
                  </dl>
                  {preparation.storyline && (
                    <details className="briefing-coverage">
                      <summary>Attacker background (facilitator only)</summary>
                      <p>
                        <strong>{preparation.storyline.threatActor.name}</strong>
                      </p>
                      <p>{preparation.storyline.threatActor.profile}</p>
                    </details>
                  )}
                </>
              )}
              <DraftFields editable={editable} disabled={disabled || dirty}>
                <legend>What each role should know before play</legend>
                {plans.length > 0 && (
                  <label>
                    Plan being exercised
                    <select
                      aria-label="Plan being exercised"
                      value={preparation.preparation.exercisedPlanSourceId ?? ''}
                      onChange={(event) => {
                        setPreparation({
                          ...preparation,
                          preparation: {
                            ...preparation.preparation,
                            exercisedPlanSourceId: event.target.value || null,
                          },
                        });
                        setPreparationDirty(true);
                      }}
                    >
                      <option value="">Select a confirmed source</option>
                      {plans.map((source) => (
                        <option key={source.id} value={source.id}>
                          {documentTypeLabel(source.kind)}: {sourceTitle(source.title)} /{' '}
                          {source.version}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {preparation.roles.map((role) => {
                  const name = `${view.preview!.roles.find((item) => item.id === role.roleId)!.name} people`;
                  return (
                    <label key={'people-' + role.roleId}>
                      {name}
                      <select
                        multiple
                        className="people-select"
                        size={Math.min(5, Math.max(2, people.length))}
                        aria-label={name}
                        value={role.personIds}
                        onChange={(event) => {
                          const personIds = Array.from(
                            event.target.selectedOptions,
                            (option) => option.value,
                          );
                          setPreparation({
                            ...preparation,
                            roles: preparation.roles.map((item) =>
                              item.roleId === role.roleId ? { ...item, personIds } : item,
                            ),
                          });
                          setPreparationDirty(true);
                        }}
                      >
                        {people.map((person) => (
                          <option key={person.id} value={person.id}>
                            {person.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                })}
                {[
                  {
                    id: 'shared',
                    name: 'Shared references',
                    evidence: preparation.preparation.sharedEvidence,
                  },
                  ...preparation.roles.map((role) => ({
                    id: role.roleId,
                    name: `${view.preview!.roles.find((item) => item.id === role.roleId)!.name} briefing`,
                    evidence: role.briefingEvidence,
                  })),
                ].map((selection) => (
                  <label key={selection.id}>
                    {selection.name}
                    <select
                      multiple
                      size={5}
                      aria-label={selection.name}
                      value={selection.evidence.map((item) => item.claimId)}
                      onChange={(event) => {
                        const evidence = Array.from(event.target.selectedOptions, (option) => ({
                          claimId: option.value,
                          status: claims.find((claim) => claim.id === option.value)!.status,
                        }));
                        setPreparation(
                          selection.id === 'shared'
                            ? {
                                ...preparation,
                                preparation: {
                                  ...preparation.preparation,
                                  sharedEvidence: evidence,
                                },
                              }
                            : {
                                ...preparation,
                                roles: preparation.roles.map((role) =>
                                  role.roleId === selection.id
                                    ? { ...role, briefingEvidence: evidence }
                                    : role,
                                ),
                              },
                        );
                        setPreparationDirty(true);
                      }}
                    >
                      {claims.map((claim) => (
                        <option key={claim.id} value={claim.id}>
                          {claimLabel(claim.id)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                {preparation.storyline && (
                  <>
                    <label>
                      Attacker in the story
                      <input
                        aria-label="Attacker in the story"
                        maxLength={80}
                        value={preparation.storyline.threatActor.name}
                        onChange={(event) =>
                          changeStoryline({
                            threatActor: {
                              ...preparation.storyline!.threatActor,
                              name: event.target.value,
                            },
                          })
                        }
                      />
                    </label>
                    <label>
                      Attacker background (facilitator only)
                      <textarea
                        aria-label="Attacker background"
                        rows={3}
                        maxLength={500}
                        value={preparation.storyline.threatActor.profile}
                        onChange={(event) =>
                          changeStoryline({
                            threatActor: {
                              ...preparation.storyline!.threatActor,
                              profile: event.target.value,
                            },
                          })
                        }
                      />
                    </label>
                    {preparation.storyline.background.map((item, index) => (
                      <label key={'background-' + index}>
                        Background {index + 1} (shared with participants)
                        <textarea
                          aria-label={`Background ${index + 1}`}
                          rows={2}
                          maxLength={400}
                          value={item}
                          onChange={(event) =>
                            changeStoryline({
                              background: preparation.storyline!.background.map((value, i) =>
                                i === index ? event.target.value : value,
                              ),
                            })
                          }
                        />
                      </label>
                    ))}
                  </>
                )}
              </DraftFields>
              {editable && (
                <div className="package-review-actions">
                  <button
                    className="secondary"
                    disabled={
                      disabled ||
                      dirty ||
                      !preparationDirty ||
                      (plans.length > 0 && !preparation.preparation.exercisedPlanSourceId) ||
                      preparation.roles.some((role) => !role.personIds.length)
                    }
                    onClick={() =>
                      void send({
                        url: `/api/packages/${view.draft.id}/preparation`,
                        body: {
                          commandId: crypto.randomUUID(),
                          expectedRevision: view.draft.revision,
                          expectedHash: view.hash,
                          ...preparation,
                        },
                      })
                    }
                  >
                    <Save size={17} />
                    Save briefing
                  </button>
                  {preparationDirty && (
                    <button
                      className="icon-button"
                      title="Discard briefing edits"
                      aria-label="Discard briefing edits"
                      disabled={disabled}
                      onClick={() => {
                        setPreparation(preparationEdit(view));
                        setPreparationDirty(false);
                      }}
                    >
                      <RotateCcw size={17} />
                    </button>
                  )}
                </div>
              )}
              <h3>References shared with everyone</h3>
              <ul>
                {view.preview.briefing.references.map((reference) => (
                  <li key={reference}>{exerciseText(reference)}</li>
                ))}
              </ul>
              <details className="briefing-coverage">
                <summary>Assumptions and open questions</summary>
                <ul>
                  {view.preview.briefing.gaps.map((gap) => (
                    <li key={gap.id}>
                      <strong>{label(gap.disposition)}:</strong> {gap.description}
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          )}
          <div
            id="package-panel-injects"
            role="tabpanel"
            aria-labelledby="package-step-injects"
            hidden={shown !== 'injects'}
          >
            <div
              className="package-position-tabs"
              role="tablist"
              aria-label="Main updates in order"
            >
              {view.preview.injects
                .filter((item) => !item.followUpOf)
                .map((item, index) => (
                  <button
                    role="tab"
                    aria-selected={index === positionIndex}
                    key={item.id}
                    disabled={disabled || unsaved}
                    onClick={() => setPositionIndex(index)}
                  >
                    {index + 1}.{' '}
                    {view.draft.wordingVersion === undefined && view.draft.plan?.positions[index]
                      ? updateTitles[view.draft.plan.positions[index]!.event]
                      : item.title}
                    <span>{label(view.draft.reviews[index] ?? '')}</span>
                  </button>
                ))}
            </div>
            {edit && inject && (
              <section className="run-section">
                <h2>{inject.title}</h2>
                <div className={editable ? 'package-editor-grid' : 'approved-update'}>
                  {!editable && (
                    <p className="muted">
                      {edit.elapsedMinutes === 0
                        ? 'First report'
                        : `${edit.elapsedMinutes} min after the first report`}
                    </p>
                  )}
                  <DraftFields
                    editable={editable}
                    disabled={disabled || preparationDirty || followUpDirty}
                  >
                    <legend>Details of this exercise update</legend>
                    <label>
                      Minutes from the start of the story
                      <input
                        aria-label="Minutes from the start of the story"
                        type="number"
                        min="0"
                        max="240"
                        value={edit.elapsedMinutes}
                        onChange={(event) => change({ elapsedMinutes: Number(event.target.value) })}
                      />
                    </label>
                    <label>
                      What happens
                      <select
                        aria-label="What happens"
                        disabled={!!view.draft.branchWordingVersion}
                        value={edit.event}
                        onChange={(event) =>
                          change({ event: event.target.value as GeneratedPosition['event'] })
                        }
                      >
                        {family.events.map((key) => (
                          <option key={key} value={key}>
                            {label(key)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Decision the team needs to make
                      <select
                        aria-label="Decision the team needs to make"
                        disabled={!!view.draft.plan?.followUps?.length}
                        value={edit.decision ?? ''}
                        onChange={(event) =>
                          change({
                            decision: event.target.value
                              ? (event.target.value as NonNullable<GeneratedPosition['decision']>)
                              : null,
                          })
                        }
                      >
                        <option value="">Information update</option>
                        {family.decisions.map((key) => (
                          <option key={key} value={key}>
                            {label(key)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {edit.messages.map((message, index) => (
                      <div className="package-role-edit" key={message.roleId}>
                        <h3>{roleName(message.roleId)}</h3>
                        <label>
                          Evidence from the organisation profile
                          <select
                            multiple
                            size={5}
                            aria-label={`Evidence for ${roleName(message.roleId)}`}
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
                                          status: claims.find((claim) => claim.id === claimId)!
                                            .status,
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
                        <label>
                          Questions
                          <select
                            multiple
                            size={4}
                            aria-label={`Questions for ${roleName(message.roleId)}`}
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
                                          (option) =>
                                            option.value as (typeof message.questions)[number],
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
                      </div>
                    ))}
                    {edit.artefacts?.map((artefact, index) => (
                      <div className="package-artefact-edit" key={'artefact-' + index}>
                        <h3>Story message {index + 1}</h3>
                        {editable && (
                          <ArtefactImageEditor
                            view={view}
                            position={positionIndex + 1}
                            index={index}
                            disabled={disabled || unsaved}
                            enabled={!!context?.ready}
                            reviewAi={reviewAi}
                            send={send}
                          />
                        )}
                        <label>
                          Message type
                          <select
                            aria-label={`Story message ${index + 1} type`}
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
                            aria-label={`Story message ${index + 1} sender`}
                            maxLength={120}
                            value={artefact.sender}
                            onChange={(event) =>
                              changeArtefact(index, { sender: event.target.value })
                            }
                          />
                        </label>
                        <label>
                          Headline
                          <input
                            aria-label={`Story message ${index + 1} headline`}
                            maxLength={160}
                            value={artefact.headline}
                            onChange={(event) =>
                              changeArtefact(index, { headline: event.target.value })
                            }
                          />
                        </label>
                        <label>
                          Message
                          <textarea
                            aria-label={`Story message ${index + 1} text`}
                            rows={5}
                            maxLength={900}
                            value={artefact.body}
                            onChange={(event) =>
                              changeArtefact(index, { body: event.target.value })
                            }
                          />
                        </label>
                        <label>
                          Received by
                          <select
                            multiple
                            size={3}
                            aria-label={`Story message ${index + 1} recipients`}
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
                                {view.preview!.roles.find((role) => role.id === roleId)!.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => changeArtefact(index, null)}
                        >
                          <X size={16} />
                          Remove story message
                        </button>
                      </div>
                    ))}
                    {(['expectedActions', 'evaluationCriteria', 'facilitatorNotes'] as const).map(
                      (field) => (
                        <label key={field}>
                          {field === 'expectedActions'
                            ? 'Actions to look for'
                            : field === 'evaluationCriteria'
                              ? 'What to assess in the response'
                              : 'Facilitator notes'}
                          <select
                            multiple
                            size={5}
                            value={edit[field]}
                            onChange={(event) =>
                              change({
                                [field]: Array.from(
                                  event.target.selectedOptions,
                                  (option) => option.value,
                                ),
                              })
                            }
                          >
                            {(field === 'facilitatorNotes' ? family.notes : family.actions).map(
                              (key) => (
                                <option key={key} value={key}>
                                  {key === 'simulation-only' ? 'Exercise boundaries' : label(key)}
                                </option>
                              ),
                            )}
                          </select>
                        </label>
                      ),
                    )}
                  </DraftFields>
                  <div>
                    <h3>What each role will see</h3>
                    <EvidenceImages images={inject.images} />
                    <RoleMessages roles={view.preview.roles} bodies={inject.roleBodies!} />
                    <h3>Actions to look for</h3>
                    <ul>
                      {inject.expectedActions!.map((item) => (
                        <li key={item}>{exerciseText(item)}</li>
                      ))}
                    </ul>
                    <h3>What to assess in the response</h3>
                    <ul>
                      {inject.evaluationCriteria!.map((item) => (
                        <li key={item}>{exerciseText(item)}</li>
                      ))}
                    </ul>
                    <h3>Facilitator notes</h3>
                    <p className="preserve-lines">{exerciseText(inject.facilitatorNotes)}</p>
                  </div>
                </div>
                {editable && (
                  <div className="package-review-actions">
                    <button
                      className="secondary"
                      disabled={disabled || preparationDirty || !dirty}
                      onClick={() => review('pending')}
                    >
                      <Save size={17} />
                      Save edit
                    </button>
                    <button
                      className="primary"
                      disabled={disabled || unsaved}
                      onClick={() => review('accepted')}
                    >
                      <Check size={17} />
                      Accept update
                    </button>
                    <button
                      className="secondary"
                      disabled={disabled || preparationDirty}
                      onClick={() => review('rejected')}
                    >
                      <X size={17} />
                      Reject update
                    </button>
                    {dirty && (
                      <button
                        className="icon-button"
                        aria-label="Discard update edits"
                        title="Discard update edits"
                        disabled={disabled}
                        onClick={() => setEditedPosition(null)}
                      >
                        <RotateCcw size={17} />
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}
            {edit && inject && view.draft.plan?.positions[positionIndex]?.decision && (
              <FollowUpReview
                view={view}
                parent={positionIndex + 1}
                claims={claims}
                claimLabel={claimLabel}
                editable={editable}
                disabled={disabled || dirty || preparationDirty}
                send={(command) => void send(command)}
                onDirty={setFollowUpDirty}
              />
            )}
          </div>
          <section className="run-section">
            <h2>Package approval</h2>
            {!!checks.length && (
              <div className="run-notice" role="status" aria-label="Reconnection review">
                <strong>Who can answer the reconnection question?</strong>
                <ul>
                  {checks.map(({ position, roleId, claimId, missing }) => (
                    <li key={position + ':' + claimId}>
                      Update {position}:{' '}
                      {missing === 'evidence'
                        ? 'The team is asked about reconnecting. Check that the person responsible has the plan instruction by this point.'
                        : roleName(roleId) +
                          ' has a duty under the plan. Check whether they should also be asked about reconnecting.'}{' '}
                      {claimDescription(claimId)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {view.draft.status === 'frozen' ? (
              <details>
                <summary>Approved exercise reference</summary>
                <code>{view.draft.runId}</code>
              </details>
            ) : (
              <>
                {view.coverage.length > 0 && (
                  <div className="run-notice" role="status" aria-label="Objective coverage">
                    <strong>Some exercise objectives still need a response check.</strong>
                    <ul>
                      {view.coverage.map((problem) => (
                        <li key={problem}>{coverageText(problem)}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <button
                  className="primary"
                  disabled={
                    disabled ||
                    unsaved ||
                    view.coverage.length > 0 ||
                    reviewList.some((decision) => decision !== 'accepted')
                  }
                  onClick={() => {
                    if (
                      window.confirm(
                        'Approve and lock this version? It cannot be edited after approval. The team still needs its briefing, and each update must be released separately.',
                      )
                    )
                      void send({
                        url: `/api/packages/${view.draft.id}/freeze`,
                        body: {
                          commandId: crypto.randomUUID(),
                          expectedRevision: view.draft.revision,
                          expectedHash: view.hash,
                        },
                      });
                  }}
                >
                  <LockKeyhole size={17} />
                  Approve and lock package
                </button>
              </>
            )}
          </section>
        </>
      )}
    </>
  );
}
