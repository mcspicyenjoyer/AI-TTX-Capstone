import { useEffect, useRef, useState } from 'react';
import type { TSchema } from '@sinclair/typebox';
import type { Actor } from '../contracts/profile.js';
import {
  RunListSchema,
  ReviewSchema,
  BriefingViewSchema,
  InboxSchema,
  RunActivitySchema,
  type BriefingView,
  type Inbox as InboxItems,
  type Review,
  type RunActivity,
  type RunList,
} from '../contracts/exercise.js';
import { ApiError, networkParticipant, request, submissionKey } from './api.js';

type Pending = { schema: TSchema; path: string; body: Record<string, unknown> };

export function useExerciseWorkspace(actor: Actor, onSessionExpired: () => void, runId?: string) {
  const [runs, setRuns] = useState<RunList>([]);
  const [selected, setSelected] = useState('');
  const [review, setReview] = useState<Review | null>(null);
  const [briefing, setBriefing] = useState<BriefingView | null>(null);
  const [inbox, setInbox] = useState<InboxItems>([]);
  const [events, setEvents] = useState<RunActivity>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [refreshError, setRefreshError] = useState('');
  const generation = useRef(0);
  const binding = useRef('');
  const polling = useRef(false);
  const refresh = useRef<() => void>(() => {});

  async function reload(choice = selected, background = false) {
    const current = ++generation.current;
    if (background) polling.current = true;
    else {
      setLoading(true);
      setError('');
      setRefreshError('');
      setReview(null);
      // Keep same-run participant forms mounted through transient refresh failures.
      // Run changes and terminal access failures still clear their private context.
      if (choice !== selected) {
        setBriefing(null);
        setInbox([]);
      }
      setEvents([]);
      setAcknowledged(false);
    }
    try {
      const lists = await Promise.all(
        (runId === undefined && !networkParticipant
          ? ['technical', 'operational']
          : ['technical']
        ).map((track) => request(RunListSchema, `/api/tracks/${track}/runs`)),
      );
      const all = lists
        .flat()
        .filter(
          (item) =>
            runId === undefined ||
            (item.id === runId &&
              item.track === 'technical' &&
              item.kind === 'generated-five-inject'),
        );
      if (current !== generation.current) return;
      setRuns(all);
      const run = all.find((item) => `${item.track}/${item.id}` === choice) ?? all[0];
      const next = run ? `${run.track}/${run.id}` : '';
      if (next !== selected) {
        setBriefing(null);
        setInbox([]);
      }
      setSelected(next);
      if (!run) {
        setReview(null);
        setBriefing(null);
        setInbox([]);
        setEvents([]);
        if (runId !== undefined) setError('This exercise is not available to this account.');
        return;
      }
      const root = `/api/tracks/${run.track}/runs/${run.id}`;
      if (actor.role === 'facilitator') {
        const [detail, activity] = await Promise.all([
          request(ReviewSchema, `${root}/review`),
          request(RunActivitySchema, `${root}/activity`),
        ]);
        if (current !== generation.current) return;
        setReview(detail);
        setEvents(activity);
        const inject = detail.package.injects.find((item) => item.id === detail.nextInject?.id);
        const nextBinding = `${run.id}/${detail.packageHash}/${detail.assignmentHash}/${inject?.id ?? ''}`;
        if (!background || binding.current !== nextBinding) {
          setAcknowledged(false);
          binding.current = nextBinding;
          setRecipients(
            detail.approval?.recipientIds ??
              detail.members
                .filter(
                  (member) =>
                    member.kind === 'participant' &&
                    member.roleId &&
                    inject?.recipientRoleIds.includes(member.roleId),
                )
                .map((member) => member.actorId),
          );
        }
      } else {
        const [context, items] = await Promise.all([
          request(BriefingViewSchema, `${root}/briefing`),
          request(InboxSchema, `${root}/inbox`),
        ]);
        if (current !== generation.current) return;
        setBriefing(context);
        setInbox(items);
      }
      setRefreshError('');
    } catch (error) {
      if (current === generation.current) {
        if (error instanceof ApiError && error.status === 401) {
          generation.current++;
          onSessionExpired();
        } else {
          if (error instanceof ApiError && [403, 404].includes(error.status)) {
            setReview(null);
            setBriefing(null);
            setInbox([]);
            setEvents([]);
          }
          (background ? setRefreshError : setError)(
            error instanceof Error ? error.message : 'The exercise could not be loaded.',
          );
        }
      }
    } finally {
      if (background) polling.current = false;
      else if (current === generation.current) setLoading(false);
    }
  }

  refresh.current = () => {
    if (!busy && !loading && !pending && !polling.current && !document.hidden)
      void reload(selected, true);
  };

  useEffect(() => {
    void reload();
    const timer = window.setInterval(() => refresh.current(), 5000);
    const visible = () => refresh.current();
    window.addEventListener('focus', visible);
    document.addEventListener('visibilitychange', visible);
    return () => {
      generation.current++;
      window.clearInterval(timer);
      window.removeEventListener('focus', visible);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [runId]);

  async function perform(command: Pending) {
    const current = ++generation.current;
    setBusy(true);
    setError('');
    try {
      await request(command.schema, command.path, command.body);
      if (current !== generation.current) return;
      setPending(null);
      // Keep open facilitator notes and questions mounted across a pause.
      await reload(selected, runId !== undefined && /\/(?:pause|resume)$/.test(command.path));
    } catch (error) {
      if (current !== generation.current) return;
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }
      setError(
        error instanceof Error
          ? error.message
          : 'We could not confirm whether the change was saved.',
      );
      if (error instanceof ApiError && error.status < 500) setPending(null);
      if (error instanceof ApiError && [403, 404].includes(error.status)) {
        generation.current++;
        setReview(null);
        setBriefing(null);
        setInbox([]);
        setEvents([]);
      }
    } finally {
      setBusy(false);
    }
  }

  function submit(schema: TSchema, action: string, body: Record<string, unknown> = {}) {
    if (!review || busy || pending) return;
    const command = {
      schema,
      path: `/api/tracks/${review.run.track}/runs/${review.run.id}/${action}`,
      body: {
        ...body,
        expectedRunRevision: review.run.revision,
        idempotencyKey: submissionKey(),
      },
    };
    setPending(command);
    void perform(command);
  }

  const disabled = busy || loading || !!pending;
  const inject = review?.package.injects.find((item) => item.id === review.nextInject?.id);
  const approvalMatches =
    !!review?.approval &&
    [...recipients].sort().join(',') === [...review.approval.recipientIds].sort().join(',');
  const isSkeleton = review?.package.kind === 'development-skeleton';
  return {
    actor,
    runs,
    selected,
    review,
    briefing,
    inbox,
    events,
    loading,
    busy,
    error,
    acknowledged,
    recipients,
    pending,
    refreshError,
    disabled,
    inject,
    approvalMatches,
    isSkeleton,
    reload,
    perform,
    submit,
    setAcknowledged,
    setRecipients,
  };
}
export type ExerciseWorkspaceModel = ReturnType<typeof useExerciseWorkspace>;
