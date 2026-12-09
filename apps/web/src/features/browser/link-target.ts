import { normalizeAddress, parseAddress } from '@smallweb/shared';

/**
 * Where a link inside a page leads (FR-3). Links are always followed, broken
 * ones included: a valid address goes to that address (which may be Nowhere),
 * anything else goes to the Nowhere page for what the author wrote.
 */
export function linkTarget(href: string): string {
  const result = parseAddress(href);
  return result.ok ? result.address : normalizeAddress(href) || href.trim();
}
