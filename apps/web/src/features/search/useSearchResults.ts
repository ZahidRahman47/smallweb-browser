'use client';

import type { SearchResponse } from '@smallweb/shared';
import { useCallback, useEffect, useState } from 'react';
import type { RestoreStore } from '@/features/navigation/restore-store';
import type { Entry } from '@/features/navigation/useNavigation';
import { searchSites } from '@/lib/api/search';

export type SearchState =
  | { status: 'loading'; query: string }
  | { status: 'shown'; query: string; response: SearchResponse }
  | { status: 'error'; query: string; message: string };

/** `load` names the entry and reload a result belongs to, as in usePageState. */
type FetchResult = { load: string; response: SearchResponse } | { load: string; error: string };

/**
 * The results for a search entry (FR-7, D-9).
 *
 * The first time an entry is shown it asks the API, then keeps the answer
 * with the entry. Coming back to it (back, forward, or reloading the tab)
 * shows those same results again without asking (FR-5.3); only the reload
 * button asks afresh.
 */
export function useSearchResults(
  entry: Entry | null,
  restore: RestoreStore,
  reloadCount: number,
): { search: SearchState | null; retry: () => void } {
  const query = entry?.location.kind === 'search' ? entry.location.query : null;
  const key = entry?.key ?? null;
  const load = key !== null && query !== null ? `${key}:${reloadCount}` : null;

  const [result, setResult] = useState<FetchResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (load === null || key === null || query === null) return;
    if (restore.get(key)?.search?.query === query) return; // shown before: nothing to ask

    const controller = new AbortController();
    searchSites(query, controller.signal)
      .then((response) => {
        restore.update(key, { search: response });
        setResult({ load, response });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({ load, error: error instanceof Error ? error.message : 'Search failed.' });
      });
    return () => controller.abort();
  }, [load, key, query, restore, attempt]);

  if (query === null) return { search: null, retry };
  // The URL has not been given an entry key yet (a moment after first opening it).
  if (key === null) return { search: { status: 'loading', query }, retry };

  const saved = restore.get(key)?.search;
  if (saved && saved.query === query) {
    return { search: { status: 'shown', query, response: saved }, retry };
  }
  if (result?.load === load) {
    return {
      search:
        'response' in result
          ? { status: 'shown', query, response: result.response }
          : { status: 'error', query, message: result.error },
      retry,
    };
  }
  return { search: { status: 'loading', query }, retry };
}
