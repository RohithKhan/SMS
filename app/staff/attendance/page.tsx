'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import {
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Lock,
  Save,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  HolidayCalendar,
  type CalendarHolidayItem,
} from '@/components/dashboard/holiday-calendar';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  STAFF_NAV,
  formatUtcDate,
  type AttendanceValue,
  type IStaffClassItem,
} from '@/components/dashboard/staff/staff-shared';
import { cn } from '@/lib/utils';

interface RosterRow {
  _id: string;
  name: string;
  rollNumber: string;
  admissionNumber: string;
  morningStatus: AttendanceValue | null;
  afternoonStatus: AttendanceValue | null;
  leaveStatus: string | null;
  leaveReason: string | null;
}

interface LeaveRow {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  remarks?: string;
  studentId: { name: string; rollNumber: string; admissionNumber: string } | null;
  classId: { className: string; section: string } | null;
}

export default function StaffAttendancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [profileName, setProfileName] = useState('Educator');
  const [profileInitials, setProfileInitials] = useState('ED');
  const [tab, setTab] = useState<'rollcall' | 'leaves' | 'holidays'>('rollcall');

  const [classes, setClasses] = useState<IStaffClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState(searchParams.get('classId') || '');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [period, setPeriod] = useState<'morning' | 'afternoon' | 'both'>('morning');
  const [search, setSearch] = useState('');

  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceValue>>({});
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('PENDING');
  const [staffHolidays, setStaffHolidays] = useState<CalendarHolidayItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [staffAttendanceEnabled, setStaffAttendanceEnabled] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [holiday, setHoliday] = useState<{ title: string; holidayType: string } | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadClassesAndProfile = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) {
      router.push('/login/staff');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [profileRes, classesRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/classes`, { headers }),
      ]);

      if (profileRes.data?.staff) {
        const name = profileRes.data.staff.name || 'Educator';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      const list: IStaffClassItem[] = classesRes.data?.classes || [];
      setClasses(list);
      if (!selectedClassId && list.length > 0) {
        const preferred = list.find((c) => c.isAssignedToMe) || list[0];
        setSelectedClassId(preferred._id);
      }
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('staffToken');
        router.push('/login/staff');
      }
    }
  }, [router, selectedClassId]);

  const loadRoster = useCallback(async () => {
    if (!selectedClassId) {
      setIsLoading(false);
      return;
    }
    const token = localStorage.getItem('staffToken');
    if (!token) return;

    try {
      setIsLoading(true);
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/attendance`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          classId: selectedClassId,
          date,
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });

      const list: RosterRow[] = res.data?.roster || [];
      setRoster(list);
      setStaffAttendanceEnabled(res.data?.staffAttendanceEnabled !== false);
      setIsLocked(Boolean(res.data?.isLocked));
      setHoliday(res.data?.holiday || null);

      const nextDraft: Record<string, AttendanceValue> = {};
      for (const stu of list) {
        const existing =
          period === 'afternoon'
            ? stu.afternoonStatus || stu.morningStatus
            : stu.morningStatus || stu.afternoonStatus;
        nextDraft[stu._id] = existing || (stu.leaveStatus === 'APPROVED' ? 'ABSENT' : 'PRESENT');
      }
      setDraftStatuses(nextDraft);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load class attendance',
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedClassId, date, period, search]);

  const loadLeaves = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) return;

    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/leaves`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          status: leaveStatusFilter,
          ...(selectedClassId ? { classId: selectedClassId } : {}),
        },
      });
      setLeaves(res.data?.leaves || []);
    } catch (err) {
      console.error('Failed to load leaves', err);
    }
  }, [leaveStatusFilter, selectedClassId]);

  const loadStaffHolidays = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) return;
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/holidays`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStaffHolidays(res.data?.holidays || []);
    } catch (err) {
      console.error('Failed to load staff holidays', err);
    }
  }, []);

  useEffect(() => {
    loadClassesAndProfile();
  }, [loadClassesAndProfile]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (tab === 'rollcall') loadRoster();
      else if (tab === 'leaves') loadLeaves();
      else loadStaffHolidays();
    }, 200);
    return () => clearTimeout(t);
  }, [tab, loadRoster, loadLeaves, loadStaffHolidays]);

  const markAll = (value: AttendanceValue) => {
    const updated: Record<string, AttendanceValue> = {};
    for (const row of roster) {
      updated[row._id] = value;
    }
    setDraftStatuses(updated);
  };

  const handleSaveAttendance = async () => {
    const token = localStorage.getItem('staffToken');
    if (!token || !selectedClassId || roster.length === 0) return;

    try {
      setIsSaving(true);
      setFeedback(null);
      const records = roster.map((stu) => ({
        studentId: stu._id,
        status: draftStatuses[stu._id] || 'PRESENT',
      }));

      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/staff/attendance/bulk`,
        { classId: selectedClassId, date, period, records },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setFeedback({ type: 'success', text: res.data?.message || 'Attendance saved' });
      loadRoster();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save attendance',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReviewLeave = async (leaveId: string, status: 'APPROVED' | 'REJECTED') => {
    const token = localStorage.getItem('staffToken');
    if (!token) return;

    try {
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/staff/leaves/${leaveId}`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: `Leave ${status.toLowerCase()}` });
      loadLeaves();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update leave status',
      });
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={STAFF_NAV}
      searchPlaceholder="Search student attendance…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Classroom Attendance"
        subtitle="Record daily morning/afternoon attendance and review student leave requests"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={tab === 'rollcall' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTab('rollcall')}
            >
              <CalendarCheck className="mr-1.5 h-3.5 w-3.5" /> Roll-Call
            </Button>
            <Button
              variant={tab === 'leaves' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTab('leaves')}
            >
              <ClipboardCheck className="mr-1.5 h-3.5 w-3.5" /> Leave Requests
            </Button>
            <Button
              variant={tab === 'holidays' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTab('holidays')}
            >
              <CalendarDays className="mr-1.5 h-3.5 w-3.5" /> Holiday Calendar
            </Button>
          </div>
        }
      />

      {feedback && (
        <div
          className={cn(
            'mb-4 rounded-xl border p-3 text-sm',
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          )}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'rollcall' ? (
        <DashCard title="Daily Roll-Call" subtitle="Select class, date & session" icon={CalendarCheck}>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls._id} value={cls._id}>
                      {cls.className} - {cls.section}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label>Session</Label>
              <Select value={period} onValueChange={(v: 'morning' | 'afternoon' | 'both') => setPeriod(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="afternoon">Afternoon</SelectItem>
                  <SelectItem value="both">Both Sessions</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Search Student</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name or roll no…"
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {(!staffAttendanceEnabled || isLocked || Boolean(holiday)) && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
              {!staffAttendanceEnabled ? (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <div>
                <p className="font-semibold">
                  {holiday
                    ? `Declared Holiday: ${holiday.title}`
                    : !staffAttendanceEnabled
                    ? 'Staff Attendance Entry Disabled'
                    : 'Attendance Locked for Editing'}
                </p>
                <p className="text-xs opacity-90">
                  {holiday
                    ? 'Attendance Cell declared this date as a holiday. Roll-call marking is disabled.'
                    : !staffAttendanceEnabled
                    ? 'The Attendance Cell has turned OFF staff attendance permission. You can view records, but cannot submit or edit attendance.'
                    : 'Attendance for this class and date has been locked by Attendance Cell. Contact Attendance Cell dashboard to unlock before editing.'}
                </p>
              </div>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!staffAttendanceEnabled || isLocked || Boolean(holiday)}
                onClick={() => markAll('PRESENT')}
              >
                Mark All Present
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!staffAttendanceEnabled || isLocked || Boolean(holiday)}
                onClick={() => markAll('ABSENT')}
              >
                Mark All Absent
              </Button>
            </div>

            <Button
              onClick={handleSaveAttendance}
              disabled={isSaving || roster.length === 0 || !staffAttendanceEnabled || isLocked || Boolean(holiday)}
            >
              {isSaving ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Save Attendance ({roster.length})
            </Button>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading roster…</div>
          ) : roster.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No students found for this class.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="py-3 pr-4">Roll No</th>
                    <th className="py-3 pr-4">Student</th>
                    <th className="py-3 pr-4">Saved Status</th>
                    <th className="py-3 text-right">Mark Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {roster.map((stu) => {
                    const current = draftStatuses[stu._id] || 'PRESENT';
                    return (
                      <tr key={stu._id} className="hover:bg-accent/40">
                        <td className="py-3 pr-4 font-mono text-xs">{stu.rollNumber}</td>
                        <td className="py-3 pr-4">
                          <p className="font-medium">{stu.name}</p>
                          <p className="text-xs text-muted-foreground">{stu.admissionNumber}</p>
                          {stu.leaveStatus && (
                            <Badge className="mt-1 bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              Leave ({stu.leaveStatus}): {stu.leaveReason}
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted-foreground">
                          {stu.morningStatus ? `AM: ${stu.morningStatus}` : 'AM: —'} ·{' '}
                          {stu.afternoonStatus ? `PM: ${stu.afternoonStatus}` : 'PM: —'}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5">
                            {(['PRESENT', 'LATE', 'ABSENT'] as AttendanceValue[]).map((val) => (
                              <button
                                key={val}
                                type="button"
                                disabled={!staffAttendanceEnabled || isLocked || Boolean(holiday)}
                                onClick={() =>
                                  setDraftStatuses((prev) => ({ ...prev, [stu._id]: val }))
                                }
                                className={cn(
                                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50',
                                  current === val
                                    ? val === 'PRESENT'
                                      ? 'bg-emerald-500 text-white'
                                      : val === 'LATE'
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-rose-500 text-white'
                                    : 'text-muted-foreground hover:text-foreground'
                                )}
                              >
                                {val}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </DashCard>
      ) : tab === 'leaves' ? (
        <DashCard title="Student Leave Requests" subtitle="Approve or reject parent leave applications" icon={CheckCircle2}>
          <div className="mb-4 flex items-center gap-2">
            {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((st) => (
              <Button
                key={st}
                size="sm"
                variant={leaveStatusFilter === st ? 'default' : 'outline'}
                onClick={() => setLeaveStatusFilter(st)}
              >
                {st}
              </Button>
            ))}
          </div>

          {leaves.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No leave requests matching this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {leaves.map((lv) => (
                <div
                  key={lv._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface-2 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{lv.studentId?.name || 'Student'}</p>
                      <Badge variant="outline">
                        {lv.classId ? `${lv.classId.className}-${lv.classId.section}` : 'Class'}
                      </Badge>
                      <Badge>{lv.leaveType}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatUtcDate(lv.startDate)} → {formatUtcDate(lv.endDate)} · {lv.reason}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {lv.status === 'PENDING' ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10"
                          onClick={() => handleReviewLeave(lv._id, 'APPROVED')}
                        >
                          <Check className="mr-1 h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-rose-500/40 text-rose-600 hover:bg-rose-500/10"
                          onClick={() => handleReviewLeave(lv._id, 'REJECTED')}
                        >
                          <X className="mr-1 h-3.5 w-3.5" /> Reject
                        </Button>
                      </>
                    ) : (
                      <Badge
                        className={
                          lv.status === 'APPROVED'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : 'bg-rose-500/15 text-rose-600'
                        }
                      >
                        {lv.status}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      ) : (
        <DashCard
          title="School Holiday Calendar"
          subtitle="Declared non-working days across the academic calendar"
          icon={CalendarDays}
        >
          <HolidayCalendar holidays={staffHolidays} />
        </DashCard>
      )}
    </DashboardFrame>
  );
}
