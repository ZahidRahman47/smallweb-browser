import { createEntryKey, entryUrl, readUrl, sameLocation } from './browser-location';

const read = (url: string) => readUrl(new URL(url, 'http://x').searchParams);

describe('browser location', () => {
  it('reads the start page', () => {
    expect(read('/')).toEqual({ location: { kind: 'start' }, key: null });
    expect(read('/?e=k1')).toEqual({ location: { kind: 'start' }, key: 'k1' });
  });

  it('reads an address and its entry key', () => {
    expect(read('/?a=tidepool.zz&e=k1')).toEqual({
      location: { kind: 'site', address: 'tidepool.zz' },
      key: 'k1',
    });
  });

  it('has no key until one is assigned', () => {
    expect(read('/?a=tidepool.zz').key).toBeNull();
  });

  it.each(['tidepool.zz', 'https://example.com', 'a b&c=d'])('round-trips %j', (address) => {
    expect(read(entryUrl({ kind: 'site', address }, 'k9'))).toEqual({
      location: { kind: 'site', address },
      key: 'k9',
    });
  });

  it('round-trips the start page', () => {
    expect(read(entryUrl({ kind: 'start' }, 'k2'))).toEqual({
      location: { kind: 'start' },
      key: 'k2',
    });
  });

  it('reads a search, trimmed', () => {
    expect(read('/?q=%20fog%20horn%20&e=k3')).toEqual({
      location: { kind: 'search', query: 'fog horn' },
      key: 'k3',
    });
  });

  it('treats a blank search as the start page', () => {
    expect(read('/?q=%20%20&e=k4').location).toEqual({ kind: 'start' });
  });

  it('prefers the address when both are given', () => {
    expect(read('/?a=tidepool.zz&q=fog&e=k5').location).toEqual({
      kind: 'site',
      address: 'tidepool.zz',
    });
  });

  it.each(['fog', '"lighthouse keeper" -radio', 'a&b=c'])('round-trips the search %j', (query) => {
    expect(read(entryUrl({ kind: 'search', query }, 'k6'))).toEqual({
      location: { kind: 'search', query },
      key: 'k6',
    });
  });

  it('compares searches by their query', () => {
    expect(sameLocation({ kind: 'search', query: 'fog' }, { kind: 'search', query: 'fog' })).toBe(
      true,
    );
    expect(sameLocation({ kind: 'search', query: 'fog' }, { kind: 'search', query: 'tide' })).toBe(
      false,
    );
    expect(sameLocation({ kind: 'search', query: 'a.zz' }, { kind: 'site', address: 'a.zz' })).toBe(
      false,
    );
  });

  it('compares locations by what they point at', () => {
    expect(sameLocation({ kind: 'start' }, { kind: 'start' })).toBe(true);
    expect(sameLocation({ kind: 'site', address: 'a.zz' }, { kind: 'site', address: 'a.zz' })).toBe(
      true,
    );
    expect(sameLocation({ kind: 'site', address: 'a.zz' }, { kind: 'site', address: 'b.zz' })).toBe(
      false,
    );
    expect(sameLocation({ kind: 'start' }, { kind: 'site', address: 'a.zz' })).toBe(false);
  });

  it('creates distinct entry keys', () => {
    const keys = new Set(Array.from({ length: 1000 }, createEntryKey));
    expect(keys.size).toBe(1000);
  });
});
