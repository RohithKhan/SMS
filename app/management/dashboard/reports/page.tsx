'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  BookOpen,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  RefreshCw,
  Search,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MANAGEMENT_NAV } from '@/components/dashboard/management/management-shared';
import { cn } from '@/lib/utils';

type ReportType = 'attendance' | 'classes' | 'students';

interface IClassOption {
  _id: string;
  className: string;
  section: string;
}

export default function ManagementReportsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  const [classes, setClasses] = useState<IClassOption[]>([]);

  const [reportType, setReportType] = useState<ReportType>('attendance');
  const [rows, setRows] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // DB Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterClassId, setFilterClassId] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('managementToken');
      if (!token) {
        router.push('/login/management');
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [profileRes, classRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/class`, { headers }),
        ]);
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Management';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }
        setClasses(classRes.data?.classes || []);
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('managementToken');
          router.push('/login/management');
        }
      }
    };
    init();
  }, [router]);

  const fetchReports = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('managementToken');
      if (!token) return;

      const params: Record<string, string | number> = {
        type: reportType,
        page: pageToFetch,
        limit: 20,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterClassId !== 'all') params.classId = filterClassId;
      if (reportType === 'attendance') {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      }
      if (statusFilter !== 'all') params.status = statusFilter;

      try {
        setIsLoading(true);
        setErrorMsg('');
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/reports`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (res.data?.data) {
          setRows(res.data.data.rows || []);
          setPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error: any) {
        console.error('Failed to fetch management reports', error);
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('managementToken');
          router.push('/login/management');
        } else {
          setErrorMsg(error.response?.data?.message || 'Failed to load reports.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [reportType, debouncedSearch, filterClassId, startDate, endDate, statusFilter, router]
  );

  useEffect(() => {
    fetchReports(1);
  }, [fetchReports]);

  const handleReportTypeChange = (nextType: string) => {
    setReportType(nextType as ReportType);
    setStatusFilter('all');
  };

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    let headers: string[] = [];
    let csvRows: Array<Array<string | number>> = [];

    if (reportType === 'attendance') {
      headers = ['Student', 'Roll No', 'Admission No', 'Class', 'Days', 'Present', 'Absent', 'Late', 'Rate (%)'];
      csvRows = rows.map((r) => [
        `"${r.studentName || ''}"`,
        `"${r.rollNumber || ''}"`,
        `"${r.admissionNumber || ''}"`,
        `"${r.className ? `${r.className}-${r.section}` : ''}"`,
        r.daysRecorded || 0,
        r.present || 0,
        r.absent || 0,
        r.late || 0,
        r.attendanceRate || 0,
      ]);
    } else if (reportType === 'classes') {
      headers = ['Class', 'Section', 'Teacher', 'Total Students', 'Active', 'Male', 'Female', 'Attendance Rate (%)'];
      csvRows = rows.map((r) => [
        `"${r.className || ''}"`,
        `"${r.section || ''}"`,
        `"${r.teacherName || ''}"`,
        r.totalStudents || 0,
        r.activeStudents || 0,
        r.maleStudents || 0,
        r.femaleStudents || 0,
        r.attendanceRate || 0,
      ]);
    } else {
      headers = ['Student', 'Admission No', 'Roll No', 'Class', 'Gender', 'Status', 'Parent Phone'];
      csvRows = rows.map((r) => [
        `"${r.name || ''}"`,
        `"${r.admissionNumber || ''}"`,
        `"${r.rollNumber || ''}"`,
        `"${r.className ? `${r.className}-${r.section}` : ''}"`,
        `"${r.gender || ''}"`,
        `"${r.status || ''}"`,
        `"${r.parentPhone || ''}"`,
      ]);
    }

    const csv = [headers.join(','), ...csvRows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `management-${reportType}-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-amber-500 to-orange-400"
      portalLabel="Management"
      navSections={MANAGEMENT_NAV}
      searchPlaceholder="Search reports…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Institutional Reports"
        subtitle="Generate aggregated attendance, class capacity, and student enrollment reports"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchReports(pagination.page)}
              disabled={isLoading}
            >
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={handleExportCsv}
              disabled={rows.length === 0}
            >
              <Download className="mr-1.5 h-4 w-4" /> Export CSV
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <Tabs value={reportType} onValueChange={handleReportTypeChange} className="space-y-4">
        <TabsList>
          <TabsTrigger value="attendance">
            <CalendarCheck className="mr-1.5 h-4 w-4" /> Attendance Report
          </TabsTrigger>
          <TabsTrigger value="classes">
            <BookOpen className="mr-1.5 h-4 w-4" /> Class Report
          </TabsTrigger>
          <TabsTrigger value="students">
            <GraduationCap className="mr-1.5 h-4 w-4" /> Student Roster
          </TabsTrigger>
        </TabsList>

        <DashCard
          title={
            reportType === 'attendance'
              ? 'Student Attendance Summary'
              : reportType === 'classes'
              ? 'Class Capacity & Performance'
              : 'Student Enrollment Roster'
          }
          subtitle="Filtered and aggregated in MongoDB"
          icon={FileText}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor="mgmt-report-search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="mgmt-report-search"
                  placeholder="Name, roll, class..."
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

            {reportType === 'attendance' && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="mgmt-report-start">From Date</Label>
                  <Input
                    id="mgmt-report-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mgmt-report-end">To Date</Label>
                  <Input
                    id="mgmt-report-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            {reportType !== 'classes' && (
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {reportType === 'attendance' ? (
                      <>
                        <SelectItem value="PRESENT">PRESENT</SelectItem>
                        <SelectItem value="ABSENT">ABSENT</SelectItem>
                        <SelectItem value="LATE">LATE</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {reportType === 'attendance' ? (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-3 font-medium">Student</th>
                    <th className="pb-3 font-medium">Class</th>
                    <th className="pb-3 font-medium">Days</th>
                    <th className="pb-3 font-medium">Present</th>
                    <th className="pb-3 font-medium">Absent</th>
                    <th className="pb-3 font-medium">Late</th>
                    <th className="pb-3 font-medium text-right">Rate</th>
                  </tr>
                ) : reportType === 'classes' ? (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-3 font-medium">Class</th>
                    <th className="pb-3 font-medium">Teacher</th>
                    <th className="pb-3 font-medium">Students</th>
                    <th className="pb-3 font-medium">Male / Female</th>
                    <th className="pb-3 font-medium text-right">Attendance Rate</th>
                  </tr>
                ) : (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-3 font-medium">Student</th>
                    <th className="pb-3 font-medium">Adm No</th>
                    <th className="pb-3 font-medium">Class</th>
                    <th className="pb-3 font-medium">Gender</th>
                    <th className="pb-3 font-medium">Parent Phone</th>
                    <th className="pb-3 font-medium text-right">Status</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted-foreground">
                      Generating report...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted-foreground">
                      No matching records found.
                    </td>
                  </tr>
                ) : reportType === 'attendance' ? (
                  rows.map((r) => (
                    <tr key={r._id} className="border-b border-border/50 last:border-0">
                      <td className="py-3">
                        <div className="font-medium">{r.studentName || 'Unknown'}</div>
                        <div className="text-xs text-muted-foreground">
                          #{r.rollNumber || '—'} · {r.admissionNumber || '—'}
                        </div>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {r.className ? `${r.className} - ${r.section}` : '—'}
                      </td>
                      <td className="py-3">{r.daysRecorded}</td>
                      <td className="py-3 text-emerald-600 dark:text-emerald-400">{r.present}</td>
                      <td className="py-3 text-rose-600 dark:text-rose-400">{r.absent}</td>
                      <td className="py-3 text-amber-600 dark:text-amber-400">{r.late}</td>
                      <td className="py-3 text-right">
                        <Badge variant="outline">{r.attendanceRate}%</Badge>
                      </td>
                    </tr>
                  ))
                ) : reportType === 'classes' ? (
                  rows.map((r) => (
                    <tr
                      key={r._id}
                      onClick={() => router.push(`/management/dashboard/class/${r._id}`)}
                      className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/40"
                    >
                      <td className="py-3 font-medium">
                        {r.className} - {r.section}
                      </td>
                      <td className="py-3 text-muted-foreground">{r.teacherName}</td>
                      <td className="py-3 font-medium">{r.totalStudents}</td>
                      <td className="py-3 text-muted-foreground">
                        {r.maleStudents} / {r.femaleStudents}
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant="secondary">{r.attendanceRate}%</Badge>
                      </td>
                    </tr>
                  ))
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r._id}
                      onClick={() => router.push(`/management/dashboard/student/${r._id}`)}
                      className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/40"
                    >
                      <td className="py-3">
                        <div className="font-medium">{r.name}</div>
                        <div className="text-xs text-muted-foreground">Roll #{r.rollNumber}</div>
                      </td>
                      <td className="py-3 text-muted-foreground">{r.admissionNumber}</td>
                      <td className="py-3 text-muted-foreground">
                        {r.className ? `${r.className} - ${r.section}` : '—'}
                      </td>
                      <td className="py-3 capitalize text-muted-foreground">{r.gender || '—'}</td>
                      <td className="py-3 text-muted-foreground">{r.parentPhone || '—'}</td>
                      <td className="py-3 text-right">
                        <Badge variant="outline" className="capitalize">
                          {r.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!isLoading && rows.length > 0 && (
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
              <div className="text-sm text-muted-foreground">
                Page <span className="font-medium text-foreground">{pagination.page}</span> of{' '}
                <span className="font-medium text-foreground">
                  {Math.max(pagination.totalPages, 1)}
                </span>{' '}
                ({pagination.total} total)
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
      </Tabs>
    </DashboardFrame>
  );
}
