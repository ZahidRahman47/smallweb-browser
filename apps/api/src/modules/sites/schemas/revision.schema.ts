import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { PersonEntity } from '../../people/schemas/person.schema.js';
import { SiteEntity } from './site.schema.js';

/**
 * One published version of a site. Never updated after it is written (D-4):
 * a page someone went back to can always be shown exactly as they left it.
 */
@Schema({ collection: 'revisions', timestamps: { createdAt: true, updatedAt: false } })
export class RevisionEntity {
  @Prop({ type: Types.ObjectId, ref: SiteEntity.name, required: true })
  siteId: Types.ObjectId;

  /** 1, 2, 3… per site. */
  @Prop({ type: Number, required: true, min: 1 })
  number: number;

  @Prop({ type: Types.ObjectId, ref: PersonEntity.name, required: true })
  authorId: Types.ObjectId;

  @Prop({ type: String, required: true })
  title: string;

  /** Already sanitised. */
  @Prop({ type: String, required: true })
  html: string;

  @Prop({ type: String, default: '' })
  text: string;
}

export const RevisionSchema = SchemaFactory.createForClass(RevisionEntity);

// Two publishes can never both become revision n of the same site.
RevisionSchema.index({ siteId: 1, number: 1 }, { unique: true });

export type RevisionRecord = RevisionEntity & {
  _id: Types.ObjectId;
  createdAt: Date;
};
