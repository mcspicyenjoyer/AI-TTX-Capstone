import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { LoaderCircle, RefreshCw } from 'lucide-react';
import type { Actor } from '../contracts/profile.js';
import { ApiError, loadSession, networkParticipant } from './api.js';

// The desktop app can reopen on a different port. A broadcast cannot lock those
// earlier tabs, so don't reveal an old view again without checking its session.
export function PrivateView({
  actor,
  onLock,
  children,
}: {
  actor: Actor;
  onLock: () => void;
  children: ReactNode;
}) {
  const view = useRef<HTMLDivElement>(null);
  const version = useRef(0);
  const [state, setState] = useState<'open' | 'checking' | 'unavailable'>('open');
  const cover = useCallback(() => {
    version.current++;
    if (view.current) view.current.hidden = true;
    setState('checking');
  }, []);
  const check = useCallback(
    async (quiet = false) => {
      if (document.hidden) return;
      if (!quiet) cover();
      const current = version.current;
      try {
        const session = await loadSession();
        if (current !== version.current || document.hidden) return;
        if (session.actor.id !== actor.id || session.actor.role !== actor.role) {
          onLock();
          return;
        }
        if (view.current) view.current.hidden = false;
        setState('open');
      } catch (error) {
        if (current !== version.current) return;
        if (view.current) view.current.hidden = true;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) onLock();
        else {
          // An open modal would prevent reaching Retry. Cancel a preview, never
          // submit the request behind it or discard the rest of the form.
          for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) {
            dialog.dispatchEvent(new Event('cancel'));
            dialog.close();
          }
          setState('unavailable');
        }
      }
    },
    [actor.id, actor.role, cover, onLock],
  );
  useLayoutEffect(() => {
    const visibility = () => (document.hidden ? cover() : void check());
    const show = (event: PageTransitionEvent) => {
      if (event.persisted) void check();
    };
    if (document.hidden) cover();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', cover);
    window.addEventListener('pageshow', show);
    return () => {
      version.current++;
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', cover);
      window.removeEventListener('pageshow', show);
    };
  }, [cover, check]);
  // Answer forms can pause normal refreshes. Still check access while a
  // participant is typing, but don't hide the form on a successful check.
  useLayoutEffect(() => {
    if (!networkParticipant || state !== 'open') return;
    const timer = window.setInterval(() => void check(true), 5000);
    return () => window.clearInterval(timer);
  }, [state, check]);
  return (
    <>
      <div ref={view} className="private-view" hidden={state !== 'open'}>
        {children}
      </div>
      {state !== 'open' && (
        <main className="loading-state" role="status">
          {state === 'checking' ? (
            <>
              <LoaderCircle size={22} className="spinner" />
              Checking your access...
            </>
          ) : (
            <>
              <p>
                {networkParticipant
                  ? 'Cannot reach this exercise. Check your network connection with the facilitator.'
                  : 'Cannot reach this exercise. Check that TTX Platform is still open.'}
              </p>
              <button className="secondary" onClick={() => void check()}>
                <RefreshCw size={16} />
                Try again
              </button>
            </>
          )}
        </main>
      )}
    </>
  );
}
