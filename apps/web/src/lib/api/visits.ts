import type { Page, RecordVisitRequest, RecordVisitResponse, Visit } from '@smallweb/shared';
import { request } from './client';

export function recordVisit(visit: RecordVisitRequest): Promise<RecordVisitResponse> {
  return request<RecordVisitResponse>('/visits', { method: 'POST', body: visit });
}

/** One page of a person's history, newest first. */
export function getHistory(
  personId: string,
  cursor: string | null,
  signal?: AbortSignal,
): Promise<Page<Visit>> {
  return request<Page<Visit>>(`/people/${encodeURIComponent(personId)}/visits`, {
    query: { cursor: cursor ?? undefined, limit: 30 },
    signal,
  });
}
