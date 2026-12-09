import { locationUrl, readLocation } from './browser-location';

describe('browser location', () => {
  it('reads the start page from an empty URL', () => {
    expect(readLocation(new URLSearchParams(''))).toEqual({ kind: 'start' });
  });

  it('reads the address from ?a=', () => {
    expect(readLocation(new URLSearchParams('a=tidepool.zz'))).toEqual({
      kind: 'site',
      address: 'tidepool.zz',
    });
  });

  it.each(['tidepool.zz', 'https://example.com', 'a b&c=d'])('round-trips %j', (address) => {
    const url = new URL(locationUrl({ kind: 'site', address }), 'http://x');
    expect(readLocation(url.searchParams)).toEqual({ kind: 'site', address });
  });

  it('writes the start page as /', () => {
    expect(locationUrl({ kind: 'start' })).toBe('/');
  });
});
