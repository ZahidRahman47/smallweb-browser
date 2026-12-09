import { MAX_HTML_LENGTH, MAX_TITLE_LENGTH, type PublishSiteRequest } from '@smallweb/shared';
import { Transform } from 'class-transformer';
import { IsMongoId, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { IsSiteAddress } from '../../../common/validators/is-site-address.validator.js';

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
