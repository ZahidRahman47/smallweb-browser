/**
 * Contracts between the web app and the API.
 *
 * These describe what travels over HTTP (JSON), so ids are strings and dates
 * are ISO-8601 strings, not ObjectIds or Date objects.
 */

// ── People ────────────────────────────────────────────────

export interface Person {
  id: string;
  /** Stable, human-friendly key, e.g. `ada`. */
  handle: string;
  name: string;
}

// ── Sites ─────────────────────────────────────────────────

/** A site as shown in the browser: one specific revision of it. */
export interface SiteView {
  address: string;
  title: string;
  /** Sanitised HTML of this revision. Still untrusted: render only in the sandboxed frame. */
  html: string;
  author: Person;
  revisionId: string;
  revisionNumber: number;
  /** When this revision was published. */
  publishedAt: string;
}

/** Longest site title accepted, in characters. */
export const MAX_TITLE_LENGTH = 120;
/** 200 KB of HTML: far more than a hand-written page needs, small enough to stay cheap. */
export const MAX_HTML_LENGTH = 200_000;

export interface PublishSiteRequest {
  address: string;
  title: string;
  html: string;
  authorId: string;
}

// ── Search ────────────────────────────────────────────────

/** Longest search query accepted, in characters. */
export const MAX_SEARCH_QUERY_LENGTH = 200;

export interface SearchResult {
  address: string;
  title: string;
  /** Plain-text excerpt around the first match. */
  snippet: string;
  /** `[start, end)` character ranges in `snippet` where a query word was found. */
  highlights: Array<[number, number]>;
  score: number;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
}

// ── Visits & history ──────────────────────────────────────

/** How a person arrived at an address. */
export const TRANSITIONS = [
  'typed',
  'link',
  'history',
  'search',
  'back_forward',
  'reload',
] as const;
export type Transition = (typeof TRANSITIONS)[number];

export interface RecordVisitRequest {
  personId: string;
  address: string;
  /** The revision that was shown; absent when the address led nowhere. */
  revisionId?: string;
  transition: Transition;
}

export interface Visit {
  id: string;
  address: string;
  /** Title at the time of the visit; absent for Nowhere. */
  title?: string;
  revisionId?: string;
  /** False when the address had no site (a Nowhere visit). */
  found: boolean;
  transition: Transition;
  at: string;
}

export interface RecordVisitResponse {
  visit: Visit;
  /** True when this person had visited the address before this visit ("in history"). */
  visitedBefore: boolean;
}

// ── Common ────────────────────────────────────────────────

/** One page of a cursor-paginated list. `nextCursor` is null on the last page. */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/** The single error shape every API error is returned in. */
export interface ApiError {
  statusCode: number;
  error: string;
  message: string | string[];
}
