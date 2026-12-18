import {
  BarChart3,
  LayoutDashboard,
  PlusCircle,
  Receipt,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export type FeeStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';

export const FEE_STATUSES: FeeStatus[] = ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE'];
export const FEE_CATEGORIES = ['Tuition', 'Transport', 'Examination', 'Laboratory', 'Library', 'Sports', 'Hostel', 'Other'];
export const FEE_TERMS = ['Term 1', 'Term 2', 'Term 3', 'Annual', 'Monthly'];

export interface IFeeClassOption {
  _id: string;
  className: string;
  section: string;
  studentCount?: number;
}

export interface IFeeLedgerItem {
  _id: string;
  title: string;
  term: string;
  category: string;
  amount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate: string;
  status: FeeStatus;
  paidAt?: string;
  paymentMethod?: string;
  receiptNumber?: string;
  studentId: {
    _id: string;
    name: string;
    admissionNumber: string;
    rollNumber: string;
    parents?: { fatherName?: string; motherName?: string };
  } | null;
  classId: {
    _id: string;
    className: string;
    section: string;
  } | null;
}

export function getFeesNav(badges?: { pendingCount?: number }): NavSection[] {
  return [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/fees-management/dashboard' },
        { label: 'Allocate Fees', icon: PlusCircle, href: '/fees-management/allocate' },
      ],
    },
    {
      label: 'Ledger',
      items: [
        {
          label: 'Fee Ledger & Pay',
          icon: Receipt,
          href: '/fees-management/ledger',
          badge:
            badges?.pendingCount && badges.pendingCount > 0
              ? String(badges.pendingCount)
              : undefined,
        },
        { label: 'Reports', icon: BarChart3, href: '/fees-management/reports' },
      ],
    },
  ];
}

export const FEES_NAV: NavSection[] = getFeesNav();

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

export function getFeeBadgeClasses(status: string): string {
  switch (status) {
    case 'PAID':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
    case 'PARTIAL':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400';
    case 'OVERDUE':
      return 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
    default:
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
  }
}
