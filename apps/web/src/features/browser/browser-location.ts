/**
 * What the browser is pointed at, read from and written to the app's own URL.
 *
 * The URL is the single source of truth (D-2, NFR-2.2):
 *
 *   /?a=tidepool.zz&e=k7f2q9xd   the site at tidepool.zz, session entry k7f2q9xd
 *   /?q=fog&e=m3x8a1pq           search results for "fog" (D-9)
 *   /?e=p0c3m1za                 the start page
 *
 * The entry key (`e`) makes every navigation a distinct session entry, even
 * two visits to the same address, so each can be restored to its own state.
 */

export const ADDRESS_PARAM = 'a';
export const QUERY_PARAM = 'q';
export const ENTRY_PARAM = 'e';

export type BrowserLocation =
  | { kind: 'start' }
  /** `address` is what was asked for, as given; it may not be a valid address. */
  | { kind: 'site'; address: string }
  /** `query` is trimmed and never empty. */
  | { kind: 'search'; query: string };

export interface UrlState {
  location: BrowserLocation;
  /** Null until the app has given this URL an entry key. */
  key: string | null;
}

export function readUrl(params: Pick<URLSearchParams, 'get'>): UrlState {
  const address = params.get(ADDRESS_PARAM);
  const query = params.get(QUERY_PARAM)?.trim();
  let location: BrowserLocation = { kind: 'start' };
  if (address) location = { kind: 'site', address };
  else if (query) location = { kind: 'search', query };
  return { location, key: params.get(ENTRY_PARAM) || null };
}

export function entryUrl(location: BrowserLocation, key: string): string {
  const params = new URLSearchParams();
  if (location.kind === 'site') params.set(ADDRESS_PARAM, location.address);
  if (location.kind === 'search') params.set(QUERY_PARAM, location.query);
  params.set(ENTRY_PARAM, key);
  return `/?${params.toString()}`;
}

export function sameLocation(a: BrowserLocation, b: BrowserLocation): boolean {
  switch (a.kind) {
    case 'start':
      return b.kind === 'start';
    case 'site':
      return b.kind === 'site' && a.address === b.address;
    case 'search':
      return b.kind === 'search' && a.query === b.query;
  }
}

/** A short random key for a new session entry. */
export function createEntryKey(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('');
}
