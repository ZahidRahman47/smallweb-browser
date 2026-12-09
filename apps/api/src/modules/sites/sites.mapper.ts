import type { Person, SiteView } from '@smallweb/shared';
import type { RevisionRecord } from './schemas/revision.schema.js';
import type { SiteRecord } from './schemas/site.schema.js';

/** Database records → API contract. The view is always of one specific revision. */
export function toSiteView(site: SiteRecord, revision: RevisionRecord, author: Person): SiteView {
  return {
    address: site.address,
    title: revision.title,
    html: revision.html,
    author,
    revisionId: revision._id.toHexString(),
    revisionNumber: revision.number,
    publishedAt: revision.createdAt.toISOString(),
  };
}
