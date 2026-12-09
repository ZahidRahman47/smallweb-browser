import { buildFrameDocument, bridgeScript, contentSecurityPolicy } from './frame-document';

const options = { parentOrigin: 'http://localhost:3000', nonce: 'abc123' };

describe('contentSecurityPolicy', () => {
  const csp = contentSecurityPolicy('abc123');

  it('blocks every network request by default', () => {
    expect(csp).toContain("default-src 'none'");
  });

  it('only runs scripts carrying the nonce', () => {
    expect(csp).toContain("script-src 'nonce-abc123'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe/);
  });

  it('forbids forms and <base>', () => {
    expect(csp).toContain("form-action 'none'");
    expect(csp).toContain("base-uri 'none'");
  });
});

describe('buildFrameDocument', () => {
  const doc = buildFrameDocument('<p>Hello</p>', options);

  it('puts the CSP before any page content', () => {
    const cspAt = doc.indexOf('Content-Security-Policy');
    expect(cspAt).toBeGreaterThan(-1);
    expect(cspAt).toBeLessThan(doc.indexOf('<p>Hello</p>'));
  });

  it('gives the nonce only to the bridge script', () => {
    expect(doc.match(/nonce="abc123"/g)).toHaveLength(1);
  });

  it('includes the page HTML', () => {
    expect(doc).toContain('<p>Hello</p>');
  });

  it('does not give a script inside the page the nonce', () => {
    const hostile = buildFrameDocument('<script>alert(1)</script>', options);
    expect(hostile).toContain('<script>alert(1)</script>');
    expect(hostile.match(/<script nonce=/g)).toHaveLength(1);
  });
});

describe('bridgeScript', () => {
  const parentOrigin = 'http://localhost:3000';

  it('posts only to the browser origin, never to "*"', () => {
    const script = bridgeScript({ parentOrigin });
    expect(script).toContain('"http://localhost:3000"');
    expect(script).not.toContain("'*'");
  });

  it('leaves no placeholders behind', () => {
    expect(bridgeScript({ parentOrigin, initialScrollY: 10 })).not.toMatch(/__[A-Z_]+__/);
  });

  it('is valid JavaScript', () => {
    expect(() => new Function(bridgeScript({ parentOrigin, initialScrollY: 10 }))).not.toThrow();
  });

  it.each([
    [420, '420'],
    [420.7, '421'],
    [undefined, '0'],
    [-5, '0'],
    [NaN, '0'],
  ])('restores scroll %p as %s', (initialScrollY, expected) => {
    expect(bridgeScript({ parentOrigin, initialScrollY })).toContain(
      `var INITIAL_SCROLL_Y = ${expected};`,
    );
  });
});
