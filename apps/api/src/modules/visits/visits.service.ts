import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type Page,
  parseAddress,
  type RecordVisitResponse,
  type SiteView,
  type Visit,
} from '@smallweb/shared';
import { Types } from 'mongoose';
import { PeopleService } from '../people/people.service.js';
import { SitesService } from '../sites/sites.service.js';
import type { ListVisitsQuery } from './dto/list-visits.query.js';
import type { RecordVisitDto } from './dto/record-visit.dto.js';
import { decodeCursor, encodeCursor } from './history-cursor.js';
import { toVisit } from './visits.mapper.js';
import { type NewVisit, VisitsRepository } from './visits.repository.js';

@Injectable()
export class VisitsService {
  constructor(
    private readonly visits: VisitsRepository,
    private readonly people: PeopleService,
    private readonly sites: SitesService,
  ) {}

  /**
   * Records that a person was shown a page (FR-6.1).
   *
   * Whether anything lived at the address, and its title, are decided here
   * from what actually exists, not taken from the client.
   */
  async record(dto: RecordVisitDto): Promise<RecordVisitResponse> {
    const person = await this.people.findById(dto.personId);
    if (!person) throw new BadRequestException('Unknown person.');

    const parsed = parseAddress(dto.address);
    const address = parsed.ok ? parsed.address : dto.address;

    let site: SiteView | null = null;
    if (parsed.ok) {
      site =
        (dto.revisionId && (await this.sites.findRevision(address, dto.revisionId))) ||
        (await this.sites.findCurrent(address));
    }

    const personId = new Types.ObjectId(person.id);
    const at = new Date();
    const visitedBefore = await this.visits.hasVisitedBefore(personId, address, at);

    const record = await this.visits.insert({
      personId,
      address,
      found: site !== null,
      revisionId: site ? new Types.ObjectId(site.revisionId) : undefined,
      title: site?.title,
      transition: dto.transition,
      at,
    });

    return { visit: toVisit(record), visitedBefore };
  }

  /** A person's history, newest first, one page at a time (FR-6.2). */
  async listForPerson(personId: string, query: ListVisitsQuery): Promise<Page<Visit>> {
    const person = await this.people.findById(personId);
    if (!person) throw new NotFoundException('Unknown person.');

    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    if (query.cursor && !cursor) throw new BadRequestException('Invalid cursor.');

    const { visits, hasMore } = await this.visits.findPage(
      new Types.ObjectId(person.id),
      query.limit,
      cursor,
    );

    const last = visits.at(-1);
    return {
      items: visits.map(toVisit),
      nextCursor: hasMore && last ? encodeCursor({ at: last.at, id: last._id }) : null,
    };
  }

  /** Records a seeded visit once; running the seed again leaves it untouched. */
  recordSeeded(seedKey: string, visit: NewVisit): Promise<boolean> {
    return this.visits.insertSeeded(seedKey, visit);
  }
}
