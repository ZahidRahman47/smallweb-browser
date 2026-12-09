import { FRAME_MESSAGE_SOURCE } from './frame-messages';

/**
 * CONTAINMENT, LAYER 2 of 2: how a page is shown (NFR-1, D-7).
 *
 * The page's HTML (already sanitised by the API, layer 1) is wrapped in a
 * complete document and given to a sandboxed iframe as `srcdoc` (SiteFrame).
 * This document adds a Content-Security-Policy that:
 *
 *   - blocks every network request (default-src 'none'): no images, fonts,
 *     stylesheets, fetches or beacons can leave the page;
 *   - lets CSS work, but only inline (style-src 'unsafe-inline');
 *   - runs only our bridge script, which carries a fresh random nonce; any
 *     script that survived sanitising has no nonce and does not run;
 *   - forbids form submission and <base> (form-action, base-uri).
 *
 * The bridge script is the only code that runs inside the page. It turns link
 * clicks into a message to the browser instead of letting the frame navigate,
 * reports the scroll position, and restores it when the page is returned to.
 */

export interface BridgeOptions {
  /** Origin of the browser app; the bridge only ever posts messages to it. */
  parentOrigin: string;
  /** Where to scroll to on load, to restore a page as it was left (FR-5.1). */
  initialScrollY?: number;
}

export interface FrameDocumentOptions extends BridgeOptions {
  /** Unique per render. */
  nonce: string;
}

export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    'img-src data:',
    `script-src 'nonce-${nonce}'`,
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
}

/**
 * The bridge: the only script that runs inside a page. Written as plain text
 * (not a compiled function) so exactly this code ships, whatever the bundler
 * or minifier does. The __PLACEHOLDERS__ are filled in per render.
 */
const BRIDGE_TEMPLATE = `
(function () {
  var PARENT_ORIGIN = __PARENT_ORIGIN__;
  var SOURCE = __SOURCE__;
  var INITIAL_SCROLL_Y = __INITIAL_SCROLL_Y__;

  function post(message) {
    message.source = SOURCE;
    window.parent.postMessage(message, PARENT_ORIGIN);
  }

  // Restore: this script runs at the end of <body>, so the page is laid out and
  // can be scrolled before its first paint. Again on load, in case it grew.
  if (INITIAL_SCROLL_Y > 0) {
    window.scrollTo(0, INITIAL_SCROLL_Y);
    window.addEventListener('load', function () { window.scrollTo(0, INITIAL_SCROLL_Y); });
  }

  // Report the scroll position, at most every 150 ms.
  var scrollTimer = null;
  window.addEventListener('scroll', function () {
    if (scrollTimer !== null) return;
    scrollTimer = setTimeout(function () {
      scrollTimer = null;
      post({ type: 'scroll', y: Math.round(window.scrollY) });
    }, 150);
  }, { passive: true });

  function onLinkActivated(event) {
    var target = event.target;
    var link = target instanceof Element ? target.closest('a[href]') : null;
    if (!link) return;

    var href = link.getAttribute('href') || '';
    // Jumps within the page (#section) stay inside the page.
    if (href.charAt(0) === '#') return;

    // Never let the frame navigate itself: ask the browser to do it.
    event.preventDefault();
    // Report exactly where the reader was, so coming back lands in the same place.
    post({ type: 'scroll', y: Math.round(window.scrollY) });
    post({ type: 'navigate', href: href });
  }

  document.addEventListener('click', onLinkActivated, true);
  // Middle-click would try to open a new window; treat it like a normal click.
  document.addEventListener('auxclick', onLinkActivated, true);
})();
`;

export function bridgeScript({ parentOrigin, initialScrollY = 0 }: BridgeOptions): string {
  const scrollY = Number.isFinite(initialScrollY) ? Math.max(0, Math.round(initialScrollY)) : 0;
  // Function replacers, so `$` in a value is never read as a replacement pattern.
  return BRIDGE_TEMPLATE.replace('__PARENT_ORIGIN__', () => JSON.stringify(parentOrigin))
    .replace('__SOURCE__', () => JSON.stringify(FRAME_MESSAGE_SOURCE))
    .replace('__INITIAL_SCROLL_Y__', () => String(scrollY));
}

/** Base look for pages that bring no styles of their own; authors' CSS overrides it. */
const BASE_STYLES = `
  :root { color-scheme: light; }
  body { margin: 0; padding: 1.5rem; font: 16px/1.6 system-ui, sans-serif; color: #1b1f24; background: #fff; }
  a { color: #2f6fde; cursor: pointer; }
`;

/** Builds the complete document a page is displayed in. */
export function buildFrameDocument(html: string, options: FrameDocumentOptions): string {
  const { nonce, ...bridge } = options;

  return [
    '<!doctype html>',
    '<html>',
    '<head>',
    '<meta charset="utf-8">',
    // Must come first in <head> so it applies before any page content is parsed.
    `<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(nonce)}">`,
    `<style>${BASE_STYLES}</style>`,
    '</head>',
    '<body>',
    html,
    `<script nonce="${nonce}">${bridgeScript(bridge)}</script>`,
    '</body>',
    '</html>',
  ].join('\n');
}

/** A fresh, unguessable nonce for one render. */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
