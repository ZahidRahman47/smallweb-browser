'use client';

import { useEffect, useRef, useState } from 'react';
import { buildFrameDocument, createNonce } from './frame-document';
import { parseFrameMessage } from './frame-messages';
import styles from './SiteFrame.module.css';

/**
 * `sandbox` with only `allow-scripts` (needed for the bridge script):
 *
 *   - no `allow-same-origin`: the page gets an opaque origin, so it cannot read
 *     or change this app's DOM, cookies or storage;
 *   - no `allow-top-navigation`: it cannot navigate the browser away;
 *   - no `allow-popups`, `allow-forms`, `allow-modals`: no new windows, no form
 *     submissions, no alert() or print dialogs.
 */
const SANDBOX = 'allow-scripts';

interface SiteFrameProps {
  /** Sanitised HTML of the page (still untrusted). */
  html: string;
  title: string;
  /** Scroll position to restore when the frame first loads. */
  initialScrollY?: number;
  /** Called when the reader activates a link inside the page. */
  onNavigate: (href: string) => void;
  /** Called (throttled) as the reader scrolls the page. */
  onScroll?: (y: number) => void;
}

/**
 * Shows one page, contained (layer 2). See frame-document.ts.
 *
 * The document is built once per mount and never changed afterwards: changing
 * an iframe's `srcdoc` adds an entry to the tab's real history in some
 * browsers, which would break back and forward. A different page (or the same
 * page in a different session entry) gets a new frame instead, via `key`.
 */
export function SiteFrame({ html, title, initialScrollY, onNavigate, onScroll }: SiteFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  const [srcDoc] = useState(() =>
    buildFrameDocument(html, {
      parentOrigin: window.location.origin,
      nonce: createNonce(),
      initialScrollY,
    }),
  );

  // Keep the latest callbacks without re-subscribing on every render.
  const handlers = useRef({ onNavigate, onScroll });
  useEffect(() => {
    handlers.current = { onNavigate, onScroll };
  }, [onNavigate, onScroll]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      // Only messages sent by this frame's own window are considered.
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
      const message = parseFrameMessage(event.data);
      if (message?.type === 'navigate') handlers.current.onNavigate(message.href);
      if (message?.type === 'scroll') handlers.current.onScroll?.(message.y);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <iframe
      ref={frameRef}
      className={styles.frame}
      title={title}
      sandbox={SANDBOX}
      srcDoc={srcDoc}
      referrerPolicy="no-referrer"
    />
  );
}
