'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Percent,
  RefreshCw,
  Search,
  Users,
  XCircle,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ATTENDANCE_NAV,
  type IAttendanceReportRow,
  type IClassItem,
  STATUS_OPTIONS,
} from '@/components/dashboard/attendance/attendance-shared';
import { cn } from '@/lib/utils';

export default function AttendanceReportsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Attendance Cell');
  const [profileInitials, setProfileInitials] = useState('AC');
  const [classes, setClasses] = useState<IClassItem[]>([]);

  const [reports, setReports] = useState<IAttendanceReportRow[]>([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    totalPresent: 0,
    totalAbsent: 0,
    totalLate: 0,
    totalSessions: 0,
    avgRate: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters (applied via backend MongoDB aggregate)
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterClassId, setFilterClassId] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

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
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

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

  const fetchReports = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) return;

      const params: Record<string, string | number> = {
        page: pageToFetch,
        limit: 20,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterClassId !== 'all') params.classId = filterClassId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (filterStatus !== 'all') params.status = filterStatus;

      try {
        setIsLoading(true);
        setErrorMsg('');
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/reports`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (res.data?.data) {
          setReports(res.data.data.reports || []);
          setSummary(
            res.data.data.summary || {
              totalStudents: 0,
              totalPresent: 0,
              totalAbsent: 0,
              totalLate: 0,
              totalSessions: 0,
              avgRate: 0,
            }
          );
          setPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error: any) {
        console.error('Failed to load attendance reports', error);
        if (!handleUnauthorized(error)) {
          setErrorMsg(error.response?.data?.message || 'Failed to load attendance reports.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedSearch, filterClassId, startDate, endDate, filterStatus, handleUnauthorized]
  );

  useEffect(() => {
    fetchReports(1);
  }, [fetchReports]);

  const handleExportCsv = async () => {
    if (reports.length === 0 || isExporting) return;

    let rowsToExport = reports;
    const token = localStorage.getItem('attendanceToken');
    if (token && pagination.total > reports.length) {
      try {
        setIsExporting(true);
        const params: Record<string, string | number> = { exportAll: 'true' };
        if (debouncedSearch) params.search = debouncedSearch;
        if (filterClassId !== 'all') params.classId = filterClassId;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
        if (filterStatus !== 'all') params.status = filterStatus;

        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/reports`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (Array.isArray(res.data?.data?.reports)) {
          rowsToExport = res.data.data.reports;
        }
      } catch (err) {
        console.error('Failed to fetch all attendance reports for export', err);
      } finally {
        setIsExporting(false);
      }
    }

    const headers = [
      'Student Name',
      'Roll Number',
      'Admission Number',
      'Class',
      'Section',
      'Days Recorded',
      'Morning Present',
      'Morning Absent',
      'Morning Late',
      'Afternoon Present',
      'Afternoon Absent',
      'Afternoon Late',
      'Attendance Rate (%)',
    ];

    const rows = rowsToExport.map((r) => [
      `"${(r.studentName || '').replace(/"/g, '""')}"`,
      `"${r.rollNumber || ''}"`,
      `"${r.admissionNumber || ''}"`,
      `"${r.className || ''}"`,
      `"${r.section || ''}"`,
      r.daysRecorded,
      r.morningPresent,
      r.morningAbsent,
      r.morningLate,
      r.afternoonPresent,
      r.afternoonAbsent,
      r.afternoonLate,
      r.attendanceRate,
    ]);

    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `attendance-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-sky-500 to-indigo-400"
      portalLabel="Attendance Cell"
      navSections={ATTENDANCE_NAV}
      searchPlaceholder="Search student reports…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Attendance Reports"
        subtitle="Student-wise aggregated attendance summaries across classes and date ranges"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={reports.length === 0 || isExporting}
          >
            <Download className="mr-1.5 h-4 w-4" /> {isExporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Students Reported"
          value={String(summary.totalStudents)}
          delta={`${summary.totalSessions} sessions`}
          icon={Users}
          accent="from-sky-500 to-indigo-400"
        />
        <StatCard
          index={1}
          label="Average Attendance Rate"
          value={`${summary.avgRate}%`}
          delta="Across filtered students"
          icon={Percent}
          accent="from-indigo-500 to-blue-400"
        />
        <StatCard
          index={2}
          label="Present Marks"
          value={String(summary.totalPresent)}
          delta={`${summary.totalLate} late`}
          icon={CheckCircle2}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={3}
          label="Absent Marks"
          value={String(summary.totalAbsent)}
          trend="down"
          delta="Morning & afternoon"
          icon={XCircle}
          accent="from-rose-500 to-orange-400"
        />
      </div>

      <DashCard
        title="Student Attendance Summary"
        subtitle="Aggregated directly via MongoDB pipeline"
        icon={FileText}
        className="mt-4"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchReports(pagination.page)}
            disabled={isLoading}
          >
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5">
            <Label htmlFor="report-search">Search Student / Class</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="report-search"
                placeholder="Name, roll, adm no..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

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
            <Label htmlFor="report-start">From Date</Label>
            <Input
              id="report-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-end">To Date</Label>
            <Input
              id="report-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Status Filter</Label>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {STATUS_OPTIONS.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">Student</th>
                <th className="pb-3 font-medium">Class</th>
                <th className="pb-3 font-medium">Days</th>
                <th className="pb-3 font-medium">Morning (P / A / L)</th>
                <th className="pb-3 font-medium">Afternoon (P / A / L)</th>
                <th className="pb-3 font-medium text-right">Attendance Rate</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    Generating report...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    No attendance data found for the selected filters.
                  </td>
                </tr>
              ) : (
                reports.map((row) => (
                  <tr
                    key={row._id}
                    className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                  >
                    <td className="py-3">
                      <div className="font-medium">{row.studentName || 'Unknown'}</div>
                      <div className="text-xs text-muted-foreground">
                        #{row.rollNumber || '—'} · {row.admissionNumber || '—'}
                      </div>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {row.className ? `${row.className} - ${row.section}` : '—'}
                    </td>
                    <td className="py-3 font-medium">{row.daysRecorded}</td>
                    <td className="py-3 text-muted-foreground">
                      <span className="text-emerald-600 dark:text-emerald-400">{row.morningPresent}</span>{' '}
                      / <span className="text-rose-600 dark:text-rose-400">{row.morningAbsent}</span> /{' '}
                      <span className="text-amber-600 dark:text-amber-400">{row.morningLate}</span>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      <span className="text-emerald-600 dark:text-emerald-400">{row.afternoonPresent}</span>{' '}
                      / <span className="text-rose-600 dark:text-rose-400">{row.afternoonAbsent}</span> /{' '}
                      <span className="text-amber-600 dark:text-amber-400">{row.afternoonLate}</span>
                    </td>
                    <td className="py-3 text-right">
                      <Badge
                        variant="outline"
                        className={cn(
                          row.attendanceRate >= 85
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : row.attendanceRate >= 70
                            ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                        )}
                      >
                        {row.attendanceRate}%
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && reports.length > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <div className="text-sm text-muted-foreground">
              Page <span className="font-medium text-foreground">{pagination.page}</span> of{' '}
              <span className="font-medium text-foreground">
                {Math.max(pagination.totalPages, 1)}
              </span>{' '}
              ({pagination.total} students)
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchReports(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchReports(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
