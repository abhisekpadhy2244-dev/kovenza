import type { Metadata } from 'next';
import { ServicesManager } from '@/components/admin/ServicesManager';

export const metadata: Metadata = { title: 'Services' };

export default function ServicesAdminPage() {
  return <ServicesManager />;
}