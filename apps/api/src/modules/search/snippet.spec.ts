import { makeSnippet, queryStems, SNIPPET_LENGTH } from './snippet.js';

/** The highlighted words, read back out of the snippet. */
function marked({ snippet, highlights }: ReturnType<typeof makeSnippet>): string[] {
  return highlights.map(([from, to]) => snippet.slice(from, to));
}

const longText = (middle: string) =>
  `${'Boats come and go along the quay all morning. '.repeat(6)}${middle} ${'Gulls argue over the nets until dusk. '.repeat(6)}`;

describe('queryStems', () => {
  it('lower-cases, drops punctuation, short words and excluded terms', () => {
    expect(queryStems('Fog, "the LIGHTHOUSE" -radio a')).toEqual(['lighthouse', 'fog', 'the']);
  });

  it('cuts common endings back to a stem', () => {
    expect(queryStems('ferries lighthouses tides walking')).toEqual([
      'lighthouse',
      'ferr',
      'tide',
      'walk',
    ]);
  });

  it('keeps short words whole', () => {
    expect(queryStems('bus gas')).toEqual(['bus', 'gas']);
  });

  it('has nothing to look for in punctuation alone', () => {
    expect(queryStems('?! -')).toEqual([]);
  });
});

describe('makeSnippet', () => {
  it('shows short text whole, with every match marked', () => {
    const result = makeSnippet('Fog rolls in. The fog horn sounds.', 'fog');
    expect(result.snippet).toBe('Fog rolls in. The fog horn sounds.');
    expect(marked(result)).toEqual(['Fog', 'fog']);
  });

  it('centres on the first match in long text, with ellipses on both sides', () => {
    const result = makeSnippet(longText('The lighthouse keeper wrote it down.'), 'lighthouse');
    expect(result.snippet.startsWith('…')).toBe(true);
    expect(result.snippet.endsWith('…')).toBe(true);
    expect(result.snippet).toContain('The lighthouse keeper');
    expect(marked(result)).toEqual(['lighthouse']);
    expect(result.snippet.length).toBeLessThanOrEqual(SNIPPET_LENGTH + 2);
  });

  it('starts and ends on whole words', () => {
    const { snippet } = makeSnippet(longText('The lighthouse keeper wrote it down.'), 'lighthouse');
    const body = snippet.slice(1, -1);
    expect(body).toMatch(/^\S/);
    expect(body).toMatch(/\S$/);
    expect(longText('The lighthouse keeper wrote it down.')).toContain(` ${body} `);
  });

  it('finds other forms of the word', () => {
    const result = makeSnippet('Two lighthouses guard the bay.', 'lighthouse');
    expect(marked(result)).toEqual(['lighthouses']);
  });

  it('only marks whole words, not the middle of other words', () => {
    const result = makeSnippet('Seafog is not fog.', 'fog');
    expect(marked(result)).toEqual(['fog']);
  });

  it('shows the start of the page when only the title matched', () => {
    const result = makeSnippet(longText('Nothing to see.'), 'harbour');
    expect(result.snippet.startsWith('Boats come and go')).toBe(true);
    expect(result.highlights).toEqual([]);
  });

  it('folds whitespace from the extracted page text', () => {
    expect(makeSnippet('  Fog\n\n  rolls\tin  ', 'fog').snippet).toBe('Fog rolls in');
  });

  it('handles empty text', () => {
    expect(makeSnippet('', 'fog')).toEqual({ snippet: '', highlights: [] });
  });
});
