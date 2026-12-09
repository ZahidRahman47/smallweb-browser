/**
 * A mirror of this tab's back/forward history (FR-4, D-2).
 *
 * The real history lives in the browser (History API) and is driven only
 * through it: new navigations push a URL, back/forward are history.back() and
 * history.forward(), whether from our buttons or the browser's own. The
 * History API cannot say whether a back or forward entry exists, so this
 * mirror records the entry keys in order and where we are among them.
 *
 * It is updated in exactly one way: by observing which entry key the URL now
 * carries (`arriveAt`). That single rule covers every case:
 *
 *   - a key already in the stack: we moved to it (back, forward, a jump of
 *     several steps, or a reload of the same entry);
 *   - a key not in the stack: a new navigation, which goes right after the
 *     current entry and discards everything that was forward of it (FR-4.3).
 */

export interface SessionStack {
  keys: string[];
  /** Position of the current entry in `keys`; -1 when empty. */
  index: number;
}

/** How we arrived at an entry. */
export type Arrival = 'new' | 'moved' | 'same';

export const EMPTY_STACK: SessionStack = { keys: [], index: -1 };

/** Oldest entries are dropped beyond this, so storage stays small. */
export const MAX_ENTRIES = 200;

export function arriveAt(
  stack: SessionStack,
  key: string,
): { stack: SessionStack; arrival: Arrival } {
  const existing = stack.keys.indexOf(key);

  if (existing !== -1) {
    const arrival: Arrival = existing === stack.index ? 'same' : 'moved';
    return { stack: { keys: stack.keys, index: existing }, arrival };
  }

  // New entry: keep everything up to the current one, drop what was forward of it.
  const keys = [...stack.keys.slice(0, stack.index + 1), key];
  const overflow = Math.max(0, keys.length - MAX_ENTRIES);
  return {
    stack: { keys: keys.slice(overflow), index: keys.length - 1 - overflow },
    arrival: 'new',
  };
}

export function canGoBack(stack: SessionStack): boolean {
  return stack.index > 0;
}

export function canGoForward(stack: SessionStack): boolean {
  return stack.index >= 0 && stack.index < stack.keys.length - 1;
}

/** Accepts only a well-formed stack (e.g. when reading it back from storage). */
export function parseSessionStack(value: unknown): SessionStack {
  if (typeof value !== 'object' || value === null) return EMPTY_STACK;
  const { keys, index } = value as Partial<SessionStack>;
  if (!Array.isArray(keys) || !keys.every((k) => typeof k === 'string')) return EMPTY_STACK;
  if (typeof index !== 'number' || !Number.isInteger(index)) return EMPTY_STACK;
  if (index < -1 || index >= keys.length) return EMPTY_STACK;
  return { keys, index };
}
