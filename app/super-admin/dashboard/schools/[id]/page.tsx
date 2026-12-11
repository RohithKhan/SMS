'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Edit,
  GraduationCap,
  Mail,
  MapPin,
  Percent,
  Phone,
  RefreshCw,
  TrendingUp,
  User,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { AreaTrend, BarTrend } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UpdateSchoolSheet } from '@/components/dashboard/update-school-sheet';
import { CreateStaffSheet } from '@/components/dashboard/create-staff-sheet';
import { SUPER_ADMIN_NAV } from '@/components/dashboard/super-admin/super-admin-shared';
import { cn } from '@/lib/utils';

interface ISchool {
  _id: string;
  schoolName: string;
  schoolCode: string;
  schoolType: string;
  address: {
    addressline1: string;
    addressline2: string;
    city: string;
    district: string;
    state: string;
    pincode: number;
  };
  contact: {
    name: string;
    phone: number;
    email: string;
  };
  modules: {
    attendance: boolean;
    fees: boolean;
    examination: boolean;
    notice: boolean;
    parent: boolean;
  };
  status: string;
  admin: {
    id: string;
    name: string;
  };
}

interface SchoolOverview {
  totalStudents: number;
  activeStudents: number;
  maleStudents: number;
  femaleStudents: number;
  totalClasses: number;
  totalStaff: number;
  activeStaff: number;
  blockedStaff: number;
  attendanceRate: number;
  todayAttendanceRate: number;
  pendingLeaves: number;
}

interface ClassRow {
  _id: string;
  className: string;
  section: string;
  label: string;
  teacherName: string;
  studentCount: number;
  attendanceRate: number;
}

interface StaffRoleRow {
  role: string;
  label: string;
  count: number;
  activeCount: number;
}

interface TrendPoint {
  date: string;
  present: number;
  absent: number;
  late: number;
  rate: number;
}

const EMPTY_OVERVIEW: SchoolOverview = {
  totalStudents: 0,
  activeStudents: 0,
  maleStudents: 0,
  femaleStudents: 0,
  totalClasses: 0,
  totalStaff: 0,
  activeStaff: 0,
  blockedStaff: 0,
  attendanceRate: 0,
  todayAttendanceRate: 0,
  pendingLeaves: 0,
};

export default function SchoolDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');

  const [school, setSchool] = useState<ISchool | null>(null);
  const [overview, setOverview] = useState<SchoolOverview>(EMPTY_OVERVIEW);
  const [attendanceTrend, setAttendanceTrend] = useState<TrendPoint[]>([]);
  const [classBreakdown, setClassBreakdown] = useState<ClassRow[]>([]);
  const [staffByRole, setStaffByRole] = useState<StaffRoleRow[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);

  const fetchSchoolAnalytics = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/login/super-admin');
      return;
    }

    if (!id) return;

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/get/school/${id}/analytics`, {
          headers,
        }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Super Admin';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      const data = analyticsRes.data?.data;
      if (data) {
        setSchool(data.school || null);
        setOverview(data.overview || EMPTY_OVERVIEW);
        setAttendanceTrend(data.attendanceTrend || []);
        setClassBreakdown(data.classBreakdown || []);
        setStaffByRole(data.staffByRole || []);
      }
    } catch (error) {
      console.error('Failed to fetch school analytics', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/login/super-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, id]);

  useEffect(() => {
    fetchSchoolAnalytics();
  }, [fetchSchoolAnalytics]);

  const formattedTrend = useMemo(
    () =>
      attendanceTrend.map((t) => ({
        shortDate: t.date.slice(5),
        rate: t.rate,
      })),
    [attendanceTrend]
  );

  const classChartData = useMemo(
    () =>
      classBreakdown.map((c) => ({
        label: c.label,
        studentCount: c.studentCount,
        attendanceRate: c.attendanceRate,
      })),
    [classBreakdown]
  );

  const staffChartData = useMemo(
    () =>
      staffByRole.map((r) => ({
        label: r.label,
        count: r.count,
        activeCount: r.activeCount,
      })),
    [staffByRole]
  );

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={SUPER_ADMIN_NAV}
      searchPlaceholder="Search schools, subscriptions, users…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title={school ? school.schoolName : 'School Details & Analytics'}
        subtitle={
          school
            ? `Code: ${school.schoolCode} · ${school.address?.city || ''} ${school.address?.state || ''}`
            : 'Loading...'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/super-admin/dashboard/schools')}
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Schools
            </Button>
            <Button variant="outline" size="sm" onClick={fetchSchoolAnalytics} disabled={isLoading}>
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push(`/super-admin/dashboard/schools/${id}/staff`)}
            >
              <Users className="mr-1.5 h-4 w-4" /> Staff Directory
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsStaffSheetOpen(true)}
              disabled={!school}
            >
              <UserPlus className="mr-1.5 h-4 w-4" /> Add Staff
            </Button>
            <Button size="sm" onClick={() => setIsUpdateOpen(true)} disabled={!school}>
              <Edit className="mr-1.5 h-4 w-4" /> Update
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Loading school details and analytics...
        </div>
      ) : !school ? (
        <div className="flex h-64 items-center justify-center text-destructive">
          School not found.
        </div>
      ) : (
        <div className="space-y-4">
          {/* School Analytics KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              index={0}
              label="Total Students"
              value={String(overview.totalStudents)}
              delta={`${overview.activeStudents} active · ${overview.maleStudents}M / ${overview.femaleStudents}F`}
              icon={GraduationCap}
              accent="from-blue-500 to-cyan-400"
            />
            <StatCard
              index={1}
              label="Total Classes"
              value={String(overview.totalClasses)}
              delta="Academic sections"
              icon={BookOpen}
              accent="from-cyan-500 to-teal-400"
            />
            <StatCard
              index={2}
              label="Staff Accounts"
              value={String(overview.totalStaff)}
              delta={`${overview.activeStaff} active · ${overview.blockedStaff} blocked`}
              icon={Users}
              accent="from-indigo-500 to-blue-400"
            />
            <StatCard
              index={3}
              label="Attendance Rate"
              value={`${overview.attendanceRate}%`}
              delta={`Today: ${overview.todayAttendanceRate}% · ${overview.pendingLeaves} pending leaves`}
              icon={Percent}
              accent="from-emerald-500 to-teal-400"
            />
          </div>

          {/* Analytics Graphs */}
          <div className="grid gap-4 lg:grid-cols-3">
            <DashCard
              title="30-Day Attendance Trend"
              subtitle="Daily rate (%) for this school"
              icon={TrendingUp}
              className="lg:col-span-2"
            >
              {formattedTrend.length === 0 ? (
                <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                  No attendance records logged in the last 30 days.
                </div>
              ) : (
                <AreaTrend
                  data={formattedTrend}
                  xKey="shortDate"
                  series={[{ key: 'rate', color: 'hsl(217 76% 52%)', name: 'Rate (%)' }]}
                  height={220}
                />
              )}
            </DashCard>

            <DashCard title="Staff Roles" subtitle="Distribution across portals" icon={Briefcase}>
              {staffChartData.length === 0 ? (
                <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                  No staff created for this school yet.
                </div>
              ) : (
                <BarTrend
                  data={staffChartData}
                  xKey="label"
                  layout="vertical"
                  series={[
                    { key: 'activeCount', color: 'hsl(217 76% 52%)', name: 'Active' },
                    { key: 'count', color: 'hsl(188 78% 45%)', name: 'Total' },
                  ]}
                  height={220}
                />
              )}
            </DashCard>
          </div>

          {/* Class Breakdown Chart & Table */}
          <div className="grid gap-4 2xl:grid-cols-2">
            <DashCard
              title="Class Enrollment & Attendance"
              subtitle="Student count per class section"
              icon={BarChart3}
            >
              {classChartData.length === 0 ? (
                <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                  No classes created yet.
                </div>
              ) : (
                <BarTrend
                  data={classChartData}
                  xKey="label"
                  series={[
                    { key: 'studentCount', color: 'hsl(217 76% 52%)', name: 'Students' },
                    { key: 'attendanceRate', color: 'hsl(152 69% 45%)', name: 'Attendance (%)' },
                  ]}
                  height={220}
                />
              )}
            </DashCard>

            <DashCard
              title="Class-wise Breakdown"
              subtitle="Assigned teachers, enrollment, and attendance"
              icon={BookOpen}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 pr-3 font-medium whitespace-nowrap">Class</th>
                      <th className="px-3 py-3 font-medium whitespace-nowrap">Teacher</th>
                      <th className="px-3 py-3 font-medium whitespace-nowrap">Students</th>
                      <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">
                        Attendance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {classBreakdown.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-muted-foreground">
                          No classes found.
                        </td>
                      </tr>
                    ) : (
                      classBreakdown.map((cls) => (
                        <tr key={cls._id} className="border-b border-border/50 last:border-0">
                          <td className="py-3 pr-3 font-medium whitespace-nowrap">{cls.label}</td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {cls.teacherName}
                          </td>
                          <td className="px-3 py-3 font-medium whitespace-nowrap">
                            {cls.studentCount}
                          </td>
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
          </div>

          {/* School Profile & Metadata Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            <DashCard title="General Information">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                  <span className="text-muted-foreground">Status</span>
                  <Badge
                    variant="outline"
                    className={
                      String(school.status).toLowerCase() === 'active'
                        ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                    }
                  >
                    {school.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium capitalize">{school.schoolType}</span>
                </div>
                <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                  <span className="text-muted-foreground">Provisioned By</span>
                  <span className="font-medium">{school.admin?.name || '—'}</span>
                </div>
              </div>
            </DashCard>

            <DashCard title="Contact Details">
              <div className="space-y-4">
                <div className="flex items-center gap-3 border-b border-border/50 py-2 last:border-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Contact Person</div>
                    <div className="font-medium">{school.contact?.name || '—'}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-b border-border/50 py-2 last:border-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Phone</div>
                    <div className="font-medium">{school.contact?.phone || '—'}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-b border-border/50 py-2 last:border-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Email</div>
                    <div className="font-medium">{school.contact?.email || '—'}</div>
                  </div>
                </div>
              </div>
            </DashCard>

            <DashCard title="Address">
              <div className="flex items-start gap-3">
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <div className="font-medium">{school.address?.addressline1}</div>
                  {school.address?.addressline2 && (
                    <div className="text-sm text-muted-foreground">
                      {school.address.addressline2}
                    </div>
                  )}
                  <div className="text-sm text-muted-foreground">
                    {school.address?.city}, {school.address?.district}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {school.address?.state} - {school.address?.pincode}
                  </div>
                </div>
              </div>
            </DashCard>

            <DashCard title="Enabled Modules">
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(school.modules || {}).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-2">
                    {value ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-muted-foreground/30" />
                    )}
                    <span
                      className={`capitalize ${
                        value ? 'font-medium' : 'text-muted-foreground line-through'
                      }`}
                    >
                      {key}
                    </span>
                  </div>
                ))}
              </div>
            </DashCard>
          </div>
        </div>
      )}

      {school && (
        <UpdateSchoolSheet
          open={isUpdateOpen}
          onOpenChange={setIsUpdateOpen}
          school={school}
          onSuccess={fetchSchoolAnalytics}
        />
      )}

      {school && (
        <CreateStaffSheet
          open={isStaffSheetOpen}
          onOpenChange={setIsStaffSheetOpen}
          schoolId={school._id}
          schoolName={school.schoolName}
          onSuccess={fetchSchoolAnalytics}
        />
      )}
    </DashboardFrame>
  );
}
