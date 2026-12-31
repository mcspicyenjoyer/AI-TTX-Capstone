import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  Replace,
  Wifi,
} from 'lucide-react';
import type { Review } from '../contracts/exercise.js';
import {
  NetworkPassesSchema,
  PassesSchema,
  RoomStatusSchema,
  type NetworkPasses,
  type Passes,
  type RoomStatus,
} from '../contracts/room.js';
import { ApiError, request } from './api.js';
import { useUnsavedGuard } from './unsaved-guard.js';

type Seat = NonNullable<RoomStatus['network']>['seats'][number];
type Pass = (Passes['passes'][number] & { sharedId: string }) | NetworkPasses['passes'][number];
const seatLabels = { waiting: 'Waiting', joined: 'Joined', ended: 'Ended' };

function matches(pass: Pass, seat: Seat) {
  return (
    'revision' in pass &&
    seat.state === 'waiting' &&
    pass.roleId === seat.roleId &&
    pass.revision === seat.revision
  );
}

function NetworkAddress({ address }: { address: string }) {
  const field = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setNotice('Address copied');
    } catch {
      field.current?.select();
      setNotice('Copy the selected address.');
    }
  }
  return (
    <>
      <label htmlFor="participant-address">Participant address</label>
      <div className="participant-address">
        <input
          id="participant-address"
          ref={field}
          readOnly
          value={address}
          onFocus={(event) => event.target.select()}
        />
        <button
          className="icon-button"
          type="button"
          aria-label="Copy participant address"
          title="Copy participant address"
          onClick={() => void copy()}
        >
          {notice === 'Address copied' ? <Check size={17} /> : <Copy size={17} />}
        </button>
        <span role="status">{notice}</span>
      </div>
    </>
  );
}

export function ParticipantAccess({
  review,
  onSharing,
  onSessionExpired,
}: {
  review: Review;
  onSharing: (sharing: boolean) => void;
  onSessionExpired: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<RoomStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [passes, setPasses] = useState<Pass[]>([]);
  const [shown, setShown] = useState('');
  const [lookup, setLookup] = useState<'checking' | 'available' | 'unavailable'>('checking');
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState('');
  const runId = review.run.id;
  const network = status?.network;
  const sharedActive = !!status?.sharedId;
  const sharedElsewhere = sharedActive && !status?.active;
  const useNetwork = !!network && !sharedActive;
  const active = useNetwork ? network.active : sharedActive;
  const disabled = busy || lookup !== 'available';
  const canIssue = useNetwork ? !network.active && !network.elsewhere : !sharedElsewhere;
  useUnsavedGuard(false, busy);

  useEffect(() => {
    if (status) onSharing(!useNetwork && !sharedElsewhere);
  }, [onSharing, status, useNetwork, sharedElsewhere]);
  useEffect(() => {
    if (busy) return;
    let current = true;
    let timer: number;
    async function refresh() {
      try {
        const result = await request(RoomStatusSchema, '/api/room/' + runId + '/status');
        if (!current) return;
        setStatus(result);
        setLookup('available');
        // Never reveal a used pass or a pass replaced in another tab.
        setPasses((issued) =>
          issued.filter((pass) =>
            'revision' in pass
              ? result.network?.active && result.network.seats.some((seat) => matches(pass, seat))
              : result.active && pass.sharedId === result.sharedId,
          ),
        );
        if (!result.network && !result.sharedId) return;
      } catch (cause) {
        if (!current) return;
        if (cause instanceof ApiError && cause.status === 401) return onSessionExpired();
        setLookup('unavailable');
        setShown('');
      }
      timer = window.setTimeout(() => void refresh(), 5000);
    }
    void refresh();
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [runId, busy, retry, onSessionExpired]);
  useEffect(() => {
    if (!shown) return;
    const hide = () => setShown('');
    const timer = window.setTimeout(hide, 20000);
    const details = panel.current?.closest('details');
    details?.addEventListener('toggle', hide);
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.clearTimeout(timer);
      details?.removeEventListener('toggle', hide);
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [shown]);

  async function change(action: 'issue' | 'close' | Seat) {
    if (disabled) return;
    setShown('');
    const seat = typeof action === 'object' ? action : null;
    if (seat) {
      if (
        seat.state !== 'ended' &&
        !window.confirm(
          'Replace the pass for ' +
            seat.role +
            '? This ends access for this role only. Unsaved answers could be lost.',
        )
      )
        return;
    } else if (
      active &&
      !window.confirm(
        'This signs out participants who used these passes. Their unsaved answers could be lost. Continue?',
      )
    )
      return;
    setBusy(true);
    setError('');
    const binding = {
      runId,
      packageHash: review.packageHash,
      assignmentHash: review.assignmentHash,
    };
    try {
      if (action === 'close') {
        if (useNetwork)
          await request(RoomStatusSchema, '/api/room/network/close', {
            ...binding,
            roomId: network.roomId,
          });
        else
          await request(RoomStatusSchema, '/api/room/close', {
            ...binding,
            sharedId: status?.sharedId,
          });
        setPasses([]);
      } else if (useNetwork) {
        const issued = seat
          ? await request(NetworkPassesSchema, '/api/room/network/replace', {
              ...binding,
              roleId: seat.roleId,
              revision: seat.revision,
            })
          : await request(NetworkPassesSchema, '/api/room/network/passes', binding);
        setPasses((previous) => (seat ? [...previous, ...issued.passes] : issued.passes));
      } else {
        const { sharedId, passes } = await request(PassesSchema, '/api/room/passes', {
          ...binding,
          sharedId: status?.sharedId,
        });
        setPasses(passes.map((pass) => ({ ...pass, sharedId })));
      }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
      else
        setError(cause instanceof Error ? cause.message : 'Could not change participant access.');
    } finally {
      // Read the server's current roles and revisions before allowing another change.
      setLookup('checking');
      setRetry((n) => n + 1);
      setBusy(false);
    }
  }

  function showPass(pass: Pass, id: string) {
    const visible = shown === id && !disabled;
    return (
      <>
        {visible && <output aria-label={'Pass for ' + pass.role}>{pass.pass}</output>}
        <button
          className="secondary pass-reveal"
          type="button"
          aria-label={(visible ? 'Hide pass for ' : 'Show pass for ') + pass.role}
          aria-pressed={visible}
          disabled={disabled}
          onClick={() => setShown(visible ? '' : id)}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />} {visible ? 'Hide' : 'Show pass'}
        </button>
      </>
    );
  }

  const title = !status
    ? 'Participant access'
    : useNetwork
      ? 'Local network'
      : 'One shared computer';
  return (
    <section ref={panel} className="participant-access" aria-label={title}>
      <h3>
        {useNetwork ? <Wifi size={17} /> : <KeyRound size={17} />}
        {title}
      </h3>
      {!status && lookup === 'checking' && <p role="status">Checking participant access...</p>}
      {lookup === 'unavailable' && (
        <p className="error" role="alert">
          Cannot check participant access.
          <button type="button" className="secondary" onClick={() => setRetry((n) => n + 1)}>
            <RefreshCw size={16} /> Try again
          </button>
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {useNetwork ? (
        network.elsewhere ? (
          <p>Another exercise is using the local network. End network access there first.</p>
        ) : (
          <>
            <NetworkAddress address={network.address} />
            <p>
              Share the address with the team. Give each person only their own pass.
              {network.address.startsWith('http:') && ' This connection is not encrypted.'}
            </p>
            {network.active && (
              <ul className="network-seats" aria-label="Participant roles">
                {network.seats.map((seat) => {
                  const pass = passes.find((entry) => matches(entry, seat));
                  return (
                    <li key={seat.roleId}>
                      <span>
                        {seat.role}
                        <small className={'seat-status ' + seat.state} aria-live="polite">
                          {seatLabels[seat.state]}
                        </small>
                      </span>
                      {pass && showPass(pass, seat.revision)}
                      <button
                        type="button"
                        className="secondary"
                        disabled={disabled}
                        aria-label={'Replace pass for ' + seat.role}
                        onClick={() => void change(seat)}
                      >
                        <Replace size={16} /> Replace pass
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="muted">
              Each pass works once, within 15 minutes. Access lasts up to eight hours and ends at
              sign-out or when the exercise ends.
            </p>
          </>
        )
      ) : (
        status && (
          <>
            {sharedElsewhere ? (
              <p>
                Participants are using another browser. End participant access before creating new
                passes here.
              </p>
            ) : (
              <p>
                Give each person only their own pass. Choose <strong>Hand over</strong> to sign out
                before passing the computer. Keep your facilitator code private.
              </p>
            )}
            {passes.length > 0 && (
              <ul>
                {passes.map(
                  (pass, i) =>
                    !('revision' in pass) && (
                      <li key={i}>
                        <span>{pass.role}</span>
                        {showPass(pass, pass.sharedId + ':' + i)}
                      </li>
                    ),
                )}
              </ul>
            )}
            {!sharedElsewhere && (
              <p className="muted" aria-live="polite">
                {active
                  ? 'Passes work on this browser for up to eight hours. Ending the exercise or closing the app ends access.'
                  : 'Passes only work on this browser. A new set replaces the previous set.'}
              </p>
            )}
          </>
        )
      )}
      {status && (
        <div className="run-actions">
          {passes.length > 0 ? (
            <button
              className="secondary"
              type="button"
              title={
                useNetwork
                  ? 'Existing passes still work. Replace a hidden pass to see a new one.'
                  : undefined
              }
              onClick={() => {
                setPasses([]);
                setShown('');
              }}
            >
              <LockKeyhole size={16} />
              Hide all passes
            </button>
          ) : (
            canIssue && (
              <button
                className="secondary"
                type="button"
                disabled={disabled}
                onClick={() => void change('issue')}
              >
                <KeyRound size={16} />
                {useNetwork
                  ? 'Create network passes'
                  : active
                    ? 'Replace participant passes'
                    : 'Create participant passes'}
              </button>
            )
          )}
          {active && (
            <button
              className="secondary"
              type="button"
              disabled={disabled}
              onClick={() => void change('close')}
            >
              {useNetwork ? 'End network access' : 'End participant access'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
