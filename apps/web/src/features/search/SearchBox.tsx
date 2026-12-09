'use client';

import { MAX_SEARCH_QUERY_LENGTH } from '@smallweb/shared';
import { type FormEvent, useEffect, useState } from 'react';
import styles from './SearchBox.module.css';

interface SearchBoxProps {
  /** The query of the results being shown; null elsewhere. */
  current: string | null;
  onSearch: (query: string) => void;
}

/** Search every site's text (FR-7.1). Kept apart from the address bar, which only takes addresses. */
export function SearchBox({ current, onSearch }: SearchBoxProps) {
  const [draft, setDraft] = useState(current ?? '');

  // Show the query of the results on screen, and clear it when leaving them.
  useEffect(() => {
    setDraft(current ?? '');
  }, [current]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = draft.trim();
    if (!query) return;
    (event.currentTarget.elements.namedItem('q') as HTMLInputElement | null)?.blur();
    onSearch(query);
  }

  return (
    <form className={styles.form} onSubmit={submit} role="search" aria-label="Search sites">
      <input
        name="q"
        type="search"
        className={styles.input}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Search the small web"
        maxLength={MAX_SEARCH_QUERY_LENGTH}
        autoComplete="off"
        aria-label="Search sites"
      />
    </form>
  );
}
