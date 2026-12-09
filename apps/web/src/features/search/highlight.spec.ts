import { splitHighlights } from './highlight';

const show = (snippet: string, ranges: Array<[number, number]>) =>
  splitHighlights(snippet, ranges)
    .map((s) => (s.marked ? `[${s.text}]` : s.text))
    .join('');

describe('splitHighlights', () => {
  it('returns the snippet unmarked when there are no ranges', () => {
    expect(splitHighlights('Fog rolls in.', [])).toEqual([
      { text: 'Fog rolls in.', marked: false },
    ]);
  });

  it('marks each range', () => {
    expect(
      show('Fog rolls in. The fog horn.', [
        [0, 3],
        [18, 21],
      ]),
    ).toBe('[Fog] rolls in. The [fog] horn.');
  });

  it('marks a range at the very end', () => {
    expect(show('Sea fog', [[4, 7]])).toBe('Sea [fog]');
  });

  it('sorts unordered ranges', () => {
    expect(
      show('ab cd ef', [
        [6, 8],
        [0, 2],
      ]),
    ).toBe('[ab] cd [ef]');
  });

  it('merges overlapping ranges', () => {
    expect(
      show('lighthouse', [
        [0, 5],
        [3, 10],
      ]),
    ).toBe('[light][house]');
  });

  it('ignores empty, reversed, fractional and out-of-bounds ranges', () => {
    expect(
      show('fog', [
        [2, 2],
        [3, 1],
        [0.5, 2],
        [-5, 1],
        [2, 99],
      ]),
    ).toBe('[f]o[g]');
  });

  it('handles an empty snippet', () => {
    expect(splitHighlights('', [[0, 3]])).toEqual([]);
  });
});
