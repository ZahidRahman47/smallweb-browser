'use client';

import { describeAddressError, parseAddress, type SiteView } from '@smallweb/shared';
import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError } from '@/lib/api/client';
import { getSite } from '@/lib/api/sites';
import type { BrowserLocation } from './browser-location';
import type { PageState } from './page-state';

type FetchResult =
  | { address: string; site: SiteView }
  | { address: string; notFound: true }
  | { address: string; error: string };

/**
 * Loads the page for a location and reports which state the viewport is in.
 * `retry` fetches the same address again (used after an error).
 */
export function usePageState(location: BrowserLocation): { page: PageState; retry: () => void } {
  const address = location.kind === 'site' ? location.address : null;
  const parsed = address === null ? null : parseAddress(address);
  const valid = parsed?.ok ? parsed.address : null;

  const [result, setResult] = useState<FetchResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (valid === null) return;
    const controller = new AbortController();

    getSite(valid, controller.signal)
      .then((site) => setResult({ address: valid, site }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiRequestError && error.isNotFound) {
          setResult({ address: valid, notFound: true });
        } else {
          setResult({
            address: valid,
            error: error instanceof Error ? error.message : 'Something went wrong.',
          });
        }
      });

    // Navigating away before the response arrives cancels it, so a slow
    // answer for an old address can never replace the current page.
    return () => controller.abort();
  }, [valid, attempt]);

  return { page: derivePageState(address, parsed, result), retry };
}

function derivePageState(
  address: string | null,
  parsed: ReturnType<typeof parseAddress> | null,
  result: FetchResult | null,
): PageState {
  if (address === null || parsed === null) return { status: 'start' };
  if (!parsed.ok) {
    return { status: 'nowhere', address, reason: describeAddressError(parsed.error) };
  }

  // A result for a different address (or none yet) means we are still loading this one.
  if (!result || result.address !== parsed.address) {
    return { status: 'loading', address: parsed.address };
  }
  if ('site' in result) return { status: 'shown', address: result.address, site: result.site };
  if ('notFound' in result) return { status: 'nowhere', address: result.address };
  return { status: 'error', address: result.address, message: result.error };
}
