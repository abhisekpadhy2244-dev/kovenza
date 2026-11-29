'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/forms/fields';
import { adminGet, adminPatch, adminPost } from '@/services/adminApi';
import { useAdmin } from './AdminProvider';
import { ErrorNote, StatusBadge, errorText, formatDate } from './common';

interface Detail {
  id: string;
  enquiryCode: string;
  status: string;
  fullName: string;
  businessEmail: string;
  companyName: string;
  country: string;
  phone: string;
  website: string;
  industry: string;
  service: string;
  objective: string;
  budgetRange: string | null;
  timeline: string;
  additionalInfo: string | null;
  consentAt: string;
  createdAt: string;
  followUpAt: string | null;
  assignedToId: string | null;
  assignedToName: string | null;
  notes: { id: string; body: string; author: string; createdAt: string }[];
}

interface Assignee {
  id: string;
  fullName: string;
  role: string;
}

const STATUS_OPTIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'IN_REVIEW', label: 'In review' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'SPAM', label: 'Spam' },
];

/** Converts a stored timestamp to the "YYYY-MM-DDTHH:mm" form a datetime-local input needs, in local time. */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-sm font-semibold text-heading">{label}</dt>
      <dd className="min-w-0 whitespace-pre-wrap break-words">{children}</dd>
    </div>
  );
}

export function EnquiryDetail({ id }: { id: string }) {
  const { can } = useAdmin();
  const [data, setData] = useState<Detail | null>(null);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [status, setStatus] = useState('NEW');
  const [assignedToId, setAssignedToId] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [detail, people] = await Promise.all([
        adminGet<Detail>(`/enquiries/${id}`),
        adminGet<{ items: Assignee[] }>('/enquiries/assignees'),
      ]);
      setData(detail);
      setAssignees(people.items);
      setStatus(detail.status);
      setAssignedToId(detail.assignedToId ?? '');
      setFollowUp(toLocalInput(detail.followUpAt));
    } catch (caught) {
      setError(errorText(caught));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await adminPatch(`/enquiries/${id}`, {
        status,
        assignedToId: assignedToId || null,
        followUpAt: followUp ? new Date(followUp).toISOString() : null,
      });
      setNotice('Changes saved.');
      await load();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  const addNote = async (event: FormEvent) => {
    event.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await adminPost(`/enquiries/${id}/notes`, { body: note });
      setNote('');
      await load();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return error ? (
      <ErrorNote message={error} />
    ) : (
      <p role="status" className="flex items-center gap-2">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading...
      </p>
    );
  }

  const canManage = can('enquiries:manage');
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/enquiries"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-heading hover:text-highlight"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All enquiries
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl sm:text-4xl">{data.companyName}</h1>
        <StatusBadge status={data.status} />
      </div>
      <p className="mt-2">
        {data.enquiryCode} · received {formatDate(data.createdAt)}
      </p>

      <dl className="mt-8 divide-y divide-[color:var(--line)] rounded-2xl border border-[color:var(--line)] bg-page px-5 sm:px-6">
        <Row label="Contact">{data.fullName}</Row>
        <Row label="Business email">
          <a href={`mailto:${data.businessEmail}`} className="text-heading underline underline-offset-4 hover:text-highlight">
            {data.businessEmail}
          </a>
        </Row>
        <Row label="Phone">
          <a href={`tel:${data.phone}`} className="text-heading underline underline-offset-4 hover:text-highlight">
            {data.phone}
          </a>
        </Row>
        <Row label="Country">{data.country}</Row>
        <Row label="Website">
          <a
            href={data.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-heading underline underline-offset-4 hover:text-highlight"
          >
            {data.website}
          </a>
        </Row>
        <Row label="Industry">{data.industry}</Row>
        <Row label="Service required">{data.service}</Row>
        <Row label="Campaign objective">{data.objective}</Row>
        <Row label="Budget range">{data.budgetRange || 'Not given'}</Row>
        <Row label="Expected timeline">{data.timeline}</Row>
        <Row label="Additional information">{data.additionalInfo || 'None'}</Row>
        <Row label="Privacy consent">Given on {formatDate(data.consentAt)}</Row>
      </dl>

      <section aria-labelledby="manage-heading" className="mt-10 rounded-2xl border border-[color:var(--line)] bg-page p-5 sm:p-6">
        <h2 id="manage-heading" className="text-2xl">
          Manage
        </h2>
        <form onSubmit={save} className="mt-5">
          <fieldset disabled={!canManage || busy} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                name="status"
                label="Status"
                required
                placeholder="Select a status"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              />
              <SelectField
                name="assignedToId"
                label="Assigned to"
                placeholder="Unassigned"
                options={assignees.map((person) => ({ value: person.id, label: `${person.fullName} (${person.role})` }))}
                value={assignedToId}
                onChange={(event) => setAssignedToId(event.target.value)}
              />
            </div>
            <TextField
              name="followUp"
              label="Follow-up date and time"
              type="datetime-local"
              hint={`Shown in your time zone (${timezone}). Clear the field to remove the follow-up.`}
              value={followUp}
              onChange={(event) => setFollowUp(event.target.value)}
            />
            {canManage ? (
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving...' : 'Save changes'}
              </Button>
            ) : (
              <p className="text-sm">Your role can view enquiries but not change them.</p>
            )}
          </fieldset>
        </form>
        <div className="mt-4 space-y-3">
          <ErrorNote message={error} />
          {notice ? (
            <p role="status" className="text-sm font-medium text-heading">
              {notice}
            </p>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="enq-notes-heading" className="mt-10">
        <h2 id="enq-notes-heading" className="text-2xl">
          Private notes
        </h2>
        <p className="mt-1 text-sm">Only the KOVÉNZA team can see these.</p>

        {canManage ? (
          <form onSubmit={addNote} className="mt-4 space-y-3">
            <TextAreaField
              name="note"
              label="Add a note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
            <Button type="submit" variant="secondary" disabled={busy || !note.trim()}>
              Save note
            </Button>
          </form>
        ) : null}

        {data.notes.length === 0 ? (
          <p className="mt-4">No notes yet.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {data.notes.map((item) => (
              <li key={item.id} className="rounded-2xl border border-[color:var(--line)] bg-page p-4">
                <p className="whitespace-pre-wrap break-words text-heading">{item.body}</p>
                <p className="mt-2 text-xs">
                  {item.author} · {formatDate(item.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}