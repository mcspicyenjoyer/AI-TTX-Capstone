// Counterfactual routing only: seed the already verified, frozen synthetic package,
// never an archived release, response, approval, credential or provider connection.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { ExerciseService } from '../src/server/exercise-service.js';
import { InterpretationService } from '../src/server/interpretation-service.js';
import { OutcomeService } from '../src/server/outcome-service.js';
import { Store } from '../src/server/storage.js';

export function checkRoutes({ draft, profile, pkg, members, decisions = [2, 3, 5] }) {
  assert.equal(profile.synthetic, true);
  assert.equal(pkg.synthetic, true);
  assert.equal(pkg.track, 'technical');
  assert.equal(draft.status, 'frozen');
  assert.deepEqual(
    pkg.injects.filter((i) => i.decisionPoint).map((i) => i.position),
    decisions,
  );
  const totals = {
    paths: [],
    releases: 0,
    deliveries: 0,
    responses: 0,
    acknowledgements: 0,
    rejected: {},
  };
  const paths = ['AAA', 'AAB', 'ABA', 'ABB', 'BAA', 'BAB', 'BBA', 'BBB'];
  for (const path of paths) {
    const store = new Store(':memory:');
    try {
      for (const { actorId: id, displayName, kind: role } of members)
        store.addActor({ id, displayName, role }, id, 'not-a-login');
      const actor = store.actor(draft.ownerId);
      const players = members.filter((m) => m.kind === 'participant');
      assert.equal(players.length, 3);
      const participant = store.actor(players[0].actorId);
      const { runId, frozenPackageHash: packageHash } = draft;
      store.transaction(() => {
        store.publishIntakeProfile(profile, actor);
        store.generation.save(draft, 'frozen-fixture');
        store.exercises.seedPackage(pkg);
        store.exercises.seedRun(runId, pkg, members);
      });
      const exercise = new ExerciseService(store);
      const outcomes = new OutcomeService(store, exercise);
      const offline = new InterpretationService(store, false);
      const args = [actor, pkg.track, runId];
      const review = () => exercise.review(...args);
      const revision = () => store.exercises.run(runId).revision;
      const state = () => ({ idempotencyKey: randomUUID(), expectedRunRevision: revision() });
      const reject = (test, action, error) => {
        const before = revision();
        assert.throws(action, error, test);
        assert.equal(revision(), before, test);
        totals.rejected[test] = (totals.rejected[test] ?? 0) + 1;
      };
      exercise.start(...args, {
        ...state(),
        packageHash,
        assignmentHash: review().assignmentHash,
        acknowledgeBriefing: true,
        acknowledgeGaps: true,
        acknowledgeSimulation: true,
      });
      const expected = [1, 2, 3, 4, 5].flatMap((n) => {
        const main = 'position-' + n,
          index = decisions.indexOf(n);
        return index < 0 ? [main] : [main, main + '-' + path[index].toLowerCase()];
      });
      for (const [step, injectId] of expected.entries()) {
        const card = pkg.injects.find((item) => item.id === injectId);
        const { followUpChoice: choice } = review();
        if (card.followUpOf) {
          assert.equal(card.followUpOf.response, 'information-only');
          assert.equal(choice.parentInjectId, card.followUpOf.injectId);
          assert.equal(choice.recommendation, null);
          assert.equal(choice.selectedInjectId, null);
          assert.equal(review().nextInject, null);
          const options = pkg.injects.filter(
            (i) => i.followUpOf?.injectId === choice.parentInjectId,
          );
          assert.equal(options.length, 2);
          assert.deepEqual(
            choice.optionIds,
            options.map((i) => i.id),
          );
          const selection = {
            ...state(),
            packageHash,
            parentReleaseId: choice.parentReleaseId,
            injectId,
            rationale: 'Prespecified routing probe; no assessment of the response.',
          };
          const wrong = pkg.injects.find((i) => i.followUpOf && !choice.optionIds.includes(i.id));
          reject(
            'otherParent',
            () => exercise.selectFollowUp(...args, { ...selection, injectId: wrong.id }),
            /Choose an approved follow-up/,
          );
          exercise.selectFollowUp(...args, selection);
          assert.equal(review().followUpChoice.selectedInjectId, injectId);
        } else assert.equal(choice, null);
        const view = review();
        assert.equal(view.nextInject.id, injectId);
        assert.equal(view.approval, null);
        const release = (approvalId) => exercise.release(...args, { ...state(), approvalId });
        reject(
          'withoutApproval',
          () => release('approval-' + randomUUID()),
          /Approve the current version/,
        );
        const approve = (who) =>
          exercise.approve(who, pkg.track, runId, {
            ...state(),
            packageHash,
            injectId,
            injectRevisionId: card.revisionId,
            contentHash: view.nextInject.contentHash,
            recipientIds: players.map((m) => m.actorId),
          });
        reject('participantApproval', () => approve(participant), {
          status: 403,
          code: 'FORBIDDEN',
        });
        if (step === 0) {
          const stale = approve(actor);
          exercise.changeState(...args, state(), 'pause');
          exercise.changeState(...args, state(), 'resume');
          reject('staleAfterResume', () => release(stale.id), /Approve the current version/);
        }
        const approval = approve(actor);
        assert.equal(review().releases.length, step);
        const { id: releaseId } = release(approval.id);
        totals.releases++;
        for (const { actorId, roleId } of players) {
          const inbox = exercise.inbox(store.actor(actorId), pkg.track, runId);
          assert.deepEqual(
            inbox.map((item) => item.injectId),
            expected.slice(0, step + 1),
          );
          const item = inbox.at(-1);
          assert.ok(
            item.body === card.roleBodies.find((b) => b.roleId === roleId).body,
            'Role body differs from the approved text.',
          );
          const images = (card.images ?? [])
            .filter((i) => i.recipientRoleIds.includes(roleId))
            .map(({ id, sha256, mimeType, width, height, byteLength, title }) => ({
              id,
              sha256,
              mimeType,
              width,
              height,
              byteLength,
              title,
            }));
          assert.deepEqual(item.images ?? [], images);
          totals.deliveries++;
        }
        if (card.followUpOf) {
          outcomes.acknowledge(...args, {
            ...state(),
            releaseId,
            note: 'Information-only fixture.',
          });
          assert.equal(store.outcomes.responses(releaseId).length, 0);
          totals.acknowledgements++;
          continue;
        }
        const answer = outcomes.respond(participant, pkg.track, runId, {
          ...state(),
          releaseId,
          previousResponseId: null,
          actions: 'Synthetic response placeholder.',
          rationale: 'Routing check only.',
          informationRequests: 'No information requested.',
        });
        if (card.decisionPoint) {
          reject(
            'disabledAI',
            () =>
              offline.request(actor, runId, {
                commandId: randomUUID(),
                mode: 'ai',
                releaseId,
                responseId: answer.id,
              }),
            /AI interpretation is disabled/,
          );
        }
        const disposition = outcomes.disposition(...args, {
          ...state(),
          releaseId,
          responseId: answer.id,
          decision: 'reviewed',
          observations: 'Synthetic routing probe.',
          unresolvedGaps: 'No semantic review.',
        });
        outcomes.close(...args, {
          ...state(),
          releaseId,
          dispositionId: disposition.id,
          rationale: 'Fixture closed.',
        });
        totals.responses++;
      }
      const completed = outcomes.complete(...args, {
        ...state(),
        rationale: 'Route check complete.',
      });
      assert.equal(completed.closureIds.length, 8);
      assert.equal(review().run.state, 'completed');
      assert.equal(review().followUpSelections.length, 3);
      assert.equal(store.interpretations.list().length, 0);
      totals.paths.push(path);
    } finally {
      store.close();
    }
  }
  return totals;
}
