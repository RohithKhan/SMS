'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowRight,
  BarChart3,
  Building2,
  Download,
  GraduationCap,
  Layers,
  Percent,
  Plus,
  RefreshCw,
  School,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { StatCard, DashCard } from '@/components/dashboard/primitives';
import { AreaTrend, BarTrend, DonutChart } from '@/components/dashboard/charts';
import { AddSchoolSheet } from '@/components/dashboard/add-school-sheet';
import {
  SuperAdminAiChatbot,
  type SuperAdminDashboardFilterPayload,
  type SuperAdminOverviewMetrics,
} from '@/components/dashboard/super-admin/super-admin-ai-chatbot';
import { getSuperAdminNav } from '@/components/dashboard/super-admin/super-admin-shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface SchoolBreakdownItem {
  _id: string;
  schoolName: string;
  schoolCode: string;
  schoolType: string;
  status: string;
  city?: string;
  state?: string;
  studentCount: number;
  staffCount: number;
  classCount: number;
  attendanceRate: number;
  modules?: Record<string, boolean>;
}

interface ModuleAdoptionItem {
  module: string;
  enabled: number;
  total: number;
}

interface StaffRoleItem {
  role: string;
  label: string;
  count: number;
  activeCount: number;
  blockedCount: number;
}

interface TrendPoint {
  date: string;
  present: number;
  absent: number;
  late: number;
  totalSessions: number;
  rate: number;
}

const EMPTY_OVERVIEW: SuperAdminOverviewMetrics = {
  totalSchools: 0,
  activeSchools: 0,
  inactiveSchools: 0,
  privateSchools: 0,
  govtSchools: 0,
  totalStudents: 0,
  activeStudents: 0,
  totalStaff: 0,
  activeStaff: 0,
  blockedStaff: 0,
  totalClasses: 0,
  platformAttendanceRate: 0,
  todayAttendanceRate: 0,
  pendingLeaves: 0,
};

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  const [isAddSchoolOpen, setIsAddSchoolOpen] = useState(false);

  const [overview, setOverview] = useState<SuperAdminOverviewMetrics>(EMPTY_OVERVIEW);
  const [schoolBreakdown, setSchoolBreakdown] = useState<SchoolBreakdownItem[]>([]);
  const [attendanceTrend, setAttendanceTrend] = useState<TrendPoint[]>([]);
  const [moduleAdoption, setModuleAdoption] = useState<ModuleAdoptionItem[]>([]);
  const [staffByRole, setStaffByRole] = useState<StaffRoleItem[]>([]);

  const [schoolTypeFilter, setSchoolTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [trendMode, setTrendMode] = useState<'rate' | 'counts'>('rate');
  const [schoolChartMode, setSchoolChartMode] = useState<'people' | 'attendance'>('people');
  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const navSections: NavSection[] = useMemo(
    () => getSuperAdminNav(overview.totalSchools),
    [overview.totalSchools]
  );

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/login/super-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (schoolTypeFilter !== 'all') params.schoolType = schoolTypeFilter;
    if (statusFilter !== 'all') params.status = statusFilter;

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/dashboard/analytics`, {
          headers,
          params,
        }),
      ]);

      const user =
        profileRes.data.admin ||
        profileRes.data.user ||
        profileRes.data.existingUser ||
        profileRes.data;
      if (user && user.name) {
        setProfileName(user.name);
        const nameParts = user.name.trim().split(' ');
        const initials =
          nameParts.length > 1
            ? nameParts[0][0] + nameParts[1][0]
            : user.name.substring(0, 2);
        setProfileInitials(initials.toUpperCase());
      } else if (user && user.email) {
        setProfileName(user.email);
        setProfileInitials(user.email.substring(0, 2).toUpperCase());
      }

      const data = analyticsRes.data?.data;
      if (data) {
        setOverview(data.overview || EMPTY_OVERVIEW);
        setSchoolBreakdown(data.schoolBreakdown || []);
        setAttendanceTrend(data.attendanceTrend || []);
        setModuleAdoption(data.moduleAdoption || []);
        setStaffByRole(data.staffByRole || []);
      }
    } catch (error: any) {
      console.error('Failed to fetch super admin analytics', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/login/super-admin');
      } else {
        setErrorMsg(error.response?.data?.message || 'Failed to load platform analytics.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, schoolTypeFilter, statusFilter]);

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

  const schoolTypeDonut = useMemo(
    () => [
      { name: 'Private', value: overview.privateSchools, fill: 'hsl(217 76% 52%)' },
      { name: 'Government', value: overview.govtSchools, fill: 'hsl(173 58% 42%)' },
    ],
    [overview.privateSchools, overview.govtSchools]
  );

  const schoolChartData = useMemo(
    () =>
      schoolBreakdown.slice(0, 8).map((s) => ({
        name: s.schoolCode || s.schoolName.slice(0, 12),
        studentCount: s.studentCount,
        staffCount: s.staffCount,
        attendanceRate: s.attendanceRate,
      })),
    [schoolBreakdown]
  );

  const moduleChartData = useMemo(
    () =>
      moduleAdoption.map((m) => ({
        module: m.module,
        enabled: m.enabled,
      })),
    [moduleAdoption]
  );

  const handleExportCsv = () => {
    if (schoolBreakdown.length === 0) return;
    const headers = [
      'School Name',
      'Code',
      'Type',
      'Status',
      'City',
      'Students',
      'Staff',
      'Classes',
      'Attendance Rate (%)',
    ];
    const rows = schoolBreakdown.map((s) => [
      `"${s.schoolName}"`,
      `"${s.schoolCode}"`,
      `"${s.schoolType}"`,
      `"${s.status}"`,
      `"${s.city || ''}"`,
      s.studentCount,
      s.staffCount,
      s.classCount,
      s.attendanceRate,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `platform-schools-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={navSections}
      searchPlaceholder="Search schools, modules, users…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        {
          title: `${overview.totalSchools} total schools`,
          sub: `${overview.activeSchools} active · ${overview.inactiveSchools} inactive`,
        },
        {
          title: `${overview.blockedStaff} blocked staff accounts`,
          sub: `${overview.platformAttendanceRate}% network attendance`,
        },
      ]}
      rightPanelLabel="AI Assistant"
      rightPanel={
        <SuperAdminAiChatbot
          profileName={profileName}
          overview={overview}
          isLoadingDashboard={isLoading}
          externalTrigger={aiTrigger}
          onRefreshDashboard={fetchDashboard}
          onOpenAddSchool={() => setIsAddSchoolOpen(true)}
          onApplyFilter={(filter: SuperAdminDashboardFilterPayload) => {
            if (filter.reset) {
              setSchoolTypeFilter('all');
              setStatusFilter('all');
              return;
            }
            if (filter.schoolType) setSchoolTypeFilter(filter.schoolType);
            if (filter.status) setStatusFilter(filter.status);
          }}
        />
      }
    >
      <DashHeader
        title="Platform Administration"
        subtitle={`Network-wide analytics across ${overview.totalSchools} school(s) and ${overview.totalStudents} student(s)`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={schoolTypeFilter} onValueChange={setSchoolTypeFilter}>
              <SelectTrigger className="h-8 w-[130px] text-xs">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="govt">Government</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-[130px] text-xs">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
              <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', isLoading && 'animate-spin')} />
              Refresh
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={schoolBreakdown.length === 0}
            >
              <Download className="mr-1.5 h-4 w-4" /> Export
            </Button>

            <Button size="sm" onClick={() => setIsAddSchoolOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add School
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
            label="Total Schools"
            value={String(overview.totalSchools)}
            delta={`${overview.activeSchools} active`}
            icon={School}
            accent="from-blue-500 to-cyan-400"
          />
          <StatCard
            index={1}
            label="Total Students"
            value={String(overview.totalStudents)}
            delta={`${overview.activeStudents} active`}
            icon={GraduationCap}
            accent="from-cyan-500 to-blue-400"
          />
          <StatCard
            index={2}
            label="Total Staff"
            value={String(overview.totalStaff)}
            delta={`${overview.activeStaff} active`}
            icon={Users}
            accent="from-blue-500 to-indigo-400"
          />
          <StatCard
            index={3}
            label="Network Attendance"
            value={`${overview.platformAttendanceRate}%`}
            delta={`Today: ${overview.todayAttendanceRate}%`}
            icon={Percent}
            accent="from-emerald-500 to-teal-400"
          />
        </div>

        {/* Platform Summary Card with "Dive deeper with AI" */}
        <DashCard
          title="Platform network summary"
          subtitle="Live aggregation across onboarded institutions"
          icon={Sparkles}
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isLoading ? (
              'Compiling live school, student, staff, module, and attendance metrics…'
            ) : (
              <>
                The Scholara network currently serves{' '}
                <span className="font-semibold text-foreground">{overview.totalStudents}</span>{' '}
                student(s) and{' '}
                <span className="font-semibold text-foreground">{overview.totalStaff}</span> staff
                member(s) across{' '}
                <span className="font-semibold text-foreground">{overview.totalSchools}</span>{' '}
                school(s) ({overview.activeSchools} active, {overview.inactiveSchools} inactive) and{' '}
                <span className="font-semibold text-foreground">{overview.totalClasses}</span>{' '}
                class(es). Network attendance averages{' '}
                <span className="font-semibold text-foreground">
                  {overview.platformAttendanceRate}%
                </span>{' '}
                with{' '}
                <span className="font-semibold text-foreground">{overview.pendingLeaves}</span>{' '}
                pending leave request(s).
              </>
            )}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-blue-500/30 bg-blue-500/5 text-xs hover:bg-blue-500/10"
              onClick={() =>
                setAiTrigger({
                  id: Date.now(),
                  prompt:
                    'Give me a full network briefing across schools, enrollment, module adoption, staff accounts, and attendance.',
                })
              }
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-blue-500" />
              Dive deeper with AI
            </Button>
          </div>
        </DashCard>

        {/* Primary Charts Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="Platform Attendance Trend"
            subtitle="Last 30 days across all schools"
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
                {isLoading ? 'Loading trend data...' : 'No attendance data recorded in the last 30 days.'}
              </div>
            ) : trendMode === 'rate' ? (
              <AreaTrend
                data={formattedTrend}
                xKey="shortDate"
                series={[
                  { key: 'rate', color: 'hsl(217 76% 52%)', name: 'Attendance Rate (%)' },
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

          <DashCard title="Institution Types" subtitle="Private vs government mix" icon={Building2}>
            {overview.totalSchools === 0 ? (
              <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading...' : 'No schools onboarded yet.'}
              </div>
            ) : (
              <div>
                <DonutChart data={schoolTypeDonut} height={190} />
                <div className="mt-2 grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-center text-xs">
                  <div>
                    <p className="font-semibold text-blue-600 dark:text-blue-400">
                      {overview.privateSchools}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Private</p>
                  </div>
                  <div>
                    <p className="font-semibold text-teal-600 dark:text-teal-400">
                      {overview.govtSchools}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Govt</p>
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {overview.activeSchools}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Active</p>
                  </div>
                </div>
              </div>
            )}
          </DashCard>
        </div>

        {/* Secondary Charts Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="School Comparison"
            subtitle="Top schools by enrollment & attendance"
            icon={BarChart3}
            className="lg:col-span-2"
            action={
              <div className="flex rounded-lg border border-border bg-surface-2 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSchoolChartMode('people')}
                  className={cn(
                    'rounded-md px-2 py-1 font-medium transition-colors',
                    schoolChartMode === 'people'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Users
                </button>
                <button
                  type="button"
                  onClick={() => setSchoolChartMode('attendance')}
                  className={cn(
                    'rounded-md px-2 py-1 font-medium transition-colors',
                    schoolChartMode === 'attendance'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Attendance %
                </button>
              </div>
            }
          >
            {schoolChartData.length === 0 ? (
              <div className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading school metrics...' : 'No schools to compare yet.'}
              </div>
            ) : schoolChartMode === 'people' ? (
              <BarTrend
                data={schoolChartData}
                xKey="name"
                series={[
                  { key: 'studentCount', color: 'hsl(217 76% 52%)', name: 'Students' },
                  { key: 'staffCount', color: 'hsl(188 78% 45%)', name: 'Staff' },
                ]}
                height={230}
              />
            ) : (
              <BarTrend
                data={schoolChartData}
                xKey="name"
                series={[
                  { key: 'attendanceRate', color: 'hsl(152 69% 45%)', name: 'Attendance (%)' },
                ]}
                height={230}
              />
            )}
          </DashCard>

          <DashCard title="Module Adoption" subtitle="Schools with each module enabled" icon={Layers}>
            {moduleChartData.length === 0 ? (
              <div className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading...' : 'No module data.'}
              </div>
            ) : (
              <BarTrend
                data={moduleChartData}
                xKey="module"
                layout="vertical"
                series={[{ key: 'enabled', color: 'hsl(217 76% 52%)', name: 'Enabled Schools' }]}
                height={230}
              />
            )}
          </DashCard>
        </div>

        {/* Operational Tables (full width until 2xl for clean spacing) */}
        <div className="grid gap-4 2xl:grid-cols-2">
          <DashCard
            title="Institutions Directory"
            subtitle="Students, staff, and attendance rate per school"
            icon={School}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/super-admin/dashboard/schools')}
              >
                All Schools <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">School</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Type</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Students</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Staff</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Attendance</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        Loading institutions...
                      </td>
                    </tr>
                  ) : schoolBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        No schools found.
                      </td>
                    </tr>
                  ) : (
                    schoolBreakdown.slice(0, 8).map((s) => (
                      <tr
                        key={s._id}
                        onClick={() => router.push(`/super-admin/dashboard/schools/${s._id}`)}
                        className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                      >
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <div className="font-medium">{s.schoolName}</div>
                          <div className="text-xs text-muted-foreground">
                            {s.schoolCode} {s.city ? `· ${s.city}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-3 capitalize text-muted-foreground whitespace-nowrap">
                          {s.schoolType || '—'}
                        </td>
                        <td className="px-3 py-3 font-medium whitespace-nowrap">{s.studentCount}</td>
                        <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                          {s.staffCount}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <Badge variant="secondary">{s.attendanceRate}%</Badge>
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <Badge
                            variant="outline"
                            className={cn(
                              'capitalize',
                              String(s.status).toLowerCase() === 'active'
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

          <DashCard
            title="Platform Staff Roles"
            subtitle="Account distribution and active status across all schools"
            icon={ShieldCheck}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Role</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Total</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Active</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Blocked</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        Loading staff roles...
                      </td>
                    </tr>
                  ) : staffByRole.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        No staff accounts found across schools.
                      </td>
                    </tr>
                  ) : (
                    staffByRole.map((role) => (
                      <tr key={role.role} className="border-b border-border/50 last:border-0">
                        <td className="py-3 pr-3 font-medium capitalize whitespace-nowrap">
                          {role.label}
                        </td>
                        <td className="px-3 py-3 font-medium whitespace-nowrap">{role.count}</td>
                        <td className="px-3 py-3 text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {role.activeCount}
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <Badge
                            variant="outline"
                            className={
                              role.blockedCount > 0
                                ? 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                                : 'border-border bg-muted text-muted-foreground'
                            }
                          >
                            {role.blockedCount}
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

      <AddSchoolSheet
        open={isAddSchoolOpen}
        onOpenChange={setIsAddSchoolOpen}
        onSuccess={fetchDashboard}
      />
    </DashboardFrame>
  );
}
