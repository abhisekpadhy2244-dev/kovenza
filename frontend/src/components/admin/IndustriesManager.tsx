'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CheckboxField, TextAreaField, TextField } from '@/components/forms/fields';
import { ApiError } from '@/services/api';
import { adminGet, adminPut } from '@/services/adminApi';
import { ErrorNote, errorText } from './common';
import { fromLines, toLines } from './lists';

interface Industry {
  id: string;
  slug: string;
  name: string;
  introduction: string;
  suitableCategories: string[];
  campaignTypes: string[];
  opportunities: string[];
  isActive: boolean;
}

function IndustryCard({ item }: { item: Industry }) {
  const [values, setValues] = useState({
    name: item.name,
    introduction: item.introduction,
    suitableCategories: toLines(item.suitableCategories),
    campaignTypes: toLines(item.campaignTypes),
    opportunities: toLines(item.opportunities),
    isActive: item.isActive,
  });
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
      await adminPut(`/industries/${item.id}`, {
        name: values.name,
        introduction: values.introduction,
        suitableCategories: fromLines(values.suitableCategories),
        campaignTypes: fromLines(values.campaignTypes),
        opportunities: fromLines(values.opportunities),
        isActive: values.isActive,
      });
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

  const id = `ind-${item.id}`;

  return (
    <section aria-labelledby={id} className="rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6">
      <h2 id={id} className="text-2xl">
        {item.name}
      </h2>
      <p className="mt-1 text-sm">Page address: /industries#{item.slug} (fixed)</p>

      <form onSubmit={save} noValidate aria-busy={busy} className="mt-5 space-y-5">
        <TextField name={`${id}-name`} label="Name" required value={values.name} onChange={set('name')} error={errors.name} />
        <TextAreaField
          name={`${id}-intro`}
          label="Introduction"
          required
          rows={3}
          hint="Keep it simple and honest. No made-up numbers."
          value={values.introduction}
          onChange={set('introduction')}
          error={errors.introduction}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextAreaField
            name={`${id}-cats`}
            label="Suitable creator categories"
            required
            rows={4}
            hint="One per line, up to 8."
            value={values.suitableCategories}
            onChange={set('suitableCategories')}
            error={errors.suitableCategories}
          />
          <TextAreaField
            name={`${id}-types`}
            label="Types of campaigns"
            required
            rows={4}
            hint="One per line, up to 8."
            value={values.campaignTypes}
            onChange={set('campaignTypes')}
            error={errors.campaignTypes}
          />
        </div>
        <TextAreaField
          name={`${id}-opps`}
          label="Marketing opportunities"
          required
          rows={4}
          hint="One per line, up to 6."
          value={values.opportunities}
          onChange={set('opportunities')}
          error={errors.opportunities}
        />
        <CheckboxField
          name={`${id}-active`}
          checked={values.isActive}
          onChange={(event) => setValues((current) => ({ ...current, isActive: event.target.checked }))}
          error={errors.isActive}
        >
          Show this industry on the website and in the enquiry form
        </CheckboxField>

        <ErrorNote message={error} />
        {notice ? (
          <p role="status" className="text-sm font-medium text-heading">
            {notice}
          </p>
        ) : null}

        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Save'}
        </Button>
      </form>
    </section>
  );
}

export function IndustriesManager() {
  const [items, setItems] = useState<Industry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminGet<{ items: Industry[] }>('/industries')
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
      <h1 className="text-3xl sm:text-4xl">Industries</h1>
      <p className="mt-2 mb-8">Edit the text for each industry. Each card is saved separately.</p>
      <ErrorNote message={error} />
      {!items && !error ? (
        <p role="status" className="flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
        </p>
      ) : null}
      {items ? (
        <div className="space-y-8">
          {items.map((item) => (
            <IndustryCard key={item.id} item={item} />
          ))}
        </div>
      ) : null}
    </div>
  );
}