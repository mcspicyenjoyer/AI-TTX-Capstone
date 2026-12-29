import { Check, Link2, Pencil, TextQuote } from 'lucide-react';
import type { ReviewedAarOutput } from '../contracts/aar.js';
import type { AarCheck, ConfirmedLink } from '../contracts/aar-review-checks.js';

type Props = {
  issues: AarCheck[];
  output: ReviewedAarOutput;
  update: (draft: ReviewedAarOutput) => void;
  confirm: (link: ConfirmedLink) => void;
  edit: (index: number) => void;
};

export function AarChecks({ issues, output, update, confirm, edit }: Props) {
  if (!issues.length) return null;
  const improvements = output.objectives.flatMap((o) => o.areasForImprovement);
  const findings = [...improvements, ...output.objectives.flatMap((o) => o.strengths)];
  return (
    <section className="aar-checks" aria-label="Evidence checks">
      <h3>Check before accepting ({issues.length})</h3>
      {issues.map((issue) => {
        if (issue.kind === 'context' || issue.kind === 'revision') {
          const finding = findings.find((f) => f.id === issue.findingId)!;
          const evidence = finding.evidence[issue.index]!;
          return (
            <div key={JSON.stringify([finding.id, issue.index])}>
              <p>{issue.message}</p>
              <p>
                Excerpt: <q>{evidence.quote}</q>
              </p>
              {issue.kind === 'revision' && <strong>Final wording</strong>}
              <blockquote className="aar-quote">{issue.context || 'No text recorded.'}</blockquote>
              {issue.context.trim() && issue.context.length <= 3000 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    const next = structuredClone(output);
                    const target = next.objectives
                      .flatMap((o) => [...o.strengths, ...o.areasForImprovement])
                      .find((f) => f.id === finding.id)!;
                    const entry = target.evidence[issue.index]!;
                    if (issue.kind === 'revision') entry.recordId = issue.finalId;
                    entry.quote = issue.context;
                    update(next);
                  }}
                >
                  <TextQuote size={16} />
                  {issue.kind === 'revision' ? 'Use final wording' : 'Use full sentence'}
                </button>
              )}
            </div>
          );
        }
        const index = output.improvementActions.findIndex((a) => a.id === issue.actionId);
        const action = output.improvementActions[index]!;
        const label = (id: string) =>
          improvements.find((f) => f.id === id)!.evidence.map((e, i) => <q key={i}>{e.quote}</q>);
        return (
          <div key={action.id}>
            <p>
              <strong>Action {index + 1}:</strong> {action.proposal}
            </p>
            <p>{issue.message}</p>
            {issue.kind === 'outcome' ? (
              <button type="button" className="secondary" onClick={() => edit(index)}>
                <Pencil size={16} />
                Edit action {index + 1}
              </button>
            ) : (
              <>
                <p>
                  Shared words with the suggested finding: <q>{issue.sharedWords}</q>.
                </p>
                <p>Current finding: {label(issue.findingId)}</p>
                <p>Suggested finding: {label(issue.suggestedId)}</p>
                <div className="run-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      const next = structuredClone(output);
                      next.improvementActions[index]!.findingIds = [issue.suggestedId];
                      update(next);
                    }}
                  >
                    <Link2 size={16} />
                    Use suggested finding
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => confirm({ actionId: action.id, findingId: issue.findingId })}
                  >
                    <Check size={16} />
                    Keep current link
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
