'use client';

import type { SiteView } from '@smallweb/shared';
import { useCallback, useState } from 'react';
import { ApiStatus } from '@/components/ApiStatus';
import { HistoryPanel } from '@/features/history/HistoryPanel';
import { useHistory } from '@/features/history/useHistory';
import { useVisitRecorder } from '@/features/history/useVisitRecorder';
import { NavButtons } from '@/features/navigation/NavButtons';
import { useNavigation } from '@/features/navigation/useNavigation';
import { PersonPicker } from '@/features/people/PersonPicker';
import { usePeople } from '@/features/people/usePeople';
import type { PublishFormValues } from '@/features/publish/publish-form';
import { PublishDialog } from '@/features/publish/PublishDialog';
import { SearchBox } from '@/features/search/SearchBox';
import { SearchResults } from '@/features/search/SearchResults';
import { useSearchResults } from '@/features/search/useSearchResults';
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
  const { search, retry: retrySearch } = useSearchResults(entry, restore, reloadCount);
  const { people, person, error: peopleError, choose, retry: retryPeople } = usePeople();
  const history = useHistory(person?.id ?? null);

  const visit = useVisitRecorder({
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

  const runSearch = useCallback((query: string) => navigate({ kind: 'search', query }), [navigate]);

  const openResult = useCallback(
    (address: string) => navigate({ kind: 'site', address }, 'search'),
    [navigate],
  );

  const saveScroll = useCallback(
    (y: number) => {
      if (entry) restore.update(entry.key, { scrollY: y });
    },
    [entry, restore],
  );

  /** The publish dialog, when open: empty for a new site, filled in for a new version. */
  const [publishing, setPublishing] = useState<{
    initial: PublishFormValues;
    editing: boolean;
  } | null>(null);

  const publishNew = useCallback(
    () =>
      setPublishing({
        initial: { address: '', title: '', html: '', authorId: person?.id ?? '' },
        editing: false,
      }),
    [person],
  );

  const publishVersion = useCallback(
    (site: SiteView) =>
      setPublishing({
        initial: {
          address: site.address,
          title: site.title,
          html: site.html,
          authorId: site.author.id,
        },
        editing: true,
      }),
    [],
  );

  // Show what was just published. Going to the page already open reloads it, so it shows the new version.
  const showPublished = useCallback(
    (site: SiteView) => {
      setPublishing(null);
      navigate({ kind: 'site', address: site.address });
    },
    [navigate],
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
        <AddressBar
          current={current}
          loading={page.status === 'loading' || search?.status === 'loading'}
          onGo={go}
          onSearch={runSearch}
        />
        <SearchBox current={search?.query ?? null} onSearch={runSearch} />
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={history.open}
          onClick={history.toggle}
        >
          History
        </button>
        <button type="button" className={styles.toggle} onClick={publishNew}>
          Publish
        </button>
        <PersonPicker
          people={people}
          person={person}
          error={peopleError}
          onChoose={choose}
          onRetry={retryPeople}
        />
        <ApiStatus />
      </header>
      <div className={styles.body}>
        <section className={styles.viewport} aria-label="Page">
          {search ? (
            // Each search entry (and reload) gets its own list, so its scroll is its own.
            <SearchResults
              key={`${entry?.key}:${reloadCount}`}
              search={search}
              initialScrollY={entry ? restore.get(entry.key)?.scrollY : undefined}
              onOpen={openResult}
              onScroll={saveScroll}
              onRetry={retrySearch}
            />
          ) : (
            <PageView
              page={page}
              frameKey={entry ? `${entry.key}:${reloadCount}` : ''}
              initialScrollY={entry ? restore.get(entry.key)?.scrollY : undefined}
              visitedBefore={visit.visitedBefore === true}
              visitNotSaved={visit.notSaved}
              onEdit={publishVersion}
              onGo={go}
              onLink={followLink}
              onScroll={saveScroll}
              onRetry={retry}
            />
          )}
        </section>
        {history.view.status !== 'closed' && (
          <HistoryPanel
            view={history.view}
            person={person}
            people={people}
            onChoose={choose}
            current={current}
            onJump={jump}
            onLoadMore={history.loadMore}
            onRetry={history.retry}
            onClose={history.close}
          />
        )}
      </div>
      {publishing && (
        <PublishDialog
          people={people}
          initial={publishing.initial}
          editing={publishing.editing}
          onClose={() => setPublishing(null)}
          onPublished={showPublished}
        />
      )}
    </main>
  );
}
