import { extractText } from './text-extractor.js';

describe('extractText', () => {
  it('keeps the readable words', () => {
    expect(extractText('<h1>Tides</h1><p>The <em>sea</em> comes in.</p>')).toBe(
      'Tides The sea comes in.',
    );
  });

  it('separates blocks so words do not run together', () => {
    expect(extractText('<ul><li>one</li><li>two</li></ul>')).toBe('one two');
  });

  it('decodes entities', () => {
    expect(extractText('<p>Fish &amp; chips &mdash; &lt;cheap&gt;</p>')).toBe(
      'Fish & chips — <cheap>',
    );
  });

  it('drops styles', () => {
    expect(extractText('<style>p { color: teal; }</style><p>Visible</p>')).toBe('Visible');
  });

  it('collapses whitespace', () => {
    expect(extractText('<p>  lots \n\n of   space </p>')).toBe('lots of space');
  });

  it('returns an empty string for markup without text', () => {
    expect(extractText('<div><br><hr></div>')).toBe('');
  });
});
