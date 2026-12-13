import { Check, X } from 'lucide-react';
import type { GuidedAnswers, Intake } from '../contracts/intake.js';
import { sharedFilesGuide } from '../contracts/intake-guidance.js';

export function IntakeAnswers({
  draft,
  answers,
  locked,
  change,
  submit,
}: {
  draft: Intake;
  answers: GuidedAnswers;
  locked: boolean;
  change: (answers: GuidedAnswers) => void;
  submit: (visible: GuidedAnswers) => void;
}) {
  const { fields, lines, problem } = sharedFilesGuide(draft, answers);
  const complete = !problem && lines.length > 0 && fields.every(({ key }) => answers[key]?.trim());
  return (
    <form
      className="intake-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (complete && !locked)
          submit(Object.fromEntries(fields.map(({ key }) => [key, answers[key]!])));
      }}
    >
      <fieldset disabled={locked}>
        <legend>Staff cannot open shared files supported by in-house IT</legend>
        {fields.map(({ key, question, choices }) => (
          <label key={key}>
            {question}
            <input
              value={answers[key] ?? ''}
              required
              maxLength={160}
              list={'choices-' + key}
              onChange={(event) => {
                const next = { ...answers };
                if (event.target.value) next[key] = event.target.value;
                else delete next[key];
                change(next);
              }}
            />
            <datalist id={'choices-' + key}>
              {choices.map((name, i) => (
                <option value={name} key={i} />
              ))}
            </datalist>
          </label>
        ))}
        {problem && (
          <span className="intake-warning" role="status">
            {problem}
          </span>
        )}
        {!problem && !fields.length && <p>The reviewed sources already cover these questions.</p>}
        {complete && (
          <>
            <strong>Reported practice, not a check of the plan</strong>
            <ul className="run-references">
              {lines.map(({ text }, i) => (
                <li key={i}>{text}</li>
              ))}
            </ul>
            <label className="acknowledgement">
              <input key={JSON.stringify(answers)} type="checkbox" required />I checked these
              statements. They describe a fictional exercise without real company or personal
              information.
            </label>
          </>
        )}
        <div className="run-actions">
          {complete && (
            <button className="primary" type="submit">
              <Check size={16} />
              Accept answers
            </button>
          )}
          {!!Object.keys(answers).length && (
            <button className="secondary" type="button" onClick={() => change({})}>
              <X size={16} />
              Discard answers
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
