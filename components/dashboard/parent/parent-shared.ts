import {
  Award,
  BookOpen,
  CalendarCheck,
  LayoutDashboard,
  MessageSquare,
  User,
  Wallet,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export interface IParentChildItem {
  _id: string;
  name: string;
  admissionNumber: string;
  rollNumber: string;
  gender?: string;
  bloodGroup?: string;
  status: string;
  classId: {
    _id: string;
    className: string;
    section: string;
    staffId?: {
      _id: string;
      name: string;
      email?: string;
      designation?: string;
      phone?: string;
    } | null;
  } | null;
  parents?: {
    fatherName?: string;
    motherName?: string;
    guardianName?: string;
    phone?: number;
    email?: string;
  };
}

export function getParentNav(badges?: {
  pendingHomework?: number;
  unreadMessages?: number;
}): NavSection[] {
  return [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/parent/dashboard' },
        { label: 'Attendance', icon: CalendarCheck, href: '/parent/attendance' },
      ],
    },
    {
      label: 'Track',
      items: [
        {
          label: 'Homework',
          icon: BookOpen,
          href: '/parent/homework',
          badge:
            badges?.pendingHomework && badges.pendingHomework > 0
              ? String(badges.pendingHomework)
              : undefined,
        },
        { label: 'Results', icon: Award, href: '/parent/results' },
        { label: 'Fees', icon: Wallet, href: '/parent/fees' },
        {
          label: 'Messages',
          icon: MessageSquare,
          href: '/parent/messages',
          badge:
            badges?.unreadMessages && badges.unreadMessages > 0
              ? String(badges.unreadMessages)
              : undefined,
        },
        { label: 'Profile', icon: User, href: '/parent/profile' },
      ],
    },
  ];
}

export const PARENT_NAV: NavSection[] = getParentNav();

export const SELECTED_CHILD_KEY = 'parentSelectedStudentId';

export function getStoredChildId(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(SELECTED_CHILD_KEY) || '';
}

export function setStoredChildId(studentId: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SELECTED_CHILD_KEY, studentId);
}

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

export function getHomeworkBadgeClasses(status: string): string {
  switch (status) {
    case 'GRADED':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
    case 'SUBMITTED':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400';
    default:
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
  }
}

export function getFeeBadgeClasses(status: string): string {
  switch (status) {
    case 'PAID':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
    case 'OVERDUE':
      return 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
    default:
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
  }
}

export function getGradeBadgeClasses(grade: string): string {
  if (grade === 'A+' || grade === 'A') {
    return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
  }
  if (grade === 'B+' || grade === 'B') {
    return 'bg-sky-500/15 text-sky-600 dark:text-sky-400';
  }
  if (grade === 'C' || grade === 'D') {
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
  }
  if (grade === 'F') {
    return 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
  }
  return 'bg-muted text-muted-foreground';
}
