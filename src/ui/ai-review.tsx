import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, HardDrive, LoaderCircle, Send } from 'lucide-react';
import { Type } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';
import { AiReviewSchema, type AiReview } from '../contracts/ai-review.js';
import { SourceSchema } from '../contracts/profile.js';
import { ApiError, request } from './api.js';
import { documentTypeLabel } from './exercise-format.js';

const scopes: Record<AiReview['operation'], string> = {
  extraction:
    'All extracted text and source details, even for suggestions you left out. The original files are not included.',
  exercise: 'Confirmed profile, exercise aim, planning notes and supporting excerpts',
  image: 'Sender, headline and body of the saved message',
  interpretation:
    'Released update, team response, any earlier team replies, assessment criteria and follow-up choices',
  'full-report': 'Full saved exercise record, including any debrief',
  responses: 'Objectives, five final team replies, observations and open points',
};
const labels: Record<string, string> = {
  units: 'Source passages',
  environment: 'People, resources and statements',
  entities: 'People and resources',
  claims: 'Statements',
  target: 'Profile references',
  teamReplies: 'Team replies',
  response: 'Team response',
  previousDecisions: 'Earlier team replies at closure',
  releasedRoleBodies: 'Messages sent to participants',
  expectedActions: 'Actions to look for',
  informationRequests: 'Questions from the team',
  followUp: 'Follow-up',
  followUps: 'Follow-up choices',
  evidence: 'Supporting excerpts',
  organisationName: 'Organisation',
  exerciseAim: 'Exercise aim',
  exerciseNotes: 'Planning notes',
  openPoints: 'Open points',
};
function label(key: string) {
  if (Object.hasOwn(labels, key)) return labels[key];
  const words = key.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/\bId(s?)$/i, 'ID$1');
  return words.slice(0, 1).toUpperCase() + words.slice(1);
}

// Put business content before reference IDs. Preserve the order of all arrays.
function priority(key: string) {
  if (
    [
      'organisationName',
      'exerciseAim',
      'exerciseNotes',
      'response',
      'previousDecisions',
      'teamReplies',
      'units',
      'name',
      'text',
    ].includes(key)
  )
    return -1;
  return /^(target|id|version|hash)$|(?:Id|Ids|Hash)$/.test(key) ? 1 : 0;
}

// Render untrusted text as text. Keep every field visible, including identifiers,
// and offer the original prompt separately without reformatting it.
function Information({ value }: { value: unknown }) {
  if (value === null || typeof value !== 'object')
    return <span>{value === null ? 'null' : value === '' ? '""' : String(value)}</span>;
  if (Array.isArray(value))
    return value.length ? (
      <ol>
        {value.map((item, i) => (
          <li key={i}>
            <Information value={item} />
          </li>
        ))}
      </ol>
    ) : (
      <span>[]</span>
    );
  return (
    <dl>
      {Object.entries(value)
        .sort(([a], [b]) => priority(a) - priority(b))
        .map(([key, field]) => (
          <div key={key}>
            <dt>{label(key)}</dt>
            <dd>
              <Information value={field} />
            </dd>
          </div>
        ))}
    </dl>
  );
}

// Summarise the actual preview, never a possibly newer set of files on the page.
const sourceList = Type.Object({
  sources: Type.Array(
    Type.Object({
      id: SourceSchema.properties.id,
      title: SourceSchema.properties.title,
      kind: SourceSchema.properties.kind,
      warnings: Type.Array(Type.String()),
    }),
  ),
  units: Type.Array(Type.Object({ sourceId: SourceSchema.properties.id })),
});

function SourceInformation({ value }: { value: unknown }) {
  if (!Value.Check(sourceList, value)) return <Information value={value} />;
  const warnings = new Set(value.sources.flatMap((source) => source.warnings));
  return (
    <section className="ai-sources" aria-label="Sources in this request">
      <strong>
        {value.sources.length} {value.sources.length === 1 ? 'source' : 'sources'} in this request
      </strong>
      <ul>
        {value.sources.map((source) => {
          const count = value.units.filter((unit) => unit.sourceId === source.id).length;
          return (
            <li key={source.id}>
              <strong>{source.title}</strong>
              <span className="muted">
                {documentTypeLabel(source.kind)} / {count} {count === 1 ? 'passage' : 'passages'}
              </span>
            </li>
          );
        })}
      </ul>
      {[...warnings].map((warning) => (
        <p className="intake-warning" key={warning}>
          {warning}
        </p>
      ))}
      <details>
        <summary>All text and source details</summary>
        <Information value={value} />
      </details>
    </section>
  );
}

type ReviewRequest = { path: string; body: unknown; send: (hash: string) => void };
function ReviewDialog({
  command,
  close,
  expired,
}: {
  command: ReviewRequest;
  close: () => void;
  expired: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [review, setReview] = useState<AiReview | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Information');
  const info = useMemo(() => review && JSON.parse(review.data), [review]);
  const local = review?.destination === 'local';
  const expiredRef = useRef(expired);
  expiredRef.current = expired;
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    let current = true;
    void request(AiReviewSchema, command.path + '/preview', command.body)
      .then((next) => {
        if (current) setReview(next);
      })
      .catch((cause) => {
        if (!current) return;
        if (cause instanceof ApiError && cause.status === 401) expiredRef.current();
        else
          setError(
            cause instanceof ApiError
              ? cause.message
              : 'The request could not be displayed. Nothing was sent.',
          );
      });
    return () => {
      current = false;
      element.close();
    };
  }, [command]);

  return createPortal(
    <dialog className="ai-review" ref={dialog} aria-labelledby="ai-review-heading" onCancel={close}>
      <header>
        <h2 id="ai-review-heading">Review AI request</h2>
        {review && (
          <>
            <p>
              {local ? <HardDrive size={17} /> : <Cloud size={17} />}
              <strong>{local ? 'Local Qwen' : 'ChatGPT subscription via Codex'}</strong>
              <span className="muted">{review.model}</span>
            </p>
            <p>{scopes[review.operation]}</p>
            <div className="page-tabs" role="tablist" aria-label="Request details">
              {[
                'Information',
                'Exact prompt',
                ...(review.outputSchema ? ['Reply format'] : []),
              ].map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={tab === item}
                  className={tab === item ? 'active' : ''}
                  onClick={() => setTab(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </>
        )}
      </header>
      <div className="ai-review-content" key={tab} role="tabpanel" aria-label={tab} tabIndex={0}>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : !review ? (
          <p role="status">
            <LoaderCircle className="spinner" size={16} /> Preparing a local preview...
          </p>
        ) : tab === 'Information' && review.operation === 'extraction' ? (
          <SourceInformation value={info} />
        ) : tab === 'Information' ? (
          <Information value={info} />
        ) : tab === 'Exact prompt' ? (
          <>
            <strong>Application instruction</strong>
            <pre>{review.instruction}</pre>
            <strong>Prompt</strong>
            <pre>{review.prompt}</pre>
          </>
        ) : (
          <pre>{review.outputSchema}</pre>
        )}
      </div>
      <footer>
        <button className="secondary" type="button" onClick={close}>
          Cancel
        </button>
        {review && (
          <button
            className="primary"
            type="button"
            onClick={() => {
              close();
              command.send(review.hash);
            }}
          >
            <Send size={16} />
            {local ? 'Send to local Qwen' : 'Send to ChatGPT'}
          </button>
        )}
      </footer>
    </dialog>,
    document.body,
  );
}

export function useAiReview(onSessionExpired: () => void) {
  const [command, setCommand] = useState<ReviewRequest | null>(null);
  return {
    open: (path: string, body: unknown, send: ReviewRequest['send']) =>
      setCommand({ path, body, send }),
    dialog: command && (
      <ReviewDialog command={command} close={() => setCommand(null)} expired={onSessionExpired} />
    ),
  };
}
