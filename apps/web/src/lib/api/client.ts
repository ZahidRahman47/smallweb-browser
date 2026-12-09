import type { ApiError } from '@smallweb/shared';
import { API_URL } from '../config';

/**
 * An error the API returned (or failed to return). Carries the HTTP status so
 * callers can branch on it, e.g. 404 means "Nowhere", not "something broke".
 */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: ApiError,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

/** Status used when the request never got an HTTP response (network down, API not running). */
export const NETWORK_ERROR_STATUS = 0;

type QueryValue = string | number | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

/**
 * The one place the web app talks to the API: builds the URL, sends JSON,
 * and turns every failure into an ApiRequestError.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = options;
  const url = buildUrl(path, query);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      signal,
      cache: 'no-store',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiRequestError(NETWORK_ERROR_STATUS, 'Could not reach the server.');
  }

  if (!response.ok) {
    const details = await readApiError(response);
    const message = Array.isArray(details?.message)
      ? details.message.join(' ')
      : (details?.message ?? response.statusText);
    throw new ApiRequestError(response.status, message, details);
  }

  return (await response.json()) as T;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function readApiError(response: Response): Promise<ApiError | undefined> {
  try {
    return (await response.json()) as ApiError;
  } catch {
    return undefined;
  }
}
