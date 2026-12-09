import { MAX_HTML_LENGTH, MAX_TITLE_LENGTH } from '@smallweb/shared';
import { checkPublishForm, type PublishFormValues } from './publish-form';

const valid: PublishFormValues = {
  address: 'kites.zz',
  title: 'Kites on the beach',
  html: '<h1>Kites</h1><p>Windy days only.</p>',
  authorId: '64b7f0c2a1b2c3d4e5f60718',
};

const errorsOf = (values: Partial<PublishFormValues>) => {
  const result = checkPublishForm({ ...valid, ...values });
  return result.ok ? {} : result.errors;
};

describe('checkPublishForm', () => {
  it('accepts a complete form and builds the request', () => {
    expect(checkPublishForm(valid)).toEqual({ ok: true, request: valid });
  });

  it('normalises the address and trims the title, like the API', () => {
    const result = checkPublishForm({
      ...valid,
      address: '  HTTP://Kites.ZZ ',
      title: '  Kites  ',
    });
    expect(result).toEqual({
      ok: true,
      request: { ...valid, address: 'kites.zz', title: 'Kites' },
    });
  });

  it('explains an address that is not one', () => {
    expect(errorsOf({ address: '' }).address).toBeTruthy();
    expect(errorsOf({ address: 'kites.com' }).address).toBeTruthy();
    expect(errorsOf({ address: 'not an address' }).address).toBeTruthy();
  });

  it('needs a title, within the limit', () => {
    expect(errorsOf({ title: '   ' }).title).toBe('Give the page a title.');
    expect(errorsOf({ title: 'x'.repeat(MAX_TITLE_LENGTH + 1) }).title).toMatch(/under/);
    expect(errorsOf({ title: 'x'.repeat(MAX_TITLE_LENGTH) }).title).toBeUndefined();
  });

  it('needs some HTML, within the limit', () => {
    expect(errorsOf({ html: ' \n ' }).html).toBe('Write the page first.');
    expect(errorsOf({ html: 'x'.repeat(MAX_HTML_LENGTH + 1) }).html).toMatch(/too long/);
  });

  it('needs an author', () => {
    expect(errorsOf({ authorId: '' }).authorId).toBe('Choose who is publishing it.');
  });

  it('reports every problem at once', () => {
    expect(
      Object.keys(errorsOf({ address: '', title: '', html: '', authorId: '' })).sort(),
    ).toEqual(['address', 'authorId', 'html', 'title']);
  });
});
