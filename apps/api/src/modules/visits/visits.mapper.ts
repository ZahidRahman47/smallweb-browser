import type { Visit } from '@smallweb/shared';
import type { VisitRecord } from './schemas/visit.schema.js';

/** Database record → API contract. */
export function toVisit(record: VisitRecord): Visit {
  return {
    id: record._id.toHexString(),
    address: record.address,
    title: record.title,
    revisionId: record.revisionId?.toHexString(),
    found: record.found,
    transition: record.transition,
    at: record.at.toISOString(),
  };
}
