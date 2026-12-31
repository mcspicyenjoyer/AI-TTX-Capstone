import { ListChecks } from 'lucide-react';
import type { AarFinding, ReviewedAarOutput } from '../contracts/aar.js';
import { closedReleases, teamStatementFields } from '../contracts/aar-review-checks.js';
import type { RecordReportView, ReportRecord } from '../contracts/record-report.js';
import { recordFieldLabel } from '../contracts/record-language.js';
import { Citation } from './record-citation.js';

type Section = 'strengths' | 'areasForImprovement';
const field = (record: ReportRecord, name: string) =>
  record.fields.find((f) => f.label === name)?.value;

// The simple editor starts with an empty manual review. Only the facilitator
// decides what to include. Cite the complete closing fields, not earlier replies.
function rows(snapshot: RecordReportView) {
  const result = [];
  for (const { release, disposition, response } of closedReleases(snapshot)) {
    if (!release?.position || (!response && field(disposition, 'responseId') !== '[unanswered]'))
      continue;
    const source = response ?? disposition;
    const fields = response ? teamStatementFields : ['observations', 'unresolvedGaps'];
    const objective = snapshot.report.objectives.findIndex((o) =>
      o.positions.includes(release.position!),
    );
    if (objective === -1) continue;
    const evidence = source.fields
      .filter((f) => fields.includes(f.label) && f.value.trim())
      .map((f) => ({ recordId: source.id, field: f.label, quote: f.value }));
    if (!evidence.length) continue;
    const option = field(release, 'followUpOption');
    const name =
      'update ' + release.position + (option ? ' follow-up ' + option.toUpperCase() : '');
    result.push({ source, release, disposition, objective, evidence, name });
  }
  return result;
}

export function GuidedFindings({
  snapshot,
  output,
  update,
  details,
}: {
  snapshot: RecordReportView;
  output: ReviewedAarOutput;
  update: (next: ReviewedAarOutput) => void;
  details: () => void;
}) {
  const debriefs = snapshot.report.records.filter((r) => r.kind === 'debrief');
  return (
    <section aria-label="Findings from the discussion" className="guided-findings">
      <h3>Which decisions belong in the report?</h3>
      {debriefs.length > 0 && (
        <details>
          <summary>Debrief notes</summary>
          {debriefs.map((r) => (
            <div key={r.id}>
              {r.fields
                .filter(
                  (f) =>
                    [
                      'participantFeedback',
                      'facilitatorObservations',
                      'exerciseDesignNotes',
                    ].includes(f.label) && f.value.trim(),
                )
                .map((f) => (
                  <p className="preserve-lines" key={f.label}>
                    <strong>{recordFieldLabel(f.label)}:</strong> {f.value}{' '}
                    <Citation id={r.id} label="Debrief" />
                  </p>
                ))}
            </div>
          ))}
        </details>
      )}
      {rows(snapshot).map(({ source, release, disposition, objective, evidence, name }) => {
        const group = output.objectives[objective]!;
        const fromHere = (f: AarFinding) => f.evidence[0]?.recordId === source.id;
        const strength = group.strengths.find(fromHere);
        const finding = strength ?? group.areasForImprovement.find(fromHere);
        const action =
          finding && output.improvementActions.find((a) => a.findingIds.includes(finding.id));
        const answered = source.kind === 'response';
        const title = field(release, 'title');
        const notAssessed = field(release, 'notAssessed');
        function choose(selection: Section | '') {
          if (action && !window.confirm('Remove the proposed improvement linked to this finding?'))
            return;
          const next = structuredClone(output);
          if (action)
            next.improvementActions = next.improvementActions.filter((a) => a.id !== action.id);
          const target = next.objectives[objective]!;
          target.strengths = target.strengths.filter((f) => !fromHere(f));
          target.areasForImprovement = target.areasForImprovement.filter((f) => !fromHere(f));
          if (selection)
            target[selection].push({
              id: finding?.id ?? 'finding-' + crypto.randomUUID(),
              category: answered ? 'team-decision' : 'facilitator-observation',
              evidence,
            });
          update(next);
        }
        function propose(proposal: string) {
          if (!finding) return;
          const next = structuredClone(output);
          const existing = next.improvementActions.find((a) => a.id === action?.id);
          if (!proposal)
            next.improvementActions = next.improvementActions.filter((a) => a.id !== existing?.id);
          else if (existing) existing.proposal = proposal;
          else
            next.improvementActions.push({
              id: 'action-' + crypto.randomUUID(),
              findingIds: [finding.id],
              proposal,
              status: 'proposed',
              owner: '',
            });
          update(next);
        }
        return (
          <section className="guided-finding" key={source.id} aria-label={'Evidence for ' + name}>
            <div>
              <h4>
                {name[0]!.toUpperCase() + name.slice(1)}: {title}{' '}
                <Citation id={source.id} label={answered ? 'Team reply' : 'Facilitator note'} />
              </h4>
              {!answered && <p>No team reply was recorded.</p>}
              {notAssessed && <p className="assessment-scope preserve-lines">{notAssessed}</p>}
              {evidence.map(({ field: key, quote }) => (
                <p key={key} className="preserve-lines">
                  <strong>{recordFieldLabel(key)}:</strong> {quote}
                </p>
              ))}
              {answered && (
                <details>
                  <summary>Facilitator review</summary>
                  <p className="preserve-lines">
                    {field(disposition, 'observations')}{' '}
                    <Citation id={disposition.id} label="Review" />
                  </p>
                  {field(disposition, 'unresolvedGaps') && (
                    <p className="preserve-lines">
                      Still open: {field(disposition, 'unresolvedGaps')}
                    </p>
                  )}
                </details>
              )}
            </div>
            <div>
              <label>
                Finding for {name}
                <select
                  value={strength ? 'strengths' : finding ? 'areasForImprovement' : ''}
                  onChange={(e) => choose(e.target.value as Section | '')}
                >
                  <option value="">Not included</option>
                  <option value="strengths" disabled={group.strengths.length >= 4 && !strength}>
                    What went well
                  </option>
                  <option
                    value="areasForImprovement"
                    disabled={group.areasForImprovement.length >= 4 && (!finding || !!strength)}
                  >
                    For improvement
                  </option>
                </select>
              </label>
              {finding && !strength && (
                <label>
                  Proposed improvement for {name}
                  <textarea
                    rows={3}
                    maxLength={800}
                    aria-label={'Proposed improvement for ' + name}
                    value={action?.proposal ?? ''}
                    disabled={!action && output.improvementActions.length >= 12}
                    onChange={(e) => propose(e.target.value)}
                  />
                  <span className="muted">Optional. No owner assigned.</span>
                </label>
              )}
            </div>
          </section>
        );
      })}
      <button type="button" className="secondary" onClick={details}>
        <ListChecks size={16} /> Review the details
      </button>
    </section>
  );
}
