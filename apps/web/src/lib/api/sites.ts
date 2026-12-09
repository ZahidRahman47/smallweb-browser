import type { PublishSiteRequest, SiteView } from '@smallweb/shared';
import { request } from './client';

/**
 * Revisions never change once published (D-4), so each one is fetched at most
 * once per page load: going back to a page already seen is instant.
 */
const revisions = new Map<string, SiteView>();

/** The current version of the site at `address`. Rejects with a 404 ApiRequestError for Nowhere. */
export async function getSite(address: string, signal?: AbortSignal): Promise<SiteView> {
  const site = await request<SiteView>(`/sites/${encodeURIComponent(address)}`, { signal });
  revisions.set(site.revisionId, site);
  return site;
}

/**
 * Publishes a new site, or a new revision of the author's own (FR-8).
 * Rejects with 400 for invalid input and 409 when the address is someone else's.
 */
export async function publishSite(site: PublishSiteRequest): Promise<SiteView> {
  const published = await request<SiteView>('/sites', { method: 'POST', body: site });
  revisions.set(published.revisionId, published);
  return published;
}

/** One exact revision of a site, for restore on return (FR-5.2). */
export async function getRevision(
  address: string,
  revisionId: string,
  signal?: AbortSignal,
): Promise<SiteView> {
  const cached = revisions.get(revisionId);
  if (cached && cached.address === address) return cached;

  const site = await request<SiteView>(
    `/sites/${encodeURIComponent(address)}/revisions/${encodeURIComponent(revisionId)}`,
    { signal },
  );
  revisions.set(site.revisionId, site);
  return site;
}
