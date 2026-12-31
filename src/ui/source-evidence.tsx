import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, FileText, Search, X } from 'lucide-react';
import type { IntakeSource, SourceUnit } from '../contracts/intake.js';
import type { Evidence } from '../contracts/profile.js';
import { sourceLocation, sourceTitle } from './exercise-format.js';

// Keep exact source offsets. PDF line wraps are not necessarily paragraph breaks.
const headingPattern = /^(?:#{1,4}\s|\d+(?:\.\d+)*\.?\s+\p{Lu}|[A-Z][A-Z /&-]{4,}\s*$)/u;
const isHeading = (text: string) => text.length < 100 && headingPattern.test(text.trim());
const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
function readingLines(text: string) {
  const lines: string[] = [];
  for (const row of text.split(/(?<=\n)/)) {
    const last = lines.at(-1);
    if (
      last &&
      last.length + row.length < 350 &&
      !isHeading(last) &&
      !isHeading(row) &&
      !/[.!?;:]\s*$/.test(last) &&
      !/^\s*(?:[-*]|[a-z]\.)\s/.test(row)
    )
      lines[lines.length - 1] += row;
    else lines.push(row);
  }
  return lines
    .flatMap((line) =>
      line.length > 380 ? Array.from(segmenter.segment(line), (p) => p.segment) : [line],
    )
    .flatMap((line) => (line.length > 1000 ? (line.match(/[\s\S]{1,500}/gu) ?? []) : [line]));
}

// Whitespace can differ between an extracted PDF and a typed search or linked excerpt.
function searchPattern(term: string) {
  return new RegExp(
    term
      .trim()
      .split(/\s+/)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('\\s+'),
    'iu',
  );
}

export function quoteFor(text: string, term = '') {
  const parts = readingLines(text);
  const hit = term && searchPattern(term).exec(text);
  if (!hit) return parts.find((p) => p.trim())?.trim() ?? '';
  const end = hit.index + hit[0].length;
  let offset = 0;
  const context = parts
    .filter((line) => {
      const start = offset;
      offset += line.length;
      return start < end && offset > hit.index;
    })
    .join('')
    .trim();
  return context.length <= 1000 ? context : hit[0].slice(0, 1000);
}

function Passage({
  unit,
  highlight,
  quote,
  onQuote,
  exact,
}: {
  unit: SourceUnit;
  highlight: string;
  quote: string;
  onQuote?: (text: string) => void;
  exact: boolean;
}) {
  const pane = useRef<HTMLPreElement>(null);
  const lines = useMemo(() => (exact ? [unit.text] : readingLines(unit.text)), [unit, exact]);
  const match = highlight ? searchPattern(highlight).exec(unit.text) : null;
  useEffect(() => {
    const current = pane.current;
    if (!current) return;
    const match = current.querySelector('mark') ?? current.querySelector('[aria-pressed="true"]');
    current.scrollTop = match
      ? match.getBoundingClientRect().top -
        current.getBoundingClientRect().top +
        current.scrollTop -
        35
      : 0;
  }, [unit, highlight, exact, quote]);
  let offset = 0;
  return (
    <pre
      ref={pane}
      tabIndex={0}
      aria-label={sourceLocation(unit.locator)}
      className={exact ? 'evidence-raw' : 'evidence-reading'}
    >
      {lines.map((line) => {
        const start = offset;
        offset += line.length;
        const heading = !exact && isHeading(line);
        let content: ReactNode = line;
        if (match && match.index < offset && match.index + match[0].length > start) {
          const left = Math.max(0, match.index - start),
            right = match.index + match[0].length - start;
          content = (
            <>
              {line.slice(0, left)}
              <mark>{line.slice(left, right)}</mark>
              {line.slice(right)}
            </>
          );
        }
        if (onQuote && !exact && lines.length > 1 && line.trim())
          return (
            <button
              type="button"
              title="Select this quote"
              key={start}
              className={heading ? 'passage-heading' : undefined}
              aria-pressed={line.trim() === quote.trim()}
              onClick={() => onQuote(line.trim())}
            >
              {content}
            </button>
          );
        return (
          <span className={heading ? 'passage-heading' : undefined} key={start}>
            {content}
          </span>
        );
      })}
    </pre>
  );
}

export function SourcePreview({
  source,
  reference,
  close,
}: {
  source: IntakeSource;
  reference: Evidence;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const unit = source.units.find((item) => item.locator === reference.locator);
  useEffect(() => {
    const current = dialog.current;
    if (!current) return;
    current.showModal();
    current.querySelector('mark')?.scrollIntoView({ block: 'center' });
    return () => current.close();
  }, []);
  return (
    <dialog
      className="source-preview"
      ref={dialog}
      aria-labelledby="source-heading"
      onClose={close}
    >
      <div className="source-reader-header">
        <div>
          <h3 id="source-heading">
            {sourceTitle(source.title)}, {sourceLocation(reference.locator)}
          </h3>
          <small className="muted">Version {source.version}</small>
        </div>
        <form method="dialog">
          <button
            type="submit"
            className="icon-button"
            title="Close source"
            aria-label="Close source"
          >
            <X size={18} />
          </button>
        </form>
      </div>
      {unit ? (
        <Passage unit={unit} exact highlight={reference.excerpt} quote={reference.excerpt} />
      ) : (
        <blockquote>{reference.excerpt}</blockquote>
      )}
    </dialog>
  );
}

// A long page may have several selectable sections. Distinguish only those
// options by their opening words, not by the parser's internal section number.
function locationLabels(units: SourceUnit[]) {
  const counts = new Map<string, number>();
  for (const unit of units) {
    const label = sourceLocation(unit.locator);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return new Map(
    units.map((unit) => {
      const location = sourceLocation(unit.locator);
      const label = location.replace(/^page /, 'Page ');
      const start =
        counts.get(location)! > 1 ? ': ' + unit.text.trim().replace(/\s+/g, ' ').slice(0, 48) : '';
      return [unit.id, label + start];
    }),
  );
}

export function SourceEvidence({
  sources,
  source,
  unit,
  reference,
  quote,
  select,
}: {
  sources: IntakeSource[];
  source: IntakeSource | undefined;
  unit: SourceUnit | undefined;
  reference: Evidence | null;
  quote: string;
  select: (sourceId: string, unitId: string, quote?: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [exact, setExact] = useState(false);
  const term = search.trim();
  const units = source?.units ?? [];
  const labels = useMemo(() => locationLabels(units), [units]);
  const matches = useMemo(() => {
    if (!term) return units;
    const pattern = searchPattern(term);
    return units.filter((u) => pattern.test(u.text));
  }, [units, term]);
  const index = matches.findIndex((u) => u.id === unit?.id);
  const move = (i: number) => {
    if (source && matches[i]) select(source.id, matches[i].id, quoteFor(matches[i].text, term));
  };
  const linked =
    reference && reference.sourceId === source?.id && reference.locator === unit?.locator;
  return (
    <>
      <div className="source-reader-header">
        <h3>Source evidence</h3>
        <div className="reader-mode" role="group" aria-label="Source display">
          <button
            type="button"
            title="Reading view"
            aria-pressed={!exact}
            onClick={() => setExact(false)}
          >
            <BookOpen size={16} />
          </button>
          <button
            type="button"
            title="Exact source text"
            aria-pressed={exact}
            onClick={() => setExact(true)}
          >
            <FileText size={16} />
          </button>
        </div>
      </div>
      <label>
        Evidence source
        <select
          aria-label="Evidence source"
          value={source?.id ?? ''}
          onChange={(event) => {
            const next = sources.find((s) => s.id === event.target.value);
            setSearch('');
            select(next?.id ?? '', next?.units[0]?.id ?? '');
          }}
        >
          <option value="">Choose source</option>
          {sources.map((item) => (
            <option value={item.id} key={item.id}>
              {sourceTitle(item.title)}
            </option>
          ))}
        </select>
      </label>
      {source && (
        <>
          <div className="evidence-search">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Search this source"
              type="search"
              placeholder="Search this source"
              value={search}
              maxLength={160}
              onChange={(event) => {
                const next = event.target.value.trim();
                setSearch(event.target.value);
                const pattern = searchPattern(next);
                const hit =
                  unit && pattern.test(unit.text) ? unit : units.find((u) => pattern.test(u.text));
                select(source.id, hit?.id ?? '', hit ? quoteFor(hit.text, next) : undefined);
              }}
            />
          </div>
          {term && (
            <p className="muted" role="status">
              {matches.length ? 'Match ' + (index + 1) + ' of ' + matches.length : 'No matches'}
            </p>
          )}
          {matches.length > 0 && (
            <div className="reader-arrows">
              <select
                aria-label="Source location"
                value={unit?.id ?? ''}
                onChange={(event) => {
                  const hit = units.find((u) => u.id === event.target.value);
                  select(source.id, event.target.value, hit ? quoteFor(hit.text, term) : undefined);
                }}
              >
                {matches.map((item) => (
                  <option key={item.id} value={item.id}>
                    {labels.get(item.id)}
                  </option>
                ))}
              </select>
              {matches.length > 1 && (
                <>
                  <button
                    type="button"
                    className="icon-button"
                    title="Previous section"
                    aria-label="Previous section"
                    disabled={index <= 0}
                    onClick={() => move(index - 1)}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    title="Next section"
                    aria-label="Next section"
                    disabled={index + 1 >= matches.length}
                    onClick={() => move(index + 1)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
            </div>
          )}
          {unit && (
            <Passage
              unit={unit}
              highlight={search.trim() || (linked ? reference.excerpt : '')}
              quote={quote}
              onQuote={(text) => {
                setSearch('');
                select(source.id, unit.id, text);
              }}
              exact={exact}
            />
          )}
          {source.warnings.map((warning) => (
            <p className="intake-warning" key={warning}>
              {warning}
            </p>
          ))}
        </>
      )}
    </>
  );
}
