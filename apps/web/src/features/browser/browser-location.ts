/**
 * What the browser is pointed at, read from and written to the app's own URL.
 *
 * The URL is the single source of truth (D-2, NFR-2.2): `/?a=tidepool.zz`
 * shows tidepool.zz, `/` shows the start page. Because every navigation is a
 * real URL change, the native back and forward buttons already move through
 * pages, and a reload shows the same page.
 */

export const ADDRESS_PARAM = 'a';

export type BrowserLocation =
  | { kind: 'start' }
  /** `address` is what was asked for, as given; it may not be a valid address. */
  | { kind: 'site'; address: string };

export function readLocation(params: Pick<URLSearchParams, 'get'>): BrowserLocation {
  const address = params.get(ADDRESS_PARAM);
  return address ? { kind: 'site', address } : { kind: 'start' };
}

export function locationUrl(location: BrowserLocation): string {
  if (location.kind === 'start') return '/';
  return `/?${new URLSearchParams({ [ADDRESS_PARAM]: location.address }).toString()}`;
}
