'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { splitHighlights } from './highlight';
import styles from './SearchResults.module.css';
import type { SearchState } from './useSearchResults';

/** Scroll positions are saved at most this often while scrolling. */
const SCROLL_SAVE_MS = 150;

interface SearchResultsProps {
  search: SearchState;
  /** Where the list was scrolled to when this entry was left. */
  initialScrollY?: number;
  onOpen: (address: string) => void;
  onScroll: (y: number) => void;
  onRetry: () => void;
}

/** A results page: one session entry of its own, restored as it was left (FR-5.3). */
export function SearchResults({
  search,
  initialScrollY,
  onOpen,
  onScroll,
  onRetry,
}: SearchResultsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const restoredRef = useRef(false);
  const shown = search.status === 'shown';

  // Put the list back where it was, once, before the first paint that shows it.
  useLayoutEffect(() => {
    if (!shown || restoredRef.current) return;
    restoredRef.current = true;
    if (scrollerRef.current && initialScrollY) scrollerRef.current.scrollTop = initialScrollY;
  }, [shown, initialScrollY]);

  // Save the scroll position while scrolling (throttled), and once more on leaving.
  const onScrollRef = useRef(onScroll);
  useEffect(() => {
    onScrollRef.current = onScroll;
  }, [onScroll]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !shown) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const save = () => {
      timer = null;
      onScrollRef.current(Math.round(scroller.scrollTop));
    };
    const handle = () => {
      timer ??= setTimeout(save, SCROLL_SAVE_MS);
    };
    scroller.addEventListener('scroll', handle, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', handle);
      if (timer !== null) {
        clearTimeout(timer);
        save();
      }
    };
  }, [shown]);

  return (
    <div ref={scrollerRef} className={styles.scroller}>
      <div className={styles.page}>
        <Body search={search} onOpen={onOpen} onRetry={onRetry} />
      </div>
    </div>
  );
}

function Body({
  search,
  onOpen,
  onRetry,
}: Pick<SearchResultsProps, 'search' | 'onOpen' | 'onRetry'>) {
  switch (search.status) {
    case 'loading':
      return <p className={styles.note}>Searching for “{search.query}”…</p>;

    case 'error':
      return (
        <div className={styles.note}>
          <p>The search could not be run: {search.message}</p>
          <button type="button" className={styles.button} onClick={onRetry}>
            Try again
          </button>
        </div>
      );

    case 'shown': {
      const { results } = search.response;
      if (results.length === 0) {
        return (
          <>
            <h1 className={styles.heading}>No pages mention “{search.query}”</h1>
            <p className={styles.note}>Try fewer words, or a different one.</p>
          </>
        );
      }
      return (
        <>
          <h1 className={styles.heading}>
            {results.length === 1 ? '1 page' : `${results.length} pages`} mention “{search.query}”
          </h1>
          <ol className={styles.list}>
            {results.map((result) => (
              <li key={result.address}>
                <button
                  type="button"
                  className={styles.result}
                  onClick={() => onOpen(result.address)}
                >
                  <span className={styles.title}>{result.title}</span>
                  <span className={styles.address}>{result.address}</span>
                  <span className={styles.snippet}>
                    {splitHighlights(result.snippet, result.highlights).map((segment, i) =>
                      segment.marked ? <mark key={i}>{segment.text}</mark> : segment.text,
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </>
      );
    }
  }
}
