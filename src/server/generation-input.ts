import type { PackageTarget } from '../contracts/generation.js';
import type { Profile } from '../contracts/profile.js';

type DraftInput = Pick<
  Profile,
  'organisationName' | 'exerciseAim' | 'exerciseNotes' | 'environment' | 'sources'
>;

// Preflight exactly the JSON that drafting uses, not the uploaded files or the
// display copy of the statements. Do not trim reviewed evidence to make it fit.
export function boundedGenerationInput(profile: DraftInput, target: PackageTarget) {
  if (!profile.environment) return null;
  const packet = {
    target,
    organisationName: profile.organisationName,
    ...(profile.exerciseAim ? { exerciseAim: profile.exerciseAim } : {}),
    ...(profile.exerciseNotes ? { exerciseNotes: profile.exerciseNotes } : {}),
    environment: profile.environment,
    sources: profile.sources,
  };
  const remainingBytes = 160_000 - Buffer.byteLength(JSON.stringify(packet));
  return remainingBytes < 0 ? null : { packet, remainingBytes };
}
