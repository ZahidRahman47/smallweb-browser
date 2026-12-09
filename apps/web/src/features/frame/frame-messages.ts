/**
 * Messages a displayed page may send to the browser, and the check every
 * incoming message must pass before it is used (NFR-1.4).
 *
 * The page runs in an opaque origin, so we cannot tell it apart by origin.
 * Instead the receiver checks that the message came from *our* iframe's window
 * (see SiteFrame) and that it matches this exact shape. Anything else is dropped.
 */

/** Tag on every message, so unrelated postMessage traffic is ignored. */
export const FRAME_MESSAGE_SOURCE = 'smallweb-frame';

/** Longest href accepted from a page. */
export const MAX_HREF_LENGTH = 2048;

/** Largest scroll position accepted from a page. */
export const MAX_SCROLL_Y = 10_000_000;

export type FrameMessage = { type: 'navigate'; href: string } | { type: 'scroll'; y: number };

export function parseFrameMessage(data: unknown): FrameMessage | null {
  if (typeof data !== 'object' || data === null) return null;
  const message = data as Record<string, unknown>;

  if (message.source !== FRAME_MESSAGE_SOURCE) return null;

  if (
    message.type === 'navigate' &&
    typeof message.href === 'string' &&
    message.href.length > 0 &&
    message.href.length <= MAX_HREF_LENGTH
  ) {
    return { type: 'navigate', href: message.href };
  }

  if (
    message.type === 'scroll' &&
    typeof message.y === 'number' &&
    Number.isFinite(message.y) &&
    message.y >= 0 &&
    message.y <= MAX_SCROLL_Y
  ) {
    return { type: 'scroll', y: Math.round(message.y) };
  }

  return null;
}
