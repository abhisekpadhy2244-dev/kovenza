'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button';
import { controlClass } from '@/components/forms/fields';
import { adminGet } from '@/services/adminApi';
import { ErrorNote, Pager, StatusBadge, errorText, formatDate } from './common';

interface Row {
  id: string;
  title: string;
  brandName: string;
  industry: string | null;
  status: string;
  publishedAt: string | null;
  updatedAt: string;
}
interface Result {
  items: Row[];
  total: number;
  page: number;
  pageSize: number;
}

export function CaseStudiesList() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page) });
    if (status) params.set('status', status);
    setError(null);
    adminGet<Result>(`/case-studies?${params.toString()}`)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((caught) => {
        if (!cancelled) setError(errorText(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [status, page]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl">Case studies</h1>
          <p className="mt-2 mb-6 max-w-2xl">
            Real, completed projects only. Until one is published, the public Our Work page shows a Coming Soon
            message.
          </p>
        </div>
        <Link href="/admin/case-studies/new" className={buttonClasses({})}>
          <Plus size={16} aria-hidden="true" />
          New case study
        </Link>
      </div>

      <div className="mb-6">
        <label className="sr-only" htmlFor="cs-status">
          Status
        </label>
        <select
          id="cs-status"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
          className={`${controlClass(false)} sm:max-w-[220px]`}
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </select>
      </div>

      <ErrorNote message={error} />

      {!data && !error ? (
        <p role="status" className="flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
        </p>
      ) : null}

      {data ? (
        data.items.length === 0 ? (
          <p className="rounded-2xl border border-[color:var(--line)] bg-page p-8 text-center">
            No case studies yet.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-[color:var(--line)] bg-page">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-[color:var(--line)] text-xs uppercase tracking-[0.12em] text-heading">
                  <tr>
                    <th className="px-4 py-3">Case study</th>
                    <th className="px-4 py-3">Industry</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--line)]">
                  {data.items.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/case-studies/${row.id}`}
                          className="font-semibold text-heading underline-offset-4 hover:text-highlight hover:underline"
                        >
                          {row.title}
                        </Link>
                        <div className="text-xs">{row.brandName}</div>
                      </td>
                      <td className="px-4 py-3">{row.industry ?? 'Not set'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3">{formatDate(row.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPage} />
          </>
        )
      ) : null}
    </div>
  );
}