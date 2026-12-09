import type { Person } from '@smallweb/shared';
import type { PersonRecord } from './schemas/person.schema.js';

/** Database record → API contract. */
export function toPerson(record: PersonRecord): Person {
  return {
    id: record._id.toHexString(),
    handle: record.handle,
    name: record.name,
  };
}
