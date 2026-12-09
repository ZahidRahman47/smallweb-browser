'use client';

import styles from './NavButtons.module.css';

interface NavButtonsProps {
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
}

/** Back, forward and reload. Each button only works when there is somewhere to go. */
export function NavButtons({
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  onReload,
}: NavButtonsProps) {
  return (
    <div className={styles.group}>
      <button
        type="button"
        className={styles.button}
        onClick={onBack}
        disabled={!canGoBack}
        aria-label="Back"
        title="Back"
      >
        <Icon path="M15 18l-6-6 6-6" />
      </button>
      <button
        type="button"
        className={styles.button}
        onClick={onForward}
        disabled={!canGoForward}
        aria-label="Forward"
        title="Forward"
      >
        <Icon path="M9 18l6-6-6-6" />
      </button>
      <button
        type="button"
        className={styles.button}
        onClick={onReload}
        aria-label="Reload"
        title="Reload"
      >
        <Icon path="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" />
      </button>
    </div>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
