import { X } from 'lucide-react';
import { aimLabels, type aimQuestions } from '../contracts/intake-guidance.js';
import { exerciseNoteLength, exerciseNoteLimit, type ExerciseNote } from '../contracts/profile.js';

const choices = {
  reported: 'Add a planning detail',
  unknown: 'Unknown',
  private: 'Keep private',
  'not-assessed': 'Detail omitted',
};

export function ExerciseNotes({ notes }: { notes?: ExerciseNote[] }) {
  if (!notes?.length) return null;
  return (
    <>
      <strong>Exercise planning notes</strong>
      <ul className="run-references" aria-label="Exercise planning notes">
        {notes.map((note) => (
          <li key={note.topic}>
            {aimLabels[note.topic]}:{' '}
            {note.status === 'reported' ? note.detail : choices[note.status]}
          </li>
        ))}
      </ul>
    </>
  );
}

export function AimQuestions({
  questions,
  notes,
  change,
  locked,
}: {
  questions: ReturnType<typeof aimQuestions>;
  notes: ExerciseNote[];
  change: (notes: ExerciseNote[]) => void;
  locked: boolean;
}) {
  if (!questions.length) return null;
  return (
    <div className="intake-form">
      <strong>Exercise planning notes</strong>
      <span>Fictional details only. These notes are not verified plan requirements.</span>
      {questions.map(({ topic, question }) => {
        const note = notes.find((item) => item.topic === topic);
        const others = notes.filter((item) => item.topic !== topic);
        const detail = note?.status === 'reported' ? note.detail : '';
        const length = exerciseNoteLength(detail);
        const excess = length - exerciseNoteLimit;
        const counter = 'planning-' + topic + '-count';
        return (
          <fieldset key={topic} disabled={locked}>
            <legend>{question}</legend>
            <select
              aria-label={'Answer for ' + aimLabels[topic]}
              value={note?.status ?? 'reported'}
              onChange={(event) => {
                // A withheld answer must never carry previously typed detail.
                const status = event.target.value as ExerciseNote['status'];
                change(status === 'reported' ? others : [...others, { topic, status }]);
              }}
            >
              {Object.entries(choices).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {(!note || note.status === 'reported') && (
              <div className="planning-detail">
                <textarea
                  aria-label={question}
                  aria-describedby={counter}
                  aria-invalid={excess > 0}
                  rows={4}
                  required
                  value={detail}
                  onChange={(event) => {
                    const detail = event.target.value;
                    change(detail ? [...others, { topic, status: 'reported', detail }] : others);
                  }}
                />
                <div id={counter}>
                  <span role="status">
                    {excess > 0 &&
                      'Shorten this note by ' +
                        excess +
                        (excess === 1 ? ' character.' : ' characters.')}
                  </span>
                  <span>
                    {length} / {exerciseNoteLimit} characters
                  </span>
                </div>
              </div>
            )}
          </fieldset>
        );
      })}
      {notes.some((note) => note.status === 'not-assessed') && (
        <span>Omitting a planning detail does not remove a required exercise decision.</span>
      )}
      {!!notes.length && (
        <button className="secondary" type="button" disabled={locked} onClick={() => change([])}>
          <X size={16} /> Discard notes
        </button>
      )}
    </div>
  );
}
