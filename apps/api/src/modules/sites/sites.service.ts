import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Person, PublishSiteRequest, SiteView } from '@smallweb/shared';
import { Types } from 'mongoose';
import { PeopleService } from '../people/people.service.js';
import { sanitizeSiteHtml } from './html/html-sanitizer.js';
import { extractText } from './html/text-extractor.js';
import type { RevisionRecord } from './schemas/revision.schema.js';
import type { SiteRecord } from './schemas/site.schema.js';
import { AddressTakenError, StaleRevisionError } from './sites.errors.js';
import { toSiteView } from './sites.mapper.js';
import { SitesRepository, type SiteWithRevision, type TextHit } from './sites.repository.js';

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

  /** The current revision, or null when the address leads nowhere. */
  async findCurrent(address: string): Promise<SiteView | null> {
    const site = await this.sites.findByAddress(address);
    if (!site) return null;
    const revision = await this.sites.findRevision(site._id, site.currentRevisionId);
    return revision ? this.toView(site, revision) : null;
  }

  /** One exact revision of the site at `address`, or null if there is no such pair. */
  async findRevision(address: string, revisionId: string): Promise<SiteView | null> {
    if (!Types.ObjectId.isValid(revisionId)) return null;
    const site = await this.sites.findByAddress(address);
    if (!site) return null;
    const revision = await this.sites.findRevision(site._id, new Types.ObjectId(revisionId));
    return revision ? this.toView(site, revision) : null;
  }

  /** Sites matching a full-text query, most relevant first. */
  findByText(query: string, limit: number): Promise<TextHit[]> {
    return this.sites.searchText(query, limit);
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
  async publish(dto: PublishSiteRequest): Promise<SiteView> {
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

  /**
   * Publishes only if the site's current revision differs from `dto`
   * (same author, title and sanitised HTML means nothing to do). Used by the
   * seed so that running it twice never adds a revision.
   */
  async ensurePublished(dto: PublishSiteRequest): Promise<{ site: SiteView; changed: boolean }> {
    const existing = await this.sites.findByAddress(dto.address);
    if (existing) {
      const current = await this.sites.findRevision(existing._id, existing.currentRevisionId);
      const unchanged =
        current !== null &&
        current.authorId.toHexString() === dto.authorId &&
        current.title === dto.title &&
        current.html === sanitizeSiteHtml(dto.html);
      if (unchanged) return { site: await this.toView(existing, current), changed: false };
    }
    return { site: await this.publish(dto), changed: true };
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
