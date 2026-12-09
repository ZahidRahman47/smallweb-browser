import { Injectable } from '@nestjs/common';
import type { SearchResponse } from '@smallweb/shared';
import { SitesService } from '../sites/sites.service.js';
import { makeSnippet } from './snippet.js';

@Injectable()
export class SearchService {
  constructor(private readonly sites: SitesService) {}

  /**
   * Full-text search across every site's title and page text (FR-7). MongoDB
   * finds and ranks the matches; each result gets an excerpt showing where.
   */
  async search(query: string, limit: number): Promise<SearchResponse> {
    const hits = await this.sites.findByText(query, limit);
    return {
      query,
      results: hits.map((hit) => ({
        address: hit.address,
        title: hit.title,
        ...makeSnippet(hit.text, query),
        score: Math.round(hit.score * 1000) / 1000,
      })),
    };
  }
}
