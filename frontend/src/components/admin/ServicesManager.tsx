'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CheckboxField, TextAreaField, TextField, controlClass } from '@/components/forms/fields';
import { ApiError } from '@/services/api';
import { adminDelete, adminGet, adminPut, adminUpload } from '@/services/adminApi';
import { ErrorNote, errorText } from './common';
import { fromLines, toLines } from './lists';

interface Service {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  benefits: string[];
  imageUrl: string | null;
  imageAlt: string | null;
  isActive: boolean;
}

function ServiceCard({ item }: { item: Service }) {
  const [values, setValues] = useState({
    name: item.name,
    summary: item.summary,
    description: item.description,
    benefits: toLines(item.benefits),
    imageAlt: item.imageAlt ?? '',
    isActive: item.isActive,
  });
  const [imageUrl, setImageUrl] = useState(item.imageUrl);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof values) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setError(null);
    setNotice(null);
    try {
      await adminPut(`/services/${item.id}`, { ...values, benefits: fromLines(values.benefits) });
      setNotice('Saved. The public site updates within about a minute.');
    } catch (caught) {
      if (caught instanceof ApiError) {
        setErrors(caught.fieldErrors);
        setError(Object.keys(caught.fieldErrors).length > 0 ? 'Please check the highlighted fields.' : caught.message);
      } else {
        setError(errorText(caught));
      }
    } finally {
      setBusy(false);
    }
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const body = new FormData();
      body.append('image', file);
      const result = await adminUpload<{ imageUrl: string; imageAlt: string }>(`/services/${item.id}/image`, body);
      setImageUrl(result.imageUrl);
      setValues((current) => ({ ...current, imageAlt: current.imageAlt || result.imageAlt }));
      setNotice('Image updated. Check the image description below.');
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  const removeImage = async () => {
    if (!window.confirm('Remove this image?')) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await adminDelete(`/services/${item.id}/image`);
      setImageUrl(null);
      setValues((current) => ({ ...current, imageAlt: '' }));
      setNotice('Image removed.');
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby={`svc-${item.id}`}
      className="rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6"
    >
      <h2 id={`svc-${item.id}`} className="text-2xl">
        {item.name}
      </h2>
      <p className="mt-1 text-sm">Page address: /services#{item.slug} (fixed)</p>

      <form onSubmit={save} noValidate aria-busy={busy} className="mt-5 space-y-5">
        <TextField name={`svc-${item.id}-name`} label="Name" required value={values.name} onChange={set('name')} error={errors.name} />
        <TextAreaField
          name={`svc-${item.id}-summary`}
          label="Summary"
          required
          rows={2}
          hint="One or two sentences. Shown on the homepage card and as the lead paragraph on the Services page."
          value={values.summary}
          onChange={set('summary')}
          error={errors.summary}
        />
        <TextAreaField
          name={`svc-${item.id}-description`}
          label="What it includes"
          required
          rows={3}
          value={values.description}
          onChange={set('description')}
          error={errors.description}
        />
        <TextAreaField
          name={`svc-${item.id}-benefits`}
          label="Business benefits"
          required
          rows={4}
          hint="One benefit per line, 1 to 6 lines. Do not include numbers or results you cannot prove."
          value={values.benefits}
          onChange={set('benefits')}
          error={errors.benefits}
        />
        <TextField
          name={`svc-${item.id}-alt`}
          label="Image description (alt text)"
          hint="Describes the image for people using screen readers."
          value={values.imageAlt}
          onChange={set('imageAlt')}
          error={errors.imageAlt}
        />
        <CheckboxField
          name={`svc-${item.id}-active`}
          checked={values.isActive}
          onChange={(event) => setValues((current) => ({ ...current, isActive: event.target.checked }))}
          error={errors.isActive}
        >
          Show this service on the website and in the enquiry form
        </CheckboxField>

        <ErrorNote message={error} />
        {notice ? (
          <p role="status" className="text-sm font-medium text-heading">
            {notice}
          </p>
        ) : null}

        <Button type="submit" disabled={busy}>
          {busy ? 'Working...' : 'Save'}
        </Button>
      </form>

      <div className="mt-6 border-t border-[color:var(--line)] pt-5">
        <h3 className="font-sans text-sm font-semibold uppercase tracking-[0.14em] text-heading">Image</h3>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={values.imageAlt || item.name} className="mt-3 aspect-[4/3] max-w-xs rounded-2xl object-cover" />
        ) : (
          <p className="mt-2 text-sm">No image yet. A placeholder note is shown on the public page.</p>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor={`svc-${item.id}-file`} className="mb-2 block text-sm font-semibold text-heading">
              {imageUrl ? 'Replace image' : 'Upload image'}
            </label>
            <input
              id={`svc-${item.id}-file`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={upload}
              className={`${controlClass(false)} cursor-pointer file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-button file:px-5 file:py-2 file:text-sm file:font-semibold file:text-button-text`}
            />
          </div>
          {imageUrl ? (
            <Button variant="secondary" disabled={busy} onClick={() => void removeImage()}>
              Remove image
            </Button>
          ) : null}
        </div>
        <p className="mt-2 text-sm">JPG, PNG or WebP, up to 5 MB. Only use images you have the right to publish.</p>
      </div>
    </section>
  );
}

export function ServicesManager() {
  const [items, setItems] = useState<Service[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminGet<{ items: Service[] }>('/services')
      .then((result) => {
        if (!cancelled) setItems(result.items);
      })
      .catch((caught) => {
        if (!cancelled) setError(errorText(caught));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl sm:text-4xl">Services</h1>
      <p className="mt-2 mb-8">
        Edit what each service says on the website. Each card is saved separately.
      </p>
      <ErrorNote message={error} />
      {!items && !error ? (
        <p role="status" className="flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
        </p>
      ) : null}
      {items ? (
        <div className="space-y-8">
          {items.map((item) => (
            <ServiceCard key={item.id} item={item} />
          ))}
        </div>
      ) : null}
    </div>
  );
}