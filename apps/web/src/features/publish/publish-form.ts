import {
  describeAddressError,
  MAX_HTML_LENGTH,
  MAX_TITLE_LENGTH,
  parseAddress,
  type PublishSiteRequest,
} from '@smallweb/shared';

export interface PublishFormValues {
  address: string;
  title: string;
  html: string;
  authorId: string;
}

export type PublishFormErrors = Partial<Record<keyof PublishFormValues, string>>;

export type CheckedForm =
  { ok: true; request: PublishSiteRequest } | { ok: false; errors: PublishFormErrors };

/**
 * Checks the form with the same rules the API applies (FR-8.3), so most
 * mistakes are explained before anything is sent. The API still decides:
 * it is the only one that knows who owns an address.
 */
export function checkPublishForm(values: PublishFormValues): CheckedForm {
  const errors: PublishFormErrors = {};

  const address = parseAddress(values.address);
  if (!address.ok) errors.address = describeAddressError(address.error);

  const title = values.title.trim();
  if (!title) errors.title = 'Give the page a title.';
  else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Keep the title under ${MAX_TITLE_LENGTH} characters.`;
  }

  if (!values.html.trim()) errors.html = 'Write the page first.';
  else if (values.html.length > MAX_HTML_LENGTH) {
    errors.html = `The page is too long (at most ${MAX_HTML_LENGTH.toLocaleString('en-GB')} characters).`;
  }

  if (!values.authorId) errors.authorId = 'Choose who is publishing it.';

  if (!address.ok || Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    request: { address: address.address, title, html: values.html, authorId: values.authorId },
  };
}
