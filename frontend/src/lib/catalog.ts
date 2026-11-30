import { industriesDetail } from './industriesDetail';
import { servicesDetail } from './servicesDetail';

export interface CatalogService {
  slug: string;
  name: string;
  summary: string;
  description: string;
  benefits: string[];
  imageUrl: string | null;
  imageAlt: string | null;
}

export interface CatalogIndustry {
  slug: string;
  name: string;
  introduction: string;
  suitableCategories: string[];
  campaignTypes: string[];
  opportunities: string[];
}

const base = () => (process.env.BACKEND_URL || 'http://localhost:4000').replace(/\/$/, '');

/** Services from the database. If the API cannot be reached, the built-in text is used. */
export async function getServices(): Promise<CatalogService[]> {
  try {
    const response = await fetch(`${base()}/api/public/services`, { next: { revalidate: 60 } });
    if (response.ok) {
      const data = (await response.json()) as { items: CatalogService[] };
      return data.items;
    }
  } catch {
    // fall through to the built-in text
  }
  return servicesDetail.map((item) => ({
    slug: item.slug,
    name: item.name,
    summary: item.description,
    description: `${item.includes.join(', ')}.`,
    benefits: item.benefits,
    imageUrl: null,
    imageAlt: null,
  }));
}

export async function getIndustries(): Promise<CatalogIndustry[]> {
  try {
    const response = await fetch(`${base()}/api/public/industries`, { next: { revalidate: 60 } });
    if (response.ok) {
      const data = (await response.json()) as { items: CatalogIndustry[] };
      return data.items;
    }
  } catch {
    // fall through to the built-in text
  }
  return industriesDetail.map((item) => ({
    slug: item.slug,
    name: item.name,
    introduction: item.introduction,
    suitableCategories: item.creatorCategories,
    campaignTypes: item.campaignTypes,
    opportunities: item.opportunities,
  }));
}