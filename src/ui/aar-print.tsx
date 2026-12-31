import { useEffect, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer } from 'lucide-react';
import type { AarFinding, AarView } from '../contracts/aar.js';
import type { RecordReportView, ReportRecord } from '../contracts/record-report.js';
import {
  pairedFindingLabel,
  relatedReplySource,
  replyCoverage,
  responseLimits,
  supersededEvidence,
} from '../contracts/aar-review-checks.js';
import {
  isResponseDraft,
  responseDraftMethod,
  supportingNotes,
} from '../contracts/aar-responses.js';
import { citationFields, numberedFindings } from './aar-draft.js';
import { date } from './exercise-format.js';
import { recordFieldLabel, recordTitles, reviewDecision } from '../contracts/record-language.js';
import './aar-print.css';

type Props = {
  view: AarView;
  snapshot: RecordReportView;
  people: { id: string; name: string }[];
};
const origin: Record<AarFinding['category'], string> = {
  'team-decision': 'Team proposal',
  'facilitator-observation': 'Facilitator observation',
  'reviewed-analysis': 'Reviewed analysis',
  'profile-gap': 'Open in the organisation records',
  'exercise-gap': 'Exercise design limitation',
  'origin-not-established': 'Reason for the gap not established',
};

function field(record: ReportRecord | undefined, label: string) {
  return record?.fields.find((f) => f.label === label)?.value;
}

export function AarPrint({ view, snapshot, people }: Props) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    return () => window.removeEventListener('afterprint', done);
  }, [printing]);

  const { report } = snapshot;
  const { record } = view;
  const { review } = record;
  if (
    !review?.output ||
    review.decision === 'reject' ||
    record.snapshotId !== report.id ||
    record.snapshotHash !== snapshot.hash ||
    record.runId !== report.runId ||
    record.ownerId !== report.ownerId
  )
    return null;

  function print() {
    // The browser may capture the page immediately, before a batched React update.
    flushSync(() => setPrinting(true));
    try {
      window.print();
    } catch (error) {
      setPrinting(false);
      throw error;
    }
  }
  const button = (
    <button
      type="button"
      className="icon-button"
      title="Print reviewed report"
      aria-label="Print reviewed report"
      onClick={print}
    >
      <Printer size={17} />
    </button>
  );
  if (!printing) return button;

  const output = review.output;
  const { objectives, improvementActions } = output;
  const limits = responseLimits(review.output, snapshot);
  const coverage = replyCoverage(snapshot, review.output);
  const additional = coverage.rows.filter(({ response }) =>
    review.output?.decisionContext?.includes(response.id),
  );
  const notes = supportingNotes(record.promptVersion, snapshot, review.output);
  const earlier = supersededEvidence(snapshot);
  const records = new Map(report.records.map((r) => [r.id, r]));
  const { findings, labels: number } = numberedFindings(output);
  // Number only the sources this review shows, once each in saved record order.
  const cited = new Set(findings.flatMap((f) => f.evidence.map((e) => e.recordId)));
  for (const { response } of additional) cited.add(response.id);
  for (const { id } of [...limits.values(), ...notes.values()]) cited.add(id);
  const sources = report.records.filter((r) => cited.has(r.id));
  const references = new Map(sources.map((r, i) => [r.id, '[S' + (i + 1) + ']']));
  const versions = [
    ['Exercise', report.runId],
    ['Locked package', report.packageId],
    ['Package revision', report.packageRevisionId],
    ['Package SHA-256', report.packageHash],
    ['Saved record', report.id],
    ['Saved record SHA-256', snapshot.hash],
    ['Report', record.id],
    ['Report revision', record.revision],
    ['Report SHA-256', view.hash],
  ] as const;
  const openPoint = (id: string) => {
    const note = limits.get(id);
    return note ? (
      <div key={id}>
        <p>
          <strong>Open at {note.update}: </strong>
          {note.text}
        </p>
        <p className="print-source">Facilitator review {references.get(note.id)}</p>
      </div>
    ) : null;
  };
  const decision = coverage.latest;
  const count = (kind: ReportRecord['kind']) =>
    report.records.filter((r) => r.kind === kind).length;
  const assigned = improvementActions.filter((a) => a.status === 'assigned').length;
  const boundary = records.get(report.id);

  function finding(item: AarFinding) {
    const context = pairedFindingLabel(snapshot, item);
    return (
      <div key={item.id} className="print-finding">
        <h4>
          {number.get(item.id)} / {origin[item.category]}
        </h4>
        {context && <p>{context}</p>}
        {item.evidence.map(({ recordId, field: label, quote }, i) => {
          const source = records.get(recordId)!;
          const text = field(source, label)!;
          return (
            <div key={i}>
              <p className="print-source">
                {source.position ? 'Update ' + source.position + ' / ' : ''}
                {earlier.has(recordId) && 'Earlier version, since replaced / '}
                {recordTitles[source.kind]} / {recordFieldLabel(label)} {references.get(recordId)}
              </p>
              <blockquote>{text}</blockquote>
              {text !== quote && <p className="print-excerpt">Cited excerpt: {quote}</p>}
            </div>
          );
        })}
        {[...new Set(item.evidence.map((e) => e.recordId))].map(openPoint)}
        {[...new Set(item.evidence.map((e) => e.recordId))].map((id) => {
          const note = notes.get(id);
          return (
            note && (
              <div key={id}>
                <p className="print-source">Facilitator observation {references.get(note.id)}</p>
                <blockquote>{note.text}</blockquote>
              </div>
            )
          );
        })}
      </div>
    );
  }

  return (
    <>
      {button}
      {createPortal(
        <article className="aar-print" aria-label="Reviewed after-action report">
          <header>
            <strong>After-action report / Facilitator reviewed</strong>
            <h1>{field(records.get(report.packageId), 'title') || 'Tabletop exercise'}</h1>
            <p>
              Discussion only. This record does not demonstrate actions taken or services restored.
            </p>
          </header>
          <h2>Management brief</h2>
          {decision ? (
            <>
              <p>
                Latest team reply included in the report: {decision.update}
                {coverage.uncited.has(decision.response.id) && ' (context only)'}{' '}
                {references.get(decision.response.id)}
              </p>
              <blockquote>{field(decision.response, 'actions')}</blockquote>
              {openPoint(decision.response.id)}
            </>
          ) : (
            <p>No team action is cited in this review.</p>
          )}
          <p>
            Follow-up actions: {improvementActions.length}. Assigned: {assigned}. Still proposed:{' '}
            {improvementActions.length - assigned}.
          </p>
          <h2>Exercise overview</h2>
          <p>
            Record captured {date(report.createdAt)}. Updates released: {count('release')}. Team
            response records: {count('response')}. Follow-ups selected:{' '}
            {count('follow-up-selection')}. Final team replies cited: {coverage.cited} of{' '}
            {coverage.total} in findings.
            {coverage.uncited.size > 0 &&
              ' Not cited directly in findings: ' + [...coverage.uncited.values()].join(', ') + '.'}
          </p>
          <h2>Method and limits</h2>
          {isResponseDraft(record.promptVersion) && record.proposal && (
            <p>
              The initial draft used the five final team responses and their facilitator reviews,
              not the full exercise record. {responseDraftMethod(record.promptVersion)} Later
              decisions may resolve earlier open points. The facilitator made the review decision.
            </p>
          )}
          <p>
            Findings are grouped by exercise objective and quote the saved records. Counts describe
            the discussion, not performance. {field(boundary, 'practiceLimit')}{' '}
            {field(boundary, 'clarificationLimit')}{' '}
            {!count('debrief') && 'No debrief was recorded in this copy.'}
          </p>
          {!!additional.length && (
            <section>
              <h2>Decision context</h2>
              <p>Additional closing statements from the saved record. These are not ratings.</p>
              {additional.map(({ response, update }) => (
                <div key={response.id}>
                  <p className="print-source">
                    {update} / Team response {references.get(response.id)}
                  </p>
                  {citationFields(response).map(
                    ({ label, value }) =>
                      value.trim() && (
                        <blockquote key={label}>
                          <strong>{recordFieldLabel(label)}: </strong>
                          {value}
                        </blockquote>
                      ),
                  )}
                  {openPoint(response.id)}
                </div>
              ))}
            </section>
          )}
          <h2>Findings by objective</h2>
          {objectives.map((o, i) => {
            const gaps = o.areasForImprovement.filter((f) => f.category !== 'exercise-gap');
            const limits = o.areasForImprovement.filter((f) => f.category === 'exercise-gap');
            return (
              <section key={o.objectiveId}>
                <h3>
                  {i + 1}. {report.objectives[i]!.text}
                </h3>
                {!!o.strengths.length && (
                  <>
                    <strong>Strengths</strong>
                    {o.strengths.map(finding)}
                  </>
                )}
                {!!gaps.length && (
                  <>
                    <strong>Areas for improvement</strong>
                    {gaps.map(finding)}
                  </>
                )}
                {!!limits.length && (
                  <>
                    <strong>Exercise design, not team performance</strong>
                    {limits.map(finding)}
                  </>
                )}
                {!o.strengths.length && !o.areasForImprovement.length && (
                  <p>No finding selected.</p>
                )}
              </section>
            );
          })}
          <h2>Improvement plan</h2>
          {!improvementActions.length && <p>No improvement action selected.</p>}
          {improvementActions.map((action, i) => {
            const related = relatedReplySource(snapshot, output, action);
            return (
              <section className="print-action" key={action.id}>
                <h4>
                  Action {i + 1} / {action.findingIds.map((id) => number.get(id)).join(', ')}
                </h4>
                <p>{action.proposal}</p>
                {related && (
                  <p>
                    Related: {related.update} / {recordFieldLabel(related.field)}{' '}
                    {references.get(related.recordId)}
                  </p>
                )}
                <p>
                  {action.status === 'assigned'
                    ? 'Assigned to ' +
                      (people.find((p) => p.id === action.owner)?.name ?? action.owner) +
                      ' / Due ' +
                      action.dueDate
                    : 'Proposed / Unassigned / No due date'}
                </p>
              </section>
            );
          })}
          {!!assigned && <p>Assignment does not establish completion or verification.</p>}
          <h2>Facilitator review</h2>
          <p>
            {reviewDecision[review.decision]} / {date(review.recordedAt)}
          </p>
          <blockquote>{review.notes}</blockquote>
          <footer aria-label="Source references">
            <table>
              <caption>Source references</caption>
              <thead>
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col">Record</th>
                  <th scope="col">Full record ID</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr key={source.id}>
                    <th scope="row">{references.get(source.id)}</th>
                    <td>
                      {source.position ? 'Update ' + source.position + ' / ' : ''}
                      {recordTitles[source.kind]}
                    </td>
                    <td>
                      <code>{source.id}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <table className="print-versions">
              <caption>Saved versions</caption>
              <tbody>
                {versions.map(([label, value]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>
                      <code>{value}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </footer>
        </article>,
        document.body,
      )}
    </>
  );
}
