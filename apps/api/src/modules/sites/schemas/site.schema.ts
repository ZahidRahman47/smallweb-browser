import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { PersonEntity } from '../../people/schemas/person.schema.js';

/**
 * One site per address. Points at its current revision and keeps a copy of
 * that revision's title and plain text, so search reads a single collection.
 */
@Schema({ collection: 'sites', timestamps: true })
export class SiteEntity {
  @Prop({ type: String, required: true, unique: true })
  address: string;

  @Prop({ type: Types.ObjectId, ref: PersonEntity.name, required: true, index: true })
  authorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  currentRevisionId: Types.ObjectId;

  /** Number of the current (latest) revision. Also the optimistic-concurrency guard on publish. */
  @Prop({ type: Number, required: true, min: 1 })
  revisionCount: number;

  @Prop({ type: String, required: true })
  title: string;

  /** Plain text of the current revision (for search). */
  @Prop({ type: String, default: '' })
  text: string;
}

export const SiteSchema = SchemaFactory.createForClass(SiteEntity);

// Full-text search over what is written on the page; a match in the title counts more (D-8).
SiteSchema.index(
  { title: 'text', text: 'text' },
  { name: 'site_text_search', weights: { title: 3, text: 1 }, default_language: 'english' },
);

export type SiteRecord = SiteEntity & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};
