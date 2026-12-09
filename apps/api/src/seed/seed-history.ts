import type { Transition } from '@smallweb/shared';
import type { SeedTrail } from './seed.data.js';

export interface PlannedVisit {
  /** Stable identity of this visit, so re-seeding never duplicates it. */
  seedKey: string;
  person: string;
  address: string;
  transition: Transition;
  at: Date;
}

/** Turns trails into timestamped visits. Pure and deterministic. */
export function planVisits(trails: SeedTrail[], start: Date): PlannedVisit[] {
  const visits: PlannedVisit[] = [];

  trails.forEach((trail, trailIndex) => {
    let at = start.getTime() + trail.startMinute * 60_000;
    trail.steps.forEach(([address, transition, dwell = 0], stepIndex) => {
      visits.push({
        seedKey: `seed:${trail.person}:${trailIndex}:${stepIndex}`,
        person: trail.person,
        address,
        transition,
        at: new Date(at),
      });
      at += dwell * 1000;
    });
  });

  return visits.sort((a, b) => a.at.getTime() - b.at.getTime());
}
