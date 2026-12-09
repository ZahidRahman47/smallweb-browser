/** Characters of page text shown under each result, before ellipses. */
export const SNIPPET_LENGTH = 180;
/** How much text to keep before the first match, so it reads in context. */
const CONTEXT_BEFORE = 60;

const WORD_CHAR = '[\\p{L}\\p{N}]';
/** Endings cut off a query word, so the rest matches any form ("ferries" → "ferr" → ferry). */
const ENDINGS = ['ies', 'ing', 'ed', 's'];

export interface Snippet {
  snippet: string;
  highlights: Array<[number, number]>;
}

/**
 * The words of a query worth looking for in the text: lower-cased, without
 * punctuation, quotes or excluded (`-word`) terms, each cut back to a rough
 * stem so "lighthouses" still finds "lighthouse".
 */
export function queryStems(query: string): string[] {
  const stems = query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => !word.startsWith('-'))
    .flatMap((word) => word.split(/[^\p{L}\p{N}]+/u))
    .filter((word) => word.length >= 2)
    .map(stem);
  // Longest first, so the pattern prefers the most specific word.
  return [...new Set(stems)].sort((a, b) => b.length - a.length);
}

function stem(word: string): string {
  for (const ending of ENDINGS) {
    if (word.endsWith(ending) && word.length - ending.length >= 3) {
      return word.slice(0, -ending.length);
    }
  }
  return word;
}

/** Matches whole words that start with one of the stems. */
function wordPattern(stems: string[]): RegExp {
  // Stems hold only letters and digits, so they are safe inside a pattern.
  return new RegExp(`(?<!${WORD_CHAR})(?:${stems.join('|')})${WORD_CHAR}*`, 'giu');
}

/**
 * A short excerpt of `text` around the first word of the query, with the
 * ranges of every matching word in it. MongoDB decides what matches and in
 * which order; this only decides what to show (the title may have been the
 * match, in which case the excerpt is simply the start of the page).
 */
export function makeSnippet(text: string, query: string): Snippet {
  const clean = text.replace(/\s+/g, ' ').trim();
  const stems = queryStems(query);
  const first = stems.length > 0 ? wordPattern(stems).exec(clean) : null;

  let start = first ? Math.max(0, first.index - CONTEXT_BEFORE) : 0;
  // Begin on a whole word, unless that would skip past the match.
  if (start > 0) {
    const space = clean.indexOf(' ', start);
    if (space !== -1 && first && space < first.index) start = space + 1;
  }

  let end = Math.min(clean.length, start + SNIPPET_LENGTH);
  if (end < clean.length) {
    const space = clean.lastIndexOf(' ', end);
    if (space > start) end = space;
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < clean.length ? '…' : '';
  const body = clean.slice(start, end);

  const highlights: Array<[number, number]> = [];
  if (stems.length > 0) {
    for (const match of body.matchAll(wordPattern(stems))) {
      const from = prefix.length + match.index;
      highlights.push([from, from + match[0].length]);
    }
  }

  return { snippet: prefix + body + suffix, highlights };
}
