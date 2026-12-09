import { sanitizeSiteHtml } from './html-sanitizer.js';

describe('sanitizeSiteHtml', () => {
  describe('keeps what authors may write', () => {
    it.each([
      '<h1>Tides</h1><p>The <em>sea</em> comes <strong>in</strong>.</p>',
      '<ul><li>one</li><li>two</li></ul>',
      '<table><tr><th scope="col">Hour</th></tr><tr><td>6am</td></tr></table>',
      '<p class="lead" style="color:teal">Coloured</p>',
      '<style>p { color: teal; }</style><p>Styled</p>',
      '<a href="harbour.zz">the harbour</a>',
      '<a href="zz://harbour.zz">the harbour</a>',
      '<a href="https://nowhere.example">outside</a>',
      '<details open><summary>More</summary><p>Hidden</p></details>',
    ])('%s', (html) => {
      expect(sanitizeSiteHtml(html)).toBe(html);
    });
  });

  describe('removes anything that could escape the page', () => {
    it.each([
      ['script tags and their code', '<p>Hi</p><script>alert(1)</script>', '<p>Hi</p>'],
      ['event handlers', '<p onclick="alert(1)">Hi</p>', '<p>Hi</p>'],
      ['javascript: links', '<a href="javascript:alert(1)">x</a>', '<a>x</a>'],
      ['obfuscated javascript: links', '<a href=" JaVaScRiPt:alert(1)">x</a>', '<a>x</a>'],
      ['data: links', '<a href="data:text/html,<script>alert(1)</script>">x</a>', '<a>x</a>'],
      ['protocol-relative links', '<a href="//evil.example">x</a>', '<a>x</a>'],
      ['link targets', '<a href="a.zz" target="_top">x</a>', '<a href="a.zz">x</a>'],
      ['iframes', '<iframe src="https://evil.example"></iframe><p>ok</p>', '<p>ok</p>'],
      ['forms', '<form action="https://evil.example"><p>Name</p></form>', '<p>Name</p>'],
      ['images', '<img src="https://evil.example/track.gif"><p>ok</p>', '<p>ok</p>'],
      [
        'meta refresh',
        '<meta http-equiv="refresh" content="0;url=https://evil.example"><p>ok</p>',
        '<p>ok</p>',
      ],
      ['base tags', '<base href="https://evil.example/"><p>ok</p>', '<p>ok</p>'],
      [
        'external stylesheets',
        '<link rel="stylesheet" href="https://evil.example/x.css"><p>ok</p>',
        '<p>ok</p>',
      ],
      ['svg with script', '<svg><script>alert(1)</script></svg><p>ok</p>', '<p>ok</p>'],
      ['objects and embeds', '<object data="x"></object><embed src="x"><p>ok</p>', '<p>ok</p>'],
      [
        'the document title',
        '<html><head><title>T</title></head><body><p>ok</p></body></html>',
        '<p>ok</p>',
      ],
    ])('%s', (_name, input, expected) => {
      expect(sanitizeSiteHtml(input)).toBe(expected);
    });
  });
});
