import type { Request } from 'express';
import type { EnquiryStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { logActivity } from '../utils/activity';
import { HttpError } from '../utils/httpError';

const PAGE_SIZE = 20;
const EXPORT_LIMIT = 5000;
const FINISHED: EnquiryStatus[] = ['CONVERTED', 'CLOSED', 'SPAM'];

export interface EnquiryFilters {
  status?: EnquiryStatus;
  q?: string;
  assigned?: 'me' | 'unassigned';
  due?: 'true';
}

function buildWhere(filters: EnquiryFilters, actorId: string): Prisma.BrandEnquiryWhereInput {
  const and: Prisma.BrandEnquiryWhereInput[] = [];
  if (filters.status) and.push({ status: filters.status });
  if (filters.q) {
    and.push({
      OR: [
        { fullName: { contains: filters.q, mode: 'insensitive' } },
        { businessEmail: { contains: filters.q, mode: 'insensitive' } },
        { companyName: { contains: filters.q, mode: 'insensitive' } },
        { enquiryCode: { contains: filters.q, mode: 'insensitive' } },
      ],
    });
  }
  if (filters.assigned === 'me') and.push({ assignedToId: actorId });
  if (filters.assigned === 'unassigned') and.push({ assignedToId: null });
  if (filters.due === 'true') and.push({ followUpAt: { lte: new Date() }, status: { notIn: FINISHED } });
  return and.length > 0 ? { AND: and } : {};
}

export async function listEnquiries(req: Request, filters: EnquiryFilters, page: number) {
  const where = buildWhere(filters, req.auth!.user.id);
  const [items, total] = await Promise.all([
    prisma.brandEnquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        enquiryCode: true,
        fullName: true,
        businessEmail: true,
        companyName: true,
        country: true,
        status: true,
        followUpAt: true,
        createdAt: true,
        service: { select: { name: true } },
        industry: { select: { name: true } },
        assignedTo: { select: { fullName: true } },
      },
    }),
    prisma.brandEnquiry.count({ where }),
  ]);

  return {
    items: items.map((item) => ({
      id: item.id,
      enquiryCode: item.enquiryCode,
      fullName: item.fullName,
      businessEmail: item.businessEmail,
      companyName: item.companyName,
      country: item.country,
      status: item.status,
      followUpAt: item.followUpAt,
      createdAt: item.createdAt,
      service: item.service.name,
      industry: item.industry.name,
      assignedTo: item.assignedTo?.fullName ?? null,
    })),
    total,
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getEnquiry(id: string) {
  const e = await prisma.brandEnquiry.findUnique({
    where: { id },
    include: {
      service: { select: { name: true } },
      industry: { select: { name: true } },
      assignedTo: { select: { id: true, fullName: true } },
      notes: { orderBy: { createdAt: 'desc' }, include: { author: { select: { fullName: true } } } },
    },
  });
  if (!e) throw HttpError.notFound('Enquiry not found');

  return {
    id: e.id,
    enquiryCode: e.enquiryCode,
    status: e.status,
    fullName: e.fullName,
    businessEmail: e.businessEmail,
    companyName: e.companyName,
    country: e.country,
    phone: e.phone,
    website: e.website,
    industry: e.industry.name,
    service: e.service.name,
    objective: e.objective,
    budgetRange: e.budgetRange,
    timeline: e.timeline,
    additionalInfo: e.additionalInfo,
    consentAt: e.consentAt,
    createdAt: e.createdAt,
    followUpAt: e.followUpAt,
    assignedToId: e.assignedTo?.id ?? null,
    assignedToName: e.assignedTo?.fullName ?? null,
    notes: e.notes.map((note) => ({
      id: note.id,
      body: note.body,
      author: note.author.fullName,
      createdAt: note.createdAt,
    })),
  };
}

/** Active team members an enquiry can be assigned to. */
export async function listAssignees() {
  const users = await prisma.user.findMany({
    where: { status: 'ACTIVE', role: { isStaff: true } },
    orderBy: { fullName: 'asc' },
    select: { id: true, fullName: true, role: { select: { name: true } } },
  });
  return users.map((user) => ({ id: user.id, fullName: user.fullName, role: user.role.name }));
}

export async function updateEnquiry(
  req: Request,
  id: string,
  input: { status?: EnquiryStatus; assignedToId?: string | null; followUpAt?: string | null },
) {
  const current = await prisma.brandEnquiry.findUnique({ where: { id } });
  if (!current) throw HttpError.notFound('Enquiry not found');

  if (input.assignedToId) {
    const staff = await prisma.user.findFirst({
      where: { id: input.assignedToId, status: 'ACTIVE', role: { isStaff: true } },
      select: { id: true },
    });
    if (!staff) {
      throw HttpError.badRequest('Please check the highlighted fields.', {
        assignedToId: ['Choose an active team member'],
      });
    }
  }

  const data: Prisma.BrandEnquiryUncheckedUpdateInput = {};
  const changes: Record<string, unknown> = {};

  if (input.status !== undefined && input.status !== current.status) {
    data.status = input.status;
    changes.status = { from: current.status, to: input.status };
  }
  if (input.assignedToId !== undefined && input.assignedToId !== current.assignedToId) {
    data.assignedToId = input.assignedToId;
    changes.assignedToId = { from: current.assignedToId, to: input.assignedToId };
  }
  if (input.followUpAt !== undefined) {
    const next = input.followUpAt ? new Date(input.followUpAt) : null;
    if ((next?.getTime() ?? null) !== (current.followUpAt?.getTime() ?? null)) {
      data.followUpAt = next;
      changes.followUpAt = { from: current.followUpAt, to: next };
    }
  }

  if (Object.keys(data).length === 0) return;

  await prisma.brandEnquiry.update({ where: { id }, data });
  await logActivity({
    req,
    action: 'enquiry.updated',
    entityType: 'BrandEnquiry',
    entityId: id,
    metadata: { code: current.enquiryCode, ...JSON.parse(JSON.stringify(changes)) },
  });
}

export async function addEnquiryNote(req: Request, id: string, body: string) {
  const exists = await prisma.brandEnquiry.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw HttpError.notFound('Enquiry not found');

  const note = await prisma.adminNote.create({
    data: { body, authorId: req.auth!.user.id, enquiryId: id },
  });
  await logActivity({ req, action: 'enquiry.note_added', entityType: 'BrandEnquiry', entityId: id });
  return { id: note.id };
}

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

/** Quotes a cell. Text that could be read as a spreadsheet formula gets a leading apostrophe. */
function cell(value: unknown, trusted = false): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (!trusted && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

const HEADERS = [
  'Enquiry ID',
  'Received (UTC)',
  'Status',
  'Name',
  'Email',
  'Company',
  'Country',
  'Phone',
  'Website',
  'Industry',
  'Service',
  'Campaign objective',
  'Budget range',
  'Timeline',
  'Additional information',
  'Assigned to',
  'Follow-up (UTC)',
];

export async function exportEnquiriesCsv(req: Request, filters: EnquiryFilters) {
  const rows = await prisma.brandEnquiry.findMany({
    where: buildWhere(filters, req.auth!.user.id),
    orderBy: { createdAt: 'desc' },
    take: EXPORT_LIMIT,
    include: {
      service: { select: { name: true } },
      industry: { select: { name: true } },
      assignedTo: { select: { fullName: true } },
    },
  });

  const lines = [HEADERS.map((header) => cell(header, true)).join(',')];
  for (const row of rows) {
    lines.push(
      [
        cell(row.enquiryCode, true),
        cell(row.createdAt.toISOString(), true),
        cell(row.status, true),
        cell(row.fullName),
        cell(row.businessEmail),
        cell(row.companyName),
        cell(row.country),
        cell(row.phone, true), // validated as an international phone number
        cell(row.website),
        cell(row.industry.name),
        cell(row.service.name),
        cell(row.objective),
        cell(row.budgetRange),
        cell(row.timeline),
        cell(row.additionalInfo),
        cell(row.assignedTo?.fullName),
        cell(row.followUpAt?.toISOString(), true),
      ].join(','),
    );
  }

  await logActivity({
    req,
    action: 'enquiry.exported',
    entityType: 'BrandEnquiry',
    metadata: { count: rows.length, filters: JSON.parse(JSON.stringify(filters)) },
  });

  // The byte-order mark lets Excel read accents and non-Latin names correctly.
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}