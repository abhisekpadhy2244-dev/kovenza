import type { Metadata } from 'next';
import { ContentManager } from '@/components/admin/ContentManager';

export const metadata: Metadata = { title: 'Website content' };

export default function ContentPage() {
  return <ContentManager />;
}