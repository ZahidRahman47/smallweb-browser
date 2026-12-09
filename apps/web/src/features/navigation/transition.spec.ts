import { visitTransition } from './transition';

describe('visitTransition', () => {
  it.each([
    ['typed', 'typed'],
    ['link', 'link'],
    ['history', 'history'],
    ['search', 'search'],
  ] as const)('a new entry started by %s is recorded as %s', (intent, expected) => {
    expect(visitTransition('new', intent)).toBe(expected);
  });

  it('a new entry nothing in the app started (a pasted URL) counts as typed', () => {
    expect(visitTransition('new', undefined)).toBe('typed');
  });

  it('moving to an existing entry is back/forward, whatever started it', () => {
    expect(visitTransition('moved', 'link')).toBe('back_forward');
  });

  it('arriving at the same entry again is a reload', () => {
    expect(visitTransition('same', 'link')).toBe('reload');
  });
});
