/**
 * Address rules: the single definition of what an address is (D-1).
 *
 * Used by the address bar, link handling inside pages, the API and the seed,
 * so every part of the system agrees on which addresses exist.
 */

/** Every address ends in this top-level name, e.g. `tidepool.zz`. */
export const ADDRESS_TLD = 'zz';

/** Longest address accepted, matching the DNS limit for a full name. */
export const MAX_ADDRESS_LENGTH = 253;

/** One label: letters and digits, hyphens allowed inside but not at either end. */
const LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';

/** One or more labels followed by the top-level name. */
const ADDRESS_PATTERN = new RegExp(`^(?:${LABEL}\\.)+${ADDRESS_TLD}$`);

/** Anything that looks like `scheme://` at the start of the input. */
const SCHEME_PREFIX = /^[a-z][a-z0-9+.-]*:\/\//;

export type AddressError = 'empty' | 'too-long' | 'has-path' | 'missing-tld' | 'invalid';

export type AddressResult =
  { ok: true; address: string } | { ok: false; input: string; error: AddressError };

/**
 * Cleans raw input without judging it: trims, lower-cases, drops a scheme
 * prefix (`zz://`, `https://`) and trailing slashes.
 */
export function normalizeAddress(input: string): string {
  return input.trim().toLowerCase().replace(SCHEME_PREFIX, '').replace(/\/+$/, '');
}

/** Normalises the input, then decides whether it is a valid address. */
export function parseAddress(input: string): AddressResult {
  const address = normalizeAddress(input);
  const fail = (error: AddressError): AddressResult => ({ ok: false, input, error });

  if (address.length === 0) return fail('empty');
  if (address.length > MAX_ADDRESS_LENGTH) return fail('too-long');
  if (/[/?#]/.test(address)) return fail('has-path');
  if (!address.endsWith(`.${ADDRESS_TLD}`)) return fail('missing-tld');
  if (!ADDRESS_PATTERN.test(address)) return fail('invalid');

  return { ok: true, address };
}

export function isAddress(input: string): boolean {
  return parseAddress(input).ok;
}

/** Human-readable explanation of why an address was rejected. */
export function describeAddressError(error: AddressError): string {
  switch (error) {
    case 'empty':
      return 'Type an address to go to.';
    case 'too-long':
      return `Addresses can be at most ${MAX_ADDRESS_LENGTH} characters.`;
    case 'has-path':
      return 'Each site is a single page, so an address has no path after it.';
    case 'missing-tld':
      return `Addresses end in .${ADDRESS_TLD}, like tidepool.${ADDRESS_TLD}.`;
    case 'invalid':
      return 'Use only letters, digits and hyphens, with dots between names.';
  }
}
