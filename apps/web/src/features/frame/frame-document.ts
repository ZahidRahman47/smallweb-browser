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
 * clicks into a message to the browser instead of letting the frame navigate.
 */

export interface FrameDocumentOptions {
  /** Origin of the browser app; the bridge only ever posts messages to it. */
  parentOrigin: string;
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
 * or minifier does. `PARENT_ORIGIN` and `SOURCE` are filled in per render.
 */
const BRIDGE_TEMPLATE = `
(function () {
  var PARENT_ORIGIN = __PARENT_ORIGIN__;
  var SOURCE = __SOURCE__;

  function onLinkActivated(event) {
    var target = event.target;
    var link = target instanceof Element ? target.closest('a[href]') : null;
    if (!link) return;

    var href = link.getAttribute('href') || '';
    // Jumps within the page (#section) stay inside the page.
    if (href.charAt(0) === '#') return;

    // Never let the frame navigate itself: ask the browser to do it.
    event.preventDefault();
    window.parent.postMessage({ source: SOURCE, type: 'navigate', href: href }, PARENT_ORIGIN);
  }

  document.addEventListener('click', onLinkActivated, true);
  // Middle-click would try to open a new window; treat it like a normal click.
  document.addEventListener('auxclick', onLinkActivated, true);
})();
`;

export function bridgeScript(parentOrigin: string): string {
  // Function replacers, so `$` in a value is never read as a replacement pattern.
  return BRIDGE_TEMPLATE.replace('__PARENT_ORIGIN__', () => JSON.stringify(parentOrigin)).replace(
    '__SOURCE__',
    () => JSON.stringify(FRAME_MESSAGE_SOURCE),
  );
}

/** Base look for pages that bring no styles of their own; authors' CSS overrides it. */
const BASE_STYLES = `
  :root { color-scheme: light; }
  body { margin: 0; padding: 1.5rem; font: 16px/1.6 system-ui, sans-serif; color: #1b1f24; background: #fff; }
  a { color: #2f6fde; cursor: pointer; }
`;

/** Builds the complete document a page is displayed in. */
export function buildFrameDocument(html: string, options: FrameDocumentOptions): string {
  const { parentOrigin, nonce } = options;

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
    `<script nonce="${nonce}">${bridgeScript(parentOrigin)}</script>`,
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
