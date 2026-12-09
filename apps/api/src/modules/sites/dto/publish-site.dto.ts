import type { PublishSiteRequest } from '@smallweb/shared';
import { Transform } from 'class-transformer';
import { IsMongoId, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { IsSiteAddress } from '../../../common/validators/is-site-address.validator.js';

export const MAX_TITLE_LENGTH = 120;
/** 200 KB of HTML: far more than a hand-written page needs, small enough to stay cheap. */
export const MAX_HTML_LENGTH = 200_000;

const trim = Transform(({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value,
);

export class PublishSiteDto implements PublishSiteRequest {
  @IsSiteAddress()
  address: string;

  @trim
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_TITLE_LENGTH)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_HTML_LENGTH)
  html: string;

  @IsMongoId({ message: 'authorId must be a valid person id.' })
  authorId: string;
}
