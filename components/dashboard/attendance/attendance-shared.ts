import {
  LayoutDashboard,
  CalendarCheck,
  CalendarDays,
  FileText,
  BarChart3,
  ClipboardList,
} from 'lucide-react';
import type { NavSection } from '@/components/dashboard/frame';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';
export type SessionType = 'morning' | 'afternoon';
export type LeaveType = 'SICK' | 'PERSONAL' | 'FAMILY' | 'MEDICAL' | 'OTHER';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type HolidayType = 'PUBLIC' | 'SCHOOL' | 'VACATION' | 'EXAM_BREAK' | 'OTHER';

export interface IHolidayRecord {
  _id: string;
  title: string;
  startDate: string;
  endDate: string;
  holidayType: HolidayType;
  description?: string;
  createdBy?: { _id: string; name: string } | null;
}

export interface IClassItem {
  _id: string;
  className: string;
  section: string;
  staffId?: {
    _id: string;
    name: string;
    email: string;
    designation?: string;
  } | null;
}

export type RollCallStatus =
  | 'NO_STUDENTS'
  | 'PENDING'
  | 'PARTIAL'
  | 'AM_DONE'
  | 'PM_DONE'
  | 'COMPLETED';

export interface IRollCallClassItem extends IClassItem {
  totalStudents: number;
  markedDocs: number;
  morningMarkedCount: number;
  afternoonMarkedCount: number;
  rollCallStatus: RollCallStatus;
  isLocked?: boolean;
}

export interface IStudentItem {
  _id: string;
  name: string;
  admissionNumber: string;
  rollNumber: string;
  gender?: string;
  status?: string;
  photo?: string;
}

export interface ISessionEntry {
  status: AttendanceStatus;
  markedBy?:
    | {
        _id: string;
        name: string;
        email: string;
      }
    | string;
  markedAt?: string;
}

export interface IAttendanceRecord {
  _id: string;
  schoolId: string;
  studentId: {
    _id: string;
    name: string;
    admissionNumber: string;
    rollNumber: string;
  } | null;
  classId: {
    _id: string;
    className: string;
    section: string;
  } | null;
  date: string;
  session: {
    morning?: ISessionEntry;
    afternoon?: ISessionEntry;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface ILeaveRecord {
  _id: string;
  schoolId: string;
  studentId: {
    _id: string;
    name: string;
    admissionNumber: string;
    rollNumber: string;
  } | null;
  classId: {
    _id: string;
    className: string;
    section: string;
  } | null;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  remarks?: string;
  reviewedBy?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  reviewedAt?: string;
  createdAt?: string;
}

export interface IAttendanceReportRow {
  _id: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  className: string;
  section: string;
  daysRecorded: number;
  morningPresent: number;
  morningAbsent: number;
  morningLate: number;
  afternoonPresent: number;
  afternoonAbsent: number;
  afternoonLate: number;
  totalPresent: number;
  totalAbsent: number;
  totalLate: number;
  totalSessions: number;
  attendanceRate: number;
}

export interface IAttendanceAnalyticsData {
  overview: {
    totalRecords: number;
    morningPresent: number;
    morningAbsent: number;
    morningLate: number;
    afternoonPresent: number;
    afternoonAbsent: number;
    afternoonLate: number;
    totalPresent: number;
    totalAbsent: number;
    totalLate: number;
    totalSessions: number;
    overallRate: number;
    morningRate: number;
    afternoonRate: number;
  };
  dailyTrend: Array<{
    date: string;
    totalRecords: number;
    present: number;
    absent: number;
    late: number;
    totalSessions: number;
    rate: number;
  }>;
  classBreakdown: Array<{
    _id: string;
    className: string;
    section: string;
    label: string;
    totalRecords: number;
    present: number;
    absent: number;
    late: number;
    totalSessions: number;
    rate: number;
  }>;
}

export const ATTENDANCE_NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/attendance/dashboard' },
      { label: 'Attendance', icon: CalendarCheck, href: '/attendance' },
      { label: 'Leaves', icon: ClipboardList, href: '/attendance/leaves' },
      { label: 'Holidays', icon: CalendarDays, href: '/attendance/holidays' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Reports', icon: FileText, href: '/attendance/reports' },
      { label: 'Analytics', icon: BarChart3, href: '/attendance/analytics' },
    ],
  },
];

export const STATUS_OPTIONS: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'LATE'];
export const LEAVE_TYPES: LeaveType[] = ['SICK', 'PERSONAL', 'FAMILY', 'MEDICAL', 'OTHER'];
export const LEAVE_STATUSES: LeaveStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
export const HOLIDAY_TYPES: HolidayType[] = ['PUBLIC', 'SCHOOL', 'VACATION', 'EXAM_BREAK', 'OTHER'];

export function getTodayDateInput(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatUtcDateDisplay(isoDate?: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function toUtcDateInput(isoDate?: string): string {
  if (!isoDate) return getTodayDateInput();
  const parsed = new Date(isoDate);
  if (isNaN(parsed.getTime())) return getTodayDateInput();
  return parsed.toISOString().slice(0, 10);
}

export function getStatusBadgeClasses(status?: AttendanceStatus): string {
  switch (status) {
    case 'PRESENT':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    case 'ABSENT':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20';
    case 'LATE':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function getLeaveStatusBadgeClasses(status?: LeaveStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    case 'REJECTED':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20';
    case 'PENDING':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}
