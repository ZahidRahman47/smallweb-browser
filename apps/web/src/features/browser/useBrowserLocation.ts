'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { type BrowserLocation, locationUrl, readLocation } from './browser-location';

/** The current location, and a way to go somewhere new. */
export function useBrowserLocation() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const location = useMemo(() => readLocation(searchParams), [searchParams]);

  /** Every new navigation is a new history entry, like following a link in a real browser. */
  const navigate = useCallback(
    (to: BrowserLocation) => router.push(locationUrl(to), { scroll: false }),
    [router],
  );

  return { location, navigate };
}
