import { useState } from 'react';
import { FileSearch, FileText, Pencil, Plus, X } from 'lucide-react';
import type { Intake } from '../contracts/intake.js';
import type { Evidence } from '../contracts/profile.js';
import { leaveUnconfirmed, type ClaimCheck } from '../contracts/reconciliation.js';
import { proposedDetail, type Passage } from '../contracts/decision-passages.js';
import { claimWording } from '../contracts/claim-wording.js';
import { sourceLocation, sourceTitle } from './exercise-format.js';

type Props = {
  draft: Intake;
  checks: ClaimCheck[];
  passages: Passage[];
  locked: boolean;
  update: (change: (draft: Intake) => void) => void;
  focus: (references: Evidence[]) => void;
  openStatement: (id: string) => void;
};

export function statementText(draft: Intake, claim: Intake['claims'][number]) {
  const name = (id: string) => draft.entities.find((item) => item.id === id)?.name ?? '';
  const value = typeof claim.value === 'string' && !claim.value.trim() ? null : claim.value;
  return claimWording(
    { ...claim, value, explanation: '' },
    name(claim.subjectId),
    claim.objectId ? name(claim.objectId) : null,
  );
}

function PlanDetail({
  draft,
  locked,
  update,
  passage,
}: Pick<Props, 'draft' | 'locked' | 'update'> & { passage: Passage }) {
  const [subject, setSubject] = useState('');
  const choices = draft.entities.filter((item) => item.review !== 'rejected');
  return (
    <div className="check-actions">
      <label>
        Related item
        <select
          value={subject}
          disabled={locked}
          onChange={(event) => setSubject(event.target.value)}
        >
          <option value="">Choose a person or resource</option>
          {choices.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="secondary"
        disabled={
          locked || !choices.some((item) => item.id === subject) || draft.claims.length >= 300
        }
        onClick={() =>
          update((next) => {
            next.claims.push(proposedDetail('claim-' + crypto.randomUUID(), subject, passage));
          })
        }
      >
        <Plus size={16} /> Add for review
      </button>
    </div>
  );
}

export function IntakeChecks({
  draft,
  checks,
  passages,
  locked,
  update,
  focus,
  openStatement,
}: Props) {
  function citation(evidence: Evidence) {
    const source = draft.sources.find((item) => item.id === evidence.sourceId)!;
    return (
      <>
        <blockquote>{evidence.excerpt}</blockquote>
        <button
          type="button"
          className="check-citation"
          title="View source evidence"
          onClick={() => focus([evidence])}
        >
          <FileSearch size={16} /> {sourceTitle(source.title)} / {sourceLocation(evidence.locator)}
        </button>
      </>
    );
  }
  return (
    <section className="intake-checks">
      {!checks.length && !passages.length && (
        <p role="status">No further source checks. Review decisions are in Statements.</p>
      )}
      {!!checks.length && <h3>Before keeping these as facts</h3>}
      {checks.map(({ claimId, reason, kind, evidence, clearer }) => {
        const index = draft.claims.findIndex((item) => item.id === claimId);
        const claim = draft.claims[index]!;
        const position = claim.evidence.indexOf(evidence);
        return (
          <section key={claimId}>
            <strong>{statementText(draft, { ...claim, status: 'proposal' })}</strong>
            <p>{reason}</p>
            {citation(evidence)}
            {clearer && (
              <p>
                <strong>Full row: </strong>
                {clearer.excerpt}
              </p>
            )}
            <div className="check-actions">
              {clearer && (
                <button
                  type="button"
                  className="secondary"
                  disabled={locked}
                  onClick={() =>
                    update((next) => {
                      const item = next.claims[index]!;
                      item.evidence[position] = clearer;
                      item.review = 'pending';
                    })
                  }
                >
                  <FileText size={16} />
                  Use full row
                </button>
              )}
              <button
                type="button"
                className="secondary"
                disabled={locked}
                onClick={() => update((next) => leaveUnconfirmed(next.claims[index]!, kind))}
              >
                {kind === 'restore' ? 'Leave unknown' : 'Keep as proposal'}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={locked}
                onClick={() => {
                  focus([evidence]);
                  openStatement(claimId);
                }}
              >
                <Pencil size={15} />
                Edit statement
              </button>
              <button
                type="button"
                className="secondary"
                disabled={locked}
                onClick={() =>
                  update((next) => {
                    next.claims[index]!.review = 'rejected';
                  })
                }
              >
                <X size={15} />
                Reject
              </button>
            </div>
          </section>
        );
      })}
      {!!passages.length && <h3>Optional plan details</h3>}
      {passages.map((passage) => (
        <section key={JSON.stringify(passage.evidence)}>
          <strong>{passage.question}</strong>
          {citation(passage.evidence)}
          <PlanDetail draft={draft} locked={locked} update={update} passage={passage} />
        </section>
      ))}
    </section>
  );
}
