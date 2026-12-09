/** Base URL of the API. Inlined at build time because it is a NEXT_PUBLIC_ variable. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api').replace(
  /\/+$/,
  '',
);
