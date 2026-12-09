import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { Types } from 'mongoose';

/** Someone who browses and/or publishes. Picked from a list; there are no accounts. */
@Schema({ collection: 'people', timestamps: true })
export class PersonEntity {
  /** Stable, human-friendly key, e.g. `ada`. Used by the seed to stay idempotent. */
  @Prop({ type: String, required: true, unique: true, lowercase: true, trim: true })
  handle: string;

  @Prop({ type: String, required: true, trim: true })
  name: string;
}

export const PersonSchema = SchemaFactory.createForClass(PersonEntity);

/** A person as read from the database (lean, plain object). */
export type PersonRecord = PersonEntity & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};
