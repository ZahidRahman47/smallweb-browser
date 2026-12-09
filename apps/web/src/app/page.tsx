import { Suspense } from 'react';
import { Browser } from '@/features/browser/Browser';

export default function BrowserPage() {
  // The browser reads its location from the URL's query string, which is only
  // known in the client; Suspense lets the rest of the page render first.
  return (
    <Suspense>
      <Browser />
    </Suspense>
  );
}
