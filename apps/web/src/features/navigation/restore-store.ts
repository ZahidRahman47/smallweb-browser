import type { SearchResponse } from '@smallweb/shared';
import type { NavigationIntent } from './transition';

/**
 * What each session entry looked like when it was left (FR-5).
 *
 * Keyed by entry key, not by address: going to tidepool.zz twice makes two
 * entries, and each is restored to its own state. Kept in sessionStorage, so
 * it belongs to this tab and survives a reload.
 */

export interface EntrySnapshot {
  /** The revision that was shown. Revisions never change, so this is the exact page. */
  revisionId?: string;
  /** Vertical scroll position inside the page. */
  scrollY?: number;
  /** What created this entry (typed, link…), recorded with its first visit. */
  intent?: NavigationIntent;
  /** The results a search entry showed, so returning shows the same ones (FR-5.3). */
  search?: SearchResponse;
}

/** The parts of Web Storage this store needs; easy to fake in tests. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

export const RESTORE_STORAGE_KEY = 'smallweb:restore';
/** Snapshots of older entries are dropped beyond this. */
export const MAX_SNAPSHOTS = 200;

export class RestoreStore {
  private snapshots: Map<string, EntrySnapshot>;

  constructor(private readonly storage: KeyValueStorage | null) {
    this.snapshots = this.load();
  }

  get(key: string): EntrySnapshot | undefined {
    return this.snapshots.get(key);
  }

  /** Merges `patch` into the entry's snapshot. `undefined` values clear a field. */
  update(key: string, patch: EntrySnapshot): void {
    const next = { ...this.snapshots.get(key), ...patch };
    // Re-insert so the most recently touched entries are kept when trimming.
    this.snapshots.delete(key);
    this.snapshots.set(key, next);
    while (this.snapshots.size > MAX_SNAPSHOTS) {
      this.snapshots.delete(this.snapshots.keys().next().value!);
    }
    this.save();
  }

  private load(): Map<string, EntrySnapshot> {
    try {
      const raw = this.storage?.getItem(RESTORE_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return new Map();
      return new Map(
        parsed.filter(
          (item): item is [string, EntrySnapshot] =>
            Array.isArray(item) && typeof item[0] === 'string' && typeof item[1] === 'object',
        ),
      );
    } catch {
      return new Map();
    }
  }

  private save(): void {
    try {
      this.storage?.setItem(RESTORE_STORAGE_KEY, JSON.stringify([...this.snapshots]));
    } catch {
      // Storage full or unavailable: restoring still works for this page's lifetime.
    }
  }
}
