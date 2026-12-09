'use client';

import { useCallback } from 'react';
import { ApiStatus } from '@/components/ApiStatus';
import { AddressBar } from './AddressBar';
import styles from './Browser.module.css';
import { linkTarget } from './link-target';
import { PageView } from './PageView';
import { useBrowserLocation } from './useBrowserLocation';
import { usePageState } from './usePageState';

/** The browser: chrome around the top, the current page below. */
export function Browser() {
  const { location, navigate } = useBrowserLocation();
  const { page, retry } = usePageState(location);

  const go = useCallback((address: string) => navigate({ kind: 'site', address }), [navigate]);

  const followLink = useCallback(
    (href: string) => navigate({ kind: 'site', address: linkTarget(href) }),
    [navigate],
  );

  const current = page.status === 'start' ? null : page.address;

  return (
    <main className={styles.browser}>
      <header className={styles.chrome}>
        <span className={styles.brand}>smallweb</span>
        <AddressBar current={current} loading={page.status === 'loading'} onGo={go} />
        <ApiStatus />
      </header>
      <section className={styles.viewport} aria-label="Page">
        <PageView page={page} onGo={go} onLink={followLink} onRetry={retry} />
      </section>
    </main>
  );
}
