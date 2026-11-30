'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CheckboxField, TextAreaField, TextField } from '@/components/forms/fields';
import { ApiError } from '@/services/api';
import { adminGet, adminPut } from '@/services/adminApi';
import { ErrorNote, errorText } from './common';

type Values = Record<string, string | boolean>;

interface Field {
  name: string;
  label: string;
  kind: 'text' | 'textarea' | 'checkbox';
  hint?: string;
  rows?: number;
}

interface Block {
  key: string;
  title: string;
  description: string;
  fields: Field[];
}

const BLOCKS: Block[] = [
  {
    key: 'home.hero',
    title: 'Homepage: hero text',
    description: 'The paragraph under the main headline. The headline itself is fixed.',
    fields: [{ name: 'description', label: 'Hero description', kind: 'textarea', rows: 3 }],
  },
  {
    key: 'home.intro',
    title: 'Homepage: introduction',
    description: 'The two paragraphs next to "WHERE BRANDS MEET CULTURE."',
    fields: [
      { name: 'paragraph1', label: 'First paragraph', kind: 'textarea', rows: 3 },
      { name: 'paragraph2', label: 'Second paragraph', kind: 'textarea', rows: 3 },
    ],
  },
  {
    key: 'home.cta',
    title: 'Call to action text',
    description: 'The text in the dark "LET’S CREATE WHAT’S NEXT." section at the bottom of several pages.',
    fields: [{ name: 'description', label: 'Call to action text', kind: 'textarea', rows: 2 }],
  },
  {
    key: 'about.story',
    title: 'About: Our Story',
    description: 'Until you write this, the About page shows a "content pending" notice.',
    fields: [
      {
        name: 'body',
        label: 'Our Story',
        kind: 'textarea',
        rows: 10,
        hint: 'Separate paragraphs with a blank line. Leave empty to show the "content pending" notice.',
      },
    ],
  },
  {
    key: 'site.banner',
    title: 'Announcement banner',
    description: 'An optional bar at the very top of every public page.',
    fields: [
      { name: 'enabled', label: 'Show the banner on every public page', kind: 'checkbox' },
      { name: 'text', label: 'Banner text', kind: 'text', hint: 'Up to 160 characters.' },
      { name: 'linkLabel', label: 'Link label', kind: 'text', hint: 'Optional, for example: Learn more' },
      {
        name: 'linkHref',
        label: 'Link address',
        kind: 'text',
        hint: 'A page path like /services, or a full link starting with https://',
      },
    ],
  },
  {
    key: 'site.contact',
    title: 'Business contact details',
    description:
      'Shown in the footer, on the Contact page and in the floating WhatsApp button. Leave a field empty to hide it.',
    fields: [
      { name: 'email', label: 'Business email', kind: 'text' },
      {
        name: 'whatsappNumber',
        label: 'Official WhatsApp number',
        kind: 'text',
        hint: 'Digits only, with the country code, for example 911234567890. Use the official business number, never a personal one.',
      },
      { name: 'phone', label: 'Phone (shown on the Contact page)', kind: 'text' },
      { name: 'address', label: 'Address (shown on the Contact page)', kind: 'textarea', rows: 3 },
    ],
  },
  {
    key: 'site.social',
    title: 'Social links',
    description: 'Shown in the footer and on the Contact page. Empty links are hidden.',
    fields: [
      { name: 'instagram', label: 'Instagram', kind: 'text', hint: 'https://...' },
      { name: 'linkedin', label: 'LinkedIn', kind: 'text', hint: 'https://...' },
      { name: 'youtube', label: 'YouTube', kind: 'text', hint: 'https://...' },
      { name: 'x', label: 'X', kind: 'text', hint: 'https://...' },
    ],
  },
];

function ContentBlock({ block, initial }: { block: Block; initial: Values }) {
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (name: string, value: string | boolean) => setValues((current) => ({ ...current, [name]: value }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    setNotice(null);
    try {
      await adminPut(`/content/${block.key}`, values);
      setNotice('Saved. The public site updates within about a minute.');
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

  return (
    <section
      aria-labelledby={`block-${block.key}`}
      className="rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6"
    >
      <h2 id={`block-${block.key}`} className="text-2xl">
        {block.title}
      </h2>
      <p className="mt-1 text-sm">{block.description}</p>

      <form onSubmit={save} noValidate aria-busy={busy} className="mt-5 space-y-5">
        {block.fields.map((field) => {
          const name = `${block.key}-${field.name}`;
          if (field.kind === 'checkbox') {
            return (
              <CheckboxField
                key={field.name}
                name={name}
                checked={Boolean(values[field.name])}
                onChange={(event) => set(field.name, event.target.checked)}
                error={errors[field.name]}
              >
                {field.label}
              </CheckboxField>
            );
          }
          if (field.kind === 'textarea') {
            return (
              <TextAreaField
                key={field.name}
                name={name}
                label={field.label}
                rows={field.rows}
                hint={field.hint}
                value={String(values[field.name] ?? '')}
                onChange={(event) => set(field.name, event.target.value)}
                error={errors[field.name]}
              />
            );
          }
          return (
            <TextField
              key={field.name}
              name={name}
              label={field.label}
              hint={field.hint}
              value={String(values[field.name] ?? '')}
              onChange={(event) => set(field.name, event.target.value)}
              error={errors[field.name]}
            />
          );
        })}

        <ErrorNote message={formError} />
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

export function ContentManager() {
  const [content, setContent] = useState<Record<string, Values> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminGet<{ content: Record<string, Values> }>('/content')
      .then((result) => {
        if (!cancelled) setContent(result.content);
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
      <h1 className="text-3xl sm:text-4xl">Website content</h1>
      <p className="mt-2 mb-8">
        Edit the main text of the public website. Only write what is true: nothing here should claim clients,
        results or partnerships that do not exist.
      </p>

      <ErrorNote message={error} />

      {!content && !error ? (
        <p role="status" className="flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
        </p>
      ) : null}

      {content ? (
        <div className="space-y-8">
          {BLOCKS.map((block) => (
            <ContentBlock key={block.key} block={block} initial={content[block.key] ?? {}} />
          ))}
        </div>
      ) : null}
    </div>
  );
}