import type { Transition } from '@smallweb/shared';
import type { Arrival } from './session-stack';

/** The ways a new navigation can be started from inside the browser. */
export type NavigationIntent = Extract<Transition, 'typed' | 'link' | 'history' | 'search'>;

/**
 * How a person got to the entry they are now on, as recorded in a visit.
 *
 * - a new entry: whatever started it (typed, link, history, search), or
 *   `typed` when nothing in the app did, e.g. a URL pasted into the real
 *   address bar;
 * - an entry moved to: back or forward, from our buttons or the browser's;
 * - the same entry again: a reload.
 */
export function visitTransition(
  arrival: Arrival,
  intent: NavigationIntent | undefined,
): Transition {
  switch (arrival) {
    case 'new':
      return intent ?? 'typed';
    case 'moved':
      return 'back_forward';
    case 'same':
      return 'reload';
  }
}
