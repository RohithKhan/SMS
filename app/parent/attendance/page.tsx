'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CalendarCheck, Loader2, Plus, Send, X } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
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
  PARENT_NAV,
  formatUtcDate,
  getStoredChildId,
} from '@/components/dashboard/parent/parent-shared';

interface AttendanceRecordRow {
  _id: string;
  date: string;
  session?: {
    morning?: { status: string };
    afternoon?: { status: string };
  };
}

interface LeaveRow {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  remarks?: string;
}

export default function ParentAttendancePage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [childName, setChildName] = useState('');
  const [studentId, setStudentId] = useState(() => getStoredChildId());

  const [records, setRecords] = useState<AttendanceRecordRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [holidays, setHolidays] = useState<
    Array<{ _id: string; title: string; startDate: string; endDate: string; holidayType: string }>
  >([]);
  const [summary, setSummary] = useState({ present: 0, absent: 0, late: 0, total: 0, rate: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState('SICK');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    const token = localStorage.getItem('parentToken');
    if (!token) {
      router.push('/login/parent');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (studentId) params.studentId = studentId;

    try {
      setIsLoading(true);
      const [profileRes, attRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/profile`, { headers, params }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/attendance`, { headers, params }),
      ]);

      if (profileRes.data?.profile?.name) {
        const n = profileRes.data.profile.name;
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      if (attRes.data?.activeChild) {
        setChildName(attRes.data.activeChild.name);
        setStudentId(attRes.data.activeChild._id);
      }

      setRecords(attRes.data?.records || []);
      setLeaves(attRes.data?.leaves || []);
      setHolidays(attRes.data?.holidays || []);
      setSummary(attRes.data?.summary || { present: 0, absent: 0, late: 0, total: 0, rate: 0 });
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('parentToken');
        router.push('/login/parent');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, studentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('parentToken');
    if (!token) return;

    try {
      setIsSubmittingLeave(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/parent/leave`,
        { studentId, leaveType, startDate, endDate, reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLeaveModalOpen(false);
      setReason('');
      setFeedback({ type: 'success', text: 'Leave application submitted for review.' });
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit leave request',
      });
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-orange-500 to-amber-400"
      portalLabel="Parent Portal"
      navSections={PARENT_NAV}
      searchPlaceholder="Search attendance…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Attendance & Leave"
        subtitle={childName ? `Daily attendance logs & leave requests for ${childName}` : 'Attendance history'}
        actions={
          <Button size="sm" onClick={() => setLeaveModalOpen(true)} disabled={!studentId}>
            <Plus className="mr-1.5 h-4 w-4" /> Apply Leave
          </Button>
        }
      />

      {feedback && (
        <div
          className={`mb-4 rounded-xl border p-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <StatCard
          index={0}
          label="Attendance Rate"
          value={`${summary.rate}%`}
          delta={`${summary.total} logged days`}
          icon={CalendarCheck}
          accent="from-orange-500 to-amber-400"
        />
        <StatCard
          index={1}
          label="Present Days"
          value={String(summary.present)}
          delta="On time"
          icon={CalendarCheck}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Late Arrivals"
          value={String(summary.late)}
          delta="Recorded late"
          icon={CalendarCheck}
          accent="from-amber-500 to-yellow-400"
        />
        <StatCard
          index={3}
          label="Absences"
          value={String(summary.absent)}
          delta="Total absent"
          trend={summary.absent > 0 ? 'down' : 'up'}
          icon={CalendarCheck}
          accent="from-rose-500 to-orange-400"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <DashCard title="Daily Attendance Log" subtitle="Morning & afternoon roll-call" icon={CalendarCheck} className="lg:col-span-2">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading attendance…</div>
          ) : records.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No attendance records logged yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Morning</th>
                    <th className="py-3">Afternoon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {records.map((rec) => (
                    <tr key={rec._id}>
                      <td className="py-3 pr-4 font-medium">{formatUtcDate(rec.date)}</td>
                      <td className="py-3 pr-4">
                        <Badge variant="outline">{rec.session?.morning?.status || '—'}</Badge>
                      </td>
                      <td className="py-3">
                        <Badge variant="outline">{rec.session?.afternoon?.status || '—'}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashCard>

        <div className="space-y-4">
        <DashCard title="Leave Requests" subtitle="Submitted applications" icon={CalendarCheck}>
          {leaves.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No leave requests submitted.
            </div>
          ) : (
            <div className="space-y-3">
              {leaves.map((lv) => (
                <div key={lv._id} className="rounded-xl border border-border bg-surface-2 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{lv.leaveType}</span>
                    <Badge
                      className={
                        lv.status === 'APPROVED'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : lv.status === 'REJECTED'
                          ? 'bg-rose-500/15 text-rose-600'
                          : 'bg-amber-500/15 text-amber-600'
                      }
                    >
                      {lv.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {formatUtcDate(lv.startDate)} → {formatUtcDate(lv.endDate)}
                  </p>
                  <p className="mt-1 text-foreground">{lv.reason}</p>
                </div>
              ))}
            </div>
          )}
        </DashCard>

        <DashCard title="School Holidays" subtitle="Declared non-working days" icon={CalendarCheck}>
          {holidays.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No school holidays declared.
            </div>
          ) : (
            <div className="space-y-2.5">
              {holidays.slice(0, 8).map((h) => (
                <div key={h._id} className="rounded-xl border border-border bg-surface-2 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{h.title}</span>
                    <Badge variant="outline">{h.holidayType.replace(/_/g, ' ')}</Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {formatUtcDate(h.startDate)}
                    {h.startDate !== h.endDate ? ` → ${formatUtcDate(h.endDate)}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
        </div>
      </div>

      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Apply for Student Leave</h2>
              <button type="button" onClick={() => setLeaveModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Leave Type</Label>
                <Select value={leaveType} onValueChange={setLeaveType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SICK">SICK</SelectItem>
                    <SelectItem value="MEDICAL">MEDICAL</SelectItem>
                    <SelectItem value="FAMILY">FAMILY</SelectItem>
                    <SelectItem value="PERSONAL">PERSONAL</SelectItem>
                    <SelectItem value="OTHER">OTHER</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Start Date</Label>
                  <Input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>End Date</Label>
                  <Input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Reason</Label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Briefly explain reason for absence…"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setLeaveModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmittingLeave}>
                  {isSubmittingLeave ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-4 w-4" />
                  )}
                  Submit Leave
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
