import type { FamilyAssessment, PathwayClaim, ThreatPathway } from '../contracts/threat.js';
import { optionLabel } from './exercise-format.js';

type DescribeClaim = ((id: string) => string | undefined) | undefined;

function ClaimLines({ claims, describe }: { claims: PathwayClaim[]; describe: DescribeClaim }) {
  if (!claims.length) return <p className="muted">None recorded in the confirmed profile.</p>;
  return (
    <ul className="pathway-claims">
      {claims.map((claim) => {
        const description = describe?.(claim.claimId);
        return (
          <li key={claim.claimId}>
            <span className={claim.status === 'fact' ? 'badge' : 'badge pending'}>
              {optionLabel(claim.status)}
            </span>{' '}
            {description ?? claim.text}
            <details>
              <summary>Profile record</summary>
              <p>
                {claim.text} <code>{claim.claimId}</code>
              </p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

const missingProfileDetails: Record<string, string> = {
  'No business service depends on a system through a confirmed fact.':
    'Confirm which system a business service needs.',
  'No service-to-system pathway has two third parties with confirmed support, monitoring or access links.':
    'Confirm how two suppliers support, monitor or access the systems used by the service.',
  'No confirmed reference-time claim contains an ISO-8601 time with a UTC offset.':
    'Confirm the date, time and time zone when the exercise story begins.',
  'Fewer than three people are recorded for the three player functions.':
    'Record at least three people in the profile to cover the three participant roles.',
};

// Applicability of a library family to the pinned confirmed profile, shown before generation.
// With several families the facilitator picks one; an unreviewed family cannot be picked yet.
export function FamilyAssessmentView({
  family,
  selected = false,
  onSelect,
}: {
  family: FamilyAssessment;
  selected?: boolean;
  onSelect?: () => void;
}) {
  return (
    <div className="threat-family" aria-label={family.title}>
      <p>
        {onSelect && (
          <input
            type="radio"
            name="threat-family"
            aria-label={'Use ' + family.title}
            checked={selected}
            disabled={!family.applicable || !family.reviewed}
            onChange={onSelect}
          />
        )}{' '}
        <strong>{family.title}</strong>{' '}
        <span className={family.applicable ? 'badge' : 'badge pending'}>
          {family.applicable ? 'Fits this profile' : 'Needs more information'}
        </span>{' '}
        {!family.reviewed && <span className="badge pending">Wording not yet reviewed</span>}
      </p>
      <p>
        {family.familyId === 'suspected-ransomware-file-unavailability'
          ? 'Staff cannot open shared files. Ransomware, an attack that can lock files and demand payment, is one possible cause. The team must decide what to disconnect, how to keep work going and who can approve a return to normal.'
          : family.summary}
      </p>
      {family.applicable ? (
        <p className="muted">
          Systems and the services that need them:{' '}
          {family.targets.map((target) => target.name).join('; ')}
        </p>
      ) : (
        <ul>
          {family.unmet.map((reason) => (
            <li key={reason}>{missingProfileDetails[reason] ?? reason}</li>
          ))}
        </ul>
      )}
      <details>
        <summary>Original scenario rules and references</summary>
        <p>
          {family.libraryVersion}: {family.summary}
        </p>
        <ul>
          {family.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <ul>
          {family.references.map((reference) => (
            <li key={reference}>{reference}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

// Facilitator-only map of the plan's pathway; hypotheses are never shown to players.
// The route and its open gaps are on screen; the supporting claims open on request, so a gap
// is not listed twice (ADR-045). All claims and their IDs remain on the page.
export function ThreatPathwayView({
  pathway,
  describeClaim,
}: {
  pathway: ThreatPathway;
  describeClaim?: DescribeClaim;
}) {
  const scenarioServices = pathway.services.filter((service) => service.selected);
  const count = (claims: PathwayClaim[]) =>
    `${claims.length} ${claims.length === 1 ? 'claim' : 'claims'}`;
  return (
    <section className="run-section threat-pathway" aria-label="Business impact">
      <h2>What could be affected?</h2>
      <p className="muted">{pathway.title}. For the facilitator only.</p>
      <ol className="pathway-route" aria-label="Possible business impact">
        <li>
          <span>How it started</span>
          {pathway.entryHypotheses.length
            ? `${pathway.entryHypotheses.length} possible ${pathway.entryHypotheses.length === 1 ? 'route' : 'routes'}, not confirmed`
            : 'Unknown; no access link recorded'}
        </li>
        <li>
          <span>System at risk</span>
          {pathway.target.name}
        </li>
        <li>
          <span>Work that depends on it</span>
          {scenarioServices.map((service) => service.name).join('; ') || 'None selected'}
        </li>
        <li>
          <span>Unconfirmed details</span>
          {pathway.gaps.length}
        </li>
      </ol>
      <h3>How might someone have gained access?</h3>
      <p>
        The starting point is unknown. An access link shows a possible route, not proof anyone used
        it.
      </p>
      {pathway.entryHypotheses.length ? (
        pathway.entryHypotheses.map((node) => (
          <details key={node.entityId}>
            <summary>
              {node.name} <span className="badge pending">Possible route</span>
            </summary>
            <ClaimLines claims={node.claims} describe={describeClaim} />
          </details>
        ))
      ) : (
        <p className="muted">No confirmed access link to the target is recorded.</p>
      )}
      <h3>What is still uncertain?</h3>
      <p className="muted">
        These details are not confirmed facts. Leave them open for discussion.
      </p>
      <ClaimLines claims={pathway.gaps} describe={describeClaim} />
      <h3>What the profile says</h3>
      <details>
        <summary>
          System at risk: {pathway.target.name}{' '}
          <span className="muted">{count(pathway.target.claims)}</span>
        </summary>
        <ClaimLines claims={pathway.target.claims} describe={describeClaim} />
      </details>
      {pathway.services.map((service) => (
        <details key={service.entityId}>
          <summary>
            Work that depends on the system: {service.name}
            {service.selected && ' (used in this exercise)'}{' '}
            <span className="muted">{count(service.claims)}</span>
          </summary>
          <ClaimLines claims={service.claims} describe={describeClaim} />
        </details>
      ))}
      <details>
        <summary>
          What we know about recovery <span className="muted">{count(pathway.recovery)}</span>
        </summary>
        <ClaimLines claims={pathway.recovery} describe={describeClaim} />
      </details>
      <details>
        <summary>
          Who can make decisions <span className="muted">{count(pathway.authority)}</span>
        </summary>
        <ClaimLines claims={pathway.authority} describe={describeClaim} />
      </details>
      {pathway.suppliers.map((supplier) => (
        <details key={supplier.entityId}>
          <summary>
            Supplier represented by the facilitator: {supplier.name}{' '}
            <span className="muted">{count(supplier.claims)}</span>
          </summary>
          <ClaimLines claims={supplier.claims} describe={describeClaim} />
        </details>
      ))}
      <details>
        <summary>Original incident mapping note</summary>
        <p>
          {pathway.libraryVersion}: {pathway.entryStatement}
        </p>
      </details>
    </section>
  );
}
