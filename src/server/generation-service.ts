import { randomUUID } from 'node:crypto';
import type { Actor, Profile } from '../contracts/profile.js';
import {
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
  generationPacket,
  generationPrompt,
  generationWordingFor,
  packageCoverageProblems,
  sameBinding,
  validateGeneratedPlan,
} from './generation-content.js';
import { assessFamilies, assessFamily, mapPathway } from './threat-library.js';
import { imageSourceHash } from './artefact-image-content.js';
import { aiInstructions } from './ai-settings.js';
import { aiPreview, type AiApproval } from './ai-review.js';
import { merlionProfile } from './merlion-profile.js';
import { merlionSample } from './merlion-sample.js';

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
  ) {}

  private facilitator(actor: Actor): void {
    if (actor.role !== 'facilitator')
      throw new AppError(403, 'FORBIDDEN', 'Package drafts are facilitator-only.');
  }

  // No operator selection means a local example, never permission to send a profile to AI.
  private selectedTarget(): PackageTarget | null {
    if (this.target) return this.target;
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

  requireTarget(actor: Actor, binding: GeneratePackage | PackageTarget): Profile {
    this.facilitator(actor);
    const target = this.selectedTarget();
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
    // Built-in profiles have no intake. Existing installations may pin the confirmation
    // itself, while the operator export pins the review immediately preceding it.
    const intake = this.store.intakes.get(target.profileId);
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
        conflict(
          'The source review does not match this profile. Ask the operator to check the file.',
        );
    }
    return snapshot.profile;
  }

  context(actor: Actor): GenerationContext {
    this.facilitator(actor);
    const example = !this.target && this.store.mayReview(actor.id, merlionProfileId);
    const target = example ? this.selectedTarget() : this.target;
    if (!target)
      return {
        ...(example ? { example: merlionProfileId } : {}),
        target: null,
        profile: null,
        families: [],
        ready: false,
        reason: example
          ? 'Review and confirm the Merlion Education profile before opening the ClassHub example.'
          : 'No organisation profile has been selected. Ask the operator to select a confirmed profile.',
        drafts: [],
      };
    const profile = this.requireTarget(actor, target);
    // Like the AAR and interpretation lists, a read shows a stalled worker as failed.
    this.store.transaction(() => {
      this.expire();
      this.store.artefactImages.expire();
    });
    return {
      ...(example ? { example: merlionProfileId } : {}),
      target,
      profile,
      families: example ? [assessFamily(profile, ransomwareFamilyId)] : assessFamilies(profile),
      ready: !example && this.enabled,
      reason: example
        ? 'ClassHub is unavailable during student pick-up. This example is prepared locally without AI.'
        : this.enabled
          ? ''
          : 'AI drafting is off. You can still review saved exercise materials.',
      drafts: this.store.generation
        .list(actor.id)
        .filter((draft) => sameBinding(draft.target, target))
        .map((draft) => this.get(actor, draft.id)),
    };
  }

  get(actor: Actor, id: string): PackageDraftView {
    this.facilitator(actor);
    const saved = this.store.generation.get(id);
    if (!saved || saved.draft.ownerId !== actor.id)
      throw new AppError(403, 'FORBIDDEN', 'This account cannot read that package draft.');
    const { draft } = saved;
    const profile = this.requireTarget(actor, draft.target);
    const preview =
      draft.status === 'frozen'
        ? this.store.exercises.package(id, `package-${draft.revision}`).definition
        : draft.plan
          ? compileGeneratedPackage(draft, profile)
          : null;
    const coverage =
      draft.status !== 'frozen' && draft.plan ? packageCoverageProblems(draft.plan) : [];
    const pathway = draft.plan ? mapPathway(profile, draft.plan) : null;
    return {
      ...saved,
      preview,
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

  preview(actor: Actor, input: GeneratePackage) {
    const profile = this.requireTarget(actor, input);
    if (!this.enabled || !this.target) conflict('AI drafting is off.');
    const familyId = input.familyId ?? 'suspected-ransomware-file-unavailability';
    const family = assessFamily(profile, familyId);
    if (!family.reviewed || !family.applicable) conflict('Select an available scenario first.');
    const branchWordingVersion = generationWordingFor(family.targets);
    return aiPreview(actor, input, () => ({
      operation: 'exercise',
      instruction: aiInstructions.exercise,
      prompt: generationPrompt(profile, this.target!, familyId, branchWordingVersion),
      data: generationPacket(profile, this.target!),
      schema: generationProviderSchema(familyId, profile, {
        schemaVersion: generationSchemaVersion,
        branchWordingVersion,
      }),
    }));
  }

  openExample(actor: Actor, input: GeneratePackage): PackageDraftView {
    return this.store.transaction(() => {
      this.facilitator(actor);
      if (this.target || (input.familyId && input.familyId !== ransomwareFamilyId))
        conflict(
          'The ClassHub example is only available in an unconfigured demonstration workspace.',
        );
      const profile = this.requireTarget(actor, input);
      const hash = fingerprint({ action: 'open-example', input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      const target = this.selectedTarget()!;
      const drafts = this.store.generation.list(actor.id);
      const existing = drafts.find((d) => sameBinding(d.target, target));
      if (existing) {
        this.store.generation.record(actor.id, input.commandId, hash, existing.id);
        return this.get(actor, existing.id);
      }
      if (drafts.length >= 10) conflict('You have reached the limit of ten exercise drafts.');
      const { plan, branchWordingVersion } = merlionSample(profile, target);
      const at = new Date().toISOString();
      const draft: PackageDraft = {
        id: `package-${randomUUID()}`,
        wordingVersion: 'plain-1',
        schemaVersion: generationSchemaVersion,
        branchWordingVersion,
        familyId: ransomwareFamilyId,
        ownerId: actor.id,
        revision: 1,
        target,
        status: 'review',
        plan,
        preparation: { sharedEvidence: [], exercisedPlanSourceId: 'irp' },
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
      this.store.generation.save(draft, 'example-opened');
      this.store.generation.record(actor.id, input.commandId, hash, draft.id);
      return this.get(actor, draft.id);
    });
  }

  generate(actor: Actor, input: GeneratePackage, approve?: AiApproval): PackageDraftView {
    return this.store.transaction(() => {
      const profile = this.requireTarget(actor, input);
      const hash = fingerprint({ action: 'generate', input });
      const replay = this.replay(actor, input.commandId, hash);
      if (replay) return replay;
      if (!this.enabled || !this.target) conflict('AI drafting is off.');
      const familyId = input.familyId ?? 'suspected-ransomware-file-unavailability';
      const family = assessFamily(profile, familyId);
      // ADR-054: a family is offered for generation only after its wording has been reviewed.
      if (!family.reviewed)
        conflict('This scenario is waiting for its wording to be reviewed before it can be used.');
      if (!family.applicable)
        conflict(
          ('No available scenario fits the confirmed profile. ' + family.unmet[0]).slice(0, 300),
        );
      this.expire();
      const all = this.store.generation.list();
      if (all.some((draft) => ['queued', 'running'].includes(draft.status)))
        conflict('A generation request is already pending.');
      if (all.filter((draft) => draft.ownerId === actor.id).length >= 10)
        conflict('You have reached the limit of ten exercise drafts.');
      const at = new Date().toISOString();
      const draft: PackageDraft = {
        id: `package-${randomUUID()}`,
        wordingVersion: 'plain-1',
        schemaVersion: generationSchemaVersion,
        branchWordingVersion: generationWordingFor(family.targets),
        familyId,
        ownerId: actor.id,
        revision: 1,
        target: this.target!,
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
    if (!this.enabled || !this.target) return null;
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
      } catch {
        this.fail(draft, 'The confirmed profile binding changed before generation.');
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
      try {
        if (input.failed) throw new Error('Provider failure');
        const profile = this.requireTarget(this.store.actor(draft.ownerId)!, draft.target);
        // A new proposal must carry its storyline; stored older plans may omit it (ADR-038).
        const plan = validateGeneratedPlan(
          readStored(GeneratedPlanOutputSchema, input.output),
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
        this.store.generation.save(next, 'proposal-saved');
        return { saved: true };
      } catch {
        this.fail(
          draft,
          'Generation failed or its proposal did not satisfy the profile/content rules. No automatic retry.',
        );
        return { saved: false };
      }
    });
  }

  private fail(draft: PackageDraft, error: string): void {
    this.store.generation.save(
      {
        ...draft,
        revision: draft.revision + 1,
        status: 'failed',
        error,
        updatedAt: new Date().toISOString(),
      },
      'generation-failed',
    );
  }

  private expire(): void {
    for (const draft of this.store.generation
      .list()
      .filter(
        (item) => item.status === 'running' && Date.now() - Date.parse(item.updatedAt) > 300_000,
      ))
      this.fail(
        draft,
        'The local generation worker did not finish within five minutes. No automatic retry.',
      );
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
          'The inject edit violates the profile, sequence or content rules.',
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
        conflict('Preparation must cover each player role exactly once.');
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
      try {
        compileGeneratedPackage(next, this.requireTarget(actor, next.target));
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
      const definition = compileGeneratedPackage(next, this.requireTarget(actor, next.target));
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
              'The three participant accounts are not set up. Ask the operator to check them.',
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
