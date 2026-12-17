// Check the evaluator's source anchors, not whether an extractor understood them.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { parseSource } from '../src/server/intake-parsers.js';

const file = new URL(
  '../docs/organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf',
  import.meta.url,
);
const bytes = readFileSync(file);
assert.equal(
  createHash('sha256').update(bytes).digest('hex'),
  '18dabd86eb9eed05e6714eded2b71248f000eea71e2d83f9ad8d7669aa6aebff',
);
const { units } = await parseSource({ format: 'pdf', content: bytes.toString('base64') });
assert.equal(units.length, 12);
function page(n) {
  const unit = units.find((u) => u.locator === 'page ' + n + '; text segment 1');
  assert(unit, 'Missing source page ' + n);
  return unit.text.replace(/\s+/g, ' ');
}

const anchors = [
  [
    3,
    'ClassHub Class lists, attendance, student records and authorised pick-up details Office server IT Executive',
  ],
  [4, 'If the Centre Manager cannot be reached, staff are to report directly to the Director.'],
  [
    5,
    'The Centre Manager may direct that any affected device or system, including the office server, be disconnected from the network.',
  ],
  [5, "Disconnecting the whole centre from the internet requires the Director's approval."],
  [6, 'check with the Centre Manager before reconnecting any device to the network.'],
  [6, "Data is restored by the IT Executive with the Centre Manager's approval."],
  [
    6,
    'Restored systems and data are to be checked before use, on a computer not connected to the centre network where possible.',
  ],
  [
    6,
    'The Operations Executive and front desk are to check restored class lists, attendance and pick-up details and update them with changes recorded on paper during the incident.',
  ],
  [6, "Systems may only be returned to normal use with the Director's approval."],
  [6, 'recovery target for ClassHub is 4 hours, with not more than 1 day of data loss.'],
  [
    6,
    'If ClassHub is unavailable: a. front desk staff are to use the latest printed class lists and record attendance on paper;',
  ],
  [
    6,
    'students are only to be released to their parents or guardians, or to persons authorised by them.',
  ],
  [
    6,
    'If staff are unsure, the student is to remain with a staff member while the front desk confirms with the parent using the contact number on record, and the Centre Manager is to be informed;',
  ],
  [
    6,
    'paper records are to be kept at the front desk and handed to the Operations Executive for updating ClassHub after recovery;',
  ],
  [8, 'The IT Executive is to test restoring data from backup at least once a year.'],
  [9, 'Microsoft Microsoft 365 problems Microsoft 365 admin centre'],
  [
    9,
    'Internet service provider Internet connection problems Business hotline on the monthly bill',
  ],
];
// Later checks on who should be consulted, not new items in the D1-D8 comparison.
const scope = [
  [4, 'Data Protection Officer (DPO)'],
  [4, 'Assesses whether personal data is affected.'],
  [
    5,
    'High Affects ClassHub, the office server or many systems, disrupts lessons, or involves a large amount of personal data. Ransomware. ClassHub unavailable. Student records accessed by an outsider or published online. Full IRT',
  ],
  [
    6,
    'Within two weeks after a Medium or High incident, the Centre Manager is to hold a review with the IRT covering what happened, what worked well and what should be improved.',
  ],
];
for (const [n, text] of [...anchors, ...scope])
  assert.equal(page(n).split(text).length - 1, 1, 'Check reference on p.' + n + ': ' + text);

const team = page(4).split('3.1 Incident Response Team')[1].split('3.2')[0];
assert.match(
  team,
  /Data Protection Officer \(DPO\).{0,70}Assesses whether personal data is affected\./,
);

// A narrower citation is genuine but no longer identifies the intended row.
assert.equal(page(3).split('Office server IT Executive').length - 1, 2);
log(
  `${anchors.length} ClassHub source anchors and ${scope.length} separate scope references verified. The abbreviated register span matches twice.`,
);
