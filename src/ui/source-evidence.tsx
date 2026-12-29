import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, FileText, Search } from 'lucide-react';
import type { IntakeSource, SourceUnit } from '../contracts/intake.js';
import type { Evidence } from '../contracts/profile.js';
import { sourceTitle } from './exercise-format.js';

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
  onQuote: (text: string) => void;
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
      aria-label={unit.locator}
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
        if (!exact && lines.length > 1 && line.trim())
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
        <div className="reader-mode" role="group" aria-label="Passage display">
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
          <div className="source-reader-header">
            <span className="muted" aria-live="polite">
              {term && !matches.length
                ? 'No matching passages'
                : (term ? 'Match ' : 'Passage ') + (index + 1) + ' of ' + matches.length}
            </span>
            <div className="reader-arrows">
              <button
                type="button"
                className="icon-button"
                title="Previous passage"
                aria-label="Previous passage"
                disabled={index <= 0}
                onClick={() => move(index - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="icon-button"
                title="Next passage"
                aria-label="Next passage"
                disabled={index + 1 >= matches.length}
                onClick={() => move(index + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <select
            aria-label="Evidence passage"
            value={unit?.id ?? ''}
            onChange={(event) => {
              const hit = units.find((u) => u.id === event.target.value);
              select(source.id, event.target.value, hit ? quoteFor(hit.text, term) : undefined);
            }}
          >
            <option value="">Choose passage</option>
            {matches.map((item) => (
              <option key={item.id} value={item.id}>
                {item.locator}
              </option>
            ))}
          </select>
          {linked && !term && (
            <p className="evidence-active">Linked passage: {reference.locator}</p>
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
