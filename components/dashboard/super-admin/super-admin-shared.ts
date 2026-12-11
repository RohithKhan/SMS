import {
  LayoutDashboard,
  School,
  CreditCard,
  Users,
  BarChart3,
  Activity,
  Settings,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export function getSuperAdminNav(schoolCount?: number): NavSection[] {
  return [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/super-admin/dashboard' },
        {
          label: 'Schools',
          icon: School,
          href: '/super-admin/dashboard/schools',
          badge: schoolCount && schoolCount > 0 ? String(schoolCount) : undefined,
        },
        { label: 'Subscriptions', icon: CreditCard, href: '/super-admin/dashboard/subscriptions' },
      ],
    },
    {
      label: 'Administration',
      items: [
        { label: 'Platform Users', icon: Users, href: '/super-admin/dashboard/users' },
        { label: 'Analytics', icon: BarChart3, href: '/super-admin/dashboard/analytics' },
        { label: 'System Monitoring', icon: Activity, href: '/super-admin/dashboard/monitoring' },
        { label: 'Settings', icon: Settings, href: '/super-admin/dashboard/settings' },
      ],
    },
  ];
}

export const SUPER_ADMIN_NAV: NavSection[] = getSuperAdminNav();
