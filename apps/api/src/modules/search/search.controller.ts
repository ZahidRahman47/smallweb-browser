import { Controller, Get, Query } from '@nestjs/common';
import type { SearchResponse } from '@smallweb/shared';
import { SearchQuery } from './dto/search.query.js';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  /** `GET /search?q=fog` — sites matching the words, most relevant first. */
  @Get()
  search(@Query() query: SearchQuery): Promise<SearchResponse> {
    return this.searchService.search(query.q, query.limit);
  }
}
