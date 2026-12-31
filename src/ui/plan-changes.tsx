import { FileSearch, Pencil, RotateCcw } from 'lucide-react';
import { claimWording } from '../contracts/claim-wording.js';
import type { Intake, PlanChange, PlanReview } from '../contracts/intake.js';
import type { Evidence } from '../contracts/profile.js';
import { sourceLocation, sourceTitle } from './exercise-format.js';

const reasons = {
  corrected: 'Corrected the statement',
  'covered-elsewhere': 'Covered by another statement',
  'outside-scope': 'Outside this exercise',
  unsupported: 'Not supported by the source',
} satisfies Record<PlanReview[number]['decision'], string>;

function passages(before: Evidence[], after: Evidence[]) {
  const same = (a: Evidence, b: Evidence) =>
    a.sourceId === b.sourceId && a.locator === b.locator && a.excerpt === b.excerpt;
  return [
    ...before.map((ref) => ({
      ref,
      label: after.some((e) => same(e, ref)) ? 'Unchanged' : 'Suggested only',
    })),
    ...after
      .filter((ref) => !before.some((e) => same(e, ref)))
      .map((ref) => ({ ref, label: 'Added' })),
  ];
}

export function PlanChanges({
  draft,
  changes,
  decisions,
  canRecordReasons,
  change,
  locked,
  edit,
  restore,
  focus,
}: {
  draft: Intake;
  changes: PlanChange[];
  decisions: PlanReview;
  canRecordReasons: boolean;
  change: (decisions: PlanReview) => void;
  locked: boolean;
  edit: (id: string) => void;
  restore: (original: PlanChange['original']) => void;
  focus: (references: Evidence[]) => void;
}) {
  const names = new Map(draft.entities.map((entity) => [entity.id, entity.name]));
  const frozen = !!draft.confirmedProfile;
  const rows = changes.map((item) => {
    const index = draft.claims.findIndex((claim) => claim.id === item.original.id);
    return { ...item, number: index + 1, current: draft.claims[index]! };
  });
  return (
    <section className="intake-checks plan-changes" aria-label="Changes to plan statements">
      <h3>Changes to plan statements</h3>
      {!frozen && canRecordReasons && (
        <p role="status">
          Reasons selected: {decisions.length} of {changes.length}. The source plan is unchanged.
        </p>
      )}
      {(['accepted', 'rejected'] as const).map((status) => {
        const group = rows.filter(({ current }) => current.review === status);
        const excluded = status === 'rejected';
        return group.length ? (
          <div key={status}>
            <h4>
              {excluded ? 'Left out' : 'Edited'} ({group.length})
            </h4>
            {group.map(({ original, subjectName, objectName, current, number }) => {
              const id = original.id;
              const decision = decisions.find((item) => item.claimId === id)?.decision;
              const currentName = names.get(current.subjectId)!;
              const renamed =
                !excluded &&
                original.predicate === 'authority' &&
                original.subjectId === current.subjectId &&
                subjectName !== currentName;
              return (
                <section key={id}>
                  <strong>Statement {number}</strong>
                  <dl>
                    <dt>Suggested</dt>
                    <dd>{claimWording(original, subjectName, objectName)}</dd>
                    {!excluded && (
                      <>
                        <dt>Revised</dt>
                        <dd>
                          {claimWording(
                            current,
                            currentName,
                            current.objectId ? names.get(current.objectId)! : null,
                          )}
                        </dd>
                      </>
                    )}
                  </dl>
                  {renamed && !frozen && (
                    <p className="intake-warning">
                      The name linked to this duty changed in People and resources. Restoring the
                      statement does not change the name.
                    </p>
                  )}
                  <details>
                    <summary>Source quotes</summary>
                    {passages(original.evidence, excluded ? [] : current.evidence).map(
                      ({ ref: e, label }, index) => (
                        <div key={index}>
                          {!excluded && <small>{label}</small>}
                          <blockquote>{e.excerpt}</blockquote>
                          <button
                            type="button"
                            className="check-citation"
                            onClick={() => focus([e])}
                          >
                            <FileSearch size={16} />{' '}
                            {sourceTitle(draft.sources.find((s) => s.id === e.sourceId)!.title)} /{' '}
                            {sourceLocation(e.locator)}
                          </button>
                        </div>
                      ),
                    )}
                  </details>
                  {frozen ? (
                    <p>{decision && reasons[decision]}</p>
                  ) : (
                    <div className="check-actions">
                      {canRecordReasons && (
                        <label>
                          Reason for statement {number}
                          <select
                            disabled={locked}
                            value={decision ?? ''}
                            onChange={(event) => {
                              const value = event.target.value as
                                PlanReview[number]['decision'] | '';
                              const remaining = decisions.filter((item) => item.claimId !== id);
                              change(
                                value
                                  ? [...remaining, { claimId: id, decision: value }]
                                  : remaining,
                              );
                            }}
                          >
                            <option value="">Choose a reason</option>
                            {Object.entries(reasons).map(([value, label]) =>
                              excluded && value === 'corrected' ? null : (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ),
                            )}
                          </select>
                        </label>
                      )}
                      <button
                        type="button"
                        className="secondary"
                        disabled={locked}
                        onClick={() => edit(id)}
                      >
                        <Pencil size={15} /> Edit statement
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        disabled={locked}
                        onClick={() => restore(original)}
                      >
                        <RotateCcw size={15} /> Restore for review
                      </button>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        ) : null;
      })}
    </section>
  );
}
