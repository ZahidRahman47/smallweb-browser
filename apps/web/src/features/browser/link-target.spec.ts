import { linkTarget } from './link-target';

describe('linkTarget', () => {
  it.each([
    ['harbour.zz', 'harbour.zz'],
    ['  Harbour.ZZ ', 'harbour.zz'],
    ['zz://harbour.zz', 'harbour.zz'],
    ['kelp.zz', 'kelp.zz'],
  ])('follows %j to the address %j', (href, expected) => {
    expect(linkTarget(href)).toBe(expected);
  });

  it.each([
    ['https://example.com', 'example.com'],
    ['about', 'about'],
    ['tidepool.zz/deep', 'tidepool.zz/deep'],
  ])('follows %j to Nowhere at %j instead of refusing', (href, expected) => {
    expect(linkTarget(href)).toBe(expected);
  });
});
