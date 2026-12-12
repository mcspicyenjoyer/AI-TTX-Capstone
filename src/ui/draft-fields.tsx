import type { ReactNode } from 'react';

// Locked packages show the approved snapshot, never a disabled editor populated
// from the profile currently selected for new drafts.
export function DraftFields({
  editable,
  disabled,
  children,
}: {
  editable: boolean;
  disabled: boolean;
  children: ReactNode;
}) {
  return editable ? <fieldset disabled={disabled}>{children}</fieldset> : null;
}
