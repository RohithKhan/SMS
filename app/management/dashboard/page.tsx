'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Download,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Percent,
  PieChart as PieIcon,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { useAiAccess } from '@/components/dashboard/use-ai-access';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { AreaTrend, BarTrend, DonutChart } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ManagementAiChatbot,
  type ManagementDashboardFilterPayload,
  type ManagementOverviewMetrics,
} from '@/components/dashboard/management/management-ai-chatbot';
import { cn } from '@/lib/utils';

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/management/dashboard' },
      { label: 'Classes', icon: BookOpen, href: '/management/dashboard/class' },
      { label: 'Students', icon: GraduationCap, href: '/management/dashboard/student' },
      { label: 'Staff', icon: Users, href: '/management/dashboard/staff' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Departments', icon: Briefcase, href: '/management/dashboard/departments' },
      { label: 'Reports', icon: FileText, href: '/management/dashboard/reports' },
      { label: 'Settings', icon: Settings, href: '/management/dashboard/settings' },
    ],
  },
];

type RangePreset = '7d' | '30d' | 'today' | 'all';

const RANGE_LABELS: Record<RangePreset, string> = {
  today: 'Today',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  all: 'All Time',
};

interface SchoolInfo {
  _id: string;
  schoolName: string;
  schoolCode: string;
  schoolType?: string;
  status?: string;
}

interface ClassDistItem {
  _id: string;
  className: string;
  section: string;
  label: string;
  teacherName: string;
  hasTeacher: boolean;
  studentCount: number;
  present: number;
  absent: number;
  late: number;
  attendanceRate: number;
}

interface StaffRoleItem {
  role: string;
  label: string;
  count: number;
  activeCount: number;
  blockedCount: number;
}

interface RecentStudentItem {
  _id: string;
  name: string;
  admissionNumber: string;
  rollNumber: string;
  status: string;
  gender?: string;
  classId?: {
    _id: string;
    className: string;
    section: string;
  } | null;
}

interface TrendPoint {
  date: string;
  present: number;
  absent: number;
  late: number;
  totalSessions: number;
  rate: number;
}

const EMPTY_OVERVIEW: ManagementOverviewMetrics = {
  totalStudents: 0,
  activeStudents: 0,
  inactiveStudents: 0,
  maleStudents: 0,
  femaleStudents: 0,
  otherStudents: 0,
  totalClasses: 0,
  assignedClasses: 0,
  unassignedClasses: 0,
  totalStaff: 0,
  activeStaff: 0,
  blockedStaff: 0,
  attendanceRate: 0,
  todayAttendanceRate: 0,
  todayAttendanceRecords: 0,
  morningRate: 0,
  afternoonRate: 0,
  totalPresent: 0,
  totalAbsent: 0,
  totalLate: 0,
  totalSessions: 0,
  pendingLeaves: 0,
  approvedLeaves: 0,
  rejectedLeaves: 0,
};

function getTodayDateInput(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPastDateInput(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ManagementDashboard() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');

  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const [overview, setOverview] = useState<ManagementOverviewMetrics>(EMPTY_OVERVIEW);
  const [attendanceTrend, setAttendanceTrend] = useState<TrendPoint[]>([]);
  const [classDistribution, setClassDistribution] = useState<ClassDistItem[]>([]);
  const [allClasses, setAllClasses] = useState<Array<{ _id: string; className: string; section: string }>>([]);
  const [staffByRole, setStaffByRole] = useState<StaffRoleItem[]>([]);
  const [recentStudents, setRecentStudents] = useState<RecentStudentItem[]>([]);

  const [rangePreset, setRangePreset] = useState<RangePreset>('30d');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [trendMode, setTrendMode] = useState<'rate' | 'counts'>('rate');
  const [classChartMode, setClassChartMode] = useState<'students' | 'attendance'>('students');
  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const { aiEnabled } = useAiAccess('managementToken');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('managementToken');
    if (!token) {
      router.push('/login/management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const today = getTodayDateInput();
    const params: Record<string, string> = {};

    if (selectedClassId !== 'all') params.classId = selectedClassId;
    if (rangePreset === 'today') {
      params.startDate = today;
      params.endDate = today;
    } else if (rangePreset === '7d') {
      params.startDate = getPastDateInput(6);
      params.endDate = today;
    } else if (rangePreset === '30d') {
      params.startDate = getPastDateInput(29);
      params.endDate = today;
    }

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, analyticsRes, classesRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/management/dashboard/analytics`, {
          headers,
          params,
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/class`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Management';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      if (classesRes.data?.classes) {
        setAllClasses(classesRes.data.classes);
      }

      const data = analyticsRes.data?.data;
      if (data) {
        setSchool(data.school || null);
        setOverview(data.overview || EMPTY_OVERVIEW);
        setAttendanceTrend(data.attendanceTrend || []);
        setClassDistribution(data.classDistribution || []);
        setStaffByRole(data.staffByRole || []);
        setRecentStudents(data.recentStudents || []);
      }
    } catch (error: any) {
      console.error('Failed to fetch management dashboard', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('managementToken');
        router.push('/login/management');
      } else {
        setErrorMsg(error.response?.data?.message || 'Failed to load management analytics.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, rangePreset, selectedClassId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const formattedTrend = useMemo(
    () =>
      attendanceTrend.map((d) => ({
        ...d,
        shortDate: d.date.slice(5),
      })),
    [attendanceTrend]
  );

  const classChartData = useMemo(
    () =>
      classDistribution.map((c) => ({
        label: c.label,
        studentCount: c.studentCount,
        present: c.present,
        absent: c.absent,
        late: c.late,
      })),
    [classDistribution]
  );

  const staffChartData = useMemo(
    () =>
      staffByRole.map((r) => ({
        label: r.label,
        activeCount: r.activeCount,
        count: r.count,
      })),
    [staffByRole]
  );

  const genderDonut = useMemo(
    () => [
      { name: 'Male', value: overview.maleStudents, fill: 'hsl(210 80% 50%)' },
      { name: 'Female', value: overview.femaleStudents, fill: 'hsl(335 78% 58%)' },
      ...(overview.otherStudents > 0
        ? [{ name: 'Other', value: overview.otherStudents, fill: 'hsl(38 92% 50%)' }]
        : []),
    ],
    [overview]
  );

  const handleExportSummary = () => {
    if (classDistribution.length === 0) return;

    const headers = [
      'Class',
      'Section',
      'Teacher',
      'Students',
      'Present Marks',
      'Absent Marks',
      'Late Marks',
      'Attendance Rate (%)',
    ];
    const rows = classDistribution.map((c) => [
      `"${c.className}"`,
      `"${c.section}"`,
      `"${c.teacherName}"`,
      c.studentCount,
      c.present,
      c.absent,
      c.late,
      c.attendanceRate,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `management-summary-${getTodayDateInput()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-amber-500 to-orange-400"
      portalLabel="Management"
      navSections={NAV}
      searchPlaceholder="Search performance metrics, classes…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        {
          title: `${overview.unassignedClasses} unassigned class(es)`,
          sub: `${overview.totalClasses} total classes`,
        },
        {
          title: `${overview.pendingLeaves} pending leave requests`,
          sub: `${overview.todayAttendanceRate}% today's attendance`,
        },
      ]}
      rightPanelLabel="AI Assistant"
      rightPanel={
        aiEnabled ? (
          <ManagementAiChatbot
            profileName={profileName}
            schoolName={school?.schoolName}
            overview={overview}
            isLoadingDashboard={isLoading}
            externalTrigger={aiTrigger}
            onRefreshDashboard={fetchDashboard}
            onApplyFilter={(filter: ManagementDashboardFilterPayload) => {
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
        title="Management Command Center"
        subtitle={
          school
            ? `${school.schoolName} (${school.schoolCode}) · Live institutional analytics`
            : 'Strategic oversight across students, classes, staff, and attendance'
        }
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
              <SelectTrigger className="h-8 w-[155px] text-xs">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {allClasses.map((cls) => (
                  <SelectItem key={cls._id} value={cls._id}>
                    {cls.className} - {cls.section}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
              <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', isLoading && 'animate-spin')} />
              Refresh
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportSummary}
              disabled={classDistribution.length === 0}
            >
              <Download className="mr-1.5 h-4 w-4" /> Export
            </Button>

            <Button size="sm" onClick={() => router.push('/management/dashboard/student')}>
              <Plus className="mr-1.5 h-4 w-4" /> Manage Students
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="space-y-4">
        {/* 4 Live KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            index={0}
            label="Total Students"
            value={String(overview.totalStudents)}
            delta={`${overview.activeStudents} active`}
            icon={GraduationCap}
            accent="from-amber-500 to-orange-400"
          />
          <StatCard
            index={1}
            label="Total Staff"
            value={String(overview.totalStaff)}
            delta={`${overview.activeStaff} active`}
            icon={Users}
            accent="from-orange-500 to-amber-400"
          />
          <StatCard
            index={2}
            label="Active Classes"
            value={String(overview.totalClasses)}
            delta={
              overview.unassignedClasses > 0
                ? `${overview.unassignedClasses} unassigned`
                : 'All assigned'
            }
            trend={overview.unassignedClasses > 0 ? 'down' : 'up'}
            icon={BookOpen}
            accent="from-amber-500 to-yellow-400"
          />
          <StatCard
            index={3}
            label={`Attendance (${RANGE_LABELS[rangePreset]})`}
            value={`${overview.attendanceRate}%`}
            delta={`Today: ${overview.todayAttendanceRate}%`}
            icon={Percent}
            accent="from-emerald-500 to-teal-400"
          />
        </div>

        {/* Executive Summary Card with "Dive deeper with AI" */}
        <DashCard
          title="Institutional executive summary"
          subtitle={`Live overview for ${RANGE_LABELS[rangePreset].toLowerCase()}`}
          icon={Sparkles}
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isLoading ? (
              'Aggregating live student enrollment, class staffing, attendance trends, and leave queues…'
            ) : (
              <>
                {school?.schoolName || 'Your institution'} currently has{' '}
                <span className="font-semibold text-foreground">{overview.totalStudents}</span>{' '}
                enrolled student(s) ({overview.activeStudents} active) across{' '}
                <span className="font-semibold text-foreground">{overview.totalClasses}</span>{' '}
                class(es), supported by{' '}
                <span className="font-semibold text-foreground">{overview.totalStaff}</span> staff
                member(s). Attendance averages{' '}
                <span className="font-semibold text-foreground">{overview.attendanceRate}%</span>{' '}
                (Morning {overview.morningRate}% · Afternoon {overview.afternoonRate}%), while{' '}
                <span className="font-semibold text-foreground">
                  {overview.unassignedClasses}
                </span>{' '}
                class(es) await teacher assignment and{' '}
                <span className="font-semibold text-foreground">{overview.pendingLeaves}</span>{' '}
                leave request(s) remain pending.
              </>
            )}
          </p>

          {aiEnabled && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full border-amber-500/30 bg-amber-500/5 text-xs hover:bg-amber-500/10"
                onClick={() =>
                  setAiTrigger({
                    id: Date.now(),
                    prompt:
                      'Give me a complete executive briefing on student enrollment, class assignments, staff distribution, and attendance performance.',
                  })
                }
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                Dive deeper with AI
              </Button>
            </div>
          )}
        </DashCard>

        {/* Primary Graphs Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="Attendance & Engagement Trend"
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
              <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading trend data...' : 'No attendance trend data in this period.'}
              </div>
            ) : trendMode === 'rate' ? (
              <AreaTrend
                data={formattedTrend}
                xKey="shortDate"
                series={[
                  { key: 'rate', color: 'hsl(35 85% 50%)', name: 'Attendance Rate (%)' },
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

          <DashCard title="Student Demographics" subtitle="Enrollment gender split" icon={PieIcon}>
            {overview.totalStudents === 0 ? (
              <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading...' : 'No student records yet.'}
              </div>
            ) : (
              <div>
                <DonutChart data={genderDonut} height={190} />
                <div className="mt-2 grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-center text-xs">
                  <div>
                    <p className="font-semibold text-sky-600 dark:text-sky-400">
                      {overview.maleStudents}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Male</p>
                  </div>
                  <div>
                    <p className="font-semibold text-pink-600 dark:text-pink-400">
                      {overview.femaleStudents}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Female</p>
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {overview.activeStudents}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Active</p>
                  </div>
                </div>
              </div>
            )}
          </DashCard>
        </div>

        {/* Secondary Graphs Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="Class Capacity & Attendance"
            subtitle="Per-class enrollment and attendance distribution"
            icon={BarChart3}
            className="lg:col-span-2"
            action={
              <div className="flex rounded-lg border border-border bg-surface-2 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setClassChartMode('students')}
                  className={cn(
                    'rounded-md px-2 py-1 font-medium transition-colors',
                    classChartMode === 'students'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Students
                </button>
                <button
                  type="button"
                  onClick={() => setClassChartMode('attendance')}
                  className={cn(
                    'rounded-md px-2 py-1 font-medium transition-colors',
                    classChartMode === 'attendance'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Attendance
                </button>
              </div>
            }
          >
            {classDistribution.length === 0 ? (
              <div className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading class metrics...' : 'No classes created yet.'}
              </div>
            ) : classChartMode === 'students' ? (
              <BarTrend
                data={classChartData}
                xKey="label"
                series={[
                  { key: 'studentCount', color: 'hsl(35 85% 50%)', name: 'Enrolled Students' },
                ]}
                height={230}
              />
            ) : (
              <BarTrend
                data={classChartData}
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

          <DashCard title="Staff by Role" subtitle="Active vs total staff distribution" icon={Briefcase}>
            {staffChartData.length === 0 ? (
              <div className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading staff roles...' : 'No staff records yet.'}
              </div>
            ) : (
              <BarTrend
                data={staffChartData}
                xKey="label"
                layout="vertical"
                series={[
                  { key: 'activeCount', color: 'hsl(35 85% 50%)', name: 'Active' },
                  { key: 'count', color: 'hsl(27 87% 65%)', name: 'Total' },
                ]}
                height={230}
              />
            )}
          </DashCard>
        </div>

        {/* Operational Tables Row */}
        <div className="grid gap-4 2xl:grid-cols-2">
          <DashCard
            title="Classes & Teacher Assignments"
            subtitle="Enrollment, assigned teacher, and attendance rate"
            icon={BookOpen}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/management/dashboard/class')}
              >
                All Classes <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Class</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Teacher</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Students</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        Loading classes...
                      </td>
                    </tr>
                  ) : classDistribution.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        No classes found.
                      </td>
                    </tr>
                  ) : (
                    classDistribution.slice(0, 6).map((cls) => (
                      <tr
                        key={cls._id}
                        onClick={() => router.push(`/management/dashboard/class/${cls._id}`)}
                        className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                      >
                        <td className="py-3 pr-3 font-medium whitespace-nowrap">{cls.label}</td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {cls.hasTeacher ? (
                            <span className="text-muted-foreground">{cls.teacherName}</span>
                          ) : (
                            <Badge
                              variant="outline"
                              className="border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            >
                              Unassigned
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-3 font-medium whitespace-nowrap">{cls.studentCount}</td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <Badge variant="secondary">{cls.attendanceRate}%</Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </DashCard>

          <DashCard
            title="Recent Student Enrollments"
            subtitle="Latest students added to the directory"
            icon={GraduationCap}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/management/dashboard/student')}
              >
                All Students <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Student</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Adm No</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Class</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        Loading students...
                      </td>
                    </tr>
                  ) : recentStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        No students enrolled yet.
                      </td>
                    </tr>
                  ) : (
                    recentStudents.map((s) => (
                      <tr
                        key={s._id}
                        onClick={() => router.push(`/management/dashboard/student/${s._id}`)}
                        className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                      >
                        <td className="py-3 pr-3 font-medium whitespace-nowrap">{s.name}</td>
                        <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                          {s.admissionNumber}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                          {s.classId ? `${s.classId.className} - ${s.classId.section}` : '—'}
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <Badge
                            variant="outline"
                            className={cn(
                              'capitalize',
                              s.status?.toLowerCase() === 'active'
                                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                            )}
                          >
                            {s.status}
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
      </div>
    </DashboardFrame>
  );
}
