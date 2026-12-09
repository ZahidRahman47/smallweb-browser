'use client';

import type { Person } from '@smallweb/shared';
import styles from './PersonPicker.module.css';

interface PersonPickerProps {
  people: Person[];
  person: Person | null;
  /** Set when the list of people could not be loaded. */
  error: string | null;
  onChoose: (id: string) => void;
  onRetry: () => void;
}

/** "Who's browsing?" Picking a name decides whose history visits go to. */
export function PersonPicker({ people, person, error, onChoose, onRetry }: PersonPickerProps) {
  if (error) {
    return (
      <span className={styles.picker} role="alert">
        <span className={styles.error} title={error}>
          Couldn’t load people
        </span>
        <button type="button" className={styles.retry} onClick={onRetry}>
          Retry
        </button>
      </span>
    );
  }

  return (
    <label className={styles.picker} data-empty={person ? undefined : true}>
      <span className={styles.label}>Browsing as</span>
      <select
        className={styles.select}
        value={person?.id ?? ''}
        onChange={(event) => onChoose(event.target.value)}
      >
        {!person && (
          <option value="" disabled>
            Choose…
          </option>
        )}
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}
