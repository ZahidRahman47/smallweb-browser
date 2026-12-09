import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, type QueryFilter, Types } from 'mongoose';
import type { HistoryCursor } from './history-cursor.js';
import { VisitEntity, type VisitRecord } from './schemas/visit.schema.js';

export type NewVisit = Omit<VisitEntity, 'seedKey'>;

/** The only class that reads or writes the `visits` collection. Append-only. */
@Injectable()
export class VisitsRepository {
  constructor(@InjectModel(VisitEntity.name) private readonly model: Model<VisitEntity>) {}

  async insert(visit: NewVisit): Promise<VisitRecord> {
    const doc = await this.model.create(visit);
    return doc.toObject<VisitRecord>();
  }

  /**
   * Inserts a seeded visit unless one with the same key already exists.
   * Existing visits are never modified. Returns true if a visit was inserted.
   */
  async insertSeeded(seedKey: string, visit: NewVisit): Promise<boolean> {
    const result = await this.model
      .updateOne({ seedKey }, { $setOnInsert: { ...visit, seedKey } }, { upsert: true })
      .exec();
    return result.upsertedCount === 1;
  }

  /** Has this person visited this address before `before`? */
  async hasVisitedBefore(
    personId: Types.ObjectId,
    address: string,
    before: Date,
  ): Promise<boolean> {
    const found = await this.model
      .exists({ personId, address, at: { $lt: before } })
      .exec();
    return found !== null;
  }

  /**
   * One page of a person's visits, newest first, starting after `cursor`.
   * Fetches one extra to know whether another page follows.
   */
  async findPage(
    personId: Types.ObjectId,
    limit: number,
    cursor: HistoryCursor | null,
  ): Promise<{ visits: VisitRecord[]; hasMore: boolean }> {
    const filter: QueryFilter<VisitEntity> = { personId };
    if (cursor) {
      filter.$or = [{ at: { $lt: cursor.at } }, { at: cursor.at, _id: { $lt: cursor.id } }];
    }

    const visits = await this.model
      .find(filter)
      .sort({ at: -1, _id: -1 })
      .limit(limit + 1)
      .lean<VisitRecord[]>()
      .exec();

    return { visits: visits.slice(0, limit), hasMore: visits.length > limit };
  }
}
