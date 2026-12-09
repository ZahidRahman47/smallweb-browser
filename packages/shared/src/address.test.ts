import { describeAddressError, isAddress, normalizeAddress, parseAddress } from './address';

describe('normalizeAddress', () => {
  it.each([
    ['  tidepool.zz  ', 'tidepool.zz'],
    ['TidePool.ZZ', 'tidepool.zz'],
    ['zz://tidepool.zz', 'tidepool.zz'],
    ['https://tidepool.zz/', 'tidepool.zz'],
    ['tidepool.zz///', 'tidepool.zz'],
  ])('normalises %j to %j', (input, expected) => {
    expect(normalizeAddress(input)).toBe(expected);
  });
});

describe('parseAddress', () => {
  it.each(['tidepool.zz', 'night-market.zz', 'a.zz', 'notes.tidepool.zz', '42.zz'])(
    'accepts %j',
    (input) => {
      expect(parseAddress(input)).toEqual({ ok: true, address: input });
    },
  );

  it('returns the normalised address', () => {
    expect(parseAddress('  ZZ://TidePool.zz/ ')).toEqual({ ok: true, address: 'tidepool.zz' });
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    [`${'a'.repeat(251)}.zz`, 'too-long'],
    ['tidepool.zz/about', 'has-path'],
    ['tidepool.zz?x=1', 'has-path'],
    ['tidepool.zz#top', 'has-path'],
    ['tidepool', 'missing-tld'],
    ['tidepool.com', 'missing-tld'],
    ['zz', 'missing-tld'],
    ['.zz', 'invalid'],
    ['-tidepool.zz', 'invalid'],
    ['tidepool-.zz', 'invalid'],
    ['tide pool.zz', 'invalid'],
    ['tide_pool.zz', 'invalid'],
    ['tide..pool.zz', 'invalid'],
    [`${'a'.repeat(64)}.zz`, 'invalid'],
  ])('rejects %j as %s', (input, error) => {
    expect(parseAddress(input)).toEqual({ ok: false, input, error });
  });

  it('keeps the original input on failure', () => {
    const result = parseAddress('  Not An Address ');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.input).toBe('  Not An Address ');
  });
});

describe('isAddress', () => {
  it('agrees with parseAddress', () => {
    expect(isAddress('tidepool.zz')).toBe(true);
    expect(isAddress('javascript:alert(1)')).toBe(false);
  });
});

describe('describeAddressError', () => {
  it('has a message for every error', () => {
    for (const error of ['empty', 'too-long', 'has-path', 'missing-tld', 'invalid'] as const) {
      expect(describeAddressError(error)).toMatch(/\S/);
    }
  });
});
