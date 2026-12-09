'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type BrowserLocation,
  createEntryKey,
  entryUrl,
  readUrl,
  sameLocation,
} from '@/features/browser/browser-location';
import { RestoreStore } from './restore-store';
import { type NavigationIntent, visitTransition } from './transition';
import {
  type Arrival,
  arriveAt,
  canGoBack,
  canGoForward,
  parseSessionStack,
  type SessionStack,
} from './session-stack';

const STACK_STORAGE_KEY = 'smallweb:session-stack';

export interface Entry {
  key: string;
  location: BrowserLocation;
}

function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function loadStack(): SessionStack {
  try {
    const raw = browserStorage()?.getItem(STACK_STORAGE_KEY);
    return parseSessionStack(raw ? JSON.parse(raw) : null);
  } catch {
    return parseSessionStack(null);
  }
}

function saveStack(stack: SessionStack): void {
  try {
    browserStorage()?.setItem(STACK_STORAGE_KEY, JSON.stringify(stack));
  } catch {
    // Unavailable storage only costs us the enabled state of back/forward after a reload.
  }
}

/**
 * Back, forward, reload and new navigations (FR-4, FR-5), all driven through
 * the real browser history so in-app and native controls can never disagree.
 */
export function useNavigation() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { location, key } = useMemo(() => readUrl(searchParams), [searchParams]);

  const stackRef = useRef<SessionStack | null>(null);
  stackRef.current ??= loadStack();
  const [stack, setStack] = useState<SessionStack>(stackRef.current);
  const [arrival, setArrival] = useState<Arrival>('new');
  /** The entry key last recorded, so each arrival is counted exactly once. */
  const arrivedKeyRef = useRef<string | null>(null);
  const [restore] = useState(() => new RestoreStore(browserStorage()));
  /** Bumped by reload(): makes the page load its newest version again. */
  const [reloadCount, setReloadCount] = useState(0);
  /** Bumped on every arrival (including reloads): each one is one visit. */
  const [arrivalId, setArrivalId] = useState(0);

  // A URL without an entry key (first visit, or one typed into the real
  // address bar) gets one, replacing the history entry rather than adding one.
  useEffect(() => {
    if (!key) router.replace(entryUrl(location, createEntryKey()), { scroll: false });
  }, [key, location, router]);

  // The only place the stack changes: whichever entry the URL now points at.
  useEffect(() => {
    if (!key || arrivedKeyRef.current === key) return;
    arrivedKeyRef.current = key;

    const next = arriveAt(stackRef.current ?? loadStack(), key);
    stackRef.current = next.stack;
    saveStack(next.stack);
    setStack(next.stack);
    setArrival(next.arrival);
    setArrivalId((n) => n + 1);
  }, [key]);

  const reload = useCallback(() => {
    if (!key) return;
    // Forget what this entry showed (revision or results), so the newest is loaded; keep the scroll.
    restore.update(key, { revisionId: undefined, search: undefined });
    setReloadCount((n) => n + 1);
    setArrival('same');
    setArrivalId((n) => n + 1);
  }, [key, restore]);

  /** Go somewhere new: a new entry, after the current one (forward entries are lost). */
  const navigate = useCallback(
    (to: BrowserLocation, intent: NavigationIntent = 'typed') => {
      // Asking for the page you are already on reloads it, as real browsers do.
      if (key && sameLocation(to, location)) {
        reload();
        return;
      }
      const newKey = createEntryKey();
      restore.update(newKey, { intent });
      router.push(entryUrl(to, newKey), { scroll: false });
    },
    [key, location, reload, restore, router],
  );

  const back = useCallback(() => window.history.back(), []);
  const forward = useCallback(() => window.history.forward(), []);

  const current = key && stack.keys[stack.index] === key ? stack : null;

  return {
    /** Null for the moment between opening a URL and it receiving an entry key. */
    entry: key ? ({ key, location } satisfies Entry) : null,
    /** Identifies this arrival at the entry; a reload is a new arrival. */
    arrivalId,
    /** How the current entry was reached, for recording the visit. */
    transition: visitTransition(arrival, key ? restore.get(key)?.intent : undefined),
    restore,
    reloadCount,
    navigate,
    back,
    forward,
    reload,
    canGoBack: current ? canGoBack(current) : false,
    canGoForward: current ? canGoForward(current) : false,
  };
}
