import { BadRequestException } from '@nestjs/common';
import { ParseAddressPipe } from './parse-address.pipe.js';

describe('ParseAddressPipe', () => {
  const pipe = new ParseAddressPipe();

  it('returns the normalised address', () => {
    expect(pipe.transform('  TidePool.ZZ ')).toBe('tidepool.zz');
  });

  it('rejects an invalid address with an explanation', () => {
    expect(() => pipe.transform('tidepool.com')).toThrow(BadRequestException);
    expect(() => pipe.transform('tidepool.com')).toThrow(/end in \.zz/);
  });
});
