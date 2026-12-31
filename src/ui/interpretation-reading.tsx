import type {
  ActionAssessment,
  InterpretationInput,
  InterpretationOutput,
} from '../contracts/interpretation.js';
import './interpretation-reading.css';

export const coverageWords = {
  present: 'Covered',
  partial: 'Partly covered',
  missing: 'Not covered',
  unclear: 'Unclear',
};
export const quoteFields = {
  actions: 'Actions',
  rationale: 'Reason for the decision',
  informationRequests: 'Questions from the team',
};
export const riskLabels = {
  'unverified-team-claim': 'Unverified team claim',
  'unresolved-disagreement': 'Unresolved disagreement',
  'ai-directed-instruction': 'Text telling the AI what to do',
};

export function EvidenceQuotes({ evidence }: { evidence: ActionAssessment['evidence'] }) {
  if (evidence === 'no supporting text') return <p className="muted">No supporting text cited.</p>;
  return evidence.map(({ field, quote }, i) => (
    <blockquote className="assessment-quote" key={i}>
      <cite>{quoteFields[field]}</cite>
      <q>{quote}</q>
    </blockquote>
  ));
}

export function AssessmentReading({
  input,
  output,
  reviewed,
}: {
  input: InterpretationInput;
  output: InterpretationOutput;
  reviewed: boolean;
}) {
  return (
    <div className="assessment-reading">
      <h4>What the team said</h4>
      <blockquote className="preserve-lines">{input.response.actions}</blockquote>
      <p className="muted">The reply does not prove that anyone carried out an action.</p>
      <h4>{reviewed ? 'Reviewed coverage' : 'Suggested coverage'}</h4>
      <ul aria-label="Coverage by action">
        {output.actions.map(({ actionKey, label, evidence }) => (
          <li key={actionKey}>
            <strong data-coverage={label}>{coverageWords[label]}</strong>
            <div>
              <strong>{input.expectedActions.find((a) => a.key === actionKey)?.text}</strong>
              <EvidenceQuotes evidence={evidence} />
            </div>
          </li>
        ))}
      </ul>
      {output.actions.some((a) => a.label === 'partial') && (
        <p className="muted">Which part of each partly covered action still needs an answer?</p>
      )}
      {output.risks.map((risk, index) => (
        <div className="interpretation-open-checks" key={index}>
          <strong>{riskLabels[risk.kind]}</strong>
          <EvidenceQuotes evidence={risk.evidence} />
        </div>
      ))}
      <details>
        <summary>Quotes about the decision and the reason</summary>
        <strong>Decision</strong>
        <EvidenceQuotes evidence={output.summary.decision} />
        <strong>Reason</strong>
        <EvidenceQuotes evidence={output.summary.rationale} />
      </details>
    </div>
  );
}
