import type { AarRecord } from './aar.js';
import type { ReportRecord } from './record-report.js';

export const recordTitles: Record<ReportRecord['kind'], string> = {
  boundary: 'What this record covers',
  run: 'Exercise',
  package: 'Approved exercise materials',
  step0: 'Team contact check (withdrawn)',
  release: 'Update sent',
  response: 'Team response',
  disposition: 'Facilitator review',
  closure: 'Update closed',
  completion: 'Exercise completed',
  activity: 'Activity',
  interpretation: 'Reviewed response analysis',
  clarification: 'Facilitator answer',
  debrief: 'Debrief',
  'follow-up-selection': 'Follow-up chosen',
};

const fields: Record<string, string> = {
  actions: 'What the team decided',
  rationale: 'Reason',
  informationRequests: 'What the team needed to know',
  observations: 'What the facilitator noted',
  unresolvedGaps: 'What was still open',
  decision: 'Decision',
  grouping: 'How updates are grouped',
  clarificationLimit: 'Which answers were recorded',
  evidenceLimit: 'What the discussion can show',
  practiceLimit: 'Basis of the exercise',
  clockPolicy: 'How exercise time is calculated',
  snapshotPolicy: 'What changes after capture',
  fictionalExerciseClock: 'Exercise time',
  recipientIds: 'Recipients',
  knowledge: 'Basis for the answer',
  assessedResponseId: 'Response reviewed',
  participantFeedback: 'What participants said (facilitator summary)',
  facilitatorObservations: 'What the facilitator observed',
  exerciseDesignNotes: 'Limits of the exercise materials',
  releasedProfileGaps: 'Number of open questions from the organisation records',
  reviewedInterpretations: 'Response reviews included',
  excludedUnreviewedInterpretations: 'Draft reviews left out',
  excludedStaleInterpretations: 'Reviews of earlier responses left out',
  followUpOf: 'Follow-up to',
  followUpOption: 'Follow-up option',
  followUpTrigger: 'When this follow-up is chosen',
  teamResponse: 'Team response',
  chosenInjectId: 'Follow-up chosen',
  chosenTitle: 'Follow-up title',
  parentReleaseId: 'After this update',
  recommendation: 'Response analysis recommendation',
};

// Only labels are formatted. Quotations, record keys and link targets remain verbatim.
export function recordFieldLabel(label: string): string {
  if (fields[label]) return fields[label];
  if (/^releasedProfileGap\.\d+$/.test(label))
    return 'Open question from the organisation records ' + label.split('.')[1];
  if (label.startsWith('delivery.')) return 'Message sent to ' + label.slice(9);
  const words = label.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[.-]/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const draftStatus: Record<AarRecord['status'], string> = {
  queued: 'Waiting to start',
  running: 'Being drafted',
  ready: 'AI draft ready',
  failed: 'AI draft unavailable',
  manual: 'Manual draft',
};
export const reviewDecision: Record<NonNullable<AarRecord['review']>['decision'], string> = {
  accept: 'Accepted',
  edit: 'Edited and saved',
  reject: 'Rejected',
  override: 'Manual report submitted',
};
