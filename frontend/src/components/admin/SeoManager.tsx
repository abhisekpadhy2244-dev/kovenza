'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CheckboxField, TextAreaField, TextField } from '@/components/forms/fields';
import { ApiError } from '@/services/api';
import { adminDelete, adminGet, adminPut } from '@/services/adminApi';
import { ErrorNote, errorText } from './common';

interface Override {
  title: string;
  description: string;
  ogImageUrl: string | null;
  noIndex: boolean;
}
interface Page {
  path: string;
  label: string;
  override: Override | null;
}

function SeoRow({ page, onChanged }: { page: Page; onChanged: () => void }) {
  const [title, setTitle] = useState(page.override?.title ?? '');
  const [description, setDescription] = useState(page.override?.description ?? '');
  const [ogImageUrl, setOgImageUrl] = useState(page.override?.ogImageUrl ?? '');
  const [noIndex, setNoIndex] = useState(page.override?.noIndex ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const id = page.path === '/' ? 'home' : page.path.slice(1);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    setNotice(null);
    try {
      await adminPut('/seo', { path: page.path, title, description, ogImageUrl, noIndex });
      setNotice('Saved. Search engines see the change within about a minute.');
      onChanged();
    } catch (caught) {
      if (caught instanceof ApiError) {
        setErrors(caught.fieldErrors);
        setFormError(Object.keys(caught.fieldErrors).length > 0 ? 'Please check the highlighted fields.' : caught.message);
      } else {
        setFormError(errorText(caught));
      }
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm(`Remove your custom SEO text for ${page.label} and go back to the built-in text?`)) return;
    setBusy(true);
    setFormError(null);
    setNotice(null);
    try {
      await adminDelete(`/seo?path=${encodeURIComponent(page.path)}`);
      onChanged();
    } catch (caught) {
      setFormError(errorText(caught));
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby={`seo-${id}`} className="rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`seo-${id}`} className="text-2xl">
          {page.label}
        </h2>
        <span className="text-sm">
          {page.path} · {page.override ? 'Custom SEO text' : 'Built-in text'}
        </span>
      </div>

      <form onSubmit={save} noValidate aria-busy={busy} className="mt-5 space-y-5">
        <TextField
          name={`seo-${id}-title`}
          label="Page title"
          hint="5 to 70 characters. “ | KOVÉNZA” is added automatically."
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={errors.title}
        />
        <TextAreaField
          name={`seo-${id}-description`}
          label="Meta description"
          rows={3}
          hint="20 to 170 characters. Shown under the title in search results."
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={errors.description}
        />
        <TextField
          name={`seo-${id}-image`}
          label="Social sharing image link"
          hint="Optional. A full https:// link to an image."
          value={ogImageUrl}
          onChange={(event) => setOgImageUrl(event.target.value)}
          error={errors.ogImageUrl}
        />
        <CheckboxField name={`seo-${id}-noindex`} checked={noIndex} onChange={(event) => setNoIndex(event.target.checked)}>
          Ask search engines <strong className="text-heading">not</strong> to list this page
        </CheckboxField>

        <ErrorNote message={formError} />
        {notice ? (
          <p role="status" className="text-sm font-medium text-heading">
            {notice}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving...' : 'Save'}
          </Button>
          {page.override ? (
            <Button variant="secondary" disabled={busy} onClick={() => void reset()}>
              Reset to built-in text
            </Button>
          ) : null}
        </div>
      </form>
    </section>
  );
}

export function SeoManager() {
  const [pages, setPages] = useState<Page[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await adminGet<{ pages: Page[] }>('/seo');
      setPages(result.pages);
    } catch (caught) {
      setError(errorText(caught));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl sm:text-4xl">SEO</h1>
      <p className="mt-2 mb-8">
        Control how each page appears in Google and when it is shared. Write natural descriptions of what the page
        really offers.
      </p>

      <ErrorNote message={error} />

      {!pages && !error ? (
        <p role="status" className="flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
        </p>
      ) : null}

      {pages ? (
        <div className="space-y-8">
          {pages.map((page) => (
            <SeoRow
              key={`${page.path}-${page.override?.title ?? ''}-${page.override ? 'x' : 'o'}`}
              page={page}
              onChanged={() => void load()}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}