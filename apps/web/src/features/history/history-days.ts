import type { Visit } from '@smallweb/shared';

export interface HistoryDay {
  /** e.g. "Today", "Yesterday", "Tuesday 1 December 2026". */
  label: string;
  visits: Visit[];
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(date: Date, now: Date): string {
  if (dayKey(date) === dayKey(now)) return 'Today';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dayKey(date) === dayKey(yesterday)) return 'Yesterday';
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Splits visits (newest first) into days in the reader's own time zone,
 * keeping their order. Consecutive visits on the same day share a heading.
 */
export function groupByDay(visits: Visit[], now: Date = new Date()): HistoryDay[] {
  const days: HistoryDay[] = [];
  let lastKey: string | null = null;
  let sameDay: Visit[] = [];
  for (const visit of visits) {
    const at = new Date(visit.at);
    const key = dayKey(at);
    if (key !== lastKey) {
      sameDay = [];
      days.push({ label: dayLabel(at, now), visits: sameDay });
      lastKey = key;
    }
    sameDay.push(visit);
  }
  return days;
}

/** The time of a visit, e.g. "14:05". */
export function visitTime(at: string): string {
  return new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
