import { useEffect, useState } from 'react';
import { Save, RefreshCw, X } from 'lucide-react';
import {
  ClarificationListSchema,
  ClarificationSchema,
  type Clarification,
  type ClarificationInput,
} from '../contracts/clarification.js';
import type { Review } from '../contracts/exercise.js';
import { ProfileViewSchema, type Profile } from '../contracts/profile.js';
import { claimWording } from '../contracts/claim-wording.js';
import { ApiError, request } from './api.js';
import { date, sourceLocation, sourceTitle } from './exercise-format.js';
import { useUnsavedGuard } from './unsaved-guard.js';

function SupportingStatements({
  review,
  ids,
  onChange,
  onSessionExpired,
}: {
  review: Review;
  ids: string[];
  onChange: (ids: string[]) => void;
  onSessionExpired: () => void;
}) {
  const [profile, setProfile] = useState<Profile>();
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const { profileId, profileRevisionId, profileHash } = review.package;
  useEffect(() => {
    let live = true;
    void request(
      ProfileViewSchema,
      '/api/profiles/' + profileId + '/revisions/' + profileRevisionId,
    )
      .then((value) => {
        if (!live) return;
        if (value.contentHash !== profileHash || value.confirmation?.contentHash !== profileHash)
          throw new Error('The confirmed profile for this exercise could not be verified.');
        setProfile(value.profile);
      })
      .catch((cause: unknown) => {
        if (!live) return;
        if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
        setError(cause instanceof Error ? cause.message : 'Profile unavailable.');
      });
    return () => {
      live = false;
    };
  }, [profileId, profileRevisionId, profileHash]);
  if (error) return <p role="alert">{error}</p>;
  if (!profile) return <p role="status">Loading the confirmed profile...</p>;
  const names = new Map(profile.environment?.entities.map((item) => [item.id, item.name]));
  const matches = (profile.environment?.claims ?? [])
    .map((claim) => ({
      ...claim,
      wording: claimWording(
        claim,
        names.get(claim.subjectId) ?? claim.subjectId,
        claim.objectId && (names.get(claim.objectId) ?? claim.objectId),
      ),
    }))
    .filter((s) => s.wording.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <details className="guided-sources">
      <summary>Supporting statements ({ids.length} selected)</summary>
      <label>
        Find a statement
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      {!matches.length && <p>No matching statements.</p>}
      {matches.map((s) => (
        <div key={s.id}>
          <label className="clarification-unknown">
            <input
              type="checkbox"
              checked={ids.includes(s.id)}
              disabled={!ids.includes(s.id) && ids.length >= 6}
              onChange={(event) =>
                onChange(event.target.checked ? [...ids, s.id] : ids.filter((id) => id !== s.id))
              }
            />
            <span>{s.wording}</span>
          </label>
          {!!s.evidence.length && (
            <details>
              <summary>Source text</summary>
              {s.evidence.map((e, i) => (
                <blockquote key={i}>
                  {e.excerpt}{' '}
                  <cite>
                    {sourceTitle(
                      profile.sources.find((source) => source.id === e.sourceId)?.title ?? '',
                    )}
                    , {sourceLocation(e.locator)}
                  </cite>
                </blockquote>
              ))}
            </details>
          )}
        </div>
      ))}
    </details>
  );
}

export function ClarificationWorkspace({
  review,
  onSessionExpired,
  onDraftChange,
}: {
  review: Review;
  onSessionExpired: () => void;
  onDraftChange?: (dirty: boolean) => void;
}) {
  const root = '/api/tracks/technical/runs/' + review.run.id + '/clarifications';
  const [records, setRecords] = useState<Clarification[]>([]),
    [question, setQuestion] = useState(''),
    [text, setText] = useState(''),
    [claims, setClaims] = useState('');
  const [unknown, setUnknown] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<ClarificationInput | null>(null);
  const dirty = !!question.trim() || !!text.trim() || !!claims.trim();
  useUnsavedGuard(dirty, !!pending);
  useEffect(() => {
    onDraftChange?.(dirty || !!pending);
    return () => onDraftChange?.(false);
  }, [dirty, pending, onDraftChange]);
  const release = review.releases.at(-1);
  const editable = review.run.state === 'active' && !!release;
  function failure(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
    setError(cause instanceof Error ? cause.message : 'Clarification unavailable.');
  }
  async function reload() {
    try {
      setRecords(await request(ClarificationListSchema, root));
    } catch (cause) {
      failure(cause);
    }
  }
  useEffect(() => {
    void reload();
  }, []);
  function clearDraft() {
    setQuestion('');
    setText('');
    setClaims('');
    setUnknown(false);
    setError('');
  }
  async function save(input: ClarificationInput) {
    setPending(input);
    setBusy(true);
    setError('');
    try {
      await request(ClarificationSchema, root, input);
      setPending(null);
      clearDraft();
      await reload();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status < 500) setPending(null);
      failure(cause);
    } finally {
      setBusy(false);
    }
  }
  if (!editable && !records.length && !error) return null;
  return (
    <section className="aar-workspace" aria-label="Questions and answers">
      {onDraftChange ? (
        <p>Private record. Give the team the answer during the discussion.</p>
      ) : (
        <h3>Questions and answers</h3>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {records.map((r) => (
        <div key={r.id} className="report-record">
          <p>
            Update {r.position} · {date(r.recordedAt)}
          </p>
          <p>
            <strong>Question:</strong>{' '}
            {r.question ?? 'Not recorded (logged before questions were stored)'}
          </p>
          <p>
            <strong>Answer:</strong> {r.text}
          </p>
          <p>
            {r.unknown ? 'No answer was available at the time.' : 'Based on the confirmed profile.'}
          </p>
          <details>
            <summary>Record details</summary>
            <p>
              {r.id} / {r.actorId}
            </p>
            {r.claimIds.length > 0 && <p>{r.claimIds.join(', ')}</p>}
          </details>
        </div>
      ))}
      {editable && (
        <fieldset className="clarification-form" disabled={busy || !!pending}>
          <legend>Record a question about this update</legend>
          <label>
            Participant question
            <textarea
              rows={2}
              maxLength={2000}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </label>
          <label className="clarification-unknown">
            <input
              type="checkbox"
              checked={unknown}
              onChange={(e) => setUnknown(e.target.checked)}
            />
            Not known at this time
          </label>
          {!unknown && (
            <>
              <label>
                Answer from the records
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </label>
              {onDraftChange ? (
                question.trim() && (
                  <SupportingStatements
                    review={review}
                    ids={claims.split(/[\s,]+/).filter(Boolean)}
                    onChange={(next) => setClaims(next.join(','))}
                    onSessionExpired={onSessionExpired}
                  />
                )
              ) : (
                <label>
                  Supporting profile record IDs (separate with commas)
                  <input value={claims} onChange={(e) => setClaims(e.target.value)} />
                </label>
              )}
            </>
          )}
          <button
            disabled={!question.trim() || (!unknown && (!text.trim() || !claims.trim()))}
            onClick={() =>
              void save({
                commandId: crypto.randomUUID(),
                releaseId: release!.id,
                question,
                text: unknown ? 'not known at this time' : text,
                unknown,
                claimIds: unknown ? [] : claims.split(/[\s,]+/).filter(Boolean),
              })
            }
          >
            <Save size={17} />
            Save answer
          </button>
          {onDraftChange && dirty && (
            <button
              className="secondary"
              type="button"
              onClick={() => {
                if (window.confirm('Discard the unsaved question and answer?')) clearDraft();
              }}
            >
              <X size={17} /> Discard question
            </button>
          )}
        </fieldset>
      )}
      {pending && (
        <button disabled={busy} onClick={() => void save(pending)}>
          <RefreshCw size={17} />
          Retry saving the answer
        </button>
      )}
    </section>
  );
}
