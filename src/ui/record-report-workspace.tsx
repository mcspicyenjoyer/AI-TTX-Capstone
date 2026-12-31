import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardCheck,
  Clock3,
  List,
  MessageSquareText,
  RefreshCw,
  ScrollText,
} from 'lucide-react';
import type { Static } from '@sinclair/typebox';
import {
  RecordReportListSchema,
  RecordReportViewSchema,
  type RecordReportView,
  type ReportRecord,
} from '../contracts/record-report.js';
import { ApiError, request } from './api.js';
import { date } from './exercise-format.js';
import { AarWorkspace } from './aar-workspace.js';
import { DebriefWorkspace } from './debrief-workspace.js';
import { GuardProvider, useGuardRegistry, useUnsavedGuard } from './unsaved-guard.js';
import { Citation, RevealRecord } from './record-citation.js';

import { recordTitles as titles, recordFieldLabel } from '../contracts/record-language.js';

type Field = ReportRecord['fields'][number];
const annotations = ['fictionalExerciseClock', 'analysisPhase'];
// Record plumbing (IDs, hashes, revision counters) sits behind an Identifiers toggle.
const identifier = /(Ids?|Hash|[rR]evision|sequence)$/;
const previewFields = [
  'title',
  'question',
  'actions',
  'decision',
  'kind',
  'state',
  'participantFeedback',
  'facilitatorObservations',
  'exerciseDesignNotes',
  'rationale',
];

function FieldList({ record, fields }: { record: ReportRecord; fields: Field[] }) {
  return (
    <dl>
      {fields.map((field, index) => (
        <div key={index}>
          <dt>
            {recordFieldLabel(field.label)} <Citation id={record.id} self />
          </dt>
          <dd>
            {field.value.split(/\r?\n/).map((line, i) => (
              <p key={i}>
                {line || '[empty]'}{' '}
                {field.citations.map((id) => (
                  <Citation key={id} id={id} self={id === record.id} />
                ))}
              </p>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// One line per record until opened (ADR-045). Every field stays in the page with its
// citations; nothing from the snapshot is dropped or reworded.
function RecordDetail({ record }: { record: ReportRecord }) {
  const clock = record.fields.find((field) => field.label === 'fictionalExerciseClock');
  const fields = record.fields.filter((field) => !annotations.includes(field.label));
  const content = fields.filter((field) => !identifier.test(field.label));
  const identifiers = fields.filter((field) => identifier.test(field.label));
  const lead =
    previewFields.map((label) => content.find((field) => field.label === label)).find(Boolean) ??
    content[0];
  return (
    <details
      className="report-record"
      id={'record-' + record.id}
      data-record-id={record.id}
      open={record.kind === 'boundary'}
    >
      <summary>
        <h4>
          {titles[record.kind]} <Citation id={record.id} self />
        </h4>
        <span className="record-preview">{lead?.value.split(/\r?\n/)[0]}</span>
        {record.recordedAt && <span className="record-when">{date(record.recordedAt)}</span>}
      </summary>
      {clock && (
        <p className="report-clock">
          <strong>Exercise clock:</strong> {clock.value}{' '}
          {clock.citations.map((id) => (
            <Citation key={id} id={id} self={id === record.id} />
          ))}
        </p>
      )}
      {record.kind === 'interpretation' && (
        <p className="report-analysis">
          <strong>Facilitator-reviewed analysis</strong>. This is a review of the discussion, not an
          action taken during the exercise. <Citation id={record.id} self />
        </p>
      )}
      {(record.recordedAt || record.actorId || record.revision) && (
        <p className="muted">
          {record.recordedAt && 'Recorded ' + date(record.recordedAt)}
          {record.actorId && ' / ' + record.actorId}
          {record.revision && ' / revision ' + record.revision} <Citation id={record.id} self />
        </p>
      )}
      <FieldList record={record} fields={content} />
      {identifiers.length > 0 && (
        <details className="record-identifiers">
          <summary>Record details ({identifiers.length})</summary>
          <FieldList record={record} fields={identifiers} />
        </details>
      )}
    </details>
  );
}

// Debriefs follow completion; they are post-exercise records, not exercise events.
function DebriefRecords({ report }: { report: RecordReportView['report'] }) {
  const records = report.records.filter((r) => r.kind === 'debrief');
  if (!records.length) return null;
  return (
    <section aria-label="Post-exercise debrief">
      <h3>
        Post-exercise debrief <Citation id={report.id} self />
      </h3>
      {records.map((r) => (
        <RecordDetail key={r.id} record={r} />
      ))}
    </section>
  );
}

function Report({ view }: { view: RecordReportView }) {
  const { report } = view;
  const [tab, setTab] = useState<'objectives' | 'timeline'>('objectives');
  const byId = new Map(report.records.map((record) => [record.id, record]));
  const article = useRef<HTMLElement>(null);
  const setAll = (open: boolean) =>
    article.current
      ?.querySelectorAll<HTMLDetailsElement>('details.report-record')
      .forEach((item) => (item.open = open));
  return (
    <article className="record-report" aria-label="Exercise record" ref={article}>
      <h2>
        Exercise record <Citation id={report.id} self />
      </h2>
      <p>
        Captured {date(report.createdAt)} <Citation id={report.id} self />
      </p>
      <details>
        <summary>Record verification details</summary>
        <p className="report-hash">
          SHA-256: {view.hash} <Citation id={report.id} self />
        </p>
      </details>
      {report.records
        .filter((r) => ['boundary', 'run', 'package'].includes(r.kind))
        .map((r) => (
          <RecordDetail key={r.id} record={r} />
        ))}
      <div className="workspace-tabs" role="tablist" aria-label="Report views">
        <button
          role="tab"
          aria-selected={tab === 'objectives'}
          onClick={() => setTab('objectives')}
        >
          <List size={17} />
          By objective
        </button>
        <button role="tab" aria-selected={tab === 'timeline'} onClick={() => setTab('timeline')}>
          <Clock3 size={17} />
          Timeline
        </button>
      </div>
      <div className="report-expand">
        <button className="secondary" onClick={() => setAll(true)}>
          <ChevronsUpDown size={16} />
          Expand all
        </button>
        <button className="secondary" onClick={() => setAll(false)}>
          <ChevronsDownUp size={16} />
          Collapse all
        </button>
      </div>
      {tab === 'timeline' ? (
        <section aria-label="Record timeline">
          <h3>
            Timeline <Citation id={report.id} self />
          </h3>
          <section aria-label="Exercise event records">
            {report.timeline
              .filter((id) => !['interpretation', 'debrief'].includes(byId.get(id)!.kind))
              .map((id) => (
                <RecordDetail key={id} record={byId.get(id)!} />
              ))}
          </section>
          {report.timeline.some((id) => byId.get(id)!.kind === 'interpretation') && (
            <section aria-label="Facilitator-reviewed analysis">
              <h3>
                Facilitator-reviewed analysis <Citation id={report.id} self />
              </h3>
              {report.timeline
                .filter((id) => byId.get(id)!.kind === 'interpretation')
                .map((id) => (
                  <RecordDetail key={id} record={byId.get(id)!} />
                ))}
            </section>
          )}
          <DebriefRecords report={report} />
        </section>
      ) : (
        <>
          {report.records.some((r) => r.kind === 'step0') && (
            <section aria-label="Withdrawn preparation check">
              <h3>
                {titles.step0} <Citation id={report.id} self />
              </h3>
              {report.records
                .filter((r) => r.kind === 'step0')
                .map((r) => (
                  <RecordDetail key={r.id} record={r} />
                ))}
            </section>
          )}
          {report.objectives.map((objective) => (
            <section key={objective.id} aria-label={objective.id}>
              <h3>
                {objective.text} <Citation id={report.packageId} />
              </h3>
              {objective.positions.map((position) => {
                const records = report.records.filter((r) => r.position === position);
                return (
                  <section key={position} aria-label={'Update ' + position}>
                    <h3>
                      Update {position}:{' '}
                      {
                        records
                          .find((r) => r.kind === 'release')
                          ?.fields.find((f) => f.label === 'title')?.value
                      }{' '}
                      <Citation id={records.find((r) => r.kind === 'release')!.id} />
                    </h3>
                    {records.map((r) => (
                      <RecordDetail key={r.id} record={r} />
                    ))}
                  </section>
                );
              })}
            </section>
          ))}
          <section aria-label="Completion and activity">
            <h3>
              Completion and activity <Citation id={report.id} self />
            </h3>
            {report.records
              .filter((r) => ['completion', 'activity'].includes(r.kind))
              .map((r) => (
                <RecordDetail key={r.id} record={r} />
              ))}
          </section>
          <DebriefRecords report={report} />
        </>
      )}
    </article>
  );
}

type Section = 'debrief' | 'records' | 'aar';
// In working order: debrief first, capture, read the records, then review the AAR.
const sections = [
  ['debrief', 'Debrief', MessageSquareText],
  ['records', 'Records', ScrollText],
  ['aar', 'After-action review', ClipboardCheck],
] as const;

export function RecordReportWorkspace({
  runId,
  participants,
  onSessionExpired,
  guided = false,
  onFinish,
}: {
  runId: string;
  participants: { actorId: string; displayName: string }[];
  onSessionExpired: () => void;
  guided?: boolean;
  onFinish?: () => void;
}) {
  const root = '/api/tracks/technical/runs/' + runId + '/record-reports';
  const [list, setList] = useState<Static<typeof RecordReportListSchema>>([]);
  const [view, setView] = useState<RecordReportView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const generation = useRef(0);
  const first = useRef(true);
  const [section, setSection] = useState<Section>('aar');
  const [debriefDraft, setDebriefDraft] = useState(false);
  // A citation opens its record in the Records section, wherever it was clicked.
  const reveal = useCallback((id: string) => {
    setSection('records');
    requestAnimationFrame(() => {
      const target = document.getElementById('record-' + id);
      if (!target) return;
      if (target instanceof HTMLDetailsElement) target.open = true;
      target.scrollIntoView({ block: 'start' });
    });
  }, []);
  const aarGuard = useGuardRegistry(setError);
  // Only a capture request whose outcome is unresolved blocks leaving. This view stays mounted
  // while hidden, so treating an ordinary snapshot read as pending blocked unrelated navigation.
  useUnsavedGuard(false, !!pending);

  async function load(id?: string, commandId?: string) {
    const current = ++generation.current;
    setBusy(true);
    setError('');
    if (commandId) setPending(commandId);
    try {
      let next: RecordReportView | null = null;
      if (commandId) {
        next = await request(RecordReportViewSchema, root, { commandId });
        if (current !== generation.current) return;
        setPending(null);
        setView(next);
        if (guided) {
          setSection('aar');
          window.scrollTo(0, 0);
        }
      }
      const snapshots = await request(RecordReportListSchema, root);
      if (current !== generation.current) return;
      setList(snapshots);
      // With nothing captured yet the debrief comes first; otherwise open on the review.
      if (first.current && !snapshots.length) setSection('debrief');
      first.current = false;
      const selected = id ?? next?.report.id ?? snapshots.at(-1)?.id;
      next ??= selected ? await request(RecordReportViewSchema, root + '/' + selected) : null;
      if (current === generation.current) setView(next);
    } catch (cause) {
      if (current !== generation.current) return;
      if (cause instanceof ApiError) {
        if (cause.status === 401) onSessionExpired();
        if ([401, 403, 404].includes(cause.status)) {
          setView(null);
          setList([]);
        }
        if (cause.status < 500) setPending(null);
      }
      setError(
        cause instanceof Error
          ? cause.message
          : 'We could not confirm whether the record was saved.',
      );
    } finally {
      if (current === generation.current) setBusy(false);
    }
  }
  useEffect(() => {
    void load();
    return () => {
      generation.current++;
    };
  }, []);

  const capture = (
    <button
      className={list.length && (!guided || section !== 'debrief') ? 'secondary' : 'primary'}
      aria-label={guided ? undefined : 'Save a copy of the exercise record'}
      disabled={busy || !!pending || (guided && debriefDraft)}
      onClick={() => {
        if (aarGuard.canLeave()) void load(undefined, crypto.randomUUID());
      }}
    >
      <Camera size={18} />
      {guided && section === 'debrief'
        ? 'Save record and open report'
        : list.length
          ? 'Save a new copy'
          : 'Save a copy of the exercise record'}
    </button>
  );

  return (
    <section className="record-report-workspace" aria-label="Exercise record workspace">
      <div className="report-controls">
        {!!list.length && (!guided || list.length > 1 || section === 'records') && (
          <label>
            Saved exercise record
            <select
              aria-label="Saved exercise record"
              value={view?.report.id ?? ''}
              disabled={busy || !!pending}
              onChange={(event) => {
                if (event.target.value !== view?.report.id && aarGuard.canLeave())
                  void load(event.target.value);
              }}
            >
              {!view && <option value="">Select a saved record</option>}
              {list.map((item, i) => (
                <option key={item.id} value={item.id}>
                  {i + 1}. {date(item.createdAt)}
                </option>
              ))}
            </select>
          </label>
        )}
        {(!guided || section === 'records') && capture}
        {(!guided || section === 'records' || error) && (
          <button
            className="icon-button"
            title="Refresh saved records"
            aria-label="Refresh saved records"
            disabled={busy || !!pending}
            onClick={() => void load(view?.report.id)}
          >
            <RefreshCw size={18} />
          </button>
        )}
        {pending && (
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void load(undefined, pending)}
          >
            <RefreshCw size={18} />
            Try saving the same copy again
          </button>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {busy && <p role="status">Loading the saved exercise record...</p>}
      {!guided && !busy && !list.length && !error && (
        <p className="muted">No exercise record has been saved yet.</p>
      )}
      <div className="workspace-tabs report-sections" role="tablist" aria-label="Report sections">
        {sections.map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            id={'report-tab-' + id}
            disabled={guided && id !== 'debrief' && !view}
            aria-selected={section === id}
            aria-controls={'report-panel-' + id}
            onClick={() => setSection(id)}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>
      {/* All three stay mounted so unsaved debrief and AAR edits survive switching. */}
      <RevealRecord.Provider value={reveal}>
        <div
          role="tabpanel"
          id="report-panel-debrief"
          aria-labelledby="report-tab-debrief"
          hidden={section !== 'debrief'}
        >
          <DebriefWorkspace
            runId={runId}
            participants={participants}
            onSessionExpired={onSessionExpired}
            onDraftChange={guided ? setDebriefDraft : undefined}
            blocked={guided && (busy || !!pending)}
          />
          {guided && (
            <div className="run-actions">
              {capture}
              {debriefDraft && (
                <span className="muted">Record the debrief before saving a copy.</span>
              )}
            </div>
          )}
        </div>
        <div
          role="tabpanel"
          id="report-panel-records"
          aria-labelledby="report-tab-records"
          hidden={section !== 'records'}
        >
          {view ? (
            <Report key={view.report.id} view={view} />
          ) : (
            <p className="muted">
              Save a copy to see the team responses and facilitator notes here.
            </p>
          )}
        </div>
        <div
          role="tabpanel"
          id="report-panel-aar"
          aria-labelledby="report-tab-aar"
          hidden={section !== 'aar'}
        >
          {view ? (
            <GuardProvider registry={aarGuard}>
              <AarWorkspace
                key={'aar-' + view.report.id}
                guided={guided}
                onFinish={onFinish}
                snapshot={view}
                disabled={busy || !!pending}
                onSessionExpired={onSessionExpired}
              />
            </GuardProvider>
          ) : (
            <p className="muted">Save a copy of the exercise record before drafting the review.</p>
          )}
        </div>
      </RevealRecord.Provider>
    </section>
  );
}
