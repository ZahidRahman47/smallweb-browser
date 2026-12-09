import type { Person } from '@smallweb/shared';
import { request } from './client';

export function getPeople(signal?: AbortSignal): Promise<Person[]> {
  return request<Person[]>('/people', { signal });
}
