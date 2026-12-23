'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Lock,
  Percent,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Unlock,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { useAiAccess } from '@/components/dashboard/use-ai-access';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { AreaTrend, BarTrend, DonutChart } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AttendanceAiChatbot, type AttendanceDashboardFilterPayload } from '@/components/dashboard/attendance/ai-overview';
import {
  ATTENDANCE_NAV,
  type IAttendanceAnalyticsData,
  type IAttendanceRecord,
  type IAttendanceReportRow,
  type IClassItem,
  type ILeaveRecord,
  type IRollCallClassItem,
  type RollCallStatus,
  getStatusBadgeClasses,
  getTodayDateInput,
} from '@/components/dashboard/attendance/attendance-shared';
import { cn } from '@/lib/utils';

type RangePreset = '7d' | '30d' | 'today' | 'all';

const RANGE_LABELS: Record<RangePreset, string> = {
  today: 'Today',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  all: 'All Time',
};

const EMPTY_OVERVIEW: IAttendanceAnalyticsData['overview'] = {
  totalRecords: 0,
  morningPresent: 0,
  morningAbsent: 0,
  morningLate: 0,
  afternoonPresent: 0,
  afternoonAbsent: 0,
  afternoonLate: 0,
  totalPresent: 0,
  totalAbsent: 0,
  totalLate: 0,
  totalSessions: 0,
  overallRate: 0,
  morningRate: 0,
  afternoonRate: 0,
};

const EMPTY_ANALYTICS: IAttendanceAnalyticsData = {
  overview: EMPTY_OVERVIEW,
  dailyTrend: [],
  classBreakdown: [],
};

function getPastDateInput(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getRollCallBadgeMeta(status: RollCallStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'COMPLETED':
      return {
        label: 'Completed',
        className:
          'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
      };
    case 'AM_DONE':
      return {
        label: 'AM Done',
        className: 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-400',
      };
    case 'PM_DONE':
      return {
        label: 'PM Done',
        className: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-700 dark:text-indigo-400',
      };
    case 'PARTIAL':
      return {
        label: 'Partial',
        className: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400',
      };
    case 'NO_STUDENTS':
      return {
        label: 'No Students',
        className: 'border-border bg-muted text-muted-foreground',
      };
    case 'PENDING':
    default:
      return {
        label: 'Pending',
        className: 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400',
      };
  }
}

export default function AttendanceDashboardPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Attendance Cell');
  const [profileInitials, setProfileInitials] = useState('AC');

  const [classes, setClasses] = useState<IClassItem[]>([]);
  const [rollCallClasses, setRollCallClasses] = useState<IRollCallClassItem[]>([]);
  const [todayRecords, setTodayRecords] = useState<IAttendanceRecord[]>([]);
  const [analytics, setAnalytics] = useState<IAttendanceAnalyticsData>(EMPTY_ANALYTICS);
  const [todayOverview, setTodayOverview] =
    useState<IAttendanceAnalyticsData['overview']>(EMPTY_OVERVIEW);
  const [reportRows, setReportRows] = useState<IAttendanceReportRow[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<ILeaveRecord[]>([]);
  const [pendingLeavesCount, setPendingLeavesCount] = useState(0);

  const [rangePreset, setRangePreset] = useState<RangePreset>('30d');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [trendMode, setTrendMode] = useState<'rate' | 'counts'>('rate');
  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const { aiEnabled } = useAiAccess('attendanceToken');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [staffAttendanceEnabled, setStaffAttendanceEnabled] = useState(true);
  const [dateLockedAll, setDateLockedAll] = useState(false);
  const [todayHoliday, setTodayHoliday] = useState<{ title: string; holidayType: string } | null>(
    null
  );
  const [isUpdatingControl, setIsUpdatingControl] = useState(false);

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) {
      router.push('/login/attendance');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const today = getTodayDateInput();

    const rangeParams: Record<string, string> = {};
    if (selectedClassId !== 'all') rangeParams.classId = selectedClassId;
    if (rangePreset === 'today') {
      rangeParams.startDate = today;
      rangeParams.endDate = today;
    } else if (rangePreset === '7d') {
      rangeParams.startDate = getPastDateInput(6);
      rangeParams.endDate = today;
    } else if (rangePreset === '30d') {
      rangeParams.startDate = getPastDateInput(29);
      rangeParams.endDate = today;
    }

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [
        profileRes,
        classesRes,
        rollCallRes,
        todayListRes,
        analyticsRes,
        todayAnalyticsRes,
        reportsRes,
        leavesRes,
      ] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/all/class`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/roll-call`, {
          headers,
          params: { date: today },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/all`, {
          headers,
          params: { date: today, limit: 100 },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/analytics`, {
          headers,
          params: rangeParams,
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/analytics`, {
          headers,
          params: { startDate: today, endDate: today },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/reports`, {
          headers,
          params: { ...rangeParams, limit: 100 },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/leave/get/all`, {
          headers,
          params: { status: 'PENDING', limit: 5 },
        }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Attendance Cell';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      setClasses(classesRes.data?.classes || []);
      setRollCallClasses(rollCallRes.data?.classes || []);
      setStaffAttendanceEnabled(rollCallRes.data?.staffAttendanceEnabled !== false);
      setDateLockedAll(Boolean(rollCallRes.data?.dateLockedAll));
      setTodayHoliday(rollCallRes.data?.holiday || null);
      setTodayRecords(todayListRes.data?.data?.attendance || []);
      setAnalytics(analyticsRes.data?.data || EMPTY_ANALYTICS);
      setTodayOverview(todayAnalyticsRes.data?.data?.overview || EMPTY_OVERVIEW);
      setReportRows(reportsRes.data?.data?.reports || []);
      setPendingLeaves(leavesRes.data?.data?.leaves || []);
      setPendingLeavesCount(leavesRes.data?.data?.stats?.pending || 0);
    } catch (error: any) {
      console.error('Failed to fetch attendance dashboard', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('attendanceToken');
        router.push('/login/attendance');
      } else {
        setErrorMsg(error.response?.data?.message || 'Failed to load dashboard analytics.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, rangePreset, selectedClassId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleToggleStaffPermission = async (enabled: boolean) => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;
    try {
      setIsUpdatingControl(true);
      setStaffAttendanceEnabled(enabled);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/attendance/staff-controls/permission`,
        { enabled },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error: any) {
      setStaffAttendanceEnabled(!enabled);
      setErrorMsg(error.response?.data?.message || 'Failed to update staff attendance permission.');
    } finally {
      setIsUpdatingControl(false);
    }
  };

  const handleToggleAttendanceLock = async (classId: string | null, nextLocked: boolean) => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;
    try {
      setIsUpdatingControl(true);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/attendance/staff-controls/lock`,
        {
          date: getTodayDateInput(),
          classId,
          isLocked: nextLocked,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchDashboard();
    } catch (error: any) {
      setErrorMsg(error.response?.data?.message || 'Failed to update attendance lock.');
    } finally {
      setIsUpdatingControl(false);
    }
  };

  const statusDonut = useMemo(
    () => [
      { name: 'Present', value: analytics.overview.totalPresent, fill: 'hsl(152 69% 45%)' },
      { name: 'Absent', value: analytics.overview.totalAbsent, fill: 'hsl(347 77% 58%)' },
      { name: 'Late', value: analytics.overview.totalLate, fill: 'hsl(38 92% 50%)' },
    ],
    [analytics.overview]
  );

  const sessionBarData = useMemo(
    () => [
      {
        session: 'Morning',
        present: analytics.overview.morningPresent,
        absent: analytics.overview.morningAbsent,
        late: analytics.overview.morningLate,
      },
      {
        session: 'Afternoon',
        present: analytics.overview.afternoonPresent,
        absent: analytics.overview.afternoonAbsent,
        late: analytics.overview.afternoonLate,
      },
    ],
    [analytics.overview]
  );

  const formattedTrend = useMemo(
    () =>
      analytics.dailyTrend.map((d) => ({
        ...d,
        shortDate: d.date.slice(5), // MM-DD for crisp chart axis
      })),
    [analytics.dailyTrend]
  );

  const unmarkedClassesCount = useMemo(
    () =>
      rollCallClasses.filter(
        (c) =>
          c.totalStudents > 0 &&
          (c.rollCallStatus === 'PENDING' || c.rollCallStatus === 'PARTIAL')
      ).length,
    [rollCallClasses]
  );

  const absentToday = useMemo(
    () =>
      todayRecords.filter(
        (rec) =>
          rec.session?.morning?.status === 'ABSENT' ||
          rec.session?.afternoon?.status === 'ABSENT'
      ),
    [todayRecords]
  );

  return (
    <DashboardFrame
      brandGradient="from-sky-500 to-indigo-400"
      portalLabel="Attendance Cell"
      navSections={ATTENDANCE_NAV}
      searchPlaceholder="Search students, attendance records…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        {
          title: `${todayOverview.totalAbsent} absent session marks today`,
          sub: `${todayOverview.totalRecords} students recorded`,
        },
        {
          title: `${pendingLeavesCount} pending leave requests`,
          sub: `${unmarkedClassesCount} classes unmarked today`,
        },
      ]}
      rightPanelLabel="AI Assistant"
      rightPanel={
        aiEnabled ? (
          <AttendanceAiChatbot
            profileName={profileName}
            analytics={analytics}
            todayOverview={todayOverview}
            rollCallClasses={rollCallClasses}
            atRiskStudents={reportRows}
            pendingLeavesCount={pendingLeavesCount}
            selectedClassId={selectedClassId}
            isLoadingDashboard={isLoading}
            externalTrigger={aiTrigger}
            onRefreshDashboard={fetchDashboard}
            onApplyFilter={(filter: AttendanceDashboardFilterPayload) => {
              if (filter.reset) {
                setSelectedClassId('all');
                setRangePreset('30d');
                return;
              }
              if (filter.classId) setSelectedClassId(filter.classId);
              if (filter.rangePreset) setRangePreset(filter.rangePreset);
            }}
          />
        ) : undefined
      }
    >
      <DashHeader
        title="Attendance Monitoring"
        subtitle="Live capture, multi-day analytics, and AI diagnostics across your school"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-border bg-surface-2 p-0.5">
              {(['today', '7d', '30d', 'all'] as RangePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRangePreset(preset)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    rangePreset === preset
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {RANGE_LABELS[preset]}
                </button>
              ))}
            </div>

            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger className="h-8 w-[160px] text-xs">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls._id} value={cls._id}>
                    {cls.className} - {cls.section}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchDashboard}
              disabled={isLoading}
            >
              <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', isLoading && 'animate-spin')} />
              Refresh
            </Button>

            <Button size="sm" onClick={() => router.push('/attendance')}>
              <Plus className="mr-1.5 h-4 w-4" /> Mark Attendance
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      {/* Main Content */}
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            index={0}
            label={`Rate (${RANGE_LABELS[rangePreset]})`}
            value={`${analytics.overview.overallRate}%`}
            delta={`${analytics.overview.totalSessions} sessions`}
            icon={Percent}
            accent="from-sky-500 to-indigo-400"
          />
          <StatCard
            index={1}
            label="Present Today"
            value={String(todayOverview.totalPresent)}
            delta={`${todayOverview.overallRate}% rate`}
            icon={UserCheck}
            accent="from-emerald-500 to-teal-400"
          />
          <StatCard
            index={2}
            label="Absent Today"
            value={String(todayOverview.totalAbsent)}
            delta={`${todayOverview.totalLate} late`}
            trend="down"
            icon={XCircle}
            accent="from-rose-500 to-orange-400"
          />
          <StatCard
            index={3}
            label="Pending Leaves"
            value={String(pendingLeavesCount)}
            delta={`${unmarkedClassesCount} classes unmarked`}
            icon={ClipboardList}
            accent="from-amber-500 to-yellow-400"
          />
        </div>

        {/* School Attendance Summary Card (with "Dive deeper with AI" trigger) */}
        <DashCard
          title="School attendance summary"
          subtitle={`Automated briefing for ${RANGE_LABELS[rangePreset].toLowerCase()}`}
          icon={Sparkles}
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isLoading ? (
              'Compiling live attendance, class roll-call, and leave metrics…'
            ) : analytics.overview.totalSessions === 0 ? (
              `No attendance sessions have been recorded for ${RANGE_LABELS[rangePreset].toLowerCase()} yet. Start taking roll call to populate daily trends and AI insights.`
            ) : (
              <>
                School-wide attendance stands at{' '}
                <span className="font-semibold text-foreground">
                  {analytics.overview.overallRate}%
                </span>{' '}
                across {analytics.overview.totalRecords} student-day records ({analytics.overview.totalPresent}{' '}
                present, {analytics.overview.totalAbsent} absent, and {analytics.overview.totalLate} late
                session marks). Morning attendance averages{' '}
                <span className="font-semibold text-foreground">
                  {analytics.overview.morningRate}%
                </span>{' '}
                compared to{' '}
                <span className="font-semibold text-foreground">
                  {analytics.overview.afternoonRate}%
                </span>{' '}
                in the afternoon, while{' '}
                <span className="font-semibold text-foreground">{unmarkedClassesCount}</span> active
                class(es) still need today&apos;s roll call completed.
              </>
            )}
          </p>

          {aiEnabled && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full border-indigo-500/30 bg-indigo-500/5 text-xs hover:bg-indigo-500/10"
                onClick={() =>
                  setAiTrigger({
                    id: Date.now(),
                    prompt:
                      'Give me a full summary of attendance today, lowest performing classes, at-risk students, and pending leaves.',
                  })
                }
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-indigo-500" />
                Dive deeper with AI
              </Button>
            </div>
          )}
        </DashCard>

        {/* Primary Graphs Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="Attendance Trend"
            subtitle={`${RANGE_LABELS[rangePreset]} daily performance`}
            icon={TrendingUp}
            className="lg:col-span-2"
            action={
              <div className="flex rounded-lg border border-border bg-surface-2 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTrendMode('rate')}
                  className={cn(
                    'rounded-md px-2 py-1 font-medium transition-colors',
                    trendMode === 'rate'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Rate %
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode('counts')}
                  className={cn(
                    'rounded-md px-2 py-1 font-medium transition-colors',
                    trendMode === 'counts'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Counts
                </button>
              </div>
            }
          >
            {formattedTrend.length === 0 ? (
              <div className="flex h-[240px] flex-col items-center justify-center text-center text-sm text-muted-foreground">
                <TrendingUp className="mb-2 h-8 w-8 text-muted-foreground/50" />
                <p>
                  {isLoading
                    ? 'Loading trend analytics...'
                    : 'No attendance records in this date range.'}
                </p>
              </div>
            ) : trendMode === 'rate' ? (
              <AreaTrend
                data={formattedTrend}
                xKey="shortDate"
                series={[
                  { key: 'rate', color: 'hsl(210 80% 50%)', name: 'Attendance Rate (%)' },
                ]}
                height={240}
              />
            ) : (
              <AreaTrend
                data={formattedTrend}
                xKey="shortDate"
                series={[
                  { key: 'present', color: 'hsl(152 69% 45%)', name: 'Present' },
                  { key: 'absent', color: 'hsl(347 77% 58%)', name: 'Absent' },
                  { key: 'late', color: 'hsl(38 92% 50%)', name: 'Late' },
                ]}
                height={240}
              />
            )}
          </DashCard>

          <DashCard
            title="Status Distribution"
            subtitle={RANGE_LABELS[rangePreset]}
            icon={Clock}
          >
            {analytics.overview.totalSessions === 0 ? (
              <div className="flex h-[240px] flex-col items-center justify-center text-center text-sm text-muted-foreground">
                <CalendarCheck className="mb-2 h-8 w-8 text-muted-foreground/50" />
                <p>No session marks yet.</p>
                <Button
                  variant="link"
                  size="sm"
                  className="mt-1"
                  onClick={() => router.push('/attendance')}
                >
                  Mark attendance
                </Button>
              </div>
            ) : (
              <div>
                <DonutChart data={statusDonut} height={190} />
                <div className="mt-2 grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-center text-xs">
                  <div>
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {analytics.overview.totalPresent}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Present</p>
                  </div>
                  <div>
                    <p className="font-semibold text-rose-600 dark:text-rose-400">
                      {analytics.overview.totalAbsent}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Absent</p>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-600 dark:text-amber-400">
                      {analytics.overview.totalLate}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Late</p>
                  </div>
                </div>
              </div>
            )}
          </DashCard>
        </div>

        {/* Secondary Graphs Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="Class-wise Comparison"
            subtitle="Present, absent & late marks by class"
            icon={BarChart3}
            className="lg:col-span-2"
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/attendance/analytics')}
              >
                Deep dive <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            }
          >
            {analytics.classBreakdown.length === 0 ? (
              <div className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading class metrics...' : 'No class data for this range.'}
              </div>
            ) : (
              <BarTrend
                data={analytics.classBreakdown}
                xKey="label"
                series={[
                  { key: 'present', color: 'hsl(152 69% 45%)', name: 'Present' },
                  { key: 'absent', color: 'hsl(347 77% 58%)', name: 'Absent' },
                  { key: 'late', color: 'hsl(38 92% 50%)', name: 'Late' },
                ]}
                height={230}
              />
            )}
          </DashCard>

          <DashCard
            title="Morning vs Afternoon"
            subtitle="Session split comparison"
            icon={CalendarCheck}
          >
            {analytics.overview.totalSessions === 0 ? (
              <div className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading...' : 'No session split data yet.'}
              </div>
            ) : (
              <BarTrend
                data={sessionBarData}
                xKey="session"
                series={[
                  { key: 'present', color: 'hsl(152 69% 45%)', name: 'Present' },
                  { key: 'absent', color: 'hsl(347 77% 58%)', name: 'Absent' },
                  { key: 'late', color: 'hsl(38 92% 50%)', name: 'Late' },
                ]}
                height={230}
              />
            )}
          </DashCard>
        </div>

        {/* Operational Row: Today's Class Roll Call + Absentee Table */}
        <DashCard
          title="Today's Class Roll-Call Status"
          subtitle="Track morning/afternoon completion, toggle staff permission, and lock class attendance"
          icon={BookOpen}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs">
                <ShieldCheck className={cn('h-3.5 w-3.5', staffAttendanceEnabled ? 'text-emerald-500' : 'text-rose-500')} />
                <span className="font-medium">Staff Permission</span>
                <Switch
                  checked={staffAttendanceEnabled}
                  onCheckedChange={handleToggleStaffPermission}
                  disabled={isUpdatingControl}
                  aria-label="Toggle staff attendance permission"
                />
                <Badge
                  variant="outline"
                  className={cn(
                    'text-[10px]',
                    staffAttendanceEnabled
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  )}
                >
                  {staffAttendanceEnabled ? 'ON' : 'OFF'}
                </Badge>
              </div>
              <Button
                variant={dateLockedAll ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingControl}
                onClick={() => handleToggleAttendanceLock(null, !dateLockedAll)}
              >
                {dateLockedAll ? (
                  <>
                    <Unlock className="mr-1.5 h-3.5 w-3.5" /> Unlock All Today
                  </>
                ) : (
                  <>
                    <Lock className="mr-1.5 h-3.5 w-3.5" /> Lock All Today
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={() => router.push('/attendance')}>
                Open Roll Call
              </Button>
            </div>
          }
        >
          {todayHoliday && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs text-indigo-700 dark:text-indigo-300">
              <span>
                <strong>Declared Holiday Today:</strong> {todayHoliday.title} ({todayHoliday.holidayType.replace(/_/g, ' ')}). Attendance marking is paused.
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => router.push('/attendance/holidays')}
              >
                Manage Holidays
              </Button>
            </div>
          )}
          {isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading classes...</p>
          ) : rollCallClasses.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No classes found for this school.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {rollCallClasses.map((cls) => {
                const badge = getRollCallBadgeMeta(cls.rollCallStatus);
                const amComplete =
                  cls.totalStudents > 0 && cls.morningMarkedCount >= cls.totalStudents;
                const pmComplete =
                  cls.totalStudents > 0 && cls.afternoonMarkedCount >= cls.totalStudents;
                const amPartial = !amComplete && cls.morningMarkedCount > 0;
                const pmPartial = !pmComplete && cls.afternoonMarkedCount > 0;

                return (
                  <div
                    key={cls._id}
                    className="flex flex-col justify-between rounded-xl border border-border bg-surface-2 p-3.5 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">
                          {cls.className} - {cls.section}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {cls.staffId?.name || 'Unassigned'} · {cls.totalStudents} student
                          {cls.totalStudents === 1 ? '' : 's'}
                        </p>
                      </div>
                      <Badge variant="outline" className={badge.className}>
                        {badge.label}
                      </Badge>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px]">
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <CheckCircle2
                            className={cn(
                              'h-3.5 w-3.5',
                              amComplete
                                ? 'text-emerald-500'
                                : amPartial
                                  ? 'text-amber-500'
                                  : 'text-muted-foreground/40'
                            )}
                          />
                          AM {cls.morningMarkedCount}/{cls.totalStudents}
                        </span>
                        <span className="flex items-center gap-1">
                          <CheckCircle2
                            className={cn(
                              'h-3.5 w-3.5',
                              pmComplete
                                ? 'text-emerald-500'
                                : pmPartial
                                  ? 'text-amber-500'
                                  : 'text-muted-foreground/40'
                            )}
                          />
                          PM {cls.afternoonMarkedCount}/{cls.totalStudents}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isUpdatingControl || dateLockedAll}
                          onClick={() => handleToggleAttendanceLock(cls._id, !cls.isLocked)}
                          title={
                            dateLockedAll
                              ? 'All classes locked for today'
                              : cls.isLocked
                                ? 'Unlock class for staff editing'
                                : 'Lock class for staff editing'
                          }
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium transition-colors',
                            cls.isLocked
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'border-border bg-card text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {cls.isLocked ? (
                            <>
                              <Lock className="h-3 w-3" /> Locked
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3" /> Unlocked
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => router.push(`/attendance?classId=${cls._id}`)}
                          className="font-semibold text-primary hover:underline"
                        >
                          {cls.markedDocs > 0 ? 'Update' : 'Mark'} →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DashCard>

        <DashCard
          title="Absent Students Today"
          subtitle="Morning or afternoon absences flagged for follow-up"
          icon={Users}
          action={
            <Button variant="outline" size="sm" onClick={() => router.push('/attendance/reports')}>
              View Reports
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 pr-3 font-medium whitespace-nowrap">Student</th>
                  <th className="px-3 py-3 font-medium whitespace-nowrap">Class</th>
                  <th className="px-3 py-3 font-medium whitespace-nowrap">Morning</th>
                  <th className="py-3 pl-3 font-medium whitespace-nowrap">Afternoon</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      Loading today&apos;s attendance...
                    </td>
                  </tr>
                ) : absentToday.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      No absentees recorded today.
                    </td>
                  </tr>
                ) : (
                  absentToday.slice(0, 8).map((rec) => (
                    <tr key={rec._id} className="border-b border-border/50 last:border-0">
                      <td className="py-3 pr-3 font-medium whitespace-nowrap">
                        {rec.studentId?.name || 'Unknown Student'}
                        {rec.studentId?.rollNumber ? (
                          <span className="ml-2 text-xs text-muted-foreground">
                            #{rec.studentId.rollNumber}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                        {rec.classId
                          ? `${rec.classId.className} - ${rec.classId.section}`
                          : '—'}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={getStatusBadgeClasses(rec.session?.morning?.status)}
                        >
                          {rec.session?.morning?.status || '—'}
                        </Badge>
                      </td>
                      <td className="py-3 pl-3 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={getStatusBadgeClasses(rec.session?.afternoon?.status)}
                        >
                          {rec.session?.afternoon?.status || '—'}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
