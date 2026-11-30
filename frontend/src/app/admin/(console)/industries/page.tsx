import type { Metadata } from 'next';
import { IndustriesManager } from '@/components/admin/IndustriesManager';

export const metadata: Metadata = { title: 'Industries' };

export default function IndustriesAdminPage() {
  return <IndustriesManager />;
}