import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { TRANSITIONS, type Transition } from '@smallweb/shared';
import { Types } from 'mongoose';
import { PersonEntity } from '../../people/schemas/person.schema.js';

/**
 * A recorded fact: this person arrived at this address at this time, this way.
 * Append-only (NFR-3.3): history is derived from visits and never rewritten (D-3).
 */
@Schema({ collection: 'visits', timestamps: false })
export class VisitEntity {
  @Prop({ type: Types.ObjectId, ref: PersonEntity.name, required: true })
  personId: Types.ObjectId;

  @Prop({ type: String, required: true })
  address: string;

  /** False when nothing lived at the address (a Nowhere visit, D-5). */
  @Prop({ type: Boolean, required: true })
  found: boolean;

  /** The revision that was shown, so history can reopen exactly that page. */
  @Prop({ type: Types.ObjectId })
  revisionId?: Types.ObjectId;

  /** The page title at the time of the visit. */
  @Prop({ type: String })
  title?: string;

  @Prop({ type: String, required: true, enum: TRANSITIONS })
  transition: Transition;

  @Prop({ type: Date, required: true })
  at: Date;

  /** Set only on seeded visits: a stable key that makes re-seeding idempotent. */
  @Prop({ type: String })
  seedKey?: string;
}

export const VisitSchema = SchemaFactory.createForClass(VisitEntity);

// A person's history, newest first, paginated by (at, _id).
VisitSchema.index({ personId: 1, at: -1, _id: -1 });
// "Has this person been here before?"
VisitSchema.index({ personId: 1, address: 1, at: -1 });
// Seeding twice must not double the history.
VisitSchema.index(
  { seedKey: 1 },
  { unique: true, partialFilterExpression: { seedKey: { $type: 'string' } } },
);

export type VisitRecord = VisitEntity & { _id: Types.ObjectId };
