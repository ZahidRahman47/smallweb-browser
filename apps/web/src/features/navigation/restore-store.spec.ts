import { MAX_SNAPSHOTS, RestoreStore, type KeyValueStorage } from './restore-store';

function memoryStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

describe('RestoreStore', () => {
  it('remembers the revision and scroll of each entry separately', () => {
    const store = new RestoreStore(memoryStorage());
    store.update('e1', { revisionId: 'r1' });
    store.update('e1', { scrollY: 420 });
    store.update('e2', { revisionId: 'r2' });

    expect(store.get('e1')).toEqual({ revisionId: 'r1', scrollY: 420 });
    expect(store.get('e2')).toEqual({ revisionId: 'r2' });
    expect(store.get('e3')).toBeUndefined();
  });

  it('clears a field when patched with undefined (used by reload)', () => {
    const store = new RestoreStore(memoryStorage());
    store.update('e1', { revisionId: 'r1', scrollY: 10 });
    store.update('e1', { revisionId: undefined });
    expect(store.get('e1')?.revisionId).toBeUndefined();
    expect(store.get('e1')?.scrollY).toBe(10);
  });

  it('survives a reload of the page', () => {
    const storage = memoryStorage();
    new RestoreStore(storage).update('e1', { revisionId: 'r1', scrollY: 99 });
    expect(new RestoreStore(storage).get('e1')).toEqual({ revisionId: 'r1', scrollY: 99 });
  });

  it('keeps only the most recent snapshots', () => {
    const store = new RestoreStore(memoryStorage());
    for (let i = 0; i <= MAX_SNAPSHOTS; i++) store.update(`e${i}`, { scrollY: i });
    expect(store.get('e0')).toBeUndefined();
    expect(store.get(`e${MAX_SNAPSHOTS}`)).toEqual({ scrollY: MAX_SNAPSHOTS });
  });

  it('ignores corrupt storage', () => {
    const storage = memoryStorage();
    storage.data.set('smallweb:restore', '{not json');
    expect(new RestoreStore(storage).get('e1')).toBeUndefined();
  });

  it('works without storage', () => {
    const store = new RestoreStore(null);
    store.update('e1', { scrollY: 5 });
    expect(store.get('e1')).toEqual({ scrollY: 5 });
  });
});
