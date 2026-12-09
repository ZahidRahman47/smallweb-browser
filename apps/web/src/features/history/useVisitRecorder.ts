'use client';

import type { Transition, Visit } from '@smallweb/shared';
import { useEffect, useRef, useState } from 'react';
import type { PageState } from '@/features/browser/page-state';
import type { Entry } from '@/features/navigation/useNavigation';
import { recordVisit } from '@/lib/api/visits';

interface VisitRecorderInput {
  personId: string | null;
  entry: Entry | null;
  /** Changes on every arrival at an entry, reloads included. */
  arrivalId: number;
  transition: Transition;
  page: PageState;
  /** Called once the server has saved the visit. */
  onRecorded: (visit: Visit, personId: string) => void;
}

/**
 * Records one visit per arrival (FR-6), once the page has settled: shown, or
 * Nowhere. Errors are not visits; the person never saw the page.
 *
 * Returns, for the page on screen: whether the person had been to this
 * address before (null while not known), and whether saving the visit failed.
 */
export function useVisitRecorder({
  personId,
  entry,
  arrivalId,
  transition,
  page,
  onRecorded,
}: VisitRecorderInput): { visitedBefore: boolean | null; notSaved: boolean } {
  const arrival = entry ? `${entry.key}:${arrivalId}` : null;
  /** The arrival last recorded, so Strict Mode and re-renders never record twice. */
  const recordedRef = useRef<string | null>(null);
  const [answer, setAnswer] = useState<
    { arrival: string; visitedBefore: boolean } | { arrival: string; failed: true } | null
  >(null);

  const settled = page.status === 'shown' || page.status === 'nowhere';
  const revisionId = page.status === 'shown' ? page.site.revisionId : undefined;
  const address = settled ? page.address : null;

  const onRecordedRef = useRef(onRecorded);
  useEffect(() => {
    onRecordedRef.current = onRecorded;
  }, [onRecorded]);

  useEffect(() => {
    if (arrival === null || address === null || recordedRef.current === arrival) return;
    // Nobody is browsing yet: the arrival passes unrecorded, even if someone is picked later.
    recordedRef.current = arrival;
    if (personId === null) return;

    // Not cancelled on cleanup: the visit happened, whatever the person does next.
    recordVisit({ personId, address, revisionId, transition })
      .then(({ visit, visitedBefore }) => {
        setAnswer({ arrival, visitedBefore });
        onRecordedRef.current(visit, personId);
      })
      .catch(() => {
        // A lost visit never gets in the way of reading the page; it is only noted beside it.
        setAnswer({ arrival, failed: true });
      });
  }, [arrival, address, revisionId, personId, transition]);

  if (!answer || answer.arrival !== arrival) return { visitedBefore: null, notSaved: false };
  if ('failed' in answer) return { visitedBefore: null, notSaved: true };
  return { visitedBefore: answer.visitedBefore, notSaved: false };
}
