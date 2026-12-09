import sanitizeHtml from 'sanitize-html';

/**
 * CONTAINMENT, LAYER 1 of 2: what may be stored (NFR-1, D-7).
 *
 * Runs on every publish, before anything reaches the database. It is an
 * allow-list: anything not named here is removed. Layer 2 (the sandboxed
 * iframe and its Content-Security-Policy, in the web app) still contains the
 * page even if something slips through here.
 *
 * What authors keep: document structure, text formatting, lists, tables,
 * links to any address, `<style>` blocks and `style` attributes.
 *
 * What authors lose: scripts and event handlers, forms, embeds and frames,
 * images and other external resources, `<meta>` refresh and `<base>`,
 * and any link that is not plain navigation (`javascript:`, `data:`…).
 */
const POLICY: sanitizeHtml.IOptions = {
  allowedTags: [
    // structure
    'article',
    'aside',
    'div',
    'footer',
    'header',
    'main',
    'nav',
    'section',
    'span',
    // text
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'p',
    'br',
    'hr',
    'blockquote',
    'pre',
    'code',
    'kbd',
    'samp',
    'var',
    'em',
    'strong',
    'b',
    'i',
    'u',
    's',
    'small',
    'sub',
    'sup',
    'mark',
    'abbr',
    'cite',
    'q',
    'time',
    'del',
    'ins',
    'figure',
    'figcaption',
    'details',
    'summary',
    // lists
    'ul',
    'ol',
    'li',
    'dl',
    'dt',
    'dd',
    // tables
    'table',
    'caption',
    'colgroup',
    'col',
    'thead',
    'tbody',
    'tfoot',
    'tr',
    'th',
    'td',
    // links and styling
    'a',
    'style',
  ],
  allowedAttributes: {
    '*': ['class', 'id', 'title', 'lang', 'dir', 'style'],
    a: ['href', 'name'],
    ol: ['start', 'reversed', 'type'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan', 'scope'],
    col: ['span'],
    colgroup: ['span'],
    time: ['datetime'],
    details: ['open'],
  },
  // Links may only be plain navigation. Scheme-less hrefs (`tidepool.zz`) are kept;
  // `javascript:`, `data:`, `vbscript:`… are removed.
  allowedSchemes: ['http', 'https', 'zz'],
  allowedSchemesAppliedToAttributes: ['href'],
  allowProtocolRelative: false,
  // Remove these tags together with everything inside them, rather than keeping their text.
  nonTextTags: [
    'script',
    'noscript',
    'template',
    'textarea',
    'option',
    'title',
    'head',
    'iframe',
    'object',
    'embed',
    'svg',
    'math',
  ],
  disallowedTagsMode: 'discard',
  // `<style>` is allowed on purpose. sanitize-html flags it because CSS can load
  // URLs; here the frame's CSP forbids every network request, so it cannot.
  allowVulnerableTags: true,
};

/** Returns the safe subset of the author's HTML. */
export function sanitizeSiteHtml(html: string): string {
  return sanitizeHtml(html, POLICY).trim();
}
