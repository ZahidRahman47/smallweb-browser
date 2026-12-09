import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import type { Page, RecordVisitResponse, Visit } from '@smallweb/shared';
import { ListVisitsQuery } from './dto/list-visits.query.js';
import { RecordVisitDto } from './dto/record-visit.dto.js';
import { VisitsService } from './visits.service.js';

@Controller()
export class VisitsController {
  constructor(private readonly visits: VisitsService) {}

  /** Record that the current person was shown a page. */
  @Post('visits')
  record(@Body() dto: RecordVisitDto): Promise<RecordVisitResponse> {
    return this.visits.record(dto);
  }

  /** A person's history, newest first. Pass `nextCursor` back as `cursor` for the next page. */
  @Get('people/:personId/visits')
  list(@Param('personId') personId: string, @Query() query: ListVisitsQuery): Promise<Page<Visit>> {
    return this.visits.listForPerson(personId, query);
  }
}
