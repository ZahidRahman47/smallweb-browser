'use client';

import { describeAddressError, parseAddress } from '@smallweb/shared';
import { type FormEvent, type KeyboardEvent, useEffect, useId, useState } from 'react';
import styles from './AddressBar.module.css';

interface AddressBarProps {
  /** Address of the page being shown; null on the start page. */
  current: string | null;
  loading: boolean;
  onGo: (address: string) => void;
  /** Offered when the input is not an address: search for it instead. */
  onSearch?: (query: string) => void;
}

/**
 * Type an address, press Enter, go there (FR-1). The bar always shows the
 * current page's address, except while the reader is typing a new one.
 */
export function AddressBar({ current, loading, onGo, onSearch }: AddressBarProps) {
  const [draft, setDraft] = useState(current ?? '');
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  // Whenever the page changes (typed, link, back, forward…), show its address.
  useEffect(() => {
    setDraft(current ?? '');
    setError(null);
  }, [current]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseAddress(draft);
    if (!result.ok) {
      // Invalid input goes nowhere and is not recorded (FR-1.4).
      setError(describeAddressError(result.error));
      return;
    }
    setError(null);
    setDraft(result.address);
    (event.currentTarget.elements.namedItem('address') as HTMLInputElement | null)?.blur();
    onGo(result.address);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setDraft(current ?? '');
      setError(null);
      event.currentTarget.select();
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} role="search" aria-label="Address">
      <div className={styles.field} data-loading={loading || undefined}>
        <input
          name="address"
          className={styles.input}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={onKeyDown}
          placeholder="Type an address, like harbour.zz"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="Address"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <button type="submit" className={styles.go}>
          Go
        </button>
      </div>
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
          {onSearch && draft.trim() && (
            <>
              {' '}
              <button
                type="button"
                className={styles.searchInstead}
                onClick={() => {
                  const query = draft.trim();
                  setDraft(current ?? '');
                  setError(null);
                  onSearch(query);
                }}
              >
                Search for “{draft.trim()}” instead
              </button>
            </>
          )}
        </p>
      )}
    </form>
  );
}
