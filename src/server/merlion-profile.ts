import { merlionProfileId } from '../contracts/generation.js';
import type { Claim, Entity, Evidence, Profile } from '../contracts/profile.js';

// Synthetic Tampines teaching case, IRP v1.2. The story and its clock are not plan evidence.
const cite = (locator: string, excerpt: string): Evidence => ({
  sourceId: 'irp',
  locator,
  excerpt,
});
const centre = cite(
  'Page 3, 1.3',
  'The Company operates one tuition centre in Tampines, providing primary and secondary tuition to about 520 students. It has 26 staff.',
);
const system = cite(
  'Page 3, 1.3',
  'ClassHub Class lists, attendance, student records and authorised pick-up details Office server IT Executive',
);
const lead = cite(
  'Page 4, 3.1',
  'Incident Lead Michelle Ong Centre Manager Leads the response and decides the severity level. May isolate any affected device or system, including the office server. Decides which work can continue during the incident. Keeps the incident log and updates the Director. Approves data restoration by the IT Executive. Sends routine updates to parents.',
);
const director = cite(
  'Page 4, 3.1',
  'Director Kenneth Lau Approves disconnecting the centre from the internet. Approves returning systems to normal use after an incident. Approves media and public statements and any non-routine message to parents.',
);
const it = cite(
  'Page 4, 3.1',
  'IT Executive Ganesh Raj Investigates and contains technical issues. Saves logs and other evidence. Removes malware, resets accounts and restores systems and data from backup.',
);
const operations = cite(
  'Page 4, 3.1',
  'Operations Executive Nurul Huda Ismail Manages BookSlot and FeeLink and contacts their support teams if needed. Arranges front desk staff and tutors to keep lessons running. Updates ClassHub from paper records after recovery.',
);
const contact = cite(
  'Page 4, 3.2',
  'If the Centre Manager cannot be reached, staff are to report directly to the Director. Outside office hours, call the Centre Manager.',
);
const backup = cite(
  'Page 6, 5.5(a)',
  'The office server, including ClassHub and the shared folders, is backed up to the NAS every night at 11.00 pm.',
);
const recovery = cite(
  'Page 6, 5.5(b-d)',
  "Data is restored by the IT Executive with the Centre Manager's approval. Restored systems and data are to be checked before use, on a computer not connected to the centre network where possible. c. The Operations Executive and front desk are to check restored class lists, attendance and pick-up details and update them with changes recorded on paper during the incident. d. Systems may only be returned to normal use with the Director's approval.",
);
const target = cite(
  'Page 6, 5.5',
  "The Company's recovery target for ClassHub is 4 hours, with not more than 1 day of data loss.",
);
const continuity = cite(
  'Page 6, 6.1',
  'If ClassHub is unavailable: a. front desk staff are to use the latest printed class lists and record attendance on paper; b. students are only to be released to their parents or guardians, or to persons authorised by them. If staff are unsure, the student is to remain with a staff member while the front desk confirms with the parent using the contact number on record, and the Centre Manager is to be informed;',
);
const test = cite(
  'Page 8, 10',
  'The IT Executive is to test restoring data from backup at least once a year.',
);
const office = {
  sourceId: 'network',
  locator: 'Page 1, Office server',
  excerpt: 'Office server: ClassHub Class lists, attendance, pick-up details and shared files',
};
const location = {
  sourceId: 'network',
  locator: 'Page 1, Recovery limit',
  excerpt: 'The backup is kept at the same centre.',
};
const start = '2026-12-14T15:00:00+08:00';
const clock = {
  sourceId: 'setup',
  locator: 'Exercise start',
  excerpt: 'Fictional first report: ' + start,
};

export const roster = [
  { id: 'manager', name: 'Michelle Ong', roleId: 'business-leadership', source: lead },
  {
    id: 'operations',
    name: 'Nurul Huda Ismail',
    roleId: 'engineering-projects',
    source: operations,
  },
  { id: 'it', name: 'Ganesh Raj', roleId: 'internal-it', source: it },
] as const;

const entities: Entity[] = [
  {
    id: 'lessons',
    kind: 'service',
    name: 'Lessons, attendance and safe pick-up',
    evidence: [centre, continuity],
  },
  { id: 'classhub', kind: 'system', name: 'ClassHub', evidence: [system, office] },
  { id: 'nas', kind: 'system', name: 'Backup storage (NAS)', evidence: [backup, location] },
  ...roster.map(({ id, name, source }) => ({
    id,
    name,
    kind: 'role' as const,
    evidence: [source],
  })),
  { id: 'director', name: 'Kenneth Lau', kind: 'role', evidence: [director] },
];

type Statement = Profile['statements'][number];
const statements: Statement[] = [];
const claims: Claim[] = [];

// Give the profile reader and exercise compiler the same values and source passages.
function record(
  id: string,
  subjectId: string,
  predicate: Claim['predicate'],
  value: Claim['value'] | { to: string },
  category: Statement['category'],
  label: string,
  explanation: string,
  ...evidence: Evidence[]
) {
  const status = value === null ? 'unknown' : 'fact';
  const common = { id, status, explanation, evidence } as const;
  const relation = value !== null && typeof value === 'object';
  claims.push({
    ...common,
    subjectId,
    predicate,
    value: relation ? null : value,
    objectId: relation ? value.to : null,
  });
  statements.push({
    ...common,
    category,
    label,
    value: relation
      ? entities.find((e) => e.id === value.to)!.name
      : value === null
        ? null
        : String(value),
  });
}

record(
  'centre',
  'lessons',
  'location',
  'One tuition centre in Tampines, 26 staff and about 520 students',
  'organisation',
  'Merlion Education',
  'The exercise concerns the Tampines centre.',
  centre,
);
record(
  'dependency',
  'lessons',
  'depends-on',
  { to: 'classhub' },
  'organisation',
  'Attendance and pick-up records',
  'The front desk normally uses ClassHub on the office server.',
  system,
  continuity,
);
record(
  'support',
  'classhub',
  'supported-by',
  { to: 'it' },
  'responsibilities',
  'ClassHub support',
  'The IT Executive manages the office system.',
  system,
  it,
);
record(
  'lead',
  'manager',
  'description',
  'Centre Manager and Incident Lead',
  'responsibilities',
  'Michelle Ong',
  'Decides severity and what work may continue. Keeps a log and updates the Director.',
  lead,
);
record(
  'manager-authority',
  'manager',
  'authority',
  'May isolate affected devices or systems and approve data restoration',
  'responsibilities',
  'Centre Manager decisions',
  'This includes the office server, not a centre-wide internet disconnection or a return to normal use.',
  lead,
  director,
);
record(
  'front-desk',
  'operations',
  'description',
  'Operations Executive',
  'responsibilities',
  'Nurul Huda Ismail',
  'Organises front desk cover and reconciles the paper records after recovery.',
  operations,
  recovery,
);
record(
  'technical',
  'it',
  'description',
  'IT Executive',
  'responsibilities',
  'Ganesh Raj',
  "Preserves evidence and restores data with the Centre Manager's approval.",
  it,
  recovery,
);
record(
  'director-authority',
  'director',
  'authority',
  'Approves centre-wide disconnection and the return to normal use',
  'responsibilities',
  'Kenneth Lau, Director',
  'The Director also approves public statements and non-routine messages to parents.',
  director,
);
record(
  'escalation',
  'director',
  'description',
  'Report directly to the Director if the Centre Manager cannot be reached',
  'responsibilities',
  'Escalation',
  'An escalation route does not establish that anyone replied.',
  contact,
);
record(
  'fallback',
  'lessons',
  'description',
  'Use printed lists and record attendance on paper',
  'continuity',
  'Safe pick-up while ClassHub is unavailable',
  'If unsure, keep the student with staff, call the parent on the recorded number and inform the Centre Manager.',
  continuity,
);
record(
  'copy',
  'classhub',
  'backup-to',
  { to: 'nas' },
  'continuity',
  'ClassHub backup destination',
  'The plan names a backup location, not a verified recovery point.',
  backup,
);
record(
  'schedule',
  'classhub',
  'backup-frequency',
  'Nightly at 11 pm',
  'continuity',
  'Backup schedule',
  'The plan does not confirm when the last job succeeded.',
  backup,
);
record(
  'server',
  'classhub',
  'location',
  'Office server',
  'network',
  'ClassHub location',
  'The server also holds the shared files.',
  office,
);
record(
  'copy-location',
  'nas',
  'location',
  'At the same centre',
  'network',
  'Backup location',
  'The diagram identifies the site, not the condition of the copy.',
  location,
);
record(
  'protection',
  'classhub',
  'backup-isolation',
  null,
  'continuity',
  'Backup isolation',
  'Neither the schedule nor the location establishes whether the backup is isolated.',
  backup,
  location,
);
record(
  'test-result',
  'classhub',
  'restore-tested',
  null,
  'continuity',
  'Last restore test',
  'A yearly test is required. No result is supplied.',
  test,
);
record(
  'restart',
  'classhub',
  'description',
  'Check restored data before use and reconcile paper changes',
  'continuity',
  'Return to normal use',
  'Check offline where possible. A successful restore is not permission to reopen.',
  recovery,
);
record(
  'time',
  'lessons',
  'rto-hours',
  4,
  'continuity',
  'ClassHub recovery target (hours)',
  'This is a target for ClassHub, not a measured restoration time.',
  target,
);
record(
  'loss',
  'lessons',
  'rpo-hours',
  24,
  'continuity',
  'ClassHub data loss limit (hours)',
  'One day is the stated limit, not an estimate of actual loss.',
  target,
);
record(
  'clock',
  'lessons',
  'description',
  start,
  'organisation',
  'Simulated first report',
  'The exercise starts at 3 pm Singapore time. This is a scenario setting, not an incident in the plan.',
  clock,
);

export const merlionProfile: Profile = {
  profileId: merlionProfileId,
  revisionId: 'merlion-r1',
  revisionNumber: 1,
  organisationName: 'Merlion Education Tampines',
  exerciseAim:
    'Practise the incident response plan when ClassHub is unavailable during student pick-up.',
  synthetic: true,
  createdAt: '2026-12-28T00:00:00+08:00',
  sources: [
    {
      id: 'irp',
      title: 'Merlion Education, Tampines Centre: Cyber Incident Response Plan',
      version: '1.2',
      kind: 'irp',
      synthetic: true,
      contentHash: '18dabd86eb9eed05e6714eded2b71248f000eea71e2d83f9ad8d7669aa6aebff',
    },
    {
      id: 'network',
      title: 'Merlion Education, Tampines tuition centre network',
      version: '20 November 2026',
      kind: 'network',
      synthetic: true,
      contentHash: '962595a403125646e46c9092be0a35ebcc558c7ee92baf17038fc4ca62b1eb0f',
    },
    {
      id: 'setup',
      title: 'ClassHub exercise settings',
      version: '1',
      kind: 'setup',
      synthetic: true,
    },
  ],
  statements,
  environment: { entities, claims },
};
