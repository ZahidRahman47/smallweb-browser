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
