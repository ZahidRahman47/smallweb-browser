export interface Segment {
  text: string;
  marked: boolean;
}

/**
 * Splits a snippet into plain and marked pieces, from the API's
 * `[start, end)` ranges. Ranges come from the network, so out-of-bounds,
 * empty, unordered or overlapping ones are tidied rather than trusted.
 */
export function splitHighlights(
  snippet: string,
  ranges: ReadonlyArray<[number, number]>,
): Segment[] {
  const clean = ranges
    .map(([from, to]) => [Math.max(0, from), Math.min(snippet.length, to)] as const)
    .filter(([from, to]) => Number.isInteger(from) && Number.isInteger(to) && from < to)
    .sort((a, b) => a[0] - b[0]);

  const segments: Segment[] = [];
  let at = 0;
  for (const [from, to] of clean) {
    if (to <= at) continue; // inside the previous mark
    const start = Math.max(from, at);
    if (start > at) segments.push({ text: snippet.slice(at, start), marked: false });
    segments.push({ text: snippet.slice(start, to), marked: true });
    at = to;
  }
  if (at < snippet.length) segments.push({ text: snippet.slice(at), marked: false });
  return segments;
}
