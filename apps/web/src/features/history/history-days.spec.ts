import { describe, expect, it } from '@jest/globals';
import type { Visit } from '@smallweb/shared';
import { groupByDay } from './history-days';

// Dates are built in local time, so the test holds in any time zone.
const now = new Date(2026, 11, 9, 15, 0);

function visit(id: string, at: Date): Visit {
  return { id, address: `${id}.zz`, found: true, transition: 'typed', at: at.toISOString() };
}

describe('groupByDay', () => {
  it('returns no days for no visits', () => {
    expect(groupByDay([], now)).toEqual([]);
  });

  it('labels today and yesterday, then full dates', () => {
    const days = groupByDay(
      [
        visit('a', new Date(2026, 11, 9, 14, 0)),
        visit('b', new Date(2026, 11, 9, 8, 30)),
        visit('c', new Date(2026, 11, 8, 23, 59)),
        visit('d', new Date(2026, 11, 1, 9, 0)),
      ],
      now,
    );

    // The exact punctuation of a full date depends on the runtime's ICU data.
    expect(days.map((d) => d.label)).toEqual([
      'Today',
      'Yesterday',
      expect.stringMatching(/^Tuesday,? 1 December 2026$/),
    ]);
    expect(days.map((d) => d.visits.map((v) => v.id))).toEqual([['a', 'b'], ['c'], ['d']]);
  });

  it('keeps the order it was given', () => {
    const days = groupByDay(
      [visit('x', new Date(2026, 11, 9, 9, 0)), visit('y', new Date(2026, 11, 9, 10, 0))],
      now,
    );
    expect(days.map((d) => d.visits.map((v) => v.id))).toEqual([['x', 'y']]);
  });

  it('knows yesterday across a month boundary', () => {
    const firstOfMonth = new Date(2026, 11, 1, 12, 0);
    const days = groupByDay([visit('z', new Date(2026, 10, 30, 22, 0))], firstOfMonth);
    expect(days.map((d) => d.label)).toEqual(['Yesterday']);
  });
});
