'use client';

import type { SiteView } from '@smallweb/shared';
import type { ReactNode } from 'react';
import { SiteFrame } from '@/features/frame/SiteFrame';
import type { PageState } from './page-state';
import styles from './PageView.module.css';

interface PageViewProps {
  page: PageState;
  /** Identifies the session entry (and reload): a new one gets a fresh frame. */
  frameKey: string;
  /** Scroll position to restore in the shown page. */
  initialScrollY?: number;
  /** The person browsing had been to this address before this visit. */
  visitedBefore?: boolean;
  /** Recording this visit failed (the server could not be reached). */
  visitNotSaved?: boolean;
  /** Publish a new version of the site being shown. */
  onEdit?: (site: SiteView) => void;
  /** Go to an address (from a start-page suggestion). */
  onGo: (address: string) => void;
  /** A link inside the shown page was activated; `href` is untrusted. */
  onLink: (href: string) => void;
  onScroll: (y: number) => void;
  onRetry: () => void;
}

/** The viewport: renders whichever state the current page is in. */
export function PageView({
  page,
  frameKey,
  initialScrollY,
  visitedBefore = false,
  visitNotSaved = false,
  onEdit,
  onGo,
  onLink,
  onScroll,
  onRetry,
}: PageViewProps) {
  switch (page.status) {
    case 'start':
      return (
        <Message title="Welcome to the small web">
          <p>
            Type an address in the bar above to visit a site. A good place to start is{' '}
            <button type="button" className={styles.linkButton} onClick={() => onGo('harbour.zz')}>
              harbour.zz
            </button>
            .
          </p>
        </Message>
      );

    case 'loading':
      return (
        <div className={styles.loading} aria-busy="true">
          <p>Loading {page.address}…</p>
        </div>
      );

    case 'shown': {
      const { site } = page;
      return (
        <div className={styles.shown}>
          <div className={styles.pageInfo}>
            <span className={styles.pageTitle}>{site.title}</span>
            <span className={styles.pageMeta}>
              by {site.author.name} · revision {site.revisionNumber}
            </span>
            {visitedBefore && <span className={styles.badge}>Visited before</span>}
            {visitNotSaved && (
              <span
                className={styles.badge}
                data-tone="warning"
                title="The server could not be reached, so this visit is not in your history."
              >
                Not saved to history
              </span>
            )}
            {onEdit && (
              <button type="button" className={styles.edit} onClick={() => onEdit(site)}>
                Publish a new version
              </button>
            )}
          </div>
          {/* Each session entry, revision and reload gets its own frame (and nonce). */}
          <SiteFrame
            key={`${frameKey}:${site.revisionId}`}
            html={site.html}
            title={site.title}
            initialScrollY={initialScrollY}
            onNavigate={onLink}
            onScroll={onScroll}
          />
        </div>
      );
    }

    case 'nowhere':
      return (
        <Message title="Nowhere" tone="muted">
          <p>
            There is no site at <code className={styles.address}>{page.address}</code>.
          </p>
          <p className={styles.hint}>
            {page.reason ??
              'Nobody has published anything at this address. It may never have existed.'}
          </p>
        </Message>
      );

    case 'error':
      return (
        <Message title="This page could not be loaded" tone="danger">
          <p>{page.message}</p>
          <button type="button" className={styles.button} onClick={onRetry}>
            Try again
          </button>
        </Message>
      );
  }
}

function Message({
  title,
  tone,
  children,
}: {
  title: string;
  tone?: 'muted' | 'danger';
  children: ReactNode;
}) {
  return (
    <div className={styles.message} data-tone={tone}>
      <div className={styles.card}>
        <h1 className={styles.messageTitle}>{title}</h1>
        {children}
      </div>
    </div>
  );
}
