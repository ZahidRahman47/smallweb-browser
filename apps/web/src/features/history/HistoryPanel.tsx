'use client';

import type { Person } from '@smallweb/shared';
import { groupByDay, visitTime } from './history-days';
import styles from './HistoryPanel.module.css';
import type { HistoryView } from './useHistory';

interface HistoryPanelProps {
  view: Exclude<HistoryView, { status: 'closed' }>;
  person: Person | null;
  /** Everyone who can browse, offered when nobody is chosen yet. */
  people: Person[];
  onChoose: (personId: string) => void;
  /** The address now open, marked in the list. */
  current: string | null;
  onJump: (address: string) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onClose: () => void;
}

/** A person's history: scrollable, newest first, and every entry a link back (FR-6). */
export function HistoryPanel({
  view,
  person,
  people,
  onChoose,
  current,
  onJump,
  onLoadMore,
  onRetry,
  onClose,
}: HistoryPanelProps) {
  return (
    <aside className={styles.panel} aria-label="History">
      <header className={styles.header}>
        <h2 className={styles.title}>{person ? `${person.name}'s history` : 'History'}</h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close history">
          ×
        </button>
      </header>
      <div className={styles.body}>
        <Body
          view={view}
          person={person}
          people={people}
          onChoose={onChoose}
          current={current}
          onJump={onJump}
          onLoadMore={onLoadMore}
          onRetry={onRetry}
        />
      </div>
    </aside>
  );
}

function Body({
  view,
  person,
  people,
  onChoose,
  current,
  onJump,
  onLoadMore,
  onRetry,
}: Omit<HistoryPanelProps, 'onClose'>) {
  switch (view.status) {
    case 'no-person':
      return (
        <div className={styles.note}>
          <p>History belongs to a person. Who is browsing?</p>
          <ul className={styles.people}>
            {people.map((p) => (
              <li key={p.id}>
                <button type="button" className={styles.person} onClick={() => onChoose(p.id)}>
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      );

    case 'loading':
      return <p className={styles.note}>Loading…</p>;

    case 'error':
      return (
        <div className={styles.note}>
          <p>History could not be loaded: {view.message}</p>
          <button type="button" className={styles.button} onClick={onRetry}>
            Try again
          </button>
        </div>
      );

    case 'loaded':
      if (view.items.length === 0) {
        return (
          <p className={styles.note}>
            Nothing here yet. Pages {person?.name ?? 'you'} visits will show up here.
          </p>
        );
      }
      return (
        <>
          {groupByDay(view.items).map((day) => (
            <section key={day.label} className={styles.day}>
              <h3 className={styles.dayLabel}>{day.label}</h3>
              <ol className={styles.list}>
                {day.visits.map((visit) => (
                  <li key={visit.id}>
                    <button
                      type="button"
                      className={styles.item}
                      data-current={visit.address === current ? true : undefined}
                      data-nowhere={visit.found ? undefined : true}
                      onClick={() => onJump(visit.address)}
                    >
                      <span className={styles.itemTitle}>
                        {visit.found ? (visit.title ?? visit.address) : 'Nowhere'}
                      </span>
                      <span className={styles.itemAddress}>{visit.address}</span>
                      <time className={styles.itemTime} dateTime={visit.at}>
                        {visitTime(visit.at)}
                      </time>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {view.moreError && <p className={styles.note}>Could not load more: {view.moreError}</p>}
          {view.hasMore && (
            <button
              type="button"
              className={styles.button}
              onClick={onLoadMore}
              disabled={view.loadingMore}
            >
              {view.loadingMore ? 'Loading…' : 'Load older visits'}
            </button>
          )}
        </>
      );
  }
}
