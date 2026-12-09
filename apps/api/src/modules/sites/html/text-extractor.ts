import { createRequire } from 'node:module';
import type * as Htmlparser2 from 'htmlparser2';

// sanitize-html (CommonJS) loads htmlparser2 with require(). We load it the same way so the
// parser only ever enters through one path: Jest's ESM support rejects a module graph that
// both imports and requires the same ES module ("require(esm) cycle").
const require = createRequire(import.meta.url);
const { Parser } = require('htmlparser2') as typeof Htmlparser2;

/** Elements whose content is never readable text. */
const SKIPPED = new Set(['style', 'script', 'head', 'title', 'template', 'noscript']);

/** Elements that end a block of text, so words on either side don't run together. */
const BLOCK = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'br',
  'dd',
  'details',
  'div',
  'dl',
  'dt',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'summary',
  'table',
  'td',
  'th',
  'tr',
  'ul',
]);

/**
 * The words a reader sees on the page, as one line of plain text: entities
 * decoded, styles dropped, whitespace collapsed. Used for full-text search and
 * result snippets (D-8); computed once on publish, never per query.
 */
export function extractText(html: string): string {
  const parts: string[] = [];
  let skipDepth = 0;

  const parser = new Parser(
    {
      onopentag(name) {
        if (SKIPPED.has(name)) skipDepth++;
        else if (BLOCK.has(name)) parts.push(' ');
      },
      ontext(text) {
        if (skipDepth === 0) parts.push(text);
      },
      onclosetag(name) {
        if (SKIPPED.has(name)) skipDepth = Math.max(0, skipDepth - 1);
        else if (BLOCK.has(name)) parts.push(' ');
      },
    },
    { decodeEntities: true },
  );

  parser.write(html);
  parser.end();

  return parts.join('').replace(/\s+/g, ' ').trim();
}
