import type { Metadata } from 'next';
import { CaseStudiesList } from '@/components/admin/CaseStudiesList';

export const metadata: Metadata = { title: 'Case studies' };

export default function CaseStudiesAdminPage() {
  return <CaseStudiesList />;
}