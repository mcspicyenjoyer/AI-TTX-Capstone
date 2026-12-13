import type { Claim } from './profile.js';

export const claimTopics = {
  description: 'Details',
  location: 'Location',
  quantity: 'Number',
  'rto-hours': 'Recovery time target',
  'rpo-hours': 'Maximum acceptable data loss',
  'recovery-priority': 'Recovery priority',
  'backup-frequency': 'Backup schedule',
  'backup-retention-days': 'How long backups are kept',
  mfa: 'Extra sign-in checks',
  'backup-isolation': 'Separation of backup copies',
  'restore-tested': 'Restore test',
  authority: 'Who can approve or act',
  'diagram-link': 'Link shown on the diagram',
  'connects-to': 'Connects to',
  'depends-on': 'Depends on',
  'owned-by': 'Owner',
  'supported-by': 'Support provider',
  'backup-to': 'Backup destination',
  'identity-sync-to': 'Where sign-in accounts are synchronised',
  'access-to': 'Access to',
  'monitored-by': 'Who monitors it',
  'uses-data': 'Information used',
  'payment-request-via': 'Receives payment requests through',
  'authorises-payments-for': 'Can authorise payments for',
} satisfies Record<Claim['predicate'], string>;

const finish = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.');
const prefixes = {
  fact: '',
  proposal: 'Proposed, not confirmed: ',
  assumption: 'Working assumption: ',
  unknown: 'Not confirmed in the records: ',
  conflict: 'The records disagree: ',
} satisfies Record<Claim['status'], string>;

// Only render a selected claim; never infer an object, an approval or a successful test.
export function claimWording(
  claim: Pick<Claim, 'predicate' | 'value' | 'status' | 'explanation'>,
  subject: string,
  objectName: string | null,
): string {
  const { predicate, status, value, explanation } = claim;
  const topic = claimTopics[predicate];
  const val =
    objectName ??
    (value === null ? null : value === true ? 'yes' : value === false ? 'no' : String(value));
  const unit = (name: string) =>
    typeof value === 'number' || (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value))
      ? val + ' ' + name + (Number(value) === 1 ? '' : 's')
      : val;
  let sentence: string;
  if (val === null || status === 'unknown' || status === 'conflict') {
    const detail = {
      'depends-on': 'What ' + subject + ' relies on',
      'connects-to': 'What connects to ' + subject,
      'access-to': 'What ' + subject + ' can access',
      'monitored-by': 'Who monitors ' + subject,
      'owned-by': 'Who owns ' + subject,
      'supported-by': 'Who supports ' + subject,
      'identity-sync-to': 'Where sign-in accounts from ' + subject + ' are synchronised',
      authority: 'What ' + subject + ' can approve or do',
    };
    const recorded =
      predicate === 'rto-hours' || predicate === 'rpo-hours'
        ? unit('hour')
        : predicate === 'backup-retention-days'
          ? unit('day')
          : val;
    sentence =
      (Object.hasOwn(detail, predicate)
        ? detail[predicate as keyof typeof detail]
        : topic + ' for ' + subject) + (val === null ? '' : ' (listed as ' + recorded + ')');
  } else {
    switch (predicate) {
      case 'description':
        sentence = subject + ': ' + val;
        break;
      case 'authority':
        sentence = 'What ' + subject + ' can approve or do: ' + val;
        break;
      case 'restore-tested':
        sentence =
          value === true
            ? 'A restore test is recorded for ' + subject
            : value === false
              ? 'The records show no restore test for ' + subject
              : 'Restore test for ' + subject + ': ' + val;
        break;
      case 'depends-on':
        sentence = subject + ' depends on ' + val;
        break;
      case 'connects-to':
        sentence = 'There is a connection from ' + subject + ' to ' + val;
        break;
      case 'owned-by':
        sentence = 'Owner of ' + subject + ': ' + val;
        break;
      case 'supported-by':
        sentence = 'Support for ' + subject + ' comes from ' + val;
        break;
      case 'monitored-by':
        sentence = 'Monitoring for ' + subject + ' is provided by ' + val;
        break;
      case 'backup-to':
        sentence = 'Backup destination for ' + subject + ': ' + val;
        break;
      case 'access-to':
        sentence = subject + ' has access to ' + val;
        break;
      case 'identity-sync-to':
        sentence = 'Sign-in accounts are synchronised from ' + subject + ' to ' + val;
        break;
      case 'uses-data':
        sentence = 'Information used by ' + subject + ': ' + val;
        break;
      case 'payment-request-via':
        sentence = subject + ' receives payment requests through ' + val;
        break;
      case 'authorises-payments-for':
        sentence = subject + ' can authorise payments for ' + val;
        break;
      case 'diagram-link':
        sentence = 'The diagram shows a link from ' + subject + ' to ' + val;
        break;
      case 'rto-hours':
        sentence = 'Target time to resume ' + subject + ': ' + unit('hour');
        break;
      case 'rpo-hours':
        sentence = 'Maximum acceptable loss of work for ' + subject + ': ' + unit('hour');
        break;
      case 'backup-retention-days':
        sentence = 'Time backups are kept for ' + subject + ': ' + unit('day');
        break;
      default:
        sentence = topic + ' for ' + subject + ': ' + val;
    }
  }
  const note = explanation.trim();
  return (
    prefixes[status] +
    finish(sentence) +
    (!note || (val !== null && finish(note) === finish(val)) ? '' : ' ' + finish(note))
  );
}
