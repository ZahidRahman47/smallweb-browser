'use client';

import { useEffect, useMemo, useRef } from 'react';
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
  /** Called when the reader activates a link inside the page. */
  onNavigate: (href: string) => void;
}

/** Shows one page, contained (layer 2). See frame-document.ts. */
export function SiteFrame({ html, title, onNavigate }: SiteFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  const srcDoc = useMemo(
    () => buildFrameDocument(html, { parentOrigin: window.location.origin, nonce: createNonce() }),
    [html],
  );

  // Keep the latest callback without re-subscribing on every render.
  const onNavigateRef = useRef(onNavigate);
  useEffect(() => {
    onNavigateRef.current = onNavigate;
  }, [onNavigate]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      // Only messages sent by this frame's own window are considered.
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
      const message = parseFrameMessage(event.data);
      if (message?.type === 'navigate') onNavigateRef.current(message.href);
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
