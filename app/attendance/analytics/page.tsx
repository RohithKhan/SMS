'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Clock,
  Percent,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { BarTrend, DonutChart, LineTrend } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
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
  ATTENDANCE_NAV,
  type IAttendanceAnalyticsData,
  type IClassItem,
} from '@/components/dashboard/attendance/attendance-shared';
import { cn } from '@/lib/utils';

const EMPTY_ANALYTICS: IAttendanceAnalyticsData = {
  overview: {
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
  },
  dailyTrend: [],
  classBreakdown: [],
};

export default function AttendanceAnalyticsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Attendance Cell');
  const [profileInitials, setProfileInitials] = useState('AC');
  const [classes, setClasses] = useState<IClassItem[]>([]);

  const [analytics, setAnalytics] = useState<IAttendanceAnalyticsData>(EMPTY_ANALYTICS);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Aggregation filters
  const [filterClassId, setFilterClassId] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleUnauthorized = useCallback(
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('attendanceToken');
        router.push('/login/attendance');
        return true;
      }
      return false;
    },
    [router]
  );

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) {
        router.push('/login/attendance');
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [profileRes, classesRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/all/class`, { headers }),
        ]);
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Attendance Cell';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }
        setClasses(classesRes.data?.classes || []);
      } catch (error) {
        console.error('Failed to load profile/classes', error);
        handleUnauthorized(error);
      }
    };
    init();
  }, [router, handleUnauthorized]);

  const fetchAnalytics = useCallback(async () => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    const params: Record<string, string> = {};
    if (filterClassId !== 'all') params.classId = filterClassId;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    try {
      setIsLoading(true);
      setErrorMsg('');
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });
      if (res.data?.data) {
        setAnalytics(res.data.data);
      }
    } catch (error: any) {
      console.error('Failed to load attendance analytics', error);
      if (!handleUnauthorized(error)) {
        setErrorMsg(error.response?.data?.message || 'Failed to load attendance analytics.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [filterClassId, startDate, endDate, handleUnauthorized]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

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

  return (
    <DashboardFrame
      brandGradient="from-sky-500 to-indigo-400"
      portalLabel="Attendance Cell"
      navSections={ATTENDANCE_NAV}
      searchPlaceholder="Search analytics…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Attendance Analytics"
        subtitle="Real-time trends, session splits, and class comparisons via MongoDB aggregation"
        actions={
          <Button variant="outline" size="sm" onClick={fetchAnalytics} disabled={isLoading}>
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      {/* Filter Bar */}
      <DashCard title="Analytics Filters" subtitle="Scope charts to a class or date range" icon={BarChart3} className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Class</Label>
            <Select value={filterClassId} onValueChange={setFilterClassId}>
              <SelectTrigger>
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
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="analytics-start">From Date</Label>
            <Input
              id="analytics-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="analytics-end">To Date</Label>
            <Input
              id="analytics-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </DashCard>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Overall Rate"
          value={`${analytics.overview.overallRate}%`}
          delta={`${analytics.overview.totalSessions} sessions`}
          icon={Percent}
          accent="from-sky-500 to-indigo-400"
        />
        <StatCard
          index={1}
          label="Morning Rate"
          value={`${analytics.overview.morningRate}%`}
          delta={`${analytics.overview.morningPresent} present`}
          icon={Clock}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Afternoon Rate"
          value={`${analytics.overview.afternoonRate}%`}
          delta={`${analytics.overview.afternoonPresent} present`}
          icon={CalendarCheck}
          accent="from-indigo-500 to-blue-400"
        />
        <StatCard
          index={3}
          label="Total Student-Days"
          value={String(analytics.overview.totalRecords)}
          delta={`${analytics.overview.totalAbsent} absent marks`}
          icon={BookOpen}
          accent="from-amber-500 to-orange-400"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Daily Attendance Rate Trend"
          subtitle="Percentage of present & late sessions per day"
          icon={TrendingUp}
          className="lg:col-span-2"
        >
          {analytics.dailyTrend.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              {isLoading ? 'Loading trend data...' : 'No attendance records in this range.'}
            </div>
          ) : (
            <LineTrend
              data={analytics.dailyTrend}
              xKey="date"
              series={[{ key: 'rate', color: 'hsl(210 80% 50%)', name: 'Rate (%)' }]}
              height={240}
            />
          )}
        </DashCard>

        <DashCard title="Status Distribution" subtitle="Total session breakdown" icon={Clock}>
          {analytics.overview.totalSessions === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              {isLoading ? 'Loading...' : 'No session data available.'}
            </div>
          ) : (
            <DonutChart data={statusDonut} height={240} />
          )}
        </DashCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Class-wise Comparison"
          subtitle="Present vs absent vs late marks by class"
          icon={BookOpen}
          className="lg:col-span-2"
        >
          {analytics.classBreakdown.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              {isLoading ? 'Loading class breakdown...' : 'No class data available.'}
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
              height={240}
            />
          )}
        </DashCard>

        <DashCard title="Morning vs Afternoon" subtitle="Session comparison" icon={CalendarCheck}>
          {analytics.overview.totalSessions === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              {isLoading ? 'Loading...' : 'No session data available.'}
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
              height={240}
            />
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
