import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Quote,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Static } from '@sinclair/typebox';
import {
  AarListSchema,
  AarViewSchema,
  WorksheetSchema,
  findingCategories,
  reviewVersion,
  type AarFinding,
  type AarView,
  type ImprovementAction,
  type ReviewedAarOutput,
} from '../contracts/aar.js';
import type { RecordReportView } from '../contracts/record-report.js';
import {
  checksClosingDecisions,
  checksReviewTiming,
  finalResponses,
  isResponseDraft,
  responseDraftMethod,
  localResponsesVersion,
  supportingNotes,
} from '../contracts/aar-responses.js';
import {
  citationFields,
  findingDefault,
  numberedFindings,
  sourceFits,
  startFollowUp,
} from './aar-draft.js';
import { ApiError, request } from './api.js';
import { useAiReview } from './ai-review.js';
import { date } from './exercise-format.js';
import { useCanLeave, useUnsavedGuard } from './unsaved-guard.js';
import { Citation } from './record-citation.js';
import {
  aarReviewChecks,
  hasOpenPoint,
  openPointLinks,
  pairedFindingLabel,
  relatedReplySource,
  replyCoverage,
  responseLimits,
  sameLink,
  supersededEvidence,
  type ConfirmedLink,
  type OpenPointLink,
  type ResponseLimit,
} from '../contracts/aar-review-checks.js';
import { AarChecks } from './aar-checks.js';
import { GuidedFindings } from './guided-findings.js';
import { AarPrint } from './aar-print.js';
import './report.css';

import {
  recordFieldLabel,
  recordTitles,
  draftStatus,
  reviewDecision,
} from '../contracts/record-language.js';

const categoryLabels: Record<AarFinding['category'], string> = {
  'team-decision': 'Team decisions',
  'facilitator-observation': 'Facilitator observations',
  'reviewed-analysis': 'Reviewed analysis of a team response',
  'profile-gap': 'Questions already open in the organisation records',
  'exercise-gap': 'Information missing from the exercise materials',
  'origin-not-established': 'The reason for this gap is unclear',
};
function Finding({
  value,
  reference,
  snapshot,
  positions,
  limits,
  notes,
  move,
  strength,
  earlier,
  finalReplies,
  editing,
  onChange,
  remove,
}: {
  value: AarFinding;
  reference: string;
  snapshot: RecordReportView;
  positions: number[];
  limits: ReturnType<typeof responseLimits>;
  notes: ReturnType<typeof supportingNotes>;
  move?: () => void;
  strength: boolean;
  earlier: ReturnType<typeof supersededEvidence>;
  finalReplies?: ReadonlySet<string>;
  editing: boolean;
  onChange: (value: AarFinding) => void;
  remove: () => void;
}) {
  const sources = editing
    ? snapshot.report.records.filter((r) => sourceFits(r, value.category, positions, finalReplies))
    : [];
  const context = pairedFindingLabel(snapshot, value);
  return (
    <div className="aar-finding" data-finding-id={value.id}>
      {editing ? (
        <div className="run-actions">
          <strong>{reference}</strong>
          <select
            aria-label="Finding category"
            value={value.category}
            onChange={(e) =>
              onChange({ ...value, category: e.target.value as AarFinding['category'] })
            }
          >
            {findingCategories
              .filter(
                (key) =>
                  !strength ||
                  !['profile-gap', 'exercise-gap', 'origin-not-established'].includes(key),
              )
              .map((key) => (
                <option key={key} value={key}>
                  {categoryLabels[key]}
                </option>
              ))}
          </select>
          {move && (
            <button
              type="button"
              className="icon-button"
              onClick={move}
              title={strength ? 'Move to areas for improvement' : 'Move to strengths'}
            >
              {strength ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
            </button>
          )}
          <button type="button" className="icon-button" title="Remove finding" onClick={remove}>
            <Trash2 size={16} />
          </button>
        </div>
      ) : (
        <h5>
          {reference} / {categoryLabels[value.category]}
        </h5>
      )}
      {context && <p>{context}</p>}
      {value.evidence.map((evidence, index) => {
        const record = snapshot.report.records.find((r) => r.id === evidence.recordId);
        const original = record?.fields.find((f) => f.label === evidence.field)?.value;
        const available = record && sources.includes(record);
        function setQuote(quote: string) {
          onChange({
            ...value,
            evidence: value.evidence.map((item, i) => (i === index ? { ...item, quote } : item)),
          });
        }
        return (
          <div key={index} className="aar-evidence">
            {earlier.has(evidence.recordId) && <strong>Earlier version, since replaced</strong>}
            {editing ? (
              <>
                <label>
                  Record
                  <select
                    value={available ? evidence.recordId : ''}
                    onChange={(e) => {
                      const source = sources.find((r) => r.id === e.target.value)!;
                      const fields = citationFields(source);
                      const initial =
                        fields.find((f) =>
                          ['actions', 'observations', 'rationale', 'notes'].includes(f.label),
                        ) ?? fields[0]!;
                      onChange({
                        ...value,
                        evidence: value.evidence.map((item, i) =>
                          i === index
                            ? { recordId: source.id, field: initial.label, quote: '' }
                            : item,
                        ),
                      });
                    }}
                  >
                    {!available && (
                      <option value="" disabled>
                        {sources.length
                          ? 'Choose a record for this category'
                          : 'No matching record. Choose another category.'}
                      </option>
                    )}
                    {sources.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.position ? `Update ${r.position} / ` : ''}
                        {recordTitles[r.kind]} / {r.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Field
                  <select
                    value={evidence.field}
                    disabled={!available}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        evidence: value.evidence.map((item, i) =>
                          i === index ? { ...item, field: e.target.value, quote: '' } : item,
                        ),
                      })
                    }
                  >
                    {record &&
                      citationFields(record).map((f) => (
                        <option key={f.label} value={f.label}>
                          {recordFieldLabel(f.label)}
                        </option>
                      ))}
                  </select>
                </label>
                <details>
                  <summary>Original record text</summary>
                  <p className="aar-quote">{original}</p>
                </details>
                <label>
                  Exact excerpt
                  <textarea
                    disabled={!available}
                    rows={3}
                    maxLength={3000}
                    value={evidence.quote}
                    onChange={(e) => setQuote(e.target.value)}
                  />
                </label>
                {available && evidence.quote.trim() && !original?.includes(evidence.quote) && (
                  <p role="status">The excerpt does not match this field.</p>
                )}
                {available && original?.trim() && original.length <= 3000 && (
                  <button
                    type="button"
                    className="secondary"
                    disabled={original === evidence.quote}
                    onClick={() => setQuote(original)}
                  >
                    <Quote size={16} />
                    Use full field
                  </button>
                )}
                <button
                  type="button"
                  className="icon-button"
                  title="Remove excerpt"
                  disabled={value.evidence.length === 1}
                  onClick={() =>
                    onChange({ ...value, evidence: value.evidence.filter((_, i) => i !== index) })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </>
            ) : (
              <>
                <blockquote className="aar-quote">{evidence.quote}</blockquote>
                {original && original !== evidence.quote && (
                  <details>
                    <summary>Full record text</summary>
                    <p className="aar-quote">{original}</p>
                  </details>
                )}
                <p className="muted">
                  {record?.position ? 'Update ' + record.position + ' / ' : ''}
                  {recordFieldLabel(evidence.field)} <Citation id={evidence.recordId} />
                </p>
              </>
            )}
          </div>
        );
      })}
      {[...new Set(value.evidence.map((e) => e.recordId))].map((id) => (
        <OpenPoint key={id} note={limits.get(id)} />
      ))}
      {[...new Set(value.evidence.map((e) => e.recordId))].map((id) => {
        const note = notes.get(id);
        return (
          note && (
            <p key={id} className="aar-quote">
              <strong>Facilitator observation: </strong>
              {note.text} <Citation id={note.id} />
            </p>
          )
        );
      })}
      {editing && (
        <button
          type="button"
          className="icon-button"
          title="Add excerpt"
          disabled={value.evidence.length >= 4}
          onClick={() =>
            onChange({
              ...value,
              evidence: [...value.evidence, { ...value.evidence[0]!, quote: '' }],
            })
          }
        >
          <Plus size={16} />
        </button>
      )}
    </div>
  );
}
type Person = { id: string; name: string };

function OpenPoint({ note }: { note: ResponseLimit | undefined }) {
  return note ? (
    <p>
      <strong>Open at {note.update}: </strong>
      {note.text} <Citation id={note.id} />
    </p>
  ) : null;
}

// Compare requests across objectives without treating them as evidence for
// another objective or adding unselected material to the reviewed report.
function QuestionsByUpdate({
  rows,
  points,
  onFollowUp,
  output,
}: {
  rows: ReturnType<typeof replyCoverage>['rows'];
  points: OpenPointLink[];
  onFollowUp: ((point: OpenPointLink) => void) | undefined;
  output: ReviewedAarOutput;
}) {
  const questions = rows.flatMap(({ response, disposition, update }) => {
    const request = response.fields.find((f) => f.label === 'informationRequests')?.value;
    const open = points.find((p) => p.recordId === disposition.id);
    return request?.trim() || open
      ? [{ update, request, open, team: response.id, note: disposition.id }]
      : [];
  });
  if (!questions.length) return null;
  const unlinked = points.filter((p) => !p.linked).length;
  return (
    <details className="aar-questions">
      <summary>
        Team requests and open points by update
        {unlinked > 0 && ' / Without a linked proposal: ' + unlinked}
      </summary>
      {questions.map(({ update, request, open, team, note }) => (
        <div key={team}>
          <h4>{update}</h4>
          {request?.trim() && (
            <p className="aar-quote">
              <Citation id={team} label="Team request" />: {request}
            </p>
          )}
          {open && (
            <p className="aar-quote">
              <Citation id={note} label="Open at the time" />: {open.gap}
            </p>
          )}
          {open && !open.linked && (
            <p>
              <strong>No linked proposal.</strong>{' '}
              {onFollowUp && (
                <button
                  type="button"
                  className="secondary"
                  disabled={
                    !open.pending &&
                    (output.improvementActions.length >= 12 ||
                      (!open.findingId &&
                        output.objectives.find((o) => o.objectiveId === open.objectiveId)
                          ?.areasForImprovement.length === 4))
                  }
                  onClick={() => onFollowUp(open)}
                >
                  {open.pending ? <Pencil size={15} /> : <Plus size={15} />}
                  {open.pending ? 'Finish proposal' : 'Add follow-up'} for {update}
                </button>
              )}
            </p>
          )}
        </div>
      ))}
    </details>
  );
}

// Highlight cited fields in exercise order, not the order chosen by the draft author.
// Use the whole saved field so a short excerpt cannot drop a qualification.
function ExecutiveSummary({
  output,
  snapshot,
  limits,
  earlier,
  responses,
  coverage,
}: {
  output: ReviewedAarOutput;
  snapshot: RecordReportView;
  limits: ReturnType<typeof responseLimits>;
  earlier: ReturnType<typeof supersededEvidence>;
  responses: boolean;
  coverage: ReturnType<typeof replyCoverage>;
}) {
  const { report } = snapshot;
  const records = new Map(report.records.map((record) => [record.id, record]));
  const improvements = output.objectives.flatMap((o) => o.areasForImprovement);
  function latestGap() {
    // A later open point takes precedence over an observation from an earlier decision.
    const preferred = responses ? 'unresolvedGaps' : 'observations';
    const cited = new Map<string, string>();
    for (const { evidence } of improvements) {
      for (const { recordId, field } of evidence) {
        if (field !== 'unresolvedGaps' && field !== 'observations') continue;
        if (field === preferred || !cited.has(recordId)) cited.set(recordId, field);
      }
    }
    const id = report.timeline.findLast(
      (key) => cited.has(key) && !earlier.has(key) && records.get(key)?.kind === 'disposition',
    );
    return id ? excerpt(id, cited.get(id)!) : null;
  }
  function excerpt(id: string, field: string, label?: string) {
    const record = records.get(id);
    const text = record && record.fields.find((f) => f.label === field)?.value;
    return record && text ? (
      <>
        <blockquote className="aar-quote">{text}</blockquote>
        <Citation
          id={record.id}
          label={label ?? 'Update ' + record.position + ' · ' + recordTitles[record.kind]}
        />
        <OpenPoint note={limits.get(record.id)} />
      </>
    ) : null;
  }
  const last = coverage.latest;
  const decision =
    last &&
    excerpt(
      last.response.id,
      'actions',
      last.update +
        ' · Team response' +
        (coverage.uncited.has(last.response.id) ? ' (context only)' : ''),
    );
  const gap = latestGap();
  return (
    <section className="aar-summary" aria-label="Executive summary">
      <div>
        <h3>
          {last && coverage.uncited.has(last.response.id)
            ? 'Latest team reply'
            : 'What the team proposed'}
        </h3>
        {decision ?? <p>No team action is cited in this review.</p>}
      </div>
      <div>
        <h3>For follow-up</h3>
        {gap ?? (
          <p>
            {improvements.length
              ? 'See the open points in the supporting findings.'
              : responses
                ? 'No areas for improvement selected. Check the team’s questions and your review notes before ruling out follow-up.'
                : 'No areas for improvement selected.'}
          </p>
        )}
      </div>
    </section>
  );
}

// Assigning an owner needs a due date; clearing the owner returns the action to a proposal.
function withOwner(action: ImprovementAction, owner: string, dueDate: string): ImprovementAction {
  const { id, findingIds, proposal, relatedReply } = action;
  const base = { id, findingIds, proposal, ...(relatedReply ? { relatedReply } : {}) };
  return owner
    ? { ...base, status: 'assigned', owner, dueDate }
    : { ...base, status: 'proposed', owner: '' };
}
function AarReview({
  view,
  snapshot,
  people,
  disabled,
  submit,
  guided,
  onFinish,
}: {
  view: AarView;
  snapshot: RecordReportView;
  people: Person[];
  disabled: boolean;
  submit: (suffix: string, body: Record<string, unknown>) => void;
  guided: boolean;
  onFinish?: () => void;
}) {
  const record = view.record;
  const responses = isResponseDraft(record.promptVersion);
  const boundary = snapshot.report.records.find((r) => r.kind === 'boundary');
  const practice = boundary?.fields.find((f) => f.label === 'practiceLimit')?.value;
  const initial: ReviewedAarOutput = record.review?.output ??
    record.proposal ?? {
      scope: 'discussion-only',
      objectives: snapshot.report.objectives.map((o) => ({
        objectiveId: o.id,
        strengths: [],
        areasForImprovement: [],
      })),
      improvementActions: [],
    };
  const [output, replaceOutput] = useState(structuredClone(initial)),
    [editing, setEditing] = useState(!record.proposal && !record.review?.output),
    [notes, setNotes] = useState('');
  const savedLinks = record.review?.confirmedLinks ?? [];
  const [confirmedLinks, setLinks] = useState<ConfirmedLink[]>(savedLinks);
  const [detailed, setDetailed] = useState(false);
  const quick = guided && editing && record.status === 'manual' && !record.review && !detailed;
  const limits = responseLimits(output, snapshot);
  const coverage = replyCoverage(snapshot, output);
  const version = reviewVersion(record);
  const checkDecisions = checksClosingDecisions(version);
  const checkTimes = checksReviewTiming(version);
  const finalReplies = checkDecisions
    ? new Set(coverage.rows.map(({ response }) => response.id))
    : undefined;
  const available = record.proposal?.decisionContext ?? [];
  const kept = output.decisionContext ?? [];
  const additional = coverage.rows.filter(({ response }) =>
    (editing ? available : kept).includes(response.id),
  );
  function keepReply(id: string, keep: boolean) {
    const next = { ...output };
    const selected = available.filter((item) => (item === id ? keep : kept.includes(item)));
    if (selected.length) next.decisionContext = selected;
    else delete next.decisionContext;
    setOutput(next);
  }
  const earlier = supersededEvidence(snapshot);
  const issues = aarReviewChecks(output, snapshot, checkDecisions, checkTimes).filter(
    (issue) => issue.kind !== 'link' || !confirmedLinks.some((link) => sameLink(link, issue)),
  );
  function setOutput(next: ReviewedAarOutput) {
    // A choice made about a particular proposal and source must not approve
    // a rewritten recommendation or edited finding.
    const relevant = (draft: ReviewedAarOutput, link: ConfirmedLink) => {
      const action = draft.improvementActions.find((a) => a.id === link.actionId);
      const finding = draft.objectives
        .flatMap((o) => o.areasForImprovement)
        .find((f) => f.id === link.findingId);
      return JSON.stringify([action?.proposal, action?.findingIds, action?.relatedReply, finding]);
    };
    if (confirmedLinks.length) {
      const checks = aarReviewChecks(next, snapshot, checkDecisions, checkTimes);
      setLinks(
        confirmedLinks.filter(
          (link) =>
            relevant(next, link) === relevant(output, link) &&
            checks.some((c) => c.kind === 'link' && sameLink(c, link)),
        ),
      );
    }
    replaceOutput(next);
  }
  const changed =
    JSON.stringify(initial) !== JSON.stringify(output) ||
    JSON.stringify(confirmedLinks) !== JSON.stringify(savedLinks);
  useUnsavedGuard(changed || !!notes.trim());
  const matchesProposal = JSON.stringify(output) === JSON.stringify(record.proposal);
  const context = supportingNotes(record.promptVersion, snapshot, output);
  function moveDecision(
    index: number,
    section: 'strengths' | 'areasForImprovement',
    finding: AarFinding,
  ) {
    const other = section === 'strengths' ? 'areasForImprovement' : 'strengths';
    if (
      finding.category !== 'team-decision' ||
      output.objectives[index]![other].length >= 4 ||
      output.improvementActions.some((a) => a.findingIds.includes(finding.id))
    )
      return;
    return () =>
      setOutput({
        ...output,
        objectives: output.objectives.map((o, i) =>
          i !== index
            ? o
            : {
                ...o,
                [section]: o[section].filter((f) => f.id !== finding.id),
                [other]: [...o[other], finding],
              },
        ),
      });
  }
  const findings = output.objectives.flatMap((o) => o.areasForImprovement);
  const { labels } = numberedFindings(output);
  const findingCount = labels.size;
  const unassigned = output.improvementActions.filter(
    (action) => action.status === 'proposed',
  ).length;
  const needsLink = (action: ImprovementAction) =>
    !action.findingIds.length || action.findingIds.some((id) => !findings.some((f) => f.id === id));
  const unresolved =
    !findingCount ||
    output.objectives.some((o, index) =>
      [...o.strengths, ...o.areasForImprovement].some((f) =>
        f.evidence.some((e) => {
          const source = snapshot.report.records.find((r) => r.id === e.recordId);
          return (
            !e.quote.trim() ||
            !source ||
            !sourceFits(
              source,
              f.category,
              snapshot.report.objectives[index]!.positions,
              finalReplies,
            ) ||
            !citationFields(source).some(
              (field) => field.label === e.field && field.value.includes(e.quote),
            )
          );
        }),
      ),
    ) ||
    issues.length > 0 ||
    output.improvementActions.some(
      (a) =>
        needsLink(a) ||
        !a.proposal.trim() ||
        (a.relatedReply && !relatedReplySource(snapshot, output, a)),
    );
  const missingDueDate = output.improvementActions.some(
    (action) => action.status === 'assigned' && !/^\d{4}-\d{2}-\d{2}$/.test(action.dueDate),
  );
  const setAction = (index: number, action: ImprovementAction) =>
    setOutput({
      ...output,
      improvementActions: output.improvementActions.map((a, i) => (i === index ? action : a)),
    });
  function addFollowUp(point: OpenPointLink) {
    const next = startFollowUp(output, point);
    if (next) setOutput(next);
    const index = next
      ? next.improvementActions.length - 1
      : output.improvementActions.findIndex((a) => a.id === point.pending);
    if (index >= 0)
      requestAnimationFrame(() => document.getElementById('aar-action-' + index)?.focus());
  }
  function relatedEvidence(action: ImprovementAction, index: number) {
    if (!action.relatedReply) return null;
    const source = relatedReplySource(snapshot, output, action);
    return (
      <div>
        {source ? (
          <>
            <Citation
              id={source.recordId}
              label={'Related: ' + source.update + ' / ' + recordFieldLabel(source.field)}
            />
            <blockquote className="aar-related-quote">{source.quote}</blockquote>
          </>
        ) : (
          <p className="error">
            The open point or the related team field is no longer cited. Restore the evidence or
            remove this link.
          </p>
        )}
        {editing && (
          <button
            type="button"
            className="icon-button"
            title="Remove related reply"
            onClick={() => {
              const next = { ...action };
              delete next.relatedReply;
              setAction(index, next);
            }}
          >
            <X size={15} />
          </button>
        )}
      </div>
    );
  }
  function actionEvidence(action: ImprovementAction, index: number) {
    const linkedRecords = new Map<string, Set<string>>();
    for (const finding of findings) {
      if (!action.findingIds.includes(finding.id)) continue;
      for (const { recordId } of finding.evidence) {
        const references = linkedRecords.get(recordId) ?? new Set<string>();
        references.add(labels.get(finding.id)!);
        linkedRecords.set(recordId, references);
      }
    }
    const atLimit = action.findingIds.length >= 4;
    return (
      <>
        {[...linkedRecords].map(([id, references]) => {
          const source = snapshot.report.records.find((r) => r.id === id);
          return (
            <Citation
              key={id}
              id={id}
              label={
                source &&
                [...references].join(', ') +
                  ' / ' +
                  (source.position ? 'Update ' + source.position + ': ' : '') +
                  recordTitles[source.kind]
              }
            />
          );
        })}
        {relatedEvidence(action, index)}
        {needsLink(action) && (
          <p className="error">Choose a supporting finding or remove this action.</p>
        )}
        {editing && findings.length > 0 && (
          <details className="aar-action-evidence">
            <summary aria-label={'Change evidence for action ' + (index + 1)}>
              Change evidence
            </summary>
            {atLimit && findings.length > 4 && (
              <p role="status">Four findings linked. Remove one to choose another.</p>
            )}
            {findings.map((finding) => {
              const selected = action.findingIds.includes(finding.id);
              const excerpt = finding.evidence[0]!;
              const source = snapshot.report.records.find((r) => r.id === excerpt.recordId);
              return (
                <label key={finding.id}>
                  <input
                    type="checkbox"
                    checked={selected}
                    disabled={atLimit && !selected}
                    onChange={(e) =>
                      setAction(index, {
                        ...action,
                        findingIds: e.target.checked
                          ? [...action.findingIds, finding.id]
                          : action.findingIds.filter((id) => id !== finding.id),
                      })
                    }
                  />
                  <span>
                    <strong>
                      {labels.get(finding.id)}
                      {source?.position ? ' / Update ' + source.position : ''}
                    </strong>
                    {excerpt.quote}
                  </span>
                </label>
              );
            })}
          </details>
        )}
      </>
    );
  }
  function review(decision: 'accept' | 'edit' | 'reject' | 'override') {
    submit('/' + record.id + '/review', {
      expectedRevision: record.revision,
      expectedHash: view.hash,
      decision,
      notes,
      ...(decision !== 'reject' && confirmedLinks.length ? { confirmedLinks } : {}),
      output: ['edit', 'override'].includes(decision) ? output : null,
    });
  }
  return (
    <article className="aar-review" aria-label="After-action review draft">
      <header className="aar-heading">
        <h2>After-action review</h2>
        <strong>
          {changed
            ? 'Unsaved changes'
            : record.review
              ? 'Facilitator review: ' + reviewDecision[record.review.decision]
              : record.proposal
                ? 'Unreviewed draft'
                : 'Status: ' + draftStatus[record.status]}
        </strong>
        <button
          type="button"
          className="secondary"
          disabled={disabled}
          onClick={() => setEditing(!editing)}
        >
          <Pencil size={16} />
          {editing ? 'Preview draft' : 'Edit draft'}
        </button>
        {!disabled &&
          !editing &&
          !changed &&
          !notes.trim() &&
          !unresolved &&
          record.review?.output && (
            <>
              <AarPrint view={view} snapshot={snapshot} people={people} />
              {guided && onFinish && (
                <button className="primary" type="button" onClick={onFinish}>
                  <Check size={16} /> Finish
                </button>
              )}
            </>
          )}
      </header>
      <p className="aar-scope">
        {practice}{' '}
        {responses && record.proposal && (
          <>
            {record.promptVersion === localResponsesVersion ? 'Local Qwen' : 'ChatGPT'} draft from
            five final responses and reviews. {responseDraftMethod(record.promptVersion)} An issue
            raised earlier may have been resolved later. This is not a check against the full
            plan.{' '}
          </>
        )}
        Final team replies cited: {coverage.cited} of {coverage.total} in findings.{' '}
        {!editing && coverage.uncited.size > 0 && (
          <>
            Not cited directly in findings:{' '}
            {[...coverage.uncited].map(([id, label], i) => (
              <span key={id}>
                {i > 0 && ', '}
                <Citation id={id} label={label} />
              </span>
            ))}
            .{' '}
          </>
        )}
        This review covers the discussion, not actions taken or services restored.{' '}
        <Citation id={snapshot.report.id} label="Scope and limits" />
      </p>
      {record.review && <p>Review note: {record.review.notes}</p>}
      {!editing && (
        <ExecutiveSummary
          output={output}
          snapshot={snapshot}
          coverage={coverage}
          limits={limits}
          earlier={earlier}
          responses={responses}
        />
      )}
      {!quick && (
        <QuestionsByUpdate
          rows={coverage.rows}
          points={openPointLinks(snapshot, output)}
          output={output}
          onFollowUp={editing && !disabled ? addFollowUp : undefined}
        />
      )}
      <fieldset className="aar-editor" disabled={disabled}>
        <AarChecks
          issues={issues}
          output={output}
          update={(next) => {
            setDetailed(true);
            setOutput(next);
          }}
          confirm={(link) => setLinks([...confirmedLinks, link])}
          edit={(index) => {
            setDetailed(true);
            setEditing(true);
            requestAnimationFrame(() => document.getElementById('aar-action-' + index)?.focus());
          }}
        />
        {quick && (
          <GuidedFindings
            snapshot={snapshot}
            output={output}
            update={setOutput}
            details={() => setDetailed(true)}
          />
        )}
        {!!additional.length && (
          <details className="aar-context" open={editing}>
            <summary>Decision context ({kept.length})</summary>
            <p>
              These closing statements were not quoted in full as team decisions in the original
              draft. They are not ratings.
            </p>
            {additional.map(({ response, update }) => (
              <div key={response.id}>
                {editing ? (
                  <label>
                    <input
                      type="checkbox"
                      checked={kept.includes(response.id)}
                      onChange={(e) => keepReply(response.id, e.target.checked)}
                    />
                    Keep {update} as context
                  </label>
                ) : (
                  <strong>{update}</strong>
                )}{' '}
                <Citation id={response.id} />
                <blockquote>
                  {citationFields(response).map(
                    ({ label, value }) =>
                      value.trim() && (
                        <p key={label}>
                          <strong>{recordFieldLabel(label)}: </strong>
                          {value}
                        </p>
                      ),
                  )}
                </blockquote>
                <OpenPoint note={limits.get(response.id)} />
              </div>
            ))}
          </details>
        )}
        <details className="aar-findings" open={editing} hidden={quick}>
          <summary>Supporting findings ({findingCount}) and evidence</summary>
          <p>
            {boundary?.fields.find((f) => f.label === 'clarificationLimit')?.value}{' '}
            <Citation id={snapshot.report.id} />
          </p>
          {(quick ? [] : output.objectives).map((objective, oi) => (
            <section
              key={objective.objectiveId}
              aria-label={'Review: ' + snapshot.report.objectives[oi]!.text}
            >
              <h3>
                {snapshot.report.objectives[oi]!.text} <Citation id={snapshot.report.packageId} />
              </h3>
              {(['strengths', 'areasForImprovement'] as const).map((section) => (
                <section
                  key={section}
                  aria-label={section === 'strengths' ? 'Strengths' : 'Areas for improvement'}
                >
                  <h4>{section === 'strengths' ? 'Strengths' : 'Areas for improvement'}</h4>
                  {!objective[section].length && <p className="muted">No finding selected.</p>}
                  {objective[section].map((finding, fi) => (
                    <Finding
                      key={finding.id}
                      value={finding}
                      reference={labels.get(finding.id)!}
                      positions={snapshot.report.objectives[oi]!.positions}
                      notes={context}
                      strength={section === 'strengths'}
                      move={moveDecision(oi, section, finding)}
                      snapshot={snapshot}
                      limits={limits}
                      earlier={earlier}
                      finalReplies={finalReplies}
                      editing={editing}
                      onChange={(value) =>
                        setOutput({
                          ...output,
                          objectives: output.objectives.map((o, i) =>
                            i === oi
                              ? {
                                  ...o,
                                  [section]: o[section].map((f, j) => (j === fi ? value : f)),
                                }
                              : o,
                          ),
                        })
                      }
                      remove={() =>
                        setOutput({
                          ...output,
                          improvementActions: output.improvementActions.map((a) => ({
                            ...a,
                            findingIds: a.findingIds.filter((id) => id !== finding.id),
                          })),
                          objectives: output.objectives.map((o, i) =>
                            i === oi
                              ? { ...o, [section]: o[section].filter((f) => f.id !== finding.id) }
                              : o,
                          ),
                        })
                      }
                    />
                  ))}
                  {editing && (
                    <button
                      type="button"
                      className="icon-button"
                      title={
                        'Add ' + (section === 'strengths' ? 'strength' : 'improvement finding')
                      }
                      disabled={
                        objective[section].length >= 4 || !findingDefault(snapshot.report, oi)
                      }
                      onClick={() => {
                        const source = findingDefault(snapshot.report, oi);
                        if (!source) return;
                        setOutput({
                          ...output,
                          objectives: output.objectives.map((o, i) =>
                            i === oi
                              ? {
                                  ...o,
                                  [section]: [
                                    ...o[section],
                                    { id: 'finding-' + crypto.randomUUID(), ...source },
                                  ],
                                }
                              : o,
                          ),
                        });
                      }}
                    >
                      <Plus size={16} />
                    </button>
                  )}
                </section>
              ))}
            </section>
          ))}
        </details>
        <section aria-label="Proposed improvement actions" className="aar-actions" hidden={quick}>
          <div className="aar-actions-heading">
            <h3>Proposed improvement actions</h3>
            {output.improvementActions.length > 0 && (
              <span>
                {unassigned} of {output.improvementActions.length} unassigned
              </span>
            )}
          </div>
          {!!output.improvementActions.length && (
            <div className="aar-table-wrap">
              <table className="aar-table" aria-label="Improvement actions">
                <thead>
                  <tr>
                    <th>Proposal</th>
                    <th>Evidence</th>
                    <th>Owner</th>
                    <th>Due</th>
                    <th>Status</th>
                    {editing && <th>Remove</th>}
                  </tr>
                </thead>
                <tbody>
                  {output.improvementActions.map((action, index) => (
                    <tr key={action.id}>
                      <td data-label="Proposal">
                        {editing ? (
                          <textarea
                            id={'aar-action-' + index}
                            aria-label={'Improvement proposal ' + (index + 1)}
                            rows={3}
                            maxLength={800}
                            value={action.proposal}
                            onChange={(e) =>
                              setOutput({
                                ...output,
                                improvementActions: output.improvementActions.map((a, i) =>
                                  i === index ? { ...a, proposal: e.target.value } : a,
                                ),
                              })
                            }
                          />
                        ) : (
                          action.proposal
                        )}
                      </td>
                      <td data-label="Evidence">{actionEvidence(action, index)}</td>
                      {editing ? (
                        <>
                          <td data-label="Owner">
                            <select
                              aria-label={'Improvement owner ' + (index + 1)}
                              value={action.owner}
                              onChange={(e) =>
                                setAction(
                                  index,
                                  withOwner(
                                    action,
                                    e.target.value,
                                    action.status === 'assigned' ? action.dueDate : '',
                                  ),
                                )
                              }
                            >
                              <option value="">Unassigned</option>
                              {people.map((person) => (
                                <option key={person.id} value={person.id}>
                                  {person.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td data-label="Due date">
                            <input
                              type="date"
                              aria-label={'Improvement due date ' + (index + 1)}
                              disabled={action.status !== 'assigned'}
                              value={action.status === 'assigned' ? action.dueDate : ''}
                              onChange={(e) =>
                                setAction(index, withOwner(action, action.owner, e.target.value))
                              }
                            />
                          </td>
                        </>
                      ) : action.status === 'assigned' ? (
                        <>
                          <td data-label="Owner">
                            {people.find((person) => person.id === action.owner)?.name ??
                              action.owner}
                          </td>
                          <td data-label="Due date">{action.dueDate || 'Not set'}</td>
                        </>
                      ) : (
                        <>
                          <td data-label="Owner" aria-label="Unassigned owner">
                            Unassigned
                          </td>
                          <td data-label="Due date">Not set</td>
                        </>
                      )}
                      <td data-label="Status">
                        {action.status === 'assigned' ? 'Assigned' : 'Proposed'}
                      </td>
                      {editing && (
                        <td data-label="Remove">
                          <button
                            type="button"
                            className="icon-button"
                            title="Remove proposal"
                            onClick={() =>
                              setOutput({
                                ...output,
                                improvementActions: output.improvementActions.filter(
                                  (a) => a.id !== action.id,
                                ),
                              })
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!output.improvementActions.length && (
            <p className="muted">No improvement proposal selected.</p>
          )}
          {editing && (
            <button
              type="button"
              className="icon-button"
              title="Add improvement proposal"
              disabled={output.improvementActions.length >= 12 || !findings.length}
              onClick={() =>
                setOutput({
                  ...output,
                  improvementActions: [
                    ...output.improvementActions,
                    {
                      id: 'action-' + crypto.randomUUID(),
                      findingIds: [findings[0]!.id],
                      proposal: '',
                      owner: '',
                      status: 'proposed',
                    },
                  ],
                })
              }
            >
              <Plus size={16} />
            </button>
          )}
        </section>
        <details className="aar-options">
          <summary>
            {practice
              ? 'Does the current practice need to change?'
              : 'Does the response plan need to change?'}
          </summary>
          <p>
            Was the question asked? Did the right person have the information in time?{' '}
            {practice
              ? 'Confirm the reported practice with the organiser and check any applicable procedure.'
              : 'Check the answer against the plan before deciding what needs to change.'}{' '}
            Record the reason for changing or keeping the current approach.
          </p>
          <p>
            For{' '}
            <a
              href="https://isomer-user-content.by.gov.sg/36/2cff8d23-0f79-4477-9629-377d3bccbcaf/cyber-trust-v202504.pdf#page=108"
              target="_blank"
              rel="noreferrer"
            >
              Cyber Trust B.21.5
            </a>{' '}
            (Performer, H225), keep a dated record of the review, who took part and how any agreed
            change will be checked. A draft alone does not show that the review took place.
          </p>
        </details>
        {(!guided || editing || changed || notes || !record.review?.output) && (
          <>
            {!findingCount && (
              <p role="status">
                A reviewed report needs at least one cited finding. A facilitator observation can
                document why a decision was not assessed.
              </p>
            )}
            {!record.proposal && (
              <p>
                Submitting this manual review records your decision as facilitator. It is not a
                draft-only save.
              </p>
            )}
            <label>
              Reason for your decision
              <textarea
                aria-label="Reason for your report decision"
                rows={2}
                maxLength={1500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
            <div className="run-actions">
              {(!guided || !!record.proposal) && (
                <button
                  className="primary"
                  disabled={!notes.trim() || !matchesProposal || unresolved}
                  onClick={() => review('accept')}
                >
                  <Check size={16} />
                  Accept report
                </button>
              )}
              <button
                className={guided && !record.proposal ? 'primary' : undefined}
                disabled={
                  !notes.trim() || missingDueDate || unresolved || (!changed && !!record.proposal)
                }
                onClick={() => review(record.proposal ? 'edit' : 'override')}
              >
                <Save size={16} />
                {record.proposal ? 'Submit edited review' : 'Submit facilitator review'}
              </button>
              {(!guided || record.proposal) && (
                <button disabled={!notes.trim()} onClick={() => review('reject')}>
                  <X size={16} />
                  Reject report
                </button>
              )}
            </div>
          </>
        )}
      </fieldset>
    </article>
  );
}

export function AarWorkspace({
  snapshot,
  disabled = false,
  onSessionExpired,
  guided = false,
  onFinish,
}: {
  snapshot: RecordReportView;
  disabled?: boolean;
  onSessionExpired: () => void;
  guided?: boolean;
  onFinish?: () => void;
}) {
  const root = '/api/tracks/technical/runs/' + snapshot.report.runId + '/aars';
  const [list, setList] = useState<Static<typeof AarListSchema> | null>(null),
    [selected, setSelected] = useState('');
  const [whole, setWhole] = useState(false);
  const eligible = finalResponses(snapshot);
  const hasOpenPoints = eligible?.some(({ facilitator }) =>
    hasOpenPoint(facilitator.unresolvedGaps),
  );
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const ai = useAiReview(onSessionExpired);
  const [pending, setPending] = useState<{
    path: string;
    body: Record<string, unknown>;
    reviewHash?: string;
  } | null>(null);
  const generation = useRef(0);
  const canLeave = useCanLeave();
  const locked = disabled || busy || !!pending;
  useUnsavedGuard(false, busy || !!pending);
  async function reload() {
    const current = ++generation.current;
    try {
      const next = await request(AarListSchema, root);
      if (current === generation.current) {
        setList(next);
        setError('');
      }
    } catch (cause) {
      if (current !== generation.current) return;
      if (cause instanceof ApiError && [401, 403, 404].includes(cause.status)) {
        setList(null);
        if (cause.status === 401) onSessionExpired();
      }
      setError(cause instanceof Error ? cause.message : 'The report could not be loaded.');
    }
  }
  async function perform(command: NonNullable<typeof pending>) {
    setPending(command);
    setBusy(true);
    setError('');
    try {
      const view = await request(AarViewSchema, command.path, command.body, command.reviewHash);
      setPending(null);
      setSelected(view.record.id);
      await reload();
      if (guided && view.record.review) window.scrollTo(0, 0);
    } catch (cause) {
      if (cause instanceof ApiError) {
        if (cause.status === 401) onSessionExpired();
        if (cause.status < 500) setPending(null);
      }
      setError(
        cause instanceof Error
          ? cause.message
          : 'We could not confirm whether your request was saved.',
      );
    } finally {
      setBusy(false);
    }
  }
  function submit(suffix: string, body: Record<string, unknown>) {
    if (locked || (suffix === '' && !canLeave())) return;
    const command = { path: root + suffix, body: { ...body, commandId: crypto.randomUUID() } };
    if (!suffix && body.mode !== 'manual') {
      ai.open(command.path, command.body, (reviewHash) => void perform({ ...command, reviewHash }));
    } else void perform(command);
  }
  useEffect(() => {
    void reload();
    return () => {
      generation.current++;
    };
  }, []);
  const waiting = list?.records.some((v) => ['queued', 'running'].includes(v.record.status));
  useEffect(() => {
    if (!waiting || locked) return;
    const timer = window.setInterval(() => void reload(), 4000);
    return () => window.clearInterval(timer);
  }, [waiting, locked]);
  const records = list?.records.filter((v) => v.record.snapshotId === snapshot.report.id) ?? [];
  const view = records.find((v) => v.record.id === selected) ?? records.at(-1);
  const drafting = view && ['queued', 'running'].includes(view.record.status);
  const fullRecord = !list?.localOnly && whole;
  async function downloadWorksheet() {
    setBusy(true);
    setError('');
    try {
      const { text } = await request(WorksheetSchema, root + '/worksheet', {
        snapshotId: snapshot.report.id,
        snapshotHash: snapshot.hash,
        ...(view && !drafting ? { draft: { id: view.record.id, hash: view.hash } } : {}),
      });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      link.download = 'private-worksheet-' + snapshot.report.id + '.txt';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
      setError(cause instanceof Error ? cause.message : 'The worksheet could not be downloaded.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="aar-workspace" aria-label="After-action review workspace">
      {ai.dialog}
      {(!view || drafting) && <h2>After-action review</h2>}
      <details className="aar-options" open={!view || view.record.status === 'failed'}>
        <summary>New report draft</summary>
        <details>
          <summary>Saved record details</summary>
          <p className="report-hash">
            Record: {snapshot.report.id} / SHA-256: {snapshot.hash}
          </p>
          {view && (
            <p className="report-hash">
              Report: {view.record.id} / {date(view.record.updatedAt)}
            </p>
          )}
          {view && (view.record.inputTokens !== null || view.record.outputTokens !== null) && (
            <details>
              <summary>AI usage details</summary>
              <p>
                Input tokens: {view.record.inputTokens ?? 'unknown'} / Output tokens:{' '}
                {view.record.outputTokens ?? 'unknown'}
              </p>
            </details>
          )}
        </details>
        {list?.enabled ? (
          <>
            <fieldset className="aar-source" disabled={locked || !!waiting || !list.remainingCalls}>
              <legend>
                {list.localOnly ? 'Local Qwen' : 'ChatGPT subscription'} / AI drafts remaining:{' '}
                {list.remainingCalls} of 3
              </legend>
              {list.localOnly ? (
                <strong>Final responses</strong>
              ) : (
                <>
                  <label>
                    <input
                      type="radio"
                      name="aar-source"
                      checked={!fullRecord}
                      onChange={() => setWhole(false)}
                    />
                    Final responses
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="aar-source"
                      checked={fullRecord}
                      onChange={() => setWhole(true)}
                    />
                    Full exercise record
                  </label>
                </>
              )}
            </fieldset>
            {fullRecord ? (
              <p className="aar-scope">
                ChatGPT receives the saved exercise record, including earlier replies, facilitator
                notes and any debrief. Only final replies can be cited as team decisions.
              </p>
            ) : eligible ? (
              <p className="aar-scope">
                {list.localOnly ? 'Local Qwen' : 'ChatGPT'} receives the objectives, five final
                replies and their facilitator reviews. The original wording stays attached. Debrief
                notes and the plan itself are not included.{' '}
                {hasOpenPoints
                  ? 'This draft suggests follow-up questions only for points you recorded under “What is still unresolved?”'
                  : 'No open points were recorded under “What is still unresolved?” This draft will not suggest follow-up questions.'}
              </p>
            ) : (
              <p role="status" className="aar-scope">
                This record needs a wider review.{' '}
                {list.localOnly
                  ? 'Write the report yourself.'
                  : 'Choose the full exercise record or write the report yourself.'}
              </p>
            )}
          </>
        ) : (
          <p>AI drafting is off.</p>
        )}
        <div className="run-actions">
          {(!guided || list?.enabled) && (
            <button
              className="primary"
              disabled={
                !list?.enabled ||
                !list.remainingCalls ||
                !!waiting ||
                locked ||
                (!fullRecord && !eligible)
              }
              onClick={() =>
                submit('', {
                  snapshotId: snapshot.report.id,
                  snapshotHash: snapshot.hash,
                  mode: list?.localOnly ? 'local-responses' : fullRecord ? 'ai' : 'responses',
                })
              }
            >
              <Sparkles size={17} />
              Draft report with AI
            </button>
          )}
          <button
            className={guided && !list?.enabled ? 'primary' : undefined}
            disabled={locked}
            onClick={() =>
              submit('', {
                snapshotId: snapshot.report.id,
                snapshotHash: snapshot.hash,
                mode: 'manual',
              })
            }
          >
            <Plus size={17} />
            Write report yourself
          </button>
        </div>
      </details>
      <div className="aar-draft-picker">
        {!!records.length && (!guided || records.length > 1) && (
          <label>
            Report draft
            <select
              aria-label="Report draft"
              value={view?.record.id ?? ''}
              disabled={locked}
              onChange={(e) => {
                if (e.target.value !== view?.record.id && canLeave()) setSelected(e.target.value);
              }}
            >
              {records.map(({ record }, i) => {
                const source =
                  record.status === 'manual'
                    ? 'Manual draft'
                    : isResponseDraft(record.promptVersion)
                      ? 'Final responses'
                      : 'Full record';
                const status = record.review
                  ? reviewDecision[record.review.decision]
                  : record.status === 'ready' || record.status === 'manual'
                    ? 'Unreviewed'
                    : draftStatus[record.status];
                return (
                  <option key={record.id} value={record.id}>
                    {i + 1}. {status} / {source} / {date(record.createdAt)}
                  </option>
                );
              })}
            </select>
          </label>
        )}
        {(!guided || error || drafting) && (
          <button
            className="icon-button"
            title="Refresh reports"
            disabled={locked}
            onClick={() => {
              if (canLeave()) void reload();
            }}
          >
            <RefreshCw size={17} />
          </button>
        )}
        <button
          type="button"
          className="secondary"
          title="Download the rubric and after-action worksheet from saved records only"
          disabled={locked || !list}
          onClick={() => void downloadWorksheet()}
        >
          <Download size={17} />
          Private worksheet
        </button>
        {pending && (
          <button disabled={disabled || busy} onClick={() => void perform(pending)}>
            <RefreshCw size={17} />
            Retry the same report request
          </button>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {view && (
        <>
          {drafting && <p role="status">Status: {draftStatus[view.record.status]}</p>}
          {view.record.error && <p role="status">{view.record.error}</p>}
          {!drafting && (
            <AarReview
              key={view.record.id + ':' + view.record.revision}
              view={view}
              snapshot={snapshot}
              people={list?.people ?? []}
              disabled={locked}
              submit={submit}
              guided={guided}
              onFinish={onFinish}
            />
          )}
        </>
      )}
    </section>
  );
}
