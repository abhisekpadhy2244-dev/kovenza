'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button, buttonClasses } from '@/components/ui/Button';
import { controlClass } from '@/components/forms/fields';
import { adminGet } from '@/services/adminApi';
import { useAdmin } from './AdminProvider';
import { ErrorNote, Pager, StatusBadge, errorText, formatDate } from './common';

interface Row {
  id: string;
  enquiryCode: string;
  fullName: string;
  businessEmail: string;
  companyName: string;
  country: string;
  status: string;
  followUpAt: string | null;
  createdAt: string;
  service: string;
  industry: string;
  assignedTo: string | null;
}
interface Result {
  items: Row[];
  total: number;
  page: number;
  pageSize: number;
}

const STATUSES = [
  ['', 'All statuses'],
  ['NEW', 'New'],
  ['IN_REVIEW', 'In review'],
  ['CONTACTED', 'Contacted'],
  ['QUALIFIED', 'Qualified'],
  ['CONVERTED', 'Converted'],
  ['CLOSED', 'Closed'],
  ['SPAM', 'Spam'],
];

const FINISHED = ['CONVERTED', 'CLOSED', 'SPAM'];

export function EnquiriesList() {
  const { can } = useAdmin();
  const [status, setStatus] = useState('');
  const [assigned, setAssigned] = useState('');
  const [due, setDue] = useState(false);
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filterParams = () => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (assigned) params.set('assigned', assigned);
    if (due) params.set('due', 'true');
    if (applied) params.set('q', applied);
    return params;
  };

  useEffect(() => {
    let cancelled = false;
    const params = filterParams();
    params.set('page', String(page));
    setError(null);
    adminGet<Result>(`/enquiries?${params.toString()}`)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((caught) => {
        if (!cancelled) setError(errorText(caught));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, assigned, due, applied, page]);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setApplied(search.trim());
  };

  const now = new Date();

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl">Enquiries</h1>
          <p className="mt-2 mb-6">Brand enquiries from the website.</p>
        </div>
        {can('enquiries:export') ? (
          <a
            href={`/api/admin/enquiries/export?${filterParams().toString()}`}
            className={buttonClasses({ variant: 'secondary' })}
          >
            <Download size={16} aria-hidden="true" />
            Export CSV
            <span className="sr-only"> of the current filter</span>
          </a>
        ) : null}
      </div>

      <form onSubmit={onSearch} className="mb-6 grid gap-3 lg:grid-cols-[200px_200px_1fr_auto_auto] lg:items-center">
        <label className="sr-only" htmlFor="enq-status">
          Status
        </label>
        <select
          id="enq-status"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
          className={controlClass(false)}
        >
          {STATUSES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="enq-assigned">
          Assignment
        </label>
        <select
          id="enq-assigned"
          value={assigned}
          onChange={(event) => {
            setPage(1);
            setAssigned(event.target.value);
          }}
          className={controlClass(false)}
        >
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="unassigned">Unassigned</option>
        </select>

        <label className="sr-only" htmlFor="enq-search">
          Search
        </label>
        <input
          id="enq-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name, company, email or ID"
          className={controlClass(false)}
        />

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={due}
            onChange={(event) => {
              setPage(1);
              setDue(event.target.checked);
            }}
            className="h-5 w-5 cursor-pointer accent-button"
          />
          Follow-up due
        </label>

        <Button type="submit">Search</Button>
      </form>

      <ErrorNote message={error} />

      {!data && !error ? (
        <p role="status" className="flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
        </p>
      ) : null}

      {data ? (
        data.items.length === 0 ? (
          <p className="rounded-2xl border border-[color:var(--line)] bg-page p-8 text-center">
            No enquiries match.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-[color:var(--line)] bg-page">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-[color:var(--line)] text-xs uppercase tracking-[0.12em] text-heading">
                  <tr>
                    <th className="px-4 py-3">Enquiry</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Assigned to</th>
                    <th className="px-4 py-3">Follow-up</th>
                    <th className="px-4 py-3">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--line)]">
                  {data.items.map((row) => {
                    const overdue =
                      row.followUpAt !== null && new Date(row.followUpAt) < now && !FINISHED.includes(row.status);
                    return (
                      <tr key={row.id}>
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/enquiries/${row.id}`}
                            className="font-semibold text-heading underline-offset-4 hover:text-highlight hover:underline"
                          >
                            {row.companyName}
                          </Link>
                          <div className="text-xs">
                            {row.enquiryCode} · {row.fullName}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {row.service}
                          <div className="text-xs">{row.industry}</div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="px-4 py-3">{row.assignedTo ?? 'Unassigned'}</td>
                        <td className="px-4 py-3">
                          {row.followUpAt ? (
                            <span className={overdue ? 'font-semibold text-[#B42318]' : ''}>
                              {formatDate(row.followUpAt)}
                              {overdue ? ' (overdue)' : ''}
                            </span>
                          ) : (
                            'None'
                          )}
                        </td>
                        <td className="px-4 py-3">{formatDate(row.createdAt)}</td>
                      </tr>
                    );
                  })}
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