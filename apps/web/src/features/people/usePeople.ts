'use client';

import type { Person } from '@smallweb/shared';
import { useCallback, useEffect, useState } from 'react';
import { getPeople } from '@/lib/api/people';

const STORAGE_KEY = 'smallweb:person';

function readStoredId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Everyone who can browse, and who is browsing now (FR-9). The choice is kept
 * in localStorage, so it survives reloads and new tabs.
 */
export function usePeople() {
  const [people, setPeople] = useState<Person[]>([]);
  const [personId, setPersonId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getPeople(controller.signal)
      .then((list) => {
        setPeople(list);
        const stored = readStoredId();
        // A stored id for someone who no longer exists is ignored.
        setPersonId(list.some((p) => p.id === stored) ? stored : null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error);
      });
    return () => controller.abort();
  }, []);

  const choose = useCallback((id: string) => {
    setPersonId(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Not remembered across reloads, but still used for this session.
    }
  }, []);

  return { people, person: people.find((p) => p.id === personId) ?? null, choose };
}
