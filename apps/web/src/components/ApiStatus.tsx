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

/** Small indicator showing whether the API (and its database) can be reached. */
export function ApiStatus() {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal)
      .then(() => setStatus('up'))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error);
          setStatus('down');
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <span className={styles.status} data-status={status} role="status">
      <span className={styles.dot} aria-hidden="true" />
      {LABELS[status]}
    </span>
  );
}
