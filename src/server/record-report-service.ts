import { randomUUID } from 'node:crypto';
import type { Actor } from '../contracts/profile.js';
import { familyContent } from '../contracts/generation.js';
import type { InterpretationOutput } from '../contracts/interpretation.js';
import {
  type ReportRecord,
  type RecordReport,
  type RecordReportView,
} from '../contracts/record-report.js';
import type { Store } from './storage.js';
import { ExerciseService } from './exercise-service.js';
import { InterpretationService } from './interpretation-service.js';
import { validateInterpretation } from './interpretation-content.js';
import { AppError } from './errors.js';
import { planClockReference, releasedExerciseClocks } from './record-report-clock.js';
import { noResponseLine, plainEvidenceHeading, plainEvidenceText } from './generation-content.js';

function conflict(message: string): never {
  throw new AppError(409, 'REPORT_CONFLICT', message);
}

export class RecordReportService {
  private readonly exercises: ExerciseService;
  constructor(private readonly store: Store) {
    this.exercises = new ExerciseService(store);
  }
  list(actor: Actor, runId: string) {
    this.exercises.context(actor, 'technical', runId, true);
    return this.store.recordReports.list(runId, actor.id);
  }
  get(actor: Actor, runId: string, id: string): RecordReportView {
    this.exercises.context(actor, 'technical', runId, true);
    const view = this.store.recordReports.get(id);
    if (!view || view.report.runId !== runId || view.report.ownerId !== actor.id)
      throw new AppError(403, 'FORBIDDEN', 'This account cannot read that record report.');
    return view;
  }
  capture(actor: Actor, runId: string, commandId: string): RecordReportView {
    return this.store.transaction(() => {
      const context = this.exercises.context(actor, 'technical', runId, true);
      const previous = this.store.recordReports.receipt(runId, commandId);
      if (previous) return this.get(actor, runId, previous);
      const { run, definition } = context;
      const mains = definition.injects.filter((inject) => !inject.followUpOf);
      if (
        run.state !== 'completed' ||
        definition.kind !== 'generated-five-inject' ||
        mains.length !== 5 ||
        definition.objectives?.length !== 3
      )
        conflict('A completed exercise from a locked package with five main updates is required.');
      if (this.list(actor, runId).length >= 100)
        conflict('The limit on saved records for this exercise has been reached.');
      const completion = this.store.outcomes.completion(runId);
      const releases = this.store.exercises.releases(runId);
      const selections = this.store.exercises
        .followUpSelections(runId)
        .filter((item) => item.packageHash === context.hash);
      // Every main update once, and only the chosen follow-up of a decision (ADR-055).
      const injectOf = (injectId: string) =>
        definition.injects.find((inject) => inject.id === injectId);
      const releasedFollowUps = releases.filter((item) => injectOf(item.injectId)?.followUpOf);
      if (
        !completion ||
        releases.length !== mains.length + releasedFollowUps.length ||
        completion.closureIds.length !== releases.length ||
        mains.some((main) => releases.filter((item) => item.injectId === main.id).length !== 1) ||
        releasedFollowUps.some((item) => {
          const parentId = injectOf(item.injectId)!.followUpOf!.injectId;
          const parent = releases.find((release) => release.injectId === parentId);
          return (
            !parent ||
            releasedFollowUps.filter(
              (other) => injectOf(other.injectId)!.followUpOf!.injectId === parentId,
            ).length !== 1 ||
            selections.findLast((choice) => choice.parentReleaseId === parent.id)?.injectId !==
              item.injectId
          );
        })
      )
        conflict('The record of the completed exercise is incomplete.');
      // The frozen plan supplies identities; the frozen package supplies historical wording.
      const frozen = this.store.generation.get(definition.id)?.draft;
      const plan = frozen?.plan;
      if (!frozen || !plan) conflict('The objective mapping in the locked package is unavailable.');
      const objectiveOrder = plan.objectives;
      // The exact pinned profile renders the plan's reference line; otherwise no exercise time.
      const pinned = this.store.profile(frozen.target.profileId, frozen.target.profileRevisionId);
      const clockReference =
        pinned?.contentHash === frozen.target.profileHash
          ? planClockReference(
              pinned.profile,
              plan.scenario.referenceClaimId,
              frozen.wordingVersion === 'plain-1',
            )
          : null;
      const id = 'report-' + randomUUID(),
        createdAt = new Date().toISOString();
      const report: RecordReport = {
        id,
        version: 'app-record-report-1',
        runId,
        ownerId: actor.id,
        createdAt,
        packageId: definition.id,
        packageRevisionId: definition.revisionId,
        packageHash: context.hash,
        // The family's decisions in their canonical order (ADR-036, ADR-054).
        objectives: familyContent[plan.scenario.family].decisions.map((key) => ({
          id: key,
          text: definition.objectives![objectiveOrder.indexOf(key)]!,
          positions: [],
        })),
        records: [],
        timeline: [],
      };
      const add = (
        recordId: string,
        kind: ReportRecord['kind'],
        fields: Record<string, string>,
        position: number | null = null,
        recordedAt: string | null = null,
        actorId: string | null = null,
        revision: number | null = null,
      ) => {
        const record: ReportRecord = {
          id: recordId,
          kind,
          position,
          recordedAt,
          actorId,
          revision,
          fields: Object.entries(fields).map(([label, value]) => ({
            label,
            value,
            citations: [recordId],
          })),
        };
        report.records.push(record);
        return record;
      };
      add(run.id, 'run', {
        state: run.state,
        revision: String(run.revision),
        packageId: run.packageId,
        packageRevisionId: run.packageRevisionId,
      });
      const packageRecord = add(definition.id, 'package', {
        title: definition.title,
        revision: definition.revisionId,
        contentHash: context.hash,
        grouping:
          'Updates are grouped under the next decision the team was asked to make. Later updates stay with the final decision. The grouping is not a score.',
      });
      for (const objective of report.objectives)
        packageRecord.fields.push({
          label: 'objective.' + objective.id,
          value: objective.text,
          citations: [definition.id],
        });
      const releasePositions = new Map<string, number>();
      const clocks = releasedExerciseClocks(releases, clockReference);
      const responseIds = new Set<string>();
      // Release order: a chosen follow-up's records follow its parent's and share its number,
      // and so its objective.
      for (const release of releases) {
        const inject = injectOf(release.injectId);
        if (!inject || release.injectRevisionId !== inject.revisionId)
          conflict('A released update does not match the locked package.');
        const followUp = inject.followUpOf;
        const parent = followUp ? injectOf(followUp.injectId)! : inject;
        const index = mains.indexOf(parent);
        const position = index + 1;
        if (!followUp) {
          const decision =
            mains.slice(index).find((item) => item.decisionPoint)?.decisionPoint ??
            mains.findLast((item) => item.decisionPoint)?.decisionPoint;
          const objective = report.objectives.find((item) => item.id === decision);
          if (!objective) conflict('The objective mapping in the locked package is unavailable.');
          objective.positions.push(position);
        }
        releasePositions.set(release.id, position);
        const firstRecord = report.records.length;
        if (followUp) {
          // The facilitator's choice that released this follow-up, with the reviewed
          // recommendation it was made against, if there was one.
          const parentRelease = releases.find((item) => item.injectId === parent.id)!;
          for (const choice of selections.filter(
            (item) => item.parentReleaseId === parentRelease.id,
          ))
            add(
              choice.id,
              'follow-up-selection',
              {
                parentReleaseId: choice.parentReleaseId,
                chosenInjectId: choice.injectId,
                chosenTitle: injectOf(choice.injectId)?.title ?? choice.injectId,
                rationale: choice.rationale,
                recommendation: !choice.recommendation
                  ? 'No reviewed interpretation; chosen by the facilitator alone.'
                  : choice.recommendation.recommendedInjectId === null
                    ? 'The reviewed interpretation did not recommend either follow-up.'
                    : choice.recommendation.recommendedInjectId === choice.injectId
                      ? 'Chosen as the reviewed interpretation recommended.'
                      : 'Chosen against the reviewed interpretation, which recommended the other follow-up.',
                runRevision: String(choice.runRevision),
              },
              position,
              choice.selectedAt,
              choice.actorId,
            );
        }
        const releaseRecord = add(
          release.id,
          'release',
          {
            title: release.title,
            injectId: release.injectId,
            injectRevisionId: release.injectRevisionId,
            approvalId: release.approvalId,
            recipientIds: release.recipientIds.join(', '),
            ...(release.unassessedActions?.length
              ? {
                  notAssessed:
                    'No matching question and criterion for these recipients. Not a team omission:\n' +
                    release.unassessedActions.join('\n'),
                }
              : {}),
            body: release.body,
            ...Object.fromEntries(
              (release.deliveries ?? []).map((delivery) => [
                'delivery.' + delivery.actorId,
                delivery.body,
              ]),
            ),
            ...(followUp
              ? {
                  followUpOf: followUp.injectId,
                  followUpOption: followUp.option,
                  followUpTrigger: followUp.trigger,
                  teamResponse:
                    followUp.response === 'information-only'
                      ? 'Not required: information-only follow-up, acknowledged by the facilitator.'
                      : 'Required: this follow-up brought a new action to assess.',
                }
              : {}),
          },
          position,
          release.releasedAt,
        );
        // Only the frozen compiler's selected profile lines can establish a gap's origin.
        // A similar sentence in an exercise email, chat or participant answer cannot.
        if (frozen.wordingVersion === 'plain-1') {
          const gaps = new Set<string>();
          if (pinned?.contentHash === frozen.target.profileHash) {
            const planned = followUp
              ? plan.followUps?.find(
                  (item) => item.parent === position && item.option === followUp.option,
                )
              : plan.positions[index];
            for (const message of planned?.messages ?? []) {
              const alreadyBriefed = frozen.preparation
                ? [
                    ...frozen.preparation.sharedEvidence,
                    ...(plan.roles.find((role) => role.roleId === message.roleId)
                      ?.briefingEvidence ?? []),
                  ]
                : [];
              const selected = message.evidence.filter(
                (item) => !alreadyBriefed.some((prior) => prior.claimId === item.claimId),
              );
              const rendered = selected.map((item) => plainEvidenceText(item, pinned.profile));
              const roleBody = inject.roleBodies?.find(
                (item) => item.roleId === message.roleId,
              )?.body;
              if (!roleBody || !release.deliveries?.some((item) => item.body === roleBody))
                continue;
              const heading = '\n\n' + plainEvidenceHeading(frozen);
              const stop =
                followUp?.response === 'information-only'
                  ? roleBody.lastIndexOf('\n\n' + noResponseLine)
                  : roleBody.lastIndexOf('\n\nDiscussion:\n');
              if (stop < 0 || !roleBody.slice(0, stop).endsWith(heading + rendered.join('\n\n')))
                continue;
              selected.forEach((item, i) => {
                if (item.status === 'unknown' || item.status === 'conflict') gaps.add(rendered[i]!);
              });
            }
          }
          // Presence (even when empty) disables the legacy inline-origin fallback.
          releaseRecord.fields.push({
            label: 'releasedProfileGaps',
            value: String(gaps.size),
            citations: [release.id],
          });
          [...gaps].forEach((value, i) =>
            releaseRecord.fields.push({
              label: 'releasedProfileGap.' + (i + 1),
              value,
              citations: [release.id],
            }),
          );
        }
        const responses = this.store.outcomes.responses(release.id);
        for (const response of responses) {
          responseIds.add(response.id);
          add(
            response.id,
            'response',
            {
              actions: response.actions,
              rationale: response.rationale,
              informationRequests: response.informationRequests,
              teamId: response.teamId,
              runRevision: String(response.runRevision),
            },
            position,
            response.recordedAt,
            response.actorId,
            response.revision,
          );
        }
        const dispositions = this.store.outcomes.dispositions(release.id);
        for (const disposition of dispositions) {
          if (
            disposition.responseId &&
            !responses.some((response) => response.id === disposition.responseId)
          )
            conflict('A disposition references an absent response.');
          add(
            disposition.id,
            'disposition',
            {
              decision: disposition.decision,
              observations: disposition.observations,
              unresolvedGaps: disposition.unresolvedGaps,
              responseId:
                disposition.responseId ??
                (followUp?.response === 'information-only'
                  ? '[no response required]'
                  : '[unanswered]'),
              runRevision: String(disposition.runRevision),
            },
            position,
            disposition.recordedAt,
            disposition.actorId,
          );
        }
        const closure = this.store.outcomes.closure(release.id);
        if (
          !closure ||
          !dispositions.some((item) => item.id === closure.dispositionId) ||
          !completion.closureIds.includes(closure.id)
        )
          conflict('A closure or completion reference is unresolved.');
        add(
          closure.id,
          'closure',
          {
            dispositionId: closure.dispositionId,
            rationale: closure.rationale,
            runRevision: String(closure.runRevision),
          },
          position,
          closure.recordedAt,
          closure.actorId,
        );
        const clock = clocks.get(release.id)!;
        for (const record of report.records.slice(firstRecord))
          record.fields.push({
            label: 'fictionalExerciseClock',
            value: clock.value,
            citations: [...new Set([record.id, ...clock.citations])],
          });
      }
      add(
        completion.id,
        'completion',
        {
          closureIds: completion.closureIds.join(', '),
          rationale: completion.rationale,
          runRevision: String(completion.runRevision),
        },
        null,
        completion.recordedAt,
        completion.actorId,
      );
      for (const debrief of this.store.debriefs.list(runId))
        add(
          debrief.id,
          'debrief',
          {
            basis:
              'The facilitator wrote these notes after the exercise. They summarise what participants said. They are not direct quotes or proof of action.',
            // Blank notes are omitted rather than shown as quotable placeholders.
            ...Object.fromEntries(
              (
                [
                  ['participantFeedback', debrief.participantFeedback],
                  ['facilitatorObservations', debrief.facilitatorObservations],
                  ['exerciseDesignNotes', debrief.exerciseDesignNotes],
                ] as const
              ).filter(([, value]) => value.trim()),
            ),
            respondentIds: debrief.respondentIds.join(', ') || '[none]',
            runRevision: String(debrief.runRevision),
          },
          null,
          debrief.recordedAt,
          debrief.actorId,
        );
      for (const answer of this.store.clarifications.list(runId))
        add(
          answer.id,
          'clarification',
          {
            question: answer.question ?? '[question not recorded]',
            text: answer.text,
            claimIds: answer.claimIds.join(', '),
            knowledge: answer.unknown
              ? 'Information request; not known at this time.'
              : 'The facilitator based this answer on the confirmed organisation records. It does not show that anyone took action.',
            releaseId: answer.releaseId,
            profileId: answer.profileId,
            profileRevisionId: answer.profileRevisionId,
            profileHash: answer.profileHash,
          },
          answer.position,
          answer.recordedAt,
          answer.actorId,
        );
      for (const event of this.store.exercises.activity(runId, true))
        add(
          'activity-' + event.sequence,
          'activity',
          {
            sequence: String(event.sequence),
            kind: event.kind,
            referenceId: event.referenceId ?? '[none]',
            runRevision: String(event.runRevision),
          },
          null,
          event.occurredAt,
          event.actorId,
        );

      const interpretations = new InterpretationService(this.store);
      let unreviewed = 0,
        stale = 0,
        reviewed = 0;
      for (const saved of this.store.interpretations
        .list(runId)
        .filter((item) => item.purpose === 'run' && item.ownerId === actor.id)) {
        if (!saved.review) {
          unreviewed++;
          continue;
        }
        const view = interpretations.get(actor, runId, saved.id);
        if (view.stale) {
          stale++;
          continue;
        }
        const review = saved.review,
          position = releasePositions.get(saved.releaseId);
        if (!position || !responseIds.has(saved.responseId))
          conflict('Reviewed interpretation source is unresolved.');
        if (review.decision === 'reject' ? review.output !== null : !review.output)
          conflict('Reviewed interpretation has inconsistent acceptance state.');
        if (review.output) validateInterpretation(review.output, saved.input);
        const record = add(
          saved.id,
          'interpretation',
          {
            reviewed: 'true',
            analysisPhase: 'Facilitator-reviewed analysis; not a participant action.',
            decision: review.decision,
            notes: review.notes,
            responseId: saved.responseId,
            releaseId: saved.releaseId,
            assessmentStatus:
              review.decision === 'reject'
                ? 'Rejected; no assessment included.'
                : 'Facilitator-reviewed analysis; not evidence that actions were executed.',
          },
          position,
          review.recordedAt,
          review.actorId,
          saved.revision,
        );
        const evidence = (
          label: string,
          value: InterpretationOutput['actions'][number]['evidence'],
        ) => {
          if (value === 'no supporting text')
            record.fields.push({ label, value, citations: [record.id] });
          else
            for (const [index, quote] of value.entries())
              record.fields.push({
                label: label + '.' + (index + 1) + '.' + quote.field,
                value: quote.quote,
                citations: [record.id, saved.responseId],
              });
        };
        if (review.output) {
          for (const action of review.output.actions) {
            record.fields.push({
              label: 'assessment.' + action.actionKey,
              value: action.label,
              citations: [record.id],
            });
            evidence('evidence.' + action.actionKey, action.evidence);
          }
          evidence('decisionSummary', review.output.summary.decision);
          evidence('rationaleSummary', review.output.summary.rationale);
          for (const [index, risk] of review.output.risks.entries())
            evidence('flag.' + (index + 1) + '.' + risk.kind, risk.evidence);
        }
        reviewed++;
      }
      add(
        id,
        'boundary',
        {
          method: 'These are saved exercise records, not a new exercise or an AI review.',
          ...(frozen.preparation?.exercisedPlanSourceId === null
            ? {
                practiceLimit:
                  'Response practice only. No written plan was supplied for review. This does not mean there is no plan.',
              }
            : {}),
          clarificationLimit: this.store.clarifications.list(runId).length
            ? 'Only answers the facilitator recorded here are included. Answers given outside the app are not included.'
            : 'No clarification answers were recorded. Answers given outside the app are not included.',
          evidenceLimit:
            'What the team said and what the facilitator reviewed do not show that anyone took action or restored a service.',
          snapshotPolicy:
            'This copy stays unchanged. Save a new copy to include later response reviews or debrief notes.',
          clockPolicy:
            'Exercise time is calculated from the start time and elapsed minutes shared in the updates. Responses, reviews and closures show the time of their update, not when someone took action. If the times are missing or disagree, no time is shown. Response analysis is kept separate from exercise events.',
          reviewedInterpretations: String(reviewed),
          excludedUnreviewedInterpretations: String(unreviewed),
          excludedStaleInterpretations: String(stale),
        },
        null,
        createdAt,
        actor.id,
      );
      report.timeline = report.records
        .filter(
          (record) => record.recordedAt && !['boundary', 'run', 'package'].includes(record.kind),
        )
        .sort((a, b) => a.recordedAt!.localeCompare(b.recordedAt!))
        .map((record) => record.id);
      this.store.recordReports.save(report, commandId);
      return this.get(actor, runId, id);
    });
  }
}
