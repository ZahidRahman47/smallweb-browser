import { ApiStatus } from '@/components/ApiStatus';
import styles from './page.module.css';

export default function BrowserPage() {
  return (
    <main className={styles.shell}>
      <header className={styles.chrome}>
        <span className={styles.brand}>smallweb</span>
        <ApiStatus />
      </header>
      <section className={styles.viewport}>
        <p>Type an address to start browsing.</p>
      </section>
    </main>
  );
}
