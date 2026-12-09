import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PersonEntity, type PersonRecord } from './schemas/person.schema.js';

/** The only class that reads or writes the `people` collection. */
@Injectable()
export class PeopleRepository {
  constructor(@InjectModel(PersonEntity.name) private readonly model: Model<PersonEntity>) {}

  findAll(): Promise<PersonRecord[]> {
    return this.model.find().sort({ name: 1 }).lean<PersonRecord[]>().exec();
  }

  findById(id: string | Types.ObjectId): Promise<PersonRecord | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null);
    return this.model.findById(id).lean<PersonRecord>().exec();
  }

  findByIds(ids: Types.ObjectId[]): Promise<PersonRecord[]> {
    return this.model
      .find({ _id: { $in: ids } })
      .lean<PersonRecord[]>()
      .exec();
  }

  /** Creates the person, or updates their name if the handle already exists. */
  upsertByHandle(handle: string, name: string): Promise<PersonRecord> {
    return this.model
      .findOneAndUpdate(
        { handle },
        { $set: { name } },
        { upsert: true, returnDocument: 'after', runValidators: true },
      )
      .lean<PersonRecord>()
      .orFail()
      .exec();
  }
}
