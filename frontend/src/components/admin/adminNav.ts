import {
  BookOpen,
  Briefcase,
  Factory,
  Globe,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Search,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Leave out for items every staff member may see. */
  permission?: string;
}

export const adminNav: AdminNavItem[] = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Creators', href: '/admin/creators', icon: Users, permission: 'creators:read' },
  { label: 'Enquiries', href: '/admin/enquiries', icon: Inbox, permission: 'enquiries:read' },
  { label: 'Website content', href: '/admin/content', icon: Globe, permission: 'content:manage' },
  { label: 'Services', href: '/admin/services', icon: Briefcase, permission: 'content:manage' },
  { label: 'Industries', href: '/admin/industries', icon: Factory, permission: 'content:manage' },
  { label: 'Case studies', href: '/admin/case-studies', icon: BookOpen, permission: 'content:manage' },
  { label: 'SEO', href: '/admin/seo', icon: Search, permission: 'seo:manage' },
  { label: 'Change password', href: '/admin/change-password', icon: KeyRound },
];

export const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  CAMPAIGN_MANAGER: 'Campaign Manager',
  CONTENT_MANAGER: 'Content Manager',
};