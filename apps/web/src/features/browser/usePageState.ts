'use client';

import { describeAddressError, parseAddress, type SiteView } from '@smallweb/shared';
import { useCallback, useEffect, useState } from 'react';
import type { Entry } from '@/features/navigation/useNavigation';
import type { RestoreStore } from '@/features/navigation/restore-store';
import { ApiRequestError } from '@/lib/api/client';
import { getRevision, getSite } from '@/lib/api/sites';
import type { PageState } from './page-state';

/** `load` names the entry and reload a result belongs to, e.g. `k7f2q9:0`. */
type FetchResult =
  | { load: string; site: SiteView }
  | { load: string; notFound: true }
  | { load: string; error: string };

/**
 * Loads the page for a session entry and reports which state the viewport is in.
 *
 * Restore on return (FR-5.2): if this entry has shown a page before, that exact
 * revision is loaded again, even if the site has been republished since.
 * Only a new entry, or a reload, loads the newest version.
 */
export function usePageState(
  entry: Entry | null,
  restore: RestoreStore,
  reloadCount: number,
): { page: PageState; retry: () => void } {
  const location = entry?.location ?? null;
  const address = location?.kind === 'site' ? location.address : null;
  const parsed = address === null ? null : parseAddress(address);
  const valid = parsed?.ok ? parsed.address : null;
  const key = entry?.key ?? null;
  // A reload of the same entry is a new load: it shows "loading" until the newest version arrives.
  const load = key === null ? null : `${key}:${reloadCount}`;

  const [result, setResult] = useState<FetchResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (key === null || load === null || valid === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    const shownBefore = restore.get(key)?.revisionId;

    const request = shownBefore
      ? getRevision(valid, shownBefore, signal).catch((error: unknown) => {
          // The revision should always exist; if it somehow doesn't, show the current page.
          if (error instanceof ApiRequestError && error.isNotFound) return getSite(valid, signal);
          throw error;
        })
      : getSite(valid, signal);

    request
      .then((site) => {
        restore.update(key, { revisionId: site.revisionId });
        setResult({ load, site });
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        if (error instanceof ApiRequestError && error.isNotFound) {
          setResult({ load, notFound: true });
        } else {
          setResult({
            load,
            error: error instanceof Error ? error.message : 'Something went wrong.',
          });
        }
      });

    // Leaving before the response arrives cancels it, so a slow answer for
    // an old entry can never replace the current page.
    return () => controller.abort();
  }, [key, load, valid, restore, attempt]);

  return { page: derivePageState(load, address, parsed, result), retry };
}

function derivePageState(
  load: string | null,
  address: string | null,
  parsed: ReturnType<typeof parseAddress> | null,
  result: FetchResult | null,
): PageState {
  if (address === null || parsed === null) return { status: 'start' };
  // The URL has not been given an entry key yet (a moment after first opening it).
  if (load === null) return { status: 'loading', address };
  if (!parsed.ok) {
    return { status: 'nowhere', address, reason: describeAddressError(parsed.error) };
  }

  // A result for another entry or reload (or none yet) means this one is still loading.
  if (!result || result.load !== load) return { status: 'loading', address: parsed.address };
  if ('site' in result) return { status: 'shown', address: parsed.address, site: result.site };
  if ('notFound' in result) return { status: 'nowhere', address: parsed.address };
  return { status: 'error', address: parsed.address, message: result.error };
}
