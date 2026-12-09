import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { isDuplicateKeyError } from '../../common/database/mongo-errors.js';
import { RevisionEntity, type RevisionRecord } from './schemas/revision.schema.js';
import { SiteEntity, type SiteRecord } from './schemas/site.schema.js';
import { AddressTakenError, StaleRevisionError } from './sites.errors.js';

export interface RevisionContent {
  authorId: Types.ObjectId;
  title: string;
  html: string;
  text: string;
}

export interface SiteWithRevision {
  site: SiteRecord;
  revision: RevisionRecord;
}

/** A site found by full-text search, with MongoDB's relevance score. */
export type TextHit = Pick<SiteRecord, 'address' | 'title' | 'text'> & { score: number };

/**
 * The only class that reads or writes `sites` and `revisions`.
 *
 * Publishing writes two documents without a transaction (so it also works on
 * a standalone MongoDB). Writes are ordered so a failure never leaves a site
 * pointing at a missing revision, and unique indexes decide every race.
 */
@Injectable()
export class SitesRepository {
  constructor(
    @InjectModel(SiteEntity.name) private readonly sites: Model<SiteEntity>,
    @InjectModel(RevisionEntity.name) private readonly revisions: Model<RevisionEntity>,
  ) {}

  findByAddress(address: string): Promise<SiteRecord | null> {
    return this.sites.findOne({ address }).lean<SiteRecord>().exec();
  }

  /**
   * Sites whose title or text match `query`, most relevant first (D-8). Uses
   * the `site_text_search` index: words are stemmed, common words ignored,
   * "quoted phrases" and -excluded words work as in MongoDB's $text.
   * Equal scores are ordered by address, so the same query always gives the
   * same list.
   */
  searchText(query: string, limit: number): Promise<TextHit[]> {
    return this.sites
      .find(
        { $text: { $search: query } },
        { _id: 0, address: 1, title: 1, text: 1, score: { $meta: 'textScore' } },
      )
      .sort({ score: { $meta: 'textScore' }, address: 1 })
      .limit(limit)
      .lean<TextHit[]>()
      .exec();
  }

  /** A revision, only if it belongs to the given site. */
  findRevision(siteId: Types.ObjectId, revisionId: Types.ObjectId): Promise<RevisionRecord | null> {
    return this.revisions.findOne({ _id: revisionId, siteId }).lean<RevisionRecord>().exec();
  }

  /**
   * Creates a site with revision 1.
   * @throws AddressTakenError if another publish created the address first.
   */
  async createSite(address: string, content: RevisionContent): Promise<SiteWithRevision> {
    const siteId = new Types.ObjectId();

    // 1. The revision first: until the site exists nothing can reach it.
    const revision = await this.insertRevision(siteId, 1, content);

    // 2. Then the site. The unique address index settles a race between two creators.
    try {
      const site = await this.sites.create({
        _id: siteId,
        address,
        authorId: content.authorId,
        currentRevisionId: revision._id,
        revisionCount: 1,
        title: content.title,
        text: content.text,
      });
      return { site: site.toObject<SiteRecord>(), revision };
    } catch (error) {
      await this.revisions.deleteOne({ _id: revision._id }).exec();
      if (isDuplicateKeyError(error)) throw new AddressTakenError(address);
      throw error;
    }
  }

  /**
   * Adds the next revision to an existing site and makes it current.
   * @throws StaleRevisionError if another revision was published concurrently.
   */
  async addRevision(site: SiteRecord, content: RevisionContent): Promise<SiteWithRevision> {
    const number = site.revisionCount + 1;

    let revision: RevisionRecord;
    try {
      revision = await this.insertRevision(site._id, number, content);
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new StaleRevisionError(site.address);
      throw error;
    }

    // Only move the site forward if nobody else did in the meantime.
    const updated = await this.sites
      .findOneAndUpdate(
        { _id: site._id, revisionCount: site.revisionCount },
        {
          $set: {
            currentRevisionId: revision._id,
            revisionCount: number,
            title: content.title,
            text: content.text,
          },
        },
        { returnDocument: 'after' },
      )
      .lean<SiteRecord>()
      .exec();

    if (!updated) {
      await this.revisions.deleteOne({ _id: revision._id }).exec();
      throw new StaleRevisionError(site.address);
    }
    return { site: updated, revision };
  }

  private async insertRevision(
    siteId: Types.ObjectId,
    number: number,
    content: RevisionContent,
  ): Promise<RevisionRecord> {
    const doc = await this.revisions.create({ siteId, number, ...content });
    return doc.toObject<RevisionRecord>();
  }
}
