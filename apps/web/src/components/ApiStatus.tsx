'use client';

import { useEffect, useState } from 'react';
import { getHealth } from '@/lib/api/health';
import styles from './ApiStatus.module.css';

type Status = 'checking' | 'up' | 'down';

const LABELS: Record<Status, string> = {
  checking: 'Connecting…',
  up: 'Connected',
  down: 'Server unreachable',
};

/** How often the API is checked again while the tab is open. */
const CHECK_EVERY_MS = 10_000;

/**
 * Small indicator showing whether the API (and its database) can be reached.
 * Checked again every few seconds and on returning to the tab, so it notices
 * the server going away, and coming back.
 */
export function ApiStatus() {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    let controller: AbortController | null = null;

    const check = () => {
      if (document.visibilityState === 'hidden') return;
      controller?.abort();
      const current = new AbortController();
      controller = current;
      getHealth(current.signal)
        .then(() => setStatus('up'))
        .catch(() => {
          // Shown, not logged: an unreachable server is a state, not a bug.
          if (!current.signal.aborted) setStatus('down');
        });
    };

    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      controller?.abort();
    };
  }, []);

  return (
    <span className={styles.status} data-status={status} role="status">
      <span className={styles.dot} aria-hidden="true" />
      {LABELS[status]}
    </span>
  );
}
