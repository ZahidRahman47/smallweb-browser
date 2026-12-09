'use client';

import dynamic from 'next/dynamic';

/**
 * The browser, rendered in the client only.
 *
 * Its state lives in this tab: the back/forward stack and what each entry
 * looked like are in sessionStorage, the person browsing in localStorage.
 * The server can see none of it, so anything it rendered would disagree with
 * the first client render (Back enabled on one side, disabled on the other).
 */
export const ClientBrowser = dynamic(() => import('./Browser').then((m) => m.Browser), {
  ssr: false,
});
