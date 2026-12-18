import {
  BarChart3,
  BookOpen,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export function getSchoolAdminNav(badges?: {
  studentsCount?: number;
  staffCount?: number;
}): NavSection[] {
  return [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/school-admin/dashboard' },
        {
          label: 'Students',
          icon: GraduationCap,
          href: '/school-admin/dashboard/students',
          badge:
            badges?.studentsCount && badges.studentsCount > 0
              ? String(badges.studentsCount)
              : undefined,
        },
        {
          label: 'Staff',
          icon: Users,
          href: '/school-admin/dashboard/staff',
          badge:
            badges?.staffCount && badges.staffCount > 0 ? String(badges.staffCount) : undefined,
        },
      ],
    },
    {
      label: 'Manage',
      items: [
        { label: 'Academics', icon: BookOpen, href: '/school-admin/dashboard/academics' },
        { label: 'Holidays', icon: CalendarDays, href: '/school-admin/dashboard/holidays' },
        { label: 'Fees', icon: Wallet, href: '/school-admin/dashboard/fees' },
        { label: 'Reports', icon: BarChart3, href: '/school-admin/dashboard/reports' },
        { label: 'Settings', icon: Settings, href: '/school-admin/dashboard/settings' },
      ],
    },
  ];
}

export const SCHOOL_ADMIN_NAV: NavSection[] = getSchoolAdminNav();

export function formatUtcDate(dateStr?: string | Date): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getFeeStatusClasses(status: string): string {
  switch (status) {
    case 'PAID':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
    case 'OVERDUE':
      return 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
    default:
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
  }
}
