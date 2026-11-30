'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Info, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField, controlClass } from '@/components/forms/fields';
import { ApiError } from '@/services/api';
import { adminDelete, adminGet, adminPost, adminPut, adminUpload } from '@/services/adminApi';
import { ErrorNote, StatusBadge, errorText } from './common';
import { fromLines, toLines } from './lists';

interface StudyImage {
  id: string;
  url: string;
  altText: string | null;
  isCover: boolean;
}
interface Study {
  id: string;
  status: string;
  title: string;
  brandName: string;
  industryId: string | null;
  goal: string | null;
  overview: string;
  challenge: string;
  strategy: string;
  creatorSelection: string;
  execution: string;
  outcome: string;
  creatorCategories: string[];
  deliverables: string[];
  verifiedResults: { label: string; value: string }[];
  seoTitle: string | null;
  seoDescription: string | null;
  images: StudyImage[];
}
interface Options {
  industries: { id: string; name: string }[];
  categories: { id: string; name: string }[];
}

interface Form {
  title: string;
  brandName: string;
  industryId: string;
  goal: string;
  overview: string;
  challenge: string;
  strategy: string;
  creatorSelection: string;
  execution: string;
  outcome: string;
  creatorCategories: string;
  deliverables: string;
  verifiedResults: string;
  seoTitle: string;
  seoDescription: string;
}

const BLANK: Form = {
  title: '',
  brandName: '',
  industryId: '',
  goal: '',
  overview: '',
  challenge: '',
  strategy: '',
  creatorSelection: '',
  execution: '',
  outcome: '',
  creatorCategories: '',
  deliverables: '',
  verifiedResults: '',
  seoTitle: '',
  seoDescription: '',
};

const toForm = (s: Study): Form => ({
  title: s.title,
  brandName: s.brandName,
  industryId: s.industryId ?? '',
  goal: s.goal ?? '',
  overview: s.overview,
  challenge: s.challenge,
  strategy: s.strategy,
  creatorSelection: s.creatorSelection,
  execution: s.execution,
  outcome: s.outcome,
  creatorCategories: toLines(s.creatorCategories),
  deliverables: toLines(s.deliverables),
  verifiedResults: s.verifiedResults.map((item) => `${item.label} | ${item.value}`).join('\n'),
  seoTitle: s.seoTitle ?? '',
  seoDescription: s.seoDescription ?? '',
});

function parseResults(value: string): { results: { label: string; value: string }[]; bad: boolean } {
  const results: { label: string; value: string }[] = [];
  let bad = false;
  for (const line of fromLines(value)) {
    const index = line.indexOf('|');
    const label = index > 0 ? line.slice(0, index).trim() : '';
    const val = index > 0 ? line.slice(index + 1).trim() : '';
    if (!label || !val) {
      bad = true;
      continue;
    }
    results.push({ label, value: val });
  }
  return { results, bad };
}

export function CaseStudyEditor({ id }: { id: string }) {
  const router = useRouter();
  const isNew = id === 'new';

  const [form, setForm] = useState<Form>(BLANK);
  const [study, setStudy] = useState<Study | null>(null);
  const [options, setOptions] = useState<Options>({ industries: [], categories: [] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [imageAlt, setImageAlt] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await adminGet<Study>(`/case-studies/${id}`);
      setStudy(data);
      setForm(toForm(data));
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    adminGet<Options>('/case-studies/options')
      .then(setOptions)
      .catch((caught) => setError(errorText(caught)));
  }, []);

  useEffect(() => {
    if (isNew) {
      setStudy(null);
      setForm(BLANK);
      setLoading(false);
      return;
    }
    setLoading(true);
    void load();
  }, [isNew, load]);

  const bind = (key: keyof Form) => ({
    value: form[key],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value })),
    error: errors[key],
  });

  const run = async (task: () => Promise<unknown>, success: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await task();
      setNotice(success);
      await load();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    setError(null);
    setNotice(null);

    const { results, bad } = parseResults(form.verifiedResults);
    if (bad) {
      setErrors({ verifiedResults: 'Write each result on its own line as: Label | Value' });
      setError('Please check the highlighted fields.');
      return;
    }

    const body = {
      title: form.title,
      brandName: form.brandName,
      industryId: form.industryId,
      goal: form.goal,
      overview: form.overview,
      challenge: form.challenge,
      strategy: form.strategy,
      creatorSelection: form.creatorSelection,
      execution: form.execution,
      outcome: form.outcome,
      creatorCategories: fromLines(form.creatorCategories),
      deliverables: fromLines(form.deliverables),
      verifiedResults: results,
      seoTitle: form.seoTitle,
      seoDescription: form.seoDescription,
    };

    setBusy(true);
    try {
      if (isNew) {
        const created = await adminPost<{ id: string }>('/case-studies', body);
        router.replace(`/admin/case-studies/${created.id}`);
        return;
      }
      await adminPut(`/case-studies/${id}`, body);
      setNotice('Saved.');
      await load();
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

  const uploadImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (imageAlt.trim().length < 3) {
      setError('Describe the image first (at least 3 characters), then choose the file.');
      return;
    }
    const body = new FormData();
    body.append('altText', imageAlt.trim());
    body.append('image', file);
    void run(async () => {
      await adminUpload(`/case-studies/${id}/images`, body);
      setImageAlt('');
    }, 'Image added.');
  };

  if (loading) {
    return (
      <p role="status" className="flex items-center gap-2">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
      </p>
    );
  }

  if (!isNew && !study) return <ErrorNote message={error ?? 'Case study not found.'} />;

  const published = study?.status === 'PUBLISHED';

  return (
    <div className="max-w-3xl">
      <Link
        href="/admin/case-studies"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-heading hover:text-highlight"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All case studies
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl sm:text-4xl">{isNew ? 'New case study' : form.title || 'Case study'}</h1>
        {study ? <StatusBadge status={study.status} /> : null}
      </div>

      <div role="note" className="mt-6 flex gap-3 rounded-xl border border-heading/30 bg-page p-4">
        <Info size={20} className="mt-0.5 shrink-0 text-heading" aria-hidden="true" />
        <p className="text-sm font-medium text-heading">
          Only describe real, completed projects. Do not invent clients, quotes or results, and only list results you
          can verify.
        </p>
      </div>

      <form onSubmit={save} noValidate aria-busy={busy} className="mt-8 space-y-5 rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="title" label="Campaign title" required {...bind('title')} />
          <TextField name="brandName" label="Brand / client" required {...bind('brandName')} />
          <SelectField
            name="industryId"
            label="Industry"
            placeholder="Not set"
            options={options.industries.map((item) => ({ value: item.id, label: item.name }))}
            {...bind('industryId')}
          />
        </div>
        <TextAreaField name="goal" label="Campaign goal" rows={2} {...bind('goal')} />
        <TextAreaField name="overview" label="Overview" required rows={4} {...bind('overview')} />

        <h2 className="pt-2 font-serif text-2xl text-heading">The story</h2>
        <TextAreaField name="challenge" label="The Challenge" required rows={4} {...bind('challenge')} />
        <TextAreaField name="strategy" label="The Strategy" required rows={4} {...bind('strategy')} />
        <TextAreaField name="creatorSelection" label="Creator Selection" required rows={4} {...bind('creatorSelection')} />
        <TextAreaField name="execution" label="Execution" required rows={4} {...bind('execution')} />
        <TextAreaField name="outcome" label="Outcome" required rows={4} {...bind('outcome')} />

        <h2 className="pt-2 font-serif text-2xl text-heading">Details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextAreaField
            name="creatorCategories"
            label="Creator categories"
            rows={3}
            hint="One per line, up to 6."
            {...bind('creatorCategories')}
          />
          <TextAreaField
            name="deliverables"
            label="Deliverables"
            rows={3}
            hint="One per line, for example: 3 short videos"
            {...bind('deliverables')}
          />
        </div>
        <TextAreaField
          name="verifiedResults"
          label="Verified results"
          rows={4}
          hint="Optional. One per line as: Label | Value. Only add numbers you can prove."
          {...bind('verifiedResults')}
        />

        <h2 className="pt-2 font-serif text-2xl text-heading">Search appearance (optional)</h2>
        <TextField name="seoTitle" label="SEO title" hint="Up to 70 characters." {...bind('seoTitle')} />
        <TextAreaField name="seoDescription" label="SEO description" rows={2} hint="Up to 170 characters." {...bind('seoDescription')} />

        <ErrorNote message={error} />
        {notice ? (
          <p role="status" className="text-sm font-medium text-heading">
            {notice}
          </p>
        ) : null}

        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : isNew ? 'Create draft' : 'Save changes'}
        </Button>
      </form>

      {study ? (
        <>
          <section aria-labelledby="cs-images" className="mt-8 rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6">
            <h2 id="cs-images" className="text-2xl">
              Images
            </h2>
            <p className="mt-1 text-sm">Up to 8 images. The cover image appears first.</p>

            {study.images.length === 0 ? (
              <p className="mt-4">No images yet.</p>
            ) : (
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {study.images.map((image) => (
                  <li key={image.id} className="rounded-2xl border border-[color:var(--line)] p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.url} alt={image.altText ?? ''} className="aspect-[4/3] w-full rounded-xl object-cover" />
                    <p className="mt-2 text-sm">{image.altText}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {image.isCover ? (
                        <span className="rounded-full bg-dark px-3 py-1 text-xs font-semibold text-dark-text">Cover</span>
                      ) : (
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() => void run(() => adminPost(`/case-studies/${id}/images/${image.id}/cover`), 'Cover changed.')}
                        >
                          Make cover
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() =>
                          void run(() => adminDelete(`/case-studies/${id}/images/${image.id}`), 'Image removed.', 'Remove this image?')
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 space-y-4 border-t border-[color:var(--line)] pt-5">
              <TextField
                name="imageAlt"
                label="Image description (alt text)"
                required
                hint="Describe what the next image shows. Fill this in first, then choose the file."
                value={imageAlt}
                onChange={(event) => setImageAlt(event.target.value)}
              />
              <div>
                <label htmlFor="cs-file" className="mb-2 block text-sm font-semibold text-heading">
                  Add image
                </label>
                <input
                  id="cs-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={uploadImage}
                  className={`${controlClass(false)} cursor-pointer file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-button file:px-5 file:py-2 file:text-sm file:font-semibold file:text-button-text`}
                />
                <p className="mt-1.5 text-sm">JPG, PNG or WebP, up to 5 MB. Only use images you have the right to publish.</p>
              </div>
            </div>
          </section>

          <section aria-labelledby="cs-visibility" className="mt-8 rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6">
            <h2 id="cs-visibility" className="text-2xl">
              Visibility
            </h2>
            <p className="mt-2 text-sm">
              {published
                ? 'This case study is published and will appear on the public Our Work page.'
                : 'This case study is a draft and is not visible to the public.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {published ? (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void run(() => adminPost(`/case-studies/${id}/publish`, { publish: false }), 'Unpublished.')}
                >
                  Unpublish
                </Button>
              ) : (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => adminPost(`/case-studies/${id}/publish`, { publish: true }),
                      'Published.',
                      'Publish this case study? Confirm that it is a real, completed project and that every result is verified.',
                    )
                  }
                >
                  Publish
                </Button>
              )}
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm('Delete this case study and its images permanently?')) return;
                  setBusy(true);
                  adminDelete(`/case-studies/${id}`)
                    .then(() => router.replace('/admin/case-studies'))
                    .catch((caught) => {
                      setError(errorText(caught));
                      setBusy(false);
                    });
                }}
              >
                Delete
              </Button>
            </div>
          </section>
        </>
      ) : (
        <p className="mt-6 text-sm">Create the draft first. Images and publishing become available afterwards.</p>
      )}
    </div>
  );
}