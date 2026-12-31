import { randomUUID } from 'node:crypto';
import type { Actor, Profile } from '../contracts/profile.js';
import {
  distinctRoleAssignments,
  draftFailures,
  GeneratedPlanOutputSchema,
  generationProviderSchema,
  generationSchemaVersion,
  GenerationResultSchema,
  isPlanSource,
  merlionProfileId,
  ransomwareFamilyId,
  type PackageTarget,
  type PackageDraft,
  type PackageDraftView,
  type GenerationContext,
  type GeneratePackage,
  type SelectPackageTarget,
  type OpenExample,
  type OpenTemplate,
  type ReviewPosition,
  type ReviewFollowUp,
  type ReviewPreparation,
  type FreezePackage,
} from '../contracts/generation.js';
import { Store } from './storage.js';
import { AppError } from './errors.js';
import { contentHash, fingerprint } from './integrity.js';
import { readStored } from './validation.js';
import {
  compileGeneratedPackage,
  generationPrompt,
  generationWordingFor,
  packageCoverageProblems,
  releasedPromptStart,
  sameBinding,
  validateGeneratedPlan,
} from './generation-content.js';
import { assessFamilies, assessFamily, mapPathway } from './threat-library.js';
import { imageSourceHash } from './artefact-image-content.js';
import { aiInstructions } from './ai-settings.js';
import { aiPreview, type AiApproval } from './ai-review.js';
import { merlionProfile } from './merlion-profile.js';
import { merlionSample } from './merlion-sample.js';
import { sharedFilesTemplate } from './generation-template.js';
import { boundedGenerationInput } from './generation-input.js';

const oversizedProfile =
  'This profile is too large for AI drafting. Use a smaller profile or prepare without AI if available.';

function conflict(message: string): never {
  throw new AppError(409, 'PACKAGE_CONFLICT', message);
}
export const packagePlayers = [
  { actorId: 'player-business', roleId: 'business-leadership' },
  { actorId: 'player-engineering', roleId: 'engineering-projects' },
  { actorId: 'player-it', roleId: 'internal-it' },
] as const;

export class GenerationService {
  constructor(
    private readonly store: Store,
    private readonly target: PackageTarget | null,
    private readonly enabled = false,
    private readonly imagesEnabled = enabled,
  ) {}

  private facilitator(actor: Actor): void {
    if (actor.role !== 'facilitator')
      throw new AppError(403, 'FORBIDDEN', 'Package drafts are facilitator-only.');
  }

  private exampleTarget(): PackageTarget | null {
    const { profileId, revisionId, revisionNumber } = merlionProfile;
    const confirmation = this.store.confirmation(profileId, revisionId);
    if (!confirmation) return null;
    return {
      profileId,
      profileRevisionId: revisionId,
      profileHash: contentHash(JSON.stringify(merlionProfile)),
      reviewRevision: revisionNumber,
      reviewHash: contentHash(JSON.stringify(confirmation)),
    };
  }

  // An installation file always wins. Only a technical reviewer with access to the local
  // example can change the selection on an installation without a file.
  private selected(
    actor: Actor,
  ): Pick<GenerationContext, 'target' | 'example' | 'selectionRevision'> {
    this.facilitator(actor);
    if (this.target) return { target: this.target };
    if (!this.store.mayReview(actor.id, merlionProfileId)) return { target: null };
    const choice = this.store.generation.selection(actor.id);
    const selectionRevision = choice?.revision ?? 0;
    return choice?.input.target
      ? { target: choice.input.target, selectionRevision }
      : { target: this.exampleTarget(), example: merlionProfileId, selectionRevision };
  }

  selectedProfileId(actor: Actor): string {
    return this.selected(actor).target?.profileId ?? merlionProfileId;
  }

  select(actor: Actor, input: SelectPackageTarget): GenerationContext {
    return this.store.transaction(() => {
      const { selectionRevision } = this.selected(actor);
      if (selectionRevision === undefined)
        throw new AppError(
          403,
          'FORBIDDEN',
          'This account cannot change the exercise profile on this installation.',
        );
      const previous = this.store.generation.selection(actor.id, input.commandId);
      if (previous) {
        if (
          previous.revision !== selectionRevision ||
          fingerprint(previous.input) !== fingerprint(input)
        )
          conflict(
            'That request belongs to a different selection. Check the current exercise profile.',
          );
        return this.currentContext(actor, false);
      }
      if (input.expectedSelectionRevision !== selectionRevision)
        conflict(
          'The exercise profile has changed. Check the current selection before choosing again.',
        );
      if (input.target && this.store.intakes.owner(input.target.profileId) !== actor.id)
        throw new AppError(
          403,
          'FORBIDDEN',
          'Choose a profile you confirmed or use the local example.',
        );
      this.expirePending();
      if (
        this.store.generation
          .list(actor.id)
          .some((draft) => draft.status === 'queued' || draft.status === 'running') ||
        this.store.artefactImages
          .list()
          .some(
            (job) =>
              job.ownerId === actor.id && (job.status === 'queued' || job.status === 'running'),
          )
      )
        conflict(
          'Wait for the AI helper to finish the exercise or image before changing the profile.',
        );
      this.store.generation.select(actor.id, input);
      // Check the exact profile and review through the normal preparation path. A mismatch
      // rolls back the selection and its receipt in the same transaction.
      return this.currentContext(actor, false);
    });
  }

  requireTarget(actor: Actor, binding: GeneratePackage | PackageTarget): Profile {
    return this.checkedTarget(actor, binding).profile;
  }

  private checkedTarget(actor: Actor, binding: GeneratePackage | PackageTarget) {
    const { target } = this.selected(actor);
    if (!target || !sameBinding(binding, target))
      conflict('Use the confirmed organisation profile selected for this exercise.');
    if (!this.store.mayReview(actor.id, target.profileId))
      throw new AppError(403, 'FORBIDDEN', 'This account cannot use that confirmed profile.');
    const snapshot = this.store.profile(target.profileId, target.profileRevisionId);
    const confirmation = this.store.confirmation(target.profileId, target.profileRevisionId);
    if (
      !snapshot ||
      !confirmation ||
      !this.store.isCurrent(target.profileId, target.profileRevisionId) ||
      snapshot.contentHash !== target.profileHash ||
      confirmation.contentHash !== target.profileHash
    )
      conflict(
        'Before creating or approving an exercise, confirm that the selected profile is still the current version.',
      );
    // Existing files may pin the confirmation itself. In-app selections always pin
    // the exact source review immediately before it, including on later helper reads.
    const intake = this.store.intakes.get(target.profileId);
    if (
      !this.target &&
      target.profileId !== merlionProfileId &&
      (!intake ||
        this.store.intakes.owner(target.profileId) !== actor.id ||
        confirmation.confirmedBy.id !== actor.id ||
        target.reviewRevision !== intake.draft.revision - 1)
    )
      conflict('Check the source review and select the confirmed profile again.');
    if (
      !this.target &&
      'reviewHash' in binding &&
      (binding.reviewRevision !== target.reviewRevision || binding.reviewHash !== target.reviewHash)
    )
      conflict('The source review has changed. Choose the reviewed version for this exercise.');
    if (intake) {
      const { confirmedProfile, revision } = intake.draft;
      const review = this.store.intakes.get(target.profileId, revision - 1);
      const matches = (ref: PackageTarget) =>
        (ref.reviewRevision === revision - 1 && ref.reviewHash === review?.contentHash) ||
        (ref.reviewRevision === revision && ref.reviewHash === intake.contentHash);
      if (
        confirmedProfile?.profileId !== target.profileId ||
        confirmedProfile.revisionId !== target.profileRevisionId ||
        !matches(target) ||
        ('reviewHash' in binding && !matches(binding))
      )
        conflict('The source review does not match this profile. Check the selected version.');
    }
    return { profile: snapshot.profile, target };
  }

  context(actor: Actor): GenerationContext {
    this.facilitator(actor);
    return this.store.transaction(() => {
      this.expirePending();
      return this.currentContext(actor, true);
    });
  }

  private expirePending() {
    this.expire();
    this.store.artefactImages.expire(false, !this.target);
  }

  private currentContext(actor: Actor, allowReselection: boolean): GenerationContext {
    const selected = { ...this.selected(actor), aiEnabled: this.enabled };
    const { target, example } = selected;
    if (!target)
      return {
        ...selected,
        profile: null,
        families: [],
        ready: false,
        reason: example
          ? 'Review and confirm the Merlion Education profile before opening the ClassHub example.'
          : 'No exercise profile is available to this account.',
        drafts: [],
      };
    let profile: Profile;
    try {
      profile = this.requireTarget(actor, target);
    } catch (error) {
      if (
        !allowReselection ||
        this.target ||
        example ||
        !(error instanceof AppError) ||
        error.status !== 409
      )
        throw error;
      // Do not open the example on behalf of someone whose selection went stale.
      return {
        ...selected,
        target: null,
        profile: null,
        families: [],
        ready: false,
        drafts: [],
        reason:
          'The selected profile has changed. Choose a confirmed version before preparing an exercise.',
      };
    }
    const oversized =
      !example && this.enabled && !!profile.environment && !boundedGenerationInput(profile, target);
    return {
      ...selected,
      profile,
      families: example ? [assessFamily(profile, ransomwareFamilyId)] : assessFamilies(profile),
      ready: !example && this.enabled && !oversized,
      imageReady: this.imagesAllowed(target),
      reason: example
        ? 'ClassHub is unavailable during student pick-up. This example is prepared locally without AI.'
        : oversized
          ? oversizedProfile
          : this.enabled
            ? ''
            : 'AI drafting is off. You can still review saved exercise materials.',
      drafts: this.store.generation
        .list(actor.id)
        .filter((draft) => sameBinding(draft.target, target))
        .map((draft) => this.get(actor, draft.id)),
    };
  }

  imagesAllowed(target: PackageTarget): boolean {
    return this.imagesEnabled && this.enabled && target.profileId !== merlionProfileId;
  }

  get(actor: Actor, id: string): PackageDraftView {
    this.facilitator(actor);
    const saved = this.store.generation.get(id);
    if (!saved || saved.draft.ownerId !== actor.id)
      throw new AppError(403, 'FORBIDDEN', 'This account cannot read that package draft.');
    const { draft } = saved;
    const profile = this.requireTarget(actor, draft.target);
    const locked =
      draft.status === 'frozen'
        ? this.store.exercises.package(id, `package-${draft.revision}`)
        : null;
    if (locked && locked.hash !== draft.frozenPackageHash)
      conflict('The locked package no longer matches the approved content.');
    const preview =
      locked?.definition ?? (draft.plan ? compileGeneratedPackage(draft, profile) : null);
    const promptStarts =
      preview?.injects.flatMap((inject) =>
        (inject.roleBodies ?? []).flatMap(({ roleId, body }) => {
          const start = releasedPromptStart(draft, inject, roleId, body);
          return start === undefined ? [] : [{ injectId: inject.id, roleId, start }];
        }),
      ) ?? [];
    const coverage =
      draft.status !== 'frozen' && draft.plan ? packageCoverageProblems(draft.plan) : [];
    const pathway = draft.plan ? mapPathway(profile, draft.plan) : null;
    return {
      ...saved,
      preview,
      promptStarts,
      coverage,
      pathway,
      imageRequests: this.store.artefactImages.list(id).map((job) => {
        const position = draft.plan?.positions[job.position - 1];
        return {
          ...job,
          current:
            !!position?.artefacts?.[job.artefactIndex] &&
            imageSourceHash(position, job.artefactIndex) === job.sourceHash,
        };
      }),
    };
  }

  private replay(actor: Actor, commandId: string, hash: string): PackageDraftView | null {
    const receipt = this.store.generation.receipt(actor.id, commandId);
    if (!receipt) return null;
    if (receipt.hash !== hash)
      conflict('This package command key was already used for different content.');
    return this.get(actor, receipt.id);
  }

  // Switching away from a profile and back requires a fresh review, including for images.
  approvalCommand(actor: Actor, input: unknown) {
    return this.target
      ? input
      : { input, selectionRevision: this.selected(actor).selectionRevision };
  }

  preview(actor: Actor, input: GeneratePackage) {
    const { profile, target } = this.checkedTarget(actor, input);
    if (!this.enabled || target.profileId === merlionProfileId) conflict('AI drafting is off.');
    const familyId = input.familyId ?? 'suspected-ransomware-file-unavailability';
    const family = assessFamily(profile, familyId);
    if (!family.reviewed || !family.applicable) conflict('Select an available scenario first.');
    const data = boundedGenerationInput(profile, target);
    if (!data) conflict(oversizedProfile);
    const branchWordingVersion = generationWordingFor(family.targets);
    return aiPreview(actor, this.approvalCommand(actor, input), () => ({
      operation: 'exercise',
      instruction: aiInstructions.exercise,
      prompt: generationPrompt(profile, target, familyId, branchWordingVersion),
      data: data.packet,
      schema: generationProviderSchema(familyId, profile, {
        schemaVersion: generationSchemaVersion,
        branchWordingVersion,
      }),
    }));
  }

  openExample(actor: Actor, input: OpenExample): PackageDraftView {
    return this.openLocal(actor, input);
  }

  openTemplate(actor: Actor, input: OpenTemplate): PackageDraftView {
    return this.openLocal(actor, input);
  }

  private openLocal(actor: Actor, input: OpenExample | OpenTemplate): PackageDraftView {
    return this.store.transaction(() => {
      const { profile, target } = this.checkedTarget(actor, input);
      const template = 'itId' in input;
      if (
        !template &&
        (this.target ||
          target.profileId !== merlionProfileId ||
          (input.familyId && input.familyId !== ransomwareFamilyId))
      )
        conflict('Choose the ClassHub example before opening it.');
      if (template && target.profileId === merlionProfileId)
        conflict('Choose your confirmed profile before preparing a new exercise.');
      const hash = fingerprint({ action: template ? 'open-template' : 'open-example', input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      const drafts = this.store.generation.list(actor.id);
      const existing =
        !template && !input.fresh && drafts.findLast((d) => sameBinding(d.target, target));
      if (existing) {
        this.store.generation.record(actor.id, input.commandId, hash, existing.id);
        return this.get(actor, existing.id);
      }
      if (drafts.length >= 10) conflict('You have reached the limit of ten exercise drafts.');
      const { plan, branchWordingVersion } = template
        ? sharedFilesTemplate(profile, target, input)
        : merlionSample(profile, target);
      const at = new Date().toISOString();
      const draft: PackageDraft = {
        id: `package-${randomUUID()}`,
        origin: template ? 'template' : 'example',
        wordingVersion: 'plain-1',
        schemaVersion: generationSchemaVersion,
        branchWordingVersion,
        familyId: ransomwareFamilyId,
        ownerId: actor.id,
        revision: 1,
        target,
        status: 'review',
        plan,
        ...(template && profile.sources.some(isPlanSource)
          ? {}
          : {
              preparation: { sharedEvidence: [], exercisedPlanSourceId: template ? null : 'irp' },
            }),
        reviews: plan.positions.map(() => 'pending'),
        followUpReviews: plan.followUps!.map(() => 'pending'),
        error: null,
        createdAt: at,
        updatedAt: at,
        runId: null,
        frozenPackageHash: null,
        inputTokens: null,
        outputTokens: null,
      };
      this.store.generation.save(draft, template ? 'template-opened' : 'example-opened');
      this.store.generation.record(actor.id, input.commandId, hash, draft.id);
      return this.get(actor, draft.id);
    });
  }

  generate(actor: Actor, input: GeneratePackage, approve?: AiApproval): PackageDraftView {
    return this.store.transaction(() => {
      const { profile, target } = this.checkedTarget(actor, input);
      const hash = fingerprint({ action: 'generate', input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      if (!this.enabled || target.profileId === merlionProfileId) conflict('AI drafting is off.');
      const familyId = input.familyId ?? 'suspected-ransomware-file-unavailability';
      const family = assessFamily(profile, familyId);
      // ADR-054: a family is offered for generation only after its wording has been reviewed.
      if (!family.reviewed)
        conflict('This scenario is waiting for its wording to be reviewed before it can be used.');
      if (!family.applicable)
        conflict(
          ('No available scenario fits the confirmed profile. ' + family.unmet[0]).slice(0, 300),
        );
      if (!boundedGenerationInput(profile, target)) conflict(oversizedProfile);
      this.expire();
      const all = this.store.generation.list();
      if (all.some((draft) => ['queued', 'running'].includes(draft.status)))
        conflict('A generation request is already pending.');
      if (all.filter((draft) => draft.ownerId === actor.id).length >= 10)
        conflict('You have reached the limit of ten exercise drafts.');
      const at = new Date().toISOString();
      const draft: PackageDraft = {
        id: `package-${randomUUID()}`,
        origin: 'ai',
        wordingVersion: 'plain-1',
        schemaVersion: generationSchemaVersion,
        branchWordingVersion: generationWordingFor(family.targets),
        familyId,
        ownerId: actor.id,
        revision: 1,
        target,
        status: 'queued',
        plan: null,
        reviews: [],
        error: null,
        createdAt: at,
        updatedAt: at,
        runId: null,
        frozenPackageHash: null,
        inputTokens: null,
        outputTokens: null,
      };
      approve?.(this.preview(actor, input));
      this.store.generation.save(draft, 'generation-requested');
      this.store.generation.record(actor.id, input.commandId, hash, draft.id);
      return this.get(actor, draft.id);
    });
  }

  claim() {
    if (!this.enabled) return null;
    return this.store.transaction(() => {
      this.expire();
      if (
        this.store.generation.list().some((draft) => draft.status === 'running') ||
        this.store.extractions.active()
      )
        return null;
      const draft = this.store.generation.list().find((item) => item.status === 'queued');
      if (!draft) return null;
      try {
        if (draft.target.profileId === merlionProfileId)
          conflict('The local example does not use AI.');
        const profile = this.requireTarget(this.store.actor(draft.ownerId)!, draft.target);
        const branchWordingVersion = draft.branchWordingVersion ?? 'decision-evidence-2';
        this.store.generation.save(
          {
            ...draft,
            revision: draft.revision + 1,
            status: 'running',
            branchWordingVersion,
            updatedAt: new Date().toISOString(),
          },
          'generation-started',
        );
        return {
          id: draft.id,
          target: draft.target,
          profile,
          branchWordingVersion,
          ...(draft.schemaVersion ? { schemaVersion: draft.schemaVersion } : {}),
          familyId: draft.familyId ?? 'suspected-ransomware-file-unavailability',
        };
      } catch (error) {
        this.fail(draft, error instanceof AppError ? 'profile' : 'start');
        return null;
      }
    });
  }

  complete(value: unknown): { saved: boolean } {
    const input = readStored(GenerationResultSchema, value);
    return this.store.transaction(() => {
      this.expire();
      const draft = this.store.generation.get(input.id)?.draft;
      if (!draft || draft.status !== 'running') return { saved: false };
      if (input.failed) {
        this.fail(draft, 'helper');
        return { saved: false };
      }
      let stage: keyof typeof draftFailures = 'profile';
      try {
        const profile = this.requireTarget(this.store.actor(draft.ownerId)!, draft.target);
        // A new proposal must carry its storyline; stored older plans may omit it (ADR-038).
        stage = 'format';
        const proposal = readStored(GeneratedPlanOutputSchema, input.output);
        stage = 'checks';
        const plan = validateGeneratedPlan(
          proposal,
          profile,
          draft.target,
          !!draft.branchWordingVersion,
          draft.branchWordingVersion,
        );
        if (plan.scenario.family !== (draft.familyId ?? 'suspected-ransomware-file-unavailability'))
          throw new Error('The proposal is for another scenario than the one requested.');
        const next: PackageDraft = {
          ...draft,
          revision: draft.revision + 1,
          status: 'review',
          plan,
          ...(profile.sources.some(isPlanSource)
            ? {}
            : { preparation: { sharedEvidence: [], exercisedPlanSourceId: null } }),
          reviews: Array(5).fill('pending'),
          ...(plan.followUps
            ? { followUpReviews: plan.followUps.map(() => 'pending' as const) }
            : {}),
          updatedAt: new Date().toISOString(),
          inputTokens: input.inputTokens < 0 ? null : input.inputTokens,
          outputTokens: input.outputTokens < 0 ? null : input.outputTokens,
        };
        compileGeneratedPackage(next, profile);
        stage = 'save';
        this.store.generation.save(next, 'proposal-saved');
        return { saved: true };
      } catch {
        this.fail(draft, stage);
        return { saved: false };
      }
    });
  }

  private fail(draft: PackageDraft, stage: keyof typeof draftFailures): void {
    this.store.generation.save(
      {
        ...draft,
        revision: draft.revision + 1,
        status: 'failed',
        error: draftFailures[stage],
        updatedAt: new Date().toISOString(),
      },
      'generation-failed',
    );
  }

  private expire(): void {
    for (const draft of this.store.generation
      .list()
      .filter(
        (item) =>
          (item.status === 'running' || (!this.target && item.status === 'queued')) &&
          Date.now() - Date.parse(item.updatedAt) > 300_000,
      ))
      this.fail(draft, 'timeout');
  }

  private editable(actor: Actor, id: string, input: FreezePackage): PackageDraftView {
    const saved = this.get(actor, id);
    if (saved.draft.status !== 'review')
      conflict('Only a generated draft under review may be changed or approved.');
    if (saved.draft.revision !== input.expectedRevision || saved.hash !== input.expectedHash)
      conflict('The package changed. Review its current revision before approval.');
    return saved;
  }

  review(actor: Actor, id: string, input: ReviewPosition): PackageDraftView {
    return this.store.transaction(() => {
      this.facilitator(actor);
      const hash = fingerprint({ action: 'review', id, input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      const { draft } = this.editable(actor, id, input);
      const next = structuredClone(draft);
      if (next.images)
        next.images = next.images.filter(
          (image) =>
            image.position !== input.position.position ||
            (!!input.position.artefacts?.[image.artefactIndex] &&
              image.sourceHash === imageSourceHash(input.position, image.artefactIndex)),
        );
      const before = next.plan!.positions[input.position.position - 1];
      next.plan!.positions[input.position.position - 1] = input.position;
      next.reviews[input.position.position - 1] = input.decision;
      // A changed decision update puts its follow-ups back to pending: they were reviewed as
      // consequences of the earlier wording (ADR-055).
      if (next.followUpReviews && fingerprint(before) !== fingerprint(input.position))
        next.plan!.followUps!.forEach((followUp, index) => {
          if (followUp.parent === input.position.position) next.followUpReviews![index] = 'pending';
        });
      next.revision++;
      next.updatedAt = new Date().toISOString();
      try {
        compileGeneratedPackage(next, this.requireTarget(actor, next.target));
      } catch {
        throw new AppError(
          400,
          'INVALID_PACKAGE',
          'The update edit violates the profile, sequence or content rules.',
        );
      }
      this.store.generation.save(next, `inject-${input.position.position}-${input.decision}`);
      this.store.generation.record(actor.id, input.commandId, hash, id);
      return this.get(actor, id);
    });
  }

  // Edit or decide one follow-up (ADR-055). Its parent, option and event identify it and stay
  // fixed; everything else is checked by the same compiler as a main update.
  reviewFollowUp(actor: Actor, id: string, input: ReviewFollowUp): PackageDraftView {
    return this.store.transaction(() => {
      this.facilitator(actor);
      const hash = fingerprint({ action: 'follow-up', id, input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      const { draft } = this.editable(actor, id, input);
      const index =
        draft.plan!.followUps?.findIndex(
          (item) =>
            item.parent === input.followUp.parent &&
            item.option === input.followUp.option &&
            item.event === input.followUp.event,
        ) ?? -1;
      if (index < 0 || !draft.followUpReviews)
        conflict('This follow-up is not part of the package under review.');
      const next = structuredClone(draft);
      next.plan!.followUps![index] = input.followUp;
      next.followUpReviews![index] = input.decision;
      next.revision++;
      next.updatedAt = new Date().toISOString();
      try {
        compileGeneratedPackage(next, this.requireTarget(actor, next.target));
      } catch {
        throw new AppError(
          400,
          'INVALID_PACKAGE',
          'The follow-up edit violates the profile, timing or content rules.',
        );
      }
      const label = `follow-up-${input.followUp.parent}${input.followUp.option}-${input.decision}`;
      this.store.generation.save(next, label);
      this.store.generation.record(actor.id, input.commandId, hash, id);
      return this.get(actor, id);
    });
  }

  reviewPreparation(actor: Actor, id: string, input: ReviewPreparation): PackageDraftView {
    return this.store.transaction(() => {
      this.facilitator(actor);
      const hash = fingerprint({ action: 'preparation', id, input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      const { draft } = this.editable(actor, id, input);
      if (
        new Set(input.roles.map((role) => role.roleId)).size !== 3 ||
        draft.plan!.roles.some((role) => !input.roles.some((item) => item.roleId === role.roleId))
      )
        conflict('Preparation must cover each participant role exactly once.');
      const next = structuredClone(draft);
      next.preparation = structuredClone(input.preparation);
      // The reviewer may correct which confirmed people represent each function. The plan
      // validator still rejects unknown, non-person or duplicated assignments.
      for (const role of next.plan!.roles) {
        const edit = input.roles.find((item) => item.roleId === role.roleId)!;
        role.personIds = [...edit.personIds];
        role.briefingEvidence = structuredClone(edit.briefingEvidence);
      }
      // The reviewer may correct the model-written attacker and background (ADR-038).
      if (input.storyline) next.plan!.storyline = structuredClone(input.storyline);
      // Preparation can change the context in which an image was reviewed.
      if (next.images) next.images = [];
      next.reviews = next.reviews.map(() => 'pending');
      if (next.followUpReviews) next.followUpReviews = next.followUpReviews.map(() => 'pending');
      next.revision++;
      next.updatedAt = new Date().toISOString();
      const profile = this.requireTarget(actor, next.target);
      if (!distinctRoleAssignments(profile, next.plan!.roles))
        throw new AppError(
          400,
          'INVALID_PACKAGE',
          'Choose different roles from this profile for each team.',
        );
      try {
        compileGeneratedPackage(next, profile);
      } catch {
        throw new AppError(
          400,
          'INVALID_PACKAGE',
          'Preparation violates the confirmed people, claims, plan source, storyline or content bounds.',
        );
      }
      this.store.generation.save(next, 'preparation-reviewed');
      this.store.generation.record(actor.id, input.commandId, hash, id);
      return this.get(actor, id);
    });
  }

  freeze(actor: Actor, id: string, input: FreezePackage): PackageDraftView {
    return this.store.transaction(() => {
      this.facilitator(actor);
      const hash = fingerprint({ action: 'freeze', id, input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      const { draft, coverage } = this.editable(actor, id, input);
      if (draft.reviews.length !== 5 || draft.reviews.some((decision) => decision !== 'accepted'))
        conflict('Review and accept all five updates in this version before you lock the package.');
      if (
        draft.plan!.followUps &&
        (draft.followUpReviews?.length !== draft.plan!.followUps.length ||
          draft.followUpReviews.some((decision) => decision !== 'accepted'))
      )
        conflict(
          'Review and accept all six follow-ups in this version before you lock the package.',
        );
      if (coverage.length)
        conflict(('Resolve objective coverage before freezing. ' + coverage[0]).slice(0, 300));
      const next: PackageDraft = {
        ...draft,
        revision: draft.revision + 1,
        status: 'frozen',
        updatedAt: new Date().toISOString(),
        runId: `run-${randomUUID()}`,
      };
      const profile = this.requireTarget(actor, next.target);
      if (!distinctRoleAssignments(profile, next.plan!.roles))
        conflict('Choose different roles for each team before you lock the package.');
      const definition = compileGeneratedPackage(next, profile);
      for (const attachment of next.images ?? []) {
        const job = this.store.artefactImages.get(attachment.image.id);
        if (
          !job ||
          job.packageId !== id ||
          job.ownerId !== actor.id ||
          job.status !== 'ready' ||
          job.sourceHash !== attachment.sourceHash ||
          fingerprint(job.image) !== fingerprint(attachment.image)
        )
          conflict(
            'An image attached to this update is no longer available. Review the attachment before you approve the update.',
          );
        this.store.artefactImages.bytes(job.id);
      }
      next.frozenPackageHash = contentHash(JSON.stringify(definition));
      const members = [
        {
          actorId: actor.id,
          displayName: actor.displayName,
          kind: 'facilitator' as const,
          roleId: null,
        },
        ...packagePlayers.map(({ actorId, roleId }) => {
          const player = this.store.actor(actorId);
          if (!player || player.role !== 'participant')
            conflict(
              'A participant account is missing. Check the three role assignments before locking the package.',
            );
          return { actorId, roleId, displayName: player.displayName, kind: 'participant' as const };
        }),
      ];
      this.store.generation.save(next, 'package-approved-and-frozen');
      if (this.store.exercises.seedPackage(definition))
        conflict('An immutable package identity already contains different content.');
      this.store.exercises.seedRun(next.runId!, definition, members);
      this.store.generation.record(actor.id, input.commandId, hash, id);
      return this.get(actor, id);
    });
  }
}
