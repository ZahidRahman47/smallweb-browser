import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { describeAddressError, parseAddress } from '@smallweb/shared';

/**
 * Turns a raw `:address` route parameter into a normalised address,
 * or rejects the request with a 400 explaining what is wrong with it.
 */
@Injectable()
export class ParseAddressPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const result = parseAddress(value);
    if (!result.ok) throw new BadRequestException(describeAddressError(result.error));
    return result.address;
  }
}
