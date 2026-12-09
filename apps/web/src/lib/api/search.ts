import type { SearchResponse } from '@smallweb/shared';
import { request } from './client';

/** Sites whose text matches `query`, most relevant first. */
export function searchSites(query: string, signal?: AbortSignal): Promise<SearchResponse> {
  return request<SearchResponse>('/search', { query: { q: query }, signal });
}
