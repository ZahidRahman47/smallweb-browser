'use client';

import { useCallback } from 'react';
import { ApiStatus } from '@/components/ApiStatus';
import { NavButtons } from '@/features/navigation/NavButtons';
import { useNavigation } from '@/features/navigation/useNavigation';
import { AddressBar } from './AddressBar';
import styles from './Browser.module.css';
import { linkTarget } from './link-target';
import { PageView } from './PageView';
import { usePageState } from './usePageState';

/** The browser: chrome around the top, the current page below. */
export function Browser() {
  const nav = useNavigation();
  const { entry, restore, reloadCount, navigate } = nav;
  const { page, retry } = usePageState(entry, restore, reloadCount);

  const go = useCallback((address: string) => navigate({ kind: 'site', address }), [navigate]);

  const followLink = useCallback(
    (href: string) => navigate({ kind: 'site', address: linkTarget(href) }),
    [navigate],
  );

  const saveScroll = useCallback(
    (y: number) => {
      if (entry) restore.update(entry.key, { scrollY: y });
    },
    [entry, restore],
  );

  const current = page.status === 'start' ? null : page.address;

  return (
    <main className={styles.browser}>
      <header className={styles.chrome}>
        <span className={styles.brand}>smallweb</span>
        <NavButtons
          canGoBack={nav.canGoBack}
          canGoForward={nav.canGoForward}
          onBack={nav.back}
          onForward={nav.forward}
          onReload={nav.reload}
        />
        <AddressBar current={current} loading={page.status === 'loading'} onGo={go} />
        <ApiStatus />
      </header>
      <section className={styles.viewport} aria-label="Page">
        <PageView
          page={page}
          frameKey={entry ? `${entry.key}:${reloadCount}` : ''}
          initialScrollY={entry ? restore.get(entry.key)?.scrollY : undefined}
          onGo={go}
          onLink={followLink}
          onScroll={saveScroll}
          onRetry={retry}
        />
      </section>
    </main>
  );
}
