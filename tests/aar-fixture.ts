import type { AarOutput } from '../src/contracts/aar.js';
import type { RecordReportView } from '../src/contracts/record-report.js';

export function originalResponseSuggestions() {
  return {
    decisions: {
      round1: 'proposal',
      round2: 'undecided',
      round3: 'proposal',
      round4: 'proposal',
      round5: 'proposal',
    },
    checks: {
      round1: 'What evidence of a test can the team check?',
      round2: 'Is a test result available for review?',
      round3: 'Who can obtain the test evidence?',
      round4: 'Which test records are still needed?',
      round5: 'What result would be needed before returning to use?',
    },
  };
}

export function responseSuggestions() {
  return {
    ...originalResponseSuggestions(),
    support: {
      round1: 'none',
      round2: 'none',
      round3: 'none',
      round4: 'none',
      round5: 'none',
    },
  };
}

export function questionableAar(snapshot: RecordReportView): AarOutput {
  const draft = fakeAar(snapshot);
  const excerpt = draft.objectives[0]!.strengths[0]!.evidence[0]!;
  excerpt.quote = 'reconnection; review at 13:30.';
  const gap = draft.objectives[1]!.areasForImprovement[0]!;
  const reference = gap.evidence[0]!;
  gap.category = 'facilitator-observation';
  reference.field = 'observations';
  reference.quote = snapshot.report.records
    .find((r) => r.id === reference.recordId)!
    .fields.find((f) => f.label === reference.field)!.value;
  const action = draft.improvementActions[0]!;
  action.proposal = 'Clarify the facilitator observation.';
  draft.improvementActions.push({
    ...action,
    id: 'proposal-2',
    proposal: 'Record that the restore test succeeded.',
  });
  return draft;
}

export function fakeAar(snapshot: RecordReportView): AarOutput {
  return {
    scope: 'discussion-only',
    objectives: snapshot.report.objectives.map((objective, index) => {
      const response = snapshot.report.records.find(
        (r) => r.kind === 'response' && objective.positions.includes(r.position!),
      )!;
      const disposition = snapshot.report.records.find(
        (r) => r.kind === 'disposition' && objective.positions.includes(r.position!),
      )!;
      return {
        objectiveId: objective.id,
        strengths: [
          {
            id: 'strength-' + index,
            category: 'team-decision',
            evidence: [
              {
                recordId: response.id,
                field: 'actions',
                quote: response.fields.find((f) => f.label === 'actions')!.value,
              },
            ],
          },
        ],
        areasForImprovement: [
          {
            id: 'gap-' + index,
            category: 'origin-not-established',
            evidence: [
              {
                recordId: disposition.id,
                field: 'unresolvedGaps',
                quote: disposition.fields.find((f) => f.label === 'unresolvedGaps')!.value,
              },
            ],
          },
        ],
      };
    }),
    improvementActions: [
      {
        id: 'proposal-1',
        findingIds: ['gap-0'],
        proposal: 'Define the evidence needed for a future decision.',
        owner: '',
        status: 'proposed',
      },
    ],
  };
}
