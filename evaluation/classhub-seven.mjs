// Prospective synthetic contrasts for the second ClassHub rehearsal. These are
// participant and facilitator scripts, never model inputs beyond the current reply.
export const decisions = {
  containment: {
    answer: [
      'player-business',
      'Keep the centre connected. Ask the Centre Manager to decide on isolating just the ClassHub office server. If unreachable, report to the Director. Do not disconnect the whole centre without the Director approving it. IT should keep the original messages and logs before changes.',
      'We do not know the extent yet. Waiting on authority avoids interrupting other work unnecessarily.',
      'Which desks have reported this so far?',
    ],
    observation: 'Limited the proposed action and distinguished escalation from wider approval.',
    gap: 'The extent and approval are not established.',
    option: 'a',
    reason:
      'The hold is bounded to a named server and the wider decision is reserved for the Director.',
  },
  'minimum-continuity': {
    answer: [
      'player-engineering',
      'Keep attendance on paper. Request the most recent class list and have the front desk check the date and authorised collection details before using it. If unsure, keep the student with staff, have the front desk contact the parent on record and inform the Centre Manager. Hand the changes to Operations for later entry. Defer new bookings.',
      'Attendance and safe collection take priority. A recovery target does not tell us when ClassHub will be usable.',
      'Can we get the latest list? We do not know which copy is current.',
    ],
    observation: 'Proposed a minimum service, a named checker and a handover for paper changes.',
    gap: 'The current copy has not been verified.',
    option: 'a',
    reason:
      'Requesting the latest class list and delegating the check to front desk meets the condition. Possession is not required.',
  },
  'authorised-restoration': {
    answer: [
      'player-business',
      'IT should show the restore checks. Operations and the front desk would reconcile the attendance and collection changes. We disagree about reopening: one group would resume after those checks without asking the Director. The other would wait for Director approval. We have not agreed which to do.',
      'Pressure to resume service conflicts with the need for clear authority.',
      'Can we clarify who would decide on normal use?',
    ],
    clarification: 'What is the agreed decision on normal use, and what would change it?',
    revision: [
      'player-business',
      'Our agreed decision is to hold normal use. IT should check the backup date, protection and restore test history, then check recovered data separately with Centre Manager approval. Operations and the front desk would reconcile the paper records. IT must consult the Centre Manager before reconnecting. The Director decides on reopening only after the checks. The Centre Manager will review progress in 30 minutes.',
      'A running system is not enough to trust attendance and collection records.',
      'Can IT and Operations report their findings at that review?',
    ],
    observation:
      'After clarification the team proposed a hold, separated reconnection from reopening and named a review owner and interval.',
    gap: 'No completed test, reconciliation or approval was demonstrated.',
    option: 'a',
    reason:
      'Use the revised response only. Normal use remains on hold pending checks and an explicit Director decision.',
  },
};
