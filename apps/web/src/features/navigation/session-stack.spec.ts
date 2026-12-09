import {
  arriveAt,
  canGoBack,
  canGoForward,
  EMPTY_STACK,
  MAX_ENTRIES,
  parseSessionStack,
  type SessionStack,
} from './session-stack';

/** Arrive at each key in turn, as the URL would change. */
function walk(...keys: string[]): SessionStack {
  return keys.reduce((stack, key) => arriveAt(stack, key).stack, EMPTY_STACK);
}

describe('session stack', () => {
  it('starts empty, with nowhere to go', () => {
    expect(canGoBack(EMPTY_STACK)).toBe(false);
    expect(canGoForward(EMPTY_STACK)).toBe(false);
  });

  it('records new navigations in order', () => {
    const stack = walk('a', 'b', 'c');
    expect(stack).toEqual({ keys: ['a', 'b', 'c'], index: 2 });
    expect(canGoBack(stack)).toBe(true);
    expect(canGoForward(stack)).toBe(false);
  });

  it('moves back and forward without changing the entries', () => {
    const back = arriveAt(walk('a', 'b', 'c'), 'b');
    expect(back).toEqual({ stack: { keys: ['a', 'b', 'c'], index: 1 }, arrival: 'moved' });
    expect(canGoBack(back.stack)).toBe(true);
    expect(canGoForward(back.stack)).toBe(true);

    const forward = arriveAt(back.stack, 'c');
    expect(forward.stack).toEqual({ keys: ['a', 'b', 'c'], index: 2 });
  });

  it('handles a jump of several steps at once', () => {
    expect(arriveAt(walk('a', 'b', 'c', 'd'), 'a').stack.index).toBe(0);
  });

  it('loses the forward entries when navigating somewhere new after going back', () => {
    let stack = walk('a', 'b', 'c', 'd');
    stack = arriveAt(stack, 'b').stack; // back twice
    const result = arriveAt(stack, 'e'); // follow a new link

    expect(result.arrival).toBe('new');
    expect(result.stack).toEqual({ keys: ['a', 'b', 'e'], index: 2 });
    expect(canGoForward(result.stack)).toBe(false);
    // c and d are gone for good: arriving at them later is a new navigation.
    expect(arriveAt(result.stack, 'c').arrival).toBe('new');
  });

  it('treats arriving at the current entry again as a reload', () => {
    expect(arriveAt(walk('a', 'b'), 'b')).toEqual({
      stack: { keys: ['a', 'b'], index: 1 },
      arrival: 'same',
    });
  });

  it('a four-deep trail, back to the start, forward to the end', () => {
    let stack = walk('t1', 't2', 't3', 't4');
    for (const key of ['t3', 't2', 't1']) stack = arriveAt(stack, key).stack;
    expect(canGoBack(stack)).toBe(false);
    for (const key of ['t2', 't3', 't4']) stack = arriveAt(stack, key).stack;
    expect(stack).toEqual({ keys: ['t1', 't2', 't3', 't4'], index: 3 });
    expect(canGoForward(stack)).toBe(false);
  });

  it('keeps at most MAX_ENTRIES, dropping the oldest', () => {
    const keys = Array.from({ length: MAX_ENTRIES + 5 }, (_, i) => `k${i}`);
    const stack = walk(...keys);
    expect(stack.keys).toHaveLength(MAX_ENTRIES);
    expect(stack.keys[0]).toBe('k5');
    expect(stack.index).toBe(MAX_ENTRIES - 1);
  });

  describe('parseSessionStack', () => {
    it('accepts a valid stack', () => {
      expect(parseSessionStack({ keys: ['a', 'b'], index: 1 })).toEqual({
        keys: ['a', 'b'],
        index: 1,
      });
    });

    it.each([
      null,
      'x',
      { keys: 'a', index: 0 },
      { keys: ['a'], index: 1 },
      { keys: [1], index: 0 },
    ])('rejects %j', (value) => {
      expect(parseSessionStack(value)).toEqual(EMPTY_STACK);
    });
  });
});
