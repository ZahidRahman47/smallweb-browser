'use client';

import { useCallback } from 'react';
import { ApiStatus } from '@/components/ApiStatus';
import { HistoryPanel } from '@/features/history/HistoryPanel';
import { useHistory } from '@/features/history/useHistory';
import { useVisitRecorder } from '@/features/history/useVisitRecorder';
import { NavButtons } from '@/features/navigation/NavButtons';
import { useNavigation } from '@/features/navigation/useNavigation';
import { PersonPicker } from '@/features/people/PersonPicker';
import { usePeople } from '@/features/people/usePeople';
import { AddressBar } from './AddressBar';
import styles from './Browser.module.css';
import { linkTarget } from './link-target';
import { PageView } from './PageView';
import { usePageState } from './usePageState';

/** The browser: chrome around the top, the current page below, history beside it. */
export function Browser() {
  const nav = useNavigation();
  const { entry, restore, reloadCount, navigate } = nav;
  const { page, retry } = usePageState(entry, restore, reloadCount);
  const { people, person, choose } = usePeople();
  const history = useHistory(person?.id ?? null);

  const visitedBefore = useVisitRecorder({
    personId: person?.id ?? null,
    entry,
    arrivalId: nav.arrivalId,
    transition: nav.transition,
    page,
    onRecorded: history.prepend,
  });

  const go = useCallback((address: string) => navigate({ kind: 'site', address }), [navigate]);

  const followLink = useCallback(
    (href: string) => navigate({ kind: 'site', address: linkTarget(href) }, 'link'),
    [navigate],
  );

  const jump = useCallback(
    (address: string) => navigate({ kind: 'site', address }, 'history'),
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
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={history.open}
          onClick={history.toggle}
        >
          History
        </button>
        <PersonPicker people={people} person={person} onChoose={choose} />
        <ApiStatus />
      </header>
      <div className={styles.body}>
        <section className={styles.viewport} aria-label="Page">
          <PageView
            page={page}
            frameKey={entry ? `${entry.key}:${reloadCount}` : ''}
            initialScrollY={entry ? restore.get(entry.key)?.scrollY : undefined}
            visitedBefore={visitedBefore === true}
            onGo={go}
            onLink={followLink}
            onScroll={saveScroll}
            onRetry={retry}
          />
        </section>
        {history.view.status !== 'closed' && (
          <HistoryPanel
            view={history.view}
            person={person}
            current={current}
            onJump={jump}
            onLoadMore={history.loadMore}
            onRetry={history.retry}
            onClose={history.close}
          />
        )}
      </div>
    </main>
  );
}
