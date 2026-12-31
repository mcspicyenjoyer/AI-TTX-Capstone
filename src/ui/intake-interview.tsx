import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, LockKeyhole, Save, X } from 'lucide-react';
import type { Intake, Interview } from '../contracts/intake.js';
import type { Evidence } from '../contracts/profile.js';
import { sourceLocation, sourceTitle } from './exercise-format.js';
import { statementText } from './intake-checks.js';
import {
  interviewField,
  interviewGuide,
  interviewQuestions,
  lastQuestion,
  maySummarise,
} from '../contracts/interview.js';

const groups = [
  { label: 'Service', from: 1, to: 3 },
  { label: 'Decisions and roles', from: 4, to: 7 },
  { label: 'Practice', from: 8, to: 10 },
  { label: 'Review and investigation', from: 11, to: 16 },
];
const tiers = { promoter: 'Promoter', performer: 'Performer', unsure: 'Not sure' } as const;
type Entry = Interview['responses'][number];

export function IntakeInterview({
  draft,
  focusEvidence,
  changes,
  locked,
  change,
  save,
}: {
  draft: Intake;
  focusEvidence: (references: Evidence[]) => void;
  changes: Interview | null;
  locked: boolean;
  change: (next: Interview | null) => void;
  save: (value: Interview, reviewed: boolean) => void;
}) {
  const [page, setPage] = useState(0);
  const start = useRef<HTMLDivElement>(null);
  const value = changes ?? draft.interview;
  const account = value?.format === 'account';
  const reviewTitle = account ? 'Check selected summaries' : 'Check profile statements';
  const count = value ? lastQuestion(value.tier) : 0;
  const sections = groups.filter(({ from }) => from <= count);
  const section = sections[page];
  const guide = value && interviewGuide(draft, value);
  const applied = !!draft.interviewSourceId;
  const finished = applied || !!draft.confirmedProfile;
  const plans = draft.sources.filter((source) => source.kind === 'irp');
  const references = draft.claims.flatMap((claim) => {
    if (claim.review !== 'accepted' || claim.status !== 'fact') return [];
    return claim.evidence.flatMap((citation) => {
      const plan = plans.find((source) => source.id === citation.sourceId);
      return plan ? [{ claim, plan, citation }] : [];
    });
  });
  const entry = (question: number) => value?.responses.find((item) => item.question === question);
  const missingSetup = Array.from({ length: 7 }, (_, i) => i + 1).filter((n) => !entry(n));
  function navigate(index: number) {
    setPage(index);
    requestAnimationFrame(() => start.current?.focus());
  }
  function choose(tier: Interview['tier']) {
    const responses =
      value?.responses.filter(({ question }) => question <= lastQuestion(tier)) ?? [];
    if (
      value &&
      responses.length < value.responses.length &&
      !window.confirm(
        'Remove responses 11 to 16 from this interview? Previous saved revisions stay on this installation.',
      )
    )
      return;
    setPage(0);
    change({ ...value, tier, responses, answers: value?.answers ?? {} });
  }
  function edit(next: Entry) {
    if (!value) return;
    const responses = value.responses.filter(({ question }) => question !== next.question);
    if (next.note) responses.push(next);
    change({ ...value, responses: responses.sort((a, b) => a.question - b.question) });
  }
  if (finished && value)
    return (
      <details className="interview-history">
        <summary>Organiser interview: {tiers[value.tier]} (facilitator only)</summary>
        <p>
          {applied
            ? 'Selected statements were added to the sources.'
            : 'No interview statements were added.'}
        </p>
        {account && <p>Written account: summaries only. Profile fields were not shared.</p>}
        <ul>
          {Object.entries(value.answers).map(([key, name]) => (
            <li key={key}>
              {interviewField[key as keyof Interview['answers']].label}: {name}
            </li>
          ))}
        </ul>
        {value.responses.map(({ question, note, summary }) => (
          <div key={question}>
            <strong>
              {question}. {interviewQuestions[question]}
            </strong>
            <p>{note}</p>
            {summary && (
              <p>
                {account ? 'Account' : 'Profile'} summary: {summary}
              </p>
            )}
          </div>
        ))}
      </details>
    );
  return (
    <div className="intake-form interview">
      {plans.length > 0 && (
        <div className="interview-plan">
          <strong>Plan review and open questions</strong>
          <p>Check what still applies, what has changed and what the plan leaves open.</p>
          {references.length > 0 ? (
            <details className="interview-history">
              <summary>Reviewed IRP references ({references.length})</summary>
              {references.map(({ claim, plan, citation }, index) => (
                <div key={index}>
                  <p>{statementText(draft, claim)}</p>
                  <button
                    type="button"
                    className="check-citation"
                    onClick={() => focusEvidence([citation])}
                  >
                    {sourceTitle(plan.title)} / {plan.version} / {sourceLocation(citation.locator)}
                  </button>
                </div>
              ))}
            </details>
          ) : (
            <span className="muted">No IRP statements have been accepted as facts yet.</span>
          )}
        </div>
      )}
      <fieldset disabled={locked}>
        <legend>{interviewQuestions[0]}</legend>
        <div className="interview-tier">
          {(Object.keys(tiers) as Interview['tier'][]).map((tier) => (
            <label key={tier}>
              <input
                type="radio"
                name="tier"
                value={tier}
                checked={value?.tier === tier}
                onChange={() => choose(tier)}
              />
              {tiers[tier]}
            </label>
          ))}
        </div>
        <p className="muted">
          <LockKeyhole size={14} /> The tier and interview notes stay in the facilitator's local
          draft history. Only reviewed profile fields and selected summaries become sources.
        </p>
      </fieldset>
      {value && guide && (
        <>
          <label>
            Source from this interview
            <select
              disabled={locked}
              value={value.format ?? 'shared-files'}
              onChange={(event) => {
                change({
                  ...value,
                  format: event.target.value === 'account' ? 'account' : 'shared-files',
                });
                setPage(0);
              }}
            >
              <option value="shared-files">Shared files with in-house support</option>
              <option value="account">Written account (summaries only)</option>
            </select>
          </label>
          <div ref={start} tabIndex={-1} className="interview-nav">
            <label>
              Interview section
              <select value={page} onChange={(event) => navigate(Number(event.target.value))}>
                {sections.map(({ from, to, label }, index) => (
                  <option key={from} value={index}>
                    {from}-{to}: {label}
                  </option>
                ))}
                <option value={sections.length}>{reviewTitle}</option>
              </select>
            </label>
            <span className="muted">
              {value.responses.length} of {count} notes
            </span>
          </div>
          {section && guide.blocked && (
            <p className="intake-warning" role="status">
              {guide.blocked}
            </p>
          )}
          {section ? (
            <fieldset disabled={locked}>
              {interviewQuestions.map((questionText, question) => {
                if (question < section.from || question > section.to) return null;
                const response = entry(question);
                const selected = response?.summary !== undefined;
                return (
                  <section key={question} className="interview-question">
                    <h3>
                      {question}. {questionText}
                    </h3>
                    {guide.fields
                      .filter(({ key }) => interviewField[key].question === question)
                      .map(({ key, choices }) => (
                        <label key={key}>
                          Profile: {interviewField[key].label}
                          <input
                            maxLength={160}
                            value={value.answers[key] ?? ''}
                            list={'interview-' + key}
                            onChange={(event) => {
                              const answers = { ...value.answers };
                              if (event.target.value) answers[key] = event.target.value;
                              else delete answers[key];
                              change({ ...value, answers });
                            }}
                          />
                          <datalist id={'interview-' + key}>
                            {choices.map((name, index) => (
                              <option value={name} key={index} />
                            ))}
                          </datalist>
                        </label>
                      ))}
                    <label>
                      Facilitator note
                      <textarea
                        rows={2}
                        aria-label={'Q' + question + ' facilitator note'}
                        maxLength={1200}
                        value={response?.note ?? ''}
                        onChange={(event) =>
                          edit({ ...response, question, note: event.target.value })
                        }
                      />
                    </label>
                    {maySummarise(question) && response?.note.trim() && (
                      <label className="acknowledgement">
                        <input
                          type="checkbox"
                          checked={selected}
                          aria-label={'Include a summary of Q' + question}
                          onChange={(event) =>
                            edit(
                              event.target.checked
                                ? { ...response, summary: '' }
                                : { question, note: response.note },
                            )
                          }
                        />
                        Include a summary in the {account ? 'account' : 'profile'}
                      </label>
                    )}
                    {response && selected && (
                      <label>
                        Q{question} {account ? 'account' : 'profile'} summary
                        <textarea
                          rows={3}
                          maxLength={900}
                          value={response.summary}
                          onChange={(event) => edit({ ...response, summary: event.target.value })}
                        />
                      </label>
                    )}
                  </section>
                );
              })}
            </fieldset>
          ) : (
            <fieldset disabled={locked}>
              <legend>{reviewTitle}</legend>
              {account && (
                <p>
                  Written account only. Profile fields stay private. No people, resources or
                  relationships are accepted from this account automatically.
                </p>
              )}
              <p>
                Only the statements below become a source. Check for private details. This is
                reported practice, not a verified plan.
              </p>
              {guide.service && guide.system && (
                <p>
                  Service: <strong>{guide.service.name}</strong>. System:{' '}
                  <strong>{guide.system.name}</strong>.
                </p>
              )}
              {missingSetup.length > 0 && (
                <p className="muted">
                  No separate note for {missingSetup.map((n) => 'Q' + n).join(', ')}. Check any
                  remaining gaps before play.
                </p>
              )}
              {guide.superseded.length > 0 && (
                <>
                  <p>
                    Existing sources now cover:{' '}
                    {guide.superseded
                      .map((key) => interviewField[key].label + ' (' + value.answers[key] + ')')
                      .join(', ')}
                    .
                  </p>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      const answers = { ...value.answers };
                      for (const key of guide.superseded) delete answers[key];
                      change({ ...value, answers });
                    }}
                  >
                    <X size={16} />
                    Remove superseded fields
                  </button>
                </>
              )}
              <ol className="interview-summary">
                {guide.lines.map((line, index) => (
                  <li key={index}>
                    <strong>Q{line.question}</strong> {line.text}
                  </li>
                ))}
              </ol>
              {guide.problem ? (
                <p className="intake-warning" role="status">
                  {guide.problem}
                </p>
              ) : (
                <form
                  className="intake-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!locked && !guide.problem) save(value, true);
                  }}
                >
                  <label className="acknowledgement">
                    <input
                      key={draft.revision + ':' + value.format + JSON.stringify(guide.lines)}
                      type="checkbox"
                      required
                    />{' '}
                    I checked these statements{account ? '' : ' and the roles'}. They contain
                    fictional information only.
                  </label>
                  <button className="primary" type="submit">
                    <Check size={16} />
                    {account ? 'Add written account' : 'Add reviewed statements'}
                  </button>
                </form>
              )}
            </fieldset>
          )}
          {section && guide.invalid && (
            <p className="intake-warning" role="status">
              {guide.invalid}
            </p>
          )}
          <div className="run-actions">
            {page > 0 && (
              <button className="secondary" type="button" onClick={() => navigate(page - 1)}>
                <ArrowLeft size={16} />
                Back
              </button>
            )}
            {section && (
              <button className="primary" type="button" onClick={() => navigate(page + 1)}>
                {page + 1 === sections.length ? reviewTitle : 'Next section'}
                <ArrowRight size={16} />
              </button>
            )}
            {section && page + 1 < sections.length && (
              <button className="secondary" type="button" onClick={() => navigate(sections.length)}>
                {reviewTitle}
              </button>
            )}
            {!!changes && (
              <>
                <button
                  className="secondary"
                  type="button"
                  disabled={locked || !!guide.invalid}
                  onClick={() => save(value, false)}
                >
                  <Save size={16} />
                  Save interview
                </button>
                <button
                  className="icon-button"
                  type="button"
                  title="Discard unsaved interview changes"
                  aria-label="Discard unsaved interview changes"
                  disabled={locked}
                  onClick={() => {
                    if (window.confirm('Discard unsaved interview changes?')) {
                      setPage(0);
                      change(null);
                    }
                  }}
                >
                  <X size={16} />
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
