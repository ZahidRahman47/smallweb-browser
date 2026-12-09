import {
  normalizeAddress,
  type RecordVisitRequest,
  type Transition,
  TRANSITIONS,
} from '@smallweb/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class RecordVisitDto implements RecordVisitRequest {
  @IsMongoId({ message: 'personId must be a valid person id.' })
  personId: string;

  /**
   * Any address that was asked for, valid or not: a link to something that is
   * not an address still leads somewhere (Nowhere) and is still a visit.
   */
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeAddress(value) : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  address: string;

  @IsOptional()
  @IsMongoId({ message: 'revisionId must be a valid revision id.' })
  revisionId?: string;

  @IsIn(TRANSITIONS, { message: `transition must be one of: ${TRANSITIONS.join(', ')}.` })
  transition: Transition;
}
