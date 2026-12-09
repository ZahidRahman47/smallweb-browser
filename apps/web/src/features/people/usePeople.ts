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
  /** Why the list could not be loaded; null when it loaded (or is loading). */
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPeople(controller.signal)
      .then((list) => {
        setPeople(list);
        setError(null);
        const stored = readStoredId();
        // A stored id for someone who no longer exists is ignored.
        setPersonId(list.some((p) => p.id === stored) ? stored : null);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : 'Could not load people.');
      });
    return () => controller.abort();
  }, [attempt]);

  const choose = useCallback((id: string) => {
    setPersonId(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Not remembered across reloads, but still used for this session.
    }
  }, []);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  return {
    people,
    person: people.find((p) => p.id === personId) ?? null,
    error,
    choose,
    retry,
  };
}
