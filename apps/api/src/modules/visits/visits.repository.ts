import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { VisitEntity } from './schemas/visit.schema.js';

export type NewVisit = Omit<VisitEntity, 'seedKey'>;

/** The only class that reads or writes the `visits` collection. */
@Injectable()
export class VisitsRepository {
  constructor(@InjectModel(VisitEntity.name) private readonly model: Model<VisitEntity>) {}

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
}
