import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Person, SiteView } from '@smallweb/shared';
import { Types } from 'mongoose';
import { PeopleService } from '../people/people.service.js';
import type { PublishSiteDto } from './dto/publish-site.dto.js';
import { sanitizeSiteHtml } from './html/html-sanitizer.js';
import { extractText } from './html/text-extractor.js';
import type { RevisionRecord } from './schemas/revision.schema.js';
import type { SiteRecord } from './schemas/site.schema.js';
import { AddressTakenError, StaleRevisionError } from './sites.errors.js';
import { toSiteView } from './sites.mapper.js';
import { SitesRepository, type SiteWithRevision } from './sites.repository.js';

@Injectable()
export class SitesService {
  constructor(
    private readonly sites: SitesRepository,
    private readonly people: PeopleService,
  ) {}

  /** The current revision of the site at `address`. 404 means Nowhere. */
  async getByAddress(address: string): Promise<SiteView> {
    const site = await this.requireSite(address);
    const revision = await this.sites.findRevision(site._id, site.currentRevisionId);
    if (!revision) throw new NotFoundException(`No site at ${address}.`);
    return this.toView(site, revision);
  }

  /** One exact revision, so a page returned to is the page that was left (FR-5.2). */
  async getRevision(address: string, revisionId: Types.ObjectId): Promise<SiteView> {
    const site = await this.requireSite(address);
    const revision = await this.sites.findRevision(site._id, revisionId);
    if (!revision) throw new NotFoundException(`${address} has no such revision.`);
    return this.toView(site, revision);
  }

  /**
   * Publishes a site (FR-8). A new address creates the site; the author's own
   * address gets a new revision; someone else's address is refused.
   */
  async publish(dto: PublishSiteDto): Promise<SiteView> {
    const author = await this.people.findById(dto.authorId);
    if (!author) throw new BadRequestException('Unknown author.');

    const html = sanitizeSiteHtml(dto.html);
    const content = {
      authorId: new Types.ObjectId(author.id),
      title: dto.title,
      html,
      text: extractText(html),
    };

    const existing = await this.sites.findByAddress(dto.address);
    if (existing && !existing.authorId.equals(content.authorId)) {
      throw new ConflictException(`${dto.address} belongs to another author.`);
    }

    let result: SiteWithRevision;
    try {
      result = existing
        ? await this.sites.addRevision(existing, content)
        : await this.sites.createSite(dto.address, content);
    } catch (error) {
      if (error instanceof AddressTakenError || error instanceof StaleRevisionError) {
        throw new ConflictException(`${error.message} Please try again.`);
      }
      throw error;
    }

    return toSiteView(result.site, result.revision, author);
  }

  private async requireSite(address: string): Promise<SiteRecord> {
    const site = await this.sites.findByAddress(address);
    if (!site) throw new NotFoundException(`No site at ${address}.`);
    return site;
  }

  private async toView(site: SiteRecord, revision: RevisionRecord): Promise<SiteView> {
    const author: Person = (await this.people.findById(revision.authorId)) ?? {
      id: revision.authorId.toHexString(),
      handle: 'unknown',
      name: 'Unknown author',
    };
    return toSiteView(site, revision, author);
  }
}
