import type { Metadata } from 'next';
import { CaseStudyEditor } from '@/components/admin/CaseStudyEditor';

export const metadata: Metadata = { title: 'Case study' };

export default async function CaseStudyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CaseStudyEditor id={id} />;
}