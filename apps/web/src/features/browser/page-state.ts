import type { SiteView } from '@smallweb/shared';

/**
 * What the viewport shows (D-10). Derived from the location and the fetch
 * result, never stored separately, so it cannot disagree with either.
 */
export type PageState =
  | { status: 'start' }
  | { status: 'loading'; address: string }
  | { status: 'shown'; address: string; site: SiteView }
  /** No site at this address, or not an address at all (`reason` explains which). */
  | { status: 'nowhere'; address: string; reason?: string }
  | { status: 'error'; address: string; message: string };
