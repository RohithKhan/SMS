import {
  BarChart3,
  ClipboardList,
  FileCheck2,
  FileText,
  LayoutDashboard,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export type ExamType = 'UNIT_TEST' | 'MID_TERM' | 'FINAL' | 'PRACTICAL' | 'QUIZ';
export type ExamStatus = 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'PUBLISHED';

export const EXAM_TYPES: ExamType[] = ['UNIT_TEST', 'MID_TERM', 'FINAL', 'PRACTICAL', 'QUIZ'];
export const EXAM_STATUSES: ExamStatus[] = ['SCHEDULED', 'ONGOING', 'COMPLETED', 'PUBLISHED'];
export const GRADE_OPTIONS = ['A+', 'A', 'B+', 'B', 'C', 'D', 'F', 'AB'] as const;

export interface IClassOption {
  _id: string;
  className: string;
  section: string;
}

export interface IExaminationItem {
  _id: string;
  title: string;
  subject: string;
  examType: ExamType;
  examDate: string;
  startTime: string;
  durationMinutes: number;
  room: string;
  maxMarks: number;
  passingMarks: number;
  status: ExamStatus;
  studentCount?: number;
  gradedCount?: number;
  classId: {
    _id: string;
    className: string;
    section: string;
  } | null;
}

export interface IExamResultItem {
  _id: string;
  marksObtained: number;
  isAbsent: boolean;
  percentage: number;
  grade: string;
  passed: boolean;
  remarks?: string;
  gradedAt?: string;
  studentId: {
    _id: string;
    name: string;
    rollNumber: string;
    admissionNumber: string;
  } | null;
  examId: {
    _id: string;
    title: string;
    subject: string;
    maxMarks: number;
    passingMarks: number;
    status: ExamStatus;
    examDate: string;
  } | null;
  classId: {
    _id: string;
    className: string;
    section: string;
  } | null;
  gradedBy?: {
    _id: string;
    name: string;
  } | null;
}

export function getExaminationNav(scheduledCount?: number): NavSection[] {
  return [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/examination/dashboard' },
        {
          label: 'Examinations',
          icon: FileCheck2,
          href: '/examination/exams',
          badge: scheduledCount && scheduledCount > 0 ? String(scheduledCount) : undefined,
        },
        { label: 'Marks Entry', icon: ClipboardList, href: '/examination/marks' },
      ],
    },
    {
      label: 'Results',
      items: [
        { label: 'Results', icon: FileText, href: '/examination/results' },
        { label: 'Reports', icon: BarChart3, href: '/examination/reports' },
      ],
    },
  ];
}

export const EXAMINATION_NAV: NavSection[] = getExaminationNav();

export function formatUtcDate(iso?: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function toDateInput(iso?: string): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(iso);
  if (isNaN(parsed.getTime())) return new Date().toISOString().slice(0, 10);
  return parsed.toISOString().slice(0, 10);
}

export function getExamStatusBadgeClasses(status?: ExamStatus): string {
  switch (status) {
    case 'PUBLISHED':
      return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400';
    case 'COMPLETED':
      return 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-400';
    case 'ONGOING':
      return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400';
    case 'SCHEDULED':
    default:
      return 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400';
  }
}

export function getGradeBadgeClasses(grade?: string): string {
  if (!grade) return 'border-border bg-muted text-muted-foreground';
  if (grade === 'A+' || grade === 'A') {
    return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400';
  }
  if (grade === 'B+' || grade === 'B') {
    return 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-400';
  }
  if (grade === 'C' || grade === 'D') {
    return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400';
  }
  return 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400';
}

export function computeLocalGrade(
  marks: number,
  maxMarks: number,
  passingMarks: number,
  isAbsent: boolean
): { percentage: number; grade: string; passed: boolean } {
  if (isAbsent) return { percentage: 0, grade: 'AB', passed: false };
  const safeMax = maxMarks > 0 ? maxMarks : 100;
  const clamped = Math.max(0, Math.min(marks, safeMax));
  const percentage = Math.round((clamped / safeMax) * 1000) / 10;
  const passed = clamped >= passingMarks;

  let grade = 'F';
  if (!passed) grade = 'F';
  else if (percentage >= 90) grade = 'A+';
  else if (percentage >= 80) grade = 'A';
  else if (percentage >= 70) grade = 'B+';
  else if (percentage >= 60) grade = 'B';
  else if (percentage >= 50) grade = 'C';
  else grade = 'D';

  return { percentage, grade, passed };
}
