'use client';

import { MAX_HTML_LENGTH, MAX_TITLE_LENGTH, type Person, type SiteView } from '@smallweb/shared';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { ApiRequestError } from '@/lib/api/client';
import { publishSite } from '@/lib/api/sites';
import { checkPublishForm, type PublishFormErrors, type PublishFormValues } from './publish-form';
import styles from './PublishDialog.module.css';

const HTML_PLACEHOLDER = `<h1>Kites on the beach</h1>
<p>Best on a windy afternoon. Check the <a href="weather.zz">weather</a> first.</p>`;

interface PublishDialogProps {
  people: Person[];
  /** Filled in when publishing a new version of an existing site. */
  initial: PublishFormValues;
  /** True when `initial` is a site being edited, rather than a new one. */
  editing: boolean;
  onClose: () => void;
  onPublished: (site: SiteView) => void;
}

/**
 * Publish a site (FR-8): a new address, or a new version of one of your own.
 * Mounted only while open, so every opening starts from `initial`.
 */
export function PublishDialog({
  people,
  initial,
  editing,
  onClose,
  onPublished,
}: PublishDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<PublishFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const id = useId();

  // A modal <dialog> keeps focus inside, and Escape closes it.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function change<K extends keyof PublishFormValues>(field: K, value: PublishFormValues[K]) {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setServerError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const checked = checkPublishForm(values);
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }

    setSending(true);
    setServerError(null);
    try {
      onPublished(await publishSite(checked.request));
    } catch (error) {
      setServerError(publishErrorMessage(error));
      setSending(false);
    }
  }

  const fieldId = (name: keyof PublishFormValues) => `${id}-${name}`;
  const errorFor = (name: keyof PublishFormValues) =>
    errors[name] ? (
      <p id={`${fieldId(name)}-error`} className={styles.fieldError}>
        {errors[name]}
      </p>
    ) : null;
  const describedBy = (name: keyof PublishFormValues) =>
    errors[name] ? `${fieldId(name)}-error` : undefined;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        <header className={styles.header}>
          <h2 id={`${id}-title`} className={styles.title}>
            {editing ? `Publish a new version of ${initial.address}` : 'Publish a site'}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor={fieldId('address')}>Address</label>
            <input
              id={fieldId('address')}
              className={styles.mono}
              value={values.address}
              onChange={(e) => change('address', e.target.value)}
              placeholder="kites.zz"
              readOnly={editing}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-invalid={errors.address ? true : undefined}
              aria-describedby={describedBy('address')}
            />
            {errorFor('address')}
          </div>

          <div className={styles.field}>
            <label htmlFor={fieldId('authorId')}>Author</label>
            <select
              id={fieldId('authorId')}
              value={values.authorId}
              onChange={(e) => change('authorId', e.target.value)}
              aria-invalid={errors.authorId ? true : undefined}
              aria-describedby={describedBy('authorId')}
            >
              <option value="" disabled>
                Choose…
              </option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {errorFor('authorId')}
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor={fieldId('title')}>Title</label>
          <input
            id={fieldId('title')}
            value={values.title}
            onChange={(e) => change('title', e.target.value)}
            placeholder="Kites on the beach"
            maxLength={MAX_TITLE_LENGTH}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={describedBy('title')}
          />
          {errorFor('title')}
        </div>

        <div className={styles.field}>
          <label htmlFor={fieldId('html')}>Page (HTML)</label>
          <textarea
            id={fieldId('html')}
            className={styles.mono}
            value={values.html}
            onChange={(e) => change('html', e.target.value)}
            placeholder={HTML_PLACEHOLDER}
            maxLength={MAX_HTML_LENGTH}
            rows={14}
            spellCheck={false}
            aria-invalid={errors.html ? true : undefined}
            aria-describedby={`${fieldId('html')}-hint ${describedBy('html') ?? ''}`}
          />
          <p id={`${fieldId('html')}-hint`} className={styles.hint}>
            Link to other sites by address, like <code>&lt;a href=&quot;harbour.zz&quot;&gt;</code>.
            Scripts, forms and outside images are removed when you publish.
          </p>
          {errorFor('html')}
        </div>

        {serverError && (
          <p className={styles.serverError} role="alert">
            {serverError}
          </p>
        )}

        <footer className={styles.footer}>
          <button
            type="button"
            className={styles.button}
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className={styles.primary} disabled={sending}>
            {sending ? 'Publishing…' : 'Publish'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

/** What went wrong, in words for the person publishing. */
function publishErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    // 409: the address belongs to someone else, or two people published at once.
    if (error.status === 409) return error.message;
    if (error.status === 400) return `The page was not published: ${error.message}`;
    return `The page could not be published: ${error.message}`;
  }
  return 'The page could not be published.';
}
