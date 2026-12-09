'use client';

import type { Person } from '@smallweb/shared';
import styles from './PersonPicker.module.css';

interface PersonPickerProps {
  people: Person[];
  person: Person | null;
  onChoose: (id: string) => void;
}

/** "Who's browsing?" Picking a name decides whose history visits go to. */
export function PersonPicker({ people, person, onChoose }: PersonPickerProps) {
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
