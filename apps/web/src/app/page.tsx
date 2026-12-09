import { Suspense } from 'react';
import { ClientBrowser } from '@/features/browser/ClientBrowser';

export default function BrowserPage() {
  // The browser reads its location from the URL's query string and its state
  // from this tab's storage, both only known in the client (see ClientBrowser).
  return (
    <Suspense>
      <ClientBrowser />
    </Suspense>
  );
}
