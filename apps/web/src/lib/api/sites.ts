import type { SiteView } from '@smallweb/shared';
import { request } from './client';

/** The current version of the site at `address`. Rejects with a 404 ApiRequestError for Nowhere. */
export function getSite(address: string, signal?: AbortSignal): Promise<SiteView> {
  return request<SiteView>(`/sites/${encodeURIComponent(address)}`, { signal });
}
