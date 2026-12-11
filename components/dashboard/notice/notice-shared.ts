import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Megaphone,
  Plus,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export type NoticeAudience = 'ALL' | 'PARENTS' | 'STAFF' | 'STUDENTS';
export type NoticePriority = 'NORMAL' | 'IMPORTANT' | 'URGENT';
export type NoticeStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';

export const NOTICE_AUDIENCES: NoticeAudience[] = ['ALL', 'PARENTS', 'STAFF', 'STUDENTS'];
export const NOTICE_PRIORITIES: NoticePriority[] = ['NORMAL', 'IMPORTANT', 'URGENT'];
export const NOTICE_STATUSES: NoticeStatus[] = ['PUBLISHED', 'SCHEDULED', 'DRAFT', 'ARCHIVED'];

export interface INoticeItem {
  _id: string;
  title: string;
  content: string;
  category: string;
  audience: NoticeAudience;
  priority: NoticePriority;
  status: NoticeStatus;
  isPinned: boolean;
  isTemplate: boolean;
  viewsCount: number;
  publishedAt: string;
  expiresAt?: string;
  publishedBy?: { _id: string; name: string } | null;
  targetClassId?: { _id: string; className: string; section: string } | null;
}

export interface IClassOption {
  _id: string;
  className: string;
  section: string;
}

export function getNoticeNav(badges?: {
  totalNotices?: number;
  scheduledCount?: number;
}): NavSection[] {
  return [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/notice-management/dashboard' },
        { label: 'Create Notice', icon: Plus, href: '/notice-management/create' },
        {
          label: 'All Notices',
          icon: FileText,
          href: '/notice-management/notices',
          badge:
            badges?.totalNotices && badges.totalNotices > 0
              ? String(badges.totalNotices)
              : undefined,
        },
      ],
    },
    {
      label: 'Manage',
      items: [
        {
          label: 'Announcements',
          icon: Megaphone,
          href: '/notice-management/announcements',
          badge:
            badges?.scheduledCount && badges.scheduledCount > 0
              ? String(badges.scheduledCount)
              : undefined,
        },
        { label: 'Templates', icon: FileText, href: '/notice-management/templates' },
        { label: 'Reports', icon: BarChart3, href: '/notice-management/reports' },
      ],
    },
  ];
}

export const NOTICE_NAV: NavSection[] = getNoticeNav();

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

export function toDateInput(dateStr?: string | Date): string {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
  return d.toISOString().split('T')[0];
}

export function getNoticeStatusClasses(status: string): string {
  switch (status) {
    case 'PUBLISHED':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
    case 'SCHEDULED':
      return 'bg-violet-500/15 text-violet-600 dark:text-violet-400';
    case 'DRAFT':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
    default:
      return 'bg-muted text-muted-foreground';
  }
}

export function getNoticePriorityClasses(priority: string): string {
  switch (priority) {
    case 'URGENT':
      return 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
    case 'IMPORTANT':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
    default:
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400';
  }
}
