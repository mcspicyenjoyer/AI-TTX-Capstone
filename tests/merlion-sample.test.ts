import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { GenerationService } from '../src/server/generation-service.js';
import { merlionProfile } from '../src/server/merlion-profile.js';
import { ProfileService } from '../src/server/profile-service.js';
import { Store } from '../src/server/storage.js';

test('ClassHub routes isolation, collection and recovery guidance with role-specific questions', (t) => {
  const store = new Store(':memory:');
  t.after(() => store.close());
  const actor = { id: 'facilitator', displayName: 'Facilitator', role: 'facilitator' } as const;
  store.seed(merlionProfile, [{ actor, username: actor.id, codeHash: 'not-a-login' }]);
  const { profileId, revisionId } = merlionProfile;
  new ProfileService(store).confirm(actor, {
    profileId,
    revisionId,
    contentHash: store.profile(profileId, revisionId)!.contentHash,
    acknowledgeUncertainties: true,
  });
  const service = new GenerationService(store, null);
  const { profileRevisionId, profileHash } = service.context(actor).target!;
  const view = service.openExample(actor, {
    commandId: randomUUID(),
    profileId,
    profileRevisionId,
    profileHash,
    fresh: true,
  });
  assert.deepEqual(view.coverage, []);
  const { roles, injects } = view.preview!;
  const main = injects.filter((item) => !item.followUpOf);
  assert.equal(main.length, 5);
  assert.equal(injects.length, 11);
  const lead = 'business-leadership',
    operations = 'engineering-projects',
    it = 'internal-it';
  const briefing = (id: string) => roles.find((role) => role.id === id)!.briefing;
  const message = (position: number, id: string) =>
    main.find((item) => item.position === position)!.roleBodies!.find((m) => m.roleId === id)!.body;

  assert.match(
    briefing(lead),
    /May isolate affected devices or systems and approve data restoration/,
  );
  assert.match(
    briefing(lead),
    /not a centre-wide internet disconnection or a return to normal use/,
  );
  assert.match(briefing(lead), /Kenneth Lau.*return to normal use/);
  for (const role of [lead, operations])
    assert.match(
      briefing(role),
      /Report directly to the Director if the Centre Manager cannot be reached/,
    );
  assert.match(message(2, lead), /Who decides, who would act and when/);
  assert.match(
    message(2, operations),
    /Who would you contact for a decision on restricting connections/,
  );

  assert.match(briefing(operations), /Use printed lists and record attendance on paper/);
  assert.match(
    briefing(operations),
    /keep the student with staff, call the parent on the recorded number and inform the Centre Manager/,
  );
  assert.match(message(3, lead), /Who decides what work can continue/);
  assert.match(
    message(3, operations),
    /Change of collector[\s\S]*What must staff check before continuing safely/,
  );
  assert.match(briefing(operations), /reconcile paper changes/);
  assert.match(briefing(it), /restores data with the Centre Manager's approval/);
  assert.match(
    briefing(it),
    /Neither the schedule nor the location establishes whether the backup is isolated/,
  );
  assert.match(briefing(it), /A yearly test is required\. No result is supplied/);
  assert.match(message(4, it), /Nightly at 11 pm[\s\S]*How will you check the backup/);
  assert.match(message(5, lead), /What checks are needed before normal work resumes/);
  assert.match(
    message(5, it),
    /Check offline where possible[\s\S]*Who needs to be involved before reconnecting/,
  );
  for (const role of [lead, operations, it])
    for (const update of main)
      if (role !== it || update.position !== 5)
        assert.doesNotMatch(
          message(update.position!, role),
          /Who needs to be involved before reconnecting/,
        );
});
