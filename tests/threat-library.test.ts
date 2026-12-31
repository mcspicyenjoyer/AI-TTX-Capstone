import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mapPathway } from '../src/server/threat-library.js';
import { ThreatPathwayView } from '../src/ui/threat-pathway.js';
import { generationPlan, generationProfile } from './generation-fixture.js';

function recoveryProfile() {
  const profile = structuredClone(generationProfile);
  const env = profile.environment!;
  const app = env.entities.find((item) => item.id === 'fs')!;
  app.name = 'ClassHub';
  env.entities.find((item) => item.id === 'service')!.name = 'Attendance';
  env.entities.push(
    { ...app, id: 'host', name: 'Office server' },
    { ...app, id: 'nas', name: 'NAS' },
  );
  const service = env.claims.find((item) => item.id === 'dependency')!;
  env.claims = [
    service,
    { ...service, id: 'host-link', subjectId: 'fs', objectId: 'host' },
    { ...service, id: 'backup', subjectId: 'host', predicate: 'backup-to', objectId: 'nas' },
    { ...env.claims.find((item) => item.id === 'restore')!, subjectId: 'nas' },
    { ...service, id: 'time', predicate: 'rto-hours', objectId: null, value: 4 },
    { ...service, id: 'loss', predicate: 'rpo-hours', objectId: null, value: 24 },
  ];
  return profile;
}

test('facilitator recovery records separate service targets, a dependency backup and an unknown restore test', () => {
  const profile = recoveryProfile();
  const plan = generationPlan();
  const before = structuredClone({ profile, plan });
  const pathway = mapPathway(profile, plan);
  const records = pathway.recovery.map((claim) => claim.text).join('\n');
  assert.match(records, /Target time to resume Attendance: 4 hours/);
  assert.match(records, /Maximum acceptable loss of work for Attendance: 24 hours/);
  assert.match(records, /ClassHub depends on Office server/);
  assert.match(records, /Backup destination for Office server: NAS/);
  assert.doesNotMatch(records, /Backup destination for ClassHub/);
  assert.deepEqual(
    pathway.gaps.map((item) => [item.claimId, item.status]),
    [['restore', 'unknown']],
  );
  assert.match(pathway.gaps[0]!.text, /Not confirmed in the records: Restore test for NAS/);
  const panel = renderToStaticMarkup(createElement(ThreatPathwayView, { pathway }));
  assert.match(panel, /does not by itself confirm that it includes ClassHub/);
  assert.deepEqual({ profile, plan }, before);
});

test('the recovery view follows only confirmed links and counts each restore record once', () => {
  const profile = recoveryProfile();
  const claims = profile.environment!.claims;
  const host = claims.find((item) => item.id === 'host-link')!;
  const backup = claims.find((item) => item.id === 'backup')!;
  const records = () => mapPathway(profile, generationPlan()).recovery.map((item) => item.claimId);
  host.status = 'assumption';
  assert.deepEqual(records(), ['time', 'loss']);
  host.status = 'fact';
  backup.status = 'proposal';
  assert(!records().includes('restore'));
  backup.status = 'fact';
  claims.push({ ...backup, id: 'disputed', status: 'conflict', objectId: null });
  assert(!records().includes('restore'));
  claims.pop();
  claims.push({ ...backup, id: 'direct', subjectId: 'fs' });
  assert(records().includes('direct'));
  assert.equal(records().filter((id) => id === 'restore').length, 1);
});

test('an empty facilitator view does not claim the whole profile lacks recovery information', () => {
  const profile = recoveryProfile();
  const env = profile.environment!;
  env.claims = env.claims.filter((claim) => ['dependency', 'backup', 'restore'].includes(claim.id));
  const pathway = mapPathway(profile, generationPlan());
  assert.deepEqual(pathway.recovery, []);
  assert.deepEqual(pathway.gaps, []);
  const panel = renderToStaticMarkup(createElement(ThreatPathwayView, { pathway }));
  assert.match(panel, /No matching records are shown here/);
  assert.doesNotMatch(panel, /None recorded in the confirmed profile|0 claims|0 unconfirmed/);
});
