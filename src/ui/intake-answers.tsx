import { Check, X } from 'lucide-react';
import type { AnswerIntake, GuidedAnswers, Intake } from '../contracts/intake.js';
import { sharedFilesGuide, supplierStartLine } from '../contracts/intake-guidance.js';

export type AnswerFields = GuidedAnswers & {
  serviceId?: string;
  localTime?: string;
  offset?: string;
};

export function IntakeAnswers({
  draft,
  answers,
  awaitingStart,
  locked,
  change,
  submit,
}: {
  draft: Intake;
  answers: AnswerFields;
  awaitingStart?: string[] | undefined;
  locked: boolean;
  change: (answers: AnswerFields) => void;
  submit: (visible: AnswerIntake['answers']) => void;
}) {
  const services = draft.entities.filter((e) => awaitingStart?.includes(e.id));
  const service =
    services.length === 1 ? services[0] : services.find((s) => s.id === answers.serviceId);
  const start = answers.localTime && answers.offset ? answers.localTime + answers.offset : '';
  const { fields, lines, problem } = awaitingStart
    ? {
        fields: [],
        lines: service && start ? [supplierStartLine(service, start)] : [],
        problem:
          answers.offset && !/^(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(answers.offset)
            ? 'Enter the time zone as a UTC offset, such as +08:00, or Z for UTC.'
            : '',
      }
    : sharedFilesGuide(draft, answers);
  const complete = !problem && lines.length > 0 && fields.every(({ key }) => answers[key]?.trim());
  function update(key: keyof AnswerFields, value: string) {
    const next = { ...answers };
    if (value) next[key] = value;
    else delete next[key];
    change(next);
  }
  return (
    <form
      className="intake-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!complete || locked) return;
        if (awaitingStart && service) submit({ serviceId: service.id, start });
        else submit(Object.fromEntries(fields.map(({ key }) => [key, answers[key]!])));
      }}
    >
      <fieldset disabled={locked}>
        <legend>
          {awaitingStart
            ? 'Start of the supplier exercise'
            : 'Staff cannot open shared files supported by in-house IT'}
        </legend>
        {awaitingStart && (
          <>
            {services.length > 1 && (
              <label>
                Business service
                <select
                  required
                  value={answers.serviceId ?? ''}
                  onChange={(event) => update('serviceId', event.target.value)}
                >
                  <option value="">Choose a service</option>
                  {services.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Exercise start date and time
              <input
                type="datetime-local"
                required
                max="9999-12-31T23:59"
                value={answers.localTime ?? ''}
                onChange={(event) => update('localTime', event.target.value)}
              />
            </label>
            <label>
              Time zone (UTC offset, such as +08:00)
              <input
                required
                maxLength={6}
                value={answers.offset ?? ''}
                onChange={(event) => update('offset', event.target.value)}
              />
            </label>
          </>
        )}
        {fields.map(({ key, question, choices }) => (
          <label key={key}>
            {question}
            <input
              value={answers[key] ?? ''}
              required
              maxLength={160}
              list={'choices-' + key}
              onChange={(event) => update(key, event.target.value)}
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
        {!awaitingStart && !problem && !fields.length && (
          <p>The reviewed sources already cover these questions.</p>
        )}
        {complete && (
          <>
            <strong>
              {awaitingStart
                ? 'Exercise setting, not an incident report'
                : 'Reported practice, not a check of the plan'}
            </strong>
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
