export interface CaseStudyCardData {
  slug: string;
  title: string;
  brandName: string;
  overview: string;
  industry: string | null;
  coverUrl: string | null;
  coverAlt: string;
}

export interface CaseStudyList {
  items: CaseStudyCardData[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CaseStudyDetail {
  slug: string;
  title: string;
  brandName: string;
  industry: string | null;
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
  publishedAt: string | null;
  updatedAt: string;
  images: { url: string; altText: string; isCover: boolean }[];
}

const base = () => (process.env.BACKEND_URL || 'http://localhost:4000').replace(/\/$/, '');

/** Server-side only. Returns null if the API cannot be reached. */
export async function getCaseStudies(page = 1): Promise<CaseStudyList | null> {
  try {
    const response = await fetch(`${base()}/api/public/case-studies?page=${page}`, { next: { revalidate: 60 } });
    return response.ok ? ((await response.json()) as CaseStudyList) : null;
  } catch {
    return null;
  }
}

/** Returns null when the case study does not exist or is not published. Throws if the API is down. */
export async function getCaseStudy(slug: string): Promise<CaseStudyDetail | null> {
  const response = await fetch(`${base()}/api/public/case-studies/${encodeURIComponent(slug)}`, {
    next: { revalidate: 60 },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Could not load this case study right now.');
  return (await response.json()) as CaseStudyDetail;
}