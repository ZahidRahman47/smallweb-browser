'use client';

import type { Visit } from '@smallweb/shared';
import { useCallback, useEffect, useState } from 'react';
import { getHistory } from '@/lib/api/visits';

interface Loaded {
  /** Which person and opening of the panel this list belongs to. */
  load: string;
  personId: string;
  items: Visit[];
  nextCursor: string | null;
  error: string | null;
  loadingMore: boolean;
}

export type HistoryView =
  | { status: 'closed' }
  | { status: 'no-person' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'loaded';
      items: Visit[];
      hasMore: boolean;
      loadingMore: boolean;
      moreError: string | null;
    };

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/**
 * A person's history, newest first, a page at a time (FR-6.2). It is fetched
 * fresh each time the panel opens, then kept up to date with visits recorded
 * while it is open.
 */
export function useHistory(personId: string | null) {
  const [open, setOpen] = useState(false);
  /** Bumped on every opening, so each opening loads the list again. */
  const [opening, setOpening] = useState(0);
  const load = open && personId ? `${personId}:${opening}` : null;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (load === null || personId === null) return;
    const controller = new AbortController();
    const base = { load, personId, loadingMore: false };
    getHistory(personId, null, controller.signal)
      .then((page) =>
        setLoaded({ ...base, items: page.items, nextCursor: page.nextCursor, error: null }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({ ...base, items: [], nextCursor: null, error: messageOf(error) });
      });
    return () => controller.abort();
  }, [load, personId]);

  const current = loaded && loaded.load === load ? loaded : null;

  const toggle = useCallback(() => {
    if (!open) setOpening((n) => n + 1);
    setOpen(!open);
  }, [open]);

  const close = useCallback(() => setOpen(false), []);
  /** Loads the list again from the newest visit. */
  const retry = useCallback(() => setOpening((n) => n + 1), []);

  /** The next (older) page, after the ones already shown. */
  const loadMore = useCallback(() => {
    if (!current?.nextCursor || current.loadingMore) return;
    const { load: forLoad, personId: forPerson, nextCursor } = current;
    const update = (change: (s: Loaded) => Loaded) =>
      setLoaded((s) => (s && s.load === forLoad ? change(s) : s));

    update((s) => ({ ...s, loadingMore: true, error: null }));
    getHistory(forPerson, nextCursor)
      .then((page) =>
        update((s) => ({
          ...s,
          items: [...s.items, ...page.items],
          nextCursor: page.nextCursor,
          loadingMore: false,
        })),
      )
      .catch((error: unknown) =>
        update((s) => ({ ...s, loadingMore: false, error: messageOf(error) })),
      );
  }, [current]);

  /** A visit just recorded goes to the top, if this person's list is showing. */
  const prepend = useCallback((visit: Visit, forPerson: string) => {
    setLoaded((s) =>
      s && s.personId === forPerson && !s.items.some((v) => v.id === visit.id)
        ? { ...s, items: [visit, ...s.items] }
        : s,
    );
  }, []);

  return { open, toggle, close, retry, loadMore, prepend, view: viewOf(open, personId, current) };
}

function viewOf(open: boolean, personId: string | null, current: Loaded | null): HistoryView {
  if (!open) return { status: 'closed' };
  if (personId === null) return { status: 'no-person' };
  if (current === null) return { status: 'loading' };
  // An error before anything loaded replaces the list; after, it sits under it.
  if (current.error && current.items.length === 0 && !current.nextCursor) {
    return { status: 'error', message: current.error };
  }
  return {
    status: 'loaded',
    items: current.items,
    hasMore: current.nextCursor !== null,
    loadingMore: current.loadingMore,
    moreError: current.error,
  };
}
