import { readFile } from 'node:fs/promises';
import { Injectable, Logger } from '@nestjs/common';
import type { Person, SiteView } from '@smallweb/shared';
import { Types } from 'mongoose';
import { PeopleService } from '../modules/people/people.service.js';
import { SitesService } from '../modules/sites/sites.service.js';
import { VisitsService } from '../modules/visits/visits.service.js';
import { planVisits } from './seed-history.js';
import { SEED_HISTORY_START, SEED_PEOPLE, SEED_SITES, SEED_TRAILS } from './seed.data.js';

export interface SeedSummary {
  people: number;
  sitesPublished: number;
  sitesUnchanged: number;
  sitesSkipped: number;
  visitsAdded: number;
  visitsExisting: number;
}

/**
 * Fills the web with its fixed starting content (FR-10). Idempotent: every
 * step checks what is already there, so running it twice changes nothing.
 */
@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly people: PeopleService,
    private readonly sites: SitesService,
    private readonly visits: VisitsService,
  ) {}

  async run(): Promise<SeedSummary> {
    const people = await this.seedPeople();
    const sites = await this.seedSites(people);
    const visits = await this.seedVisits(people);
    return { people: people.size, ...sites, ...visits };
  }

  /** People are matched by handle: created once, never duplicated. */
  private async seedPeople(): Promise<Map<string, Person>> {
    const people = new Map<string, Person>();
    for (const { handle, name } of SEED_PEOPLE) {
      people.set(handle, await this.people.upsert(handle, name));
    }
    return people;
  }

  /** Sites go through the real publishing path, so they are sanitised like any other. */
  private async seedSites(people: Map<string, Person>) {
    let sitesPublished = 0;
    let sitesUnchanged = 0;
    let sitesSkipped = 0;

    for (const site of SEED_SITES) {
      const author = people.get(site.author)!;
      const html = await readFile(new URL(`./data/sites/${site.file}`, import.meta.url), 'utf8');
      try {
        const { changed } = await this.sites.ensurePublished({
          address: site.address,
          title: site.title,
          html,
          authorId: author.id,
        });
        if (changed) sitesPublished++;
        else sitesUnchanged++;
      } catch (error) {
        // Someone else published at this address; their site wins.
        sitesSkipped++;
        this.logger.warn(`Skipped ${site.address}: ${(error as Error).message}`);
      }
    }
    return { sitesPublished, sitesUnchanged, sitesSkipped };
  }

  /** Visits are keyed by trail and step, so each is inserted once and never changed. */
  private async seedVisits(people: Map<string, Person>) {
    let visitsAdded = 0;
    let visitsExisting = 0;
    const current = new Map<string, SiteView | null>();

    for (const visit of planVisits(SEED_TRAILS, SEED_HISTORY_START)) {
      if (!current.has(visit.address)) {
        current.set(visit.address, await this.sites.findCurrent(visit.address));
      }
      const site = current.get(visit.address) ?? null;

      const added = await this.visits.recordSeeded(visit.seedKey, {
        personId: new Types.ObjectId(people.get(visit.person)!.id),
        address: visit.address,
        found: site !== null,
        revisionId: site ? new Types.ObjectId(site.revisionId) : undefined,
        title: site?.title,
        transition: visit.transition,
        at: visit.at,
      });
      if (added) visitsAdded++;
      else visitsExisting++;
    }
    return { visitsAdded, visitsExisting };
  }
}
