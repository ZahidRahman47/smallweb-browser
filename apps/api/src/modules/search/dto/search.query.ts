import { MAX_SEARCH_QUERY_LENGTH } from '@smallweb/shared';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, Min, MaxLength } from 'class-validator';

export const DEFAULT_RESULT_COUNT = 20;
export const MAX_RESULT_COUNT = 50;

export class SearchQuery {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Type something to search for.' })
  @MaxLength(MAX_SEARCH_QUERY_LENGTH)
  q: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_RESULT_COUNT)
  limit: number = DEFAULT_RESULT_COUNT;
}
