import type { Metadata } from 'next';
import { SeoManager } from '@/components/admin/SeoManager';

export const metadata: Metadata = { title: 'SEO' };

export default function SeoPage() {
  return <SeoManager />;
}