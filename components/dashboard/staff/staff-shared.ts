import {
  BookOpen,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  User,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export type AssignmentStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type SubmissionStatus = 'PENDING' | 'SUBMITTED' | 'GRADED';
export type AttendanceValue = 'PRESENT' | 'ABSENT' | 'LATE';

export interface IStaffClassItem {
  _id: string;
  className: string;
  section: string;
  isAssignedToMe: boolean;
  teacher: {
    _id: string;
    name: string;
    email?: string;
  } | null;
  studentCount: number;
  activeAssignmentsCount: number;
  todayMarkedCount: number;
  todayPresentCount: number;
}

export interface IStaffAssignmentItem {
  _id: string;
  title: string;
  subject: string;
  description: string;
  dueDate: string;
  maxScore: number;
  status: AssignmentStatus;
  classId: {
    _id: string;
    className: string;
    section: string;
  } | null;
  totalStudents: number;
  submittedCount: number;
  gradedCount: number;
}

export interface IStaffStudentItem {
  _id: string;
  name: string;
  admissionNumber: string;
  rollNumber: string;
  gender?: string;
  status: string;
  attendanceRate: number | null;
  totalAttendanceDays: number;
  avgExamScore: number | null;
  examsTaken: number;
  parents?: {
    fatherName?: string;
    motherName?: string;
    phone?: number;
    email?: string;
  };
  classId: {
    _id: string;
    className: string;
    section: string;
  } | null;
}

export function getStaffNav(badges?: {
  classesCount?: number;
  assignmentsCount?: number;
  unreadMessages?: number;
}): NavSection[] {
  return [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/staff/dashboard' },
        {
          label: 'My Classes',
          icon: BookOpen,
          href: '/staff/classes',
          badge: badges?.classesCount && badges.classesCount > 0 ? String(badges.classesCount) : undefined,
        },
        { label: 'Attendance', icon: CalendarCheck, href: '/staff/attendance' },
      ],
    },
    {
      label: 'Teaching',
      items: [
        {
          label: 'Assignments',
          icon: ClipboardList,
          href: '/staff/assignments',
          badge:
            badges?.assignmentsCount && badges.assignmentsCount > 0
              ? String(badges.assignmentsCount)
              : undefined,
        },
        { label: 'Students', icon: GraduationCap, href: '/staff/students' },
        {
          label: 'Messages',
          icon: MessageSquare,
          href: '/staff/messages',
          badge:
            badges?.unreadMessages && badges.unreadMessages > 0
              ? String(badges.unreadMessages)
              : undefined,
        },
        { label: 'Profile', icon: User, href: '/staff/profile' },
      ],
    },
  ];
}

export const STAFF_NAV: NavSection[] = getStaffNav();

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

export function getAssignmentBadgeClasses(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
    case 'ARCHIVED':
      return 'bg-muted text-muted-foreground';
    default:
      return 'bg-teal-500/15 text-teal-600 dark:text-teal-400';
  }
}

export function getSubmissionBadgeClasses(status: string): string {
  switch (status) {
    case 'GRADED':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
    case 'SUBMITTED':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400';
    default:
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
  }
}
