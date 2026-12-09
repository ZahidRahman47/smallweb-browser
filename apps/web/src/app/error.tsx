'use client';

import styles from './error.module.css';

/**
 * Last line of defence: if rendering the browser throws something nobody
 * expected, show this instead of a blank screen. Expected failures (server
 * down, Nowhere, a bad search) never get here; each is shown where it happens.
 */
export default function BrowserError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className={styles.page}>
      <div className={styles.card} role="alert">
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.text}>The browser hit an unexpected problem. Your history is safe.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={reset}>
            Try again
          </button>
          <button
            type="button"
            className={styles.button}
            onClick={() => window.location.assign('/')}
          >
            Start over
          </button>
        </div>
      </div>
    </main>
  );
}
