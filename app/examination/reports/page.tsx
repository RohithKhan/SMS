'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  EXAMINATION_NAV,
  formatUtcDate,
  getExamStatusBadgeClasses,
  type ExamStatus,
  type IClassOption,
} from '@/components/dashboard/examination/examination-shared';
import { cn } from '@/lib/utils';

interface ExamReportRow {
  _id: string;
  title: string;
  subject: string;
  examType: string;
  examDate: string;
  maxMarks: number;
  passingMarks: number;
  status: ExamStatus;
  className: string;
  section: string;
  gradedCount: number;
  passedCount: number;
  absentCount: number;
  avgPercentage: number;
  highestScore: number;
  passRate: number;
}

export default function ExaminationReportsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Examination Cell');
  const [profileInitials, setProfileInitials] = useState('EX');
  const [classes, setClasses] = useState<IClassOption[]>([]);
  const [classFilter, setClassFilter] = useState('all');
  const [reports, setReports] = useState<ExamReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchReports = useCallback(async () => {
    const token = localStorage.getItem('examinationToken');
    if (!token) {
      router.push('/login/examination');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (classFilter !== 'all') params.classId = classFilter;

    try {
      setIsLoading(true);
      const [profileRes, classRes, reportsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/get/all/class`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/reports`, { headers, params }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Examination Cell';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }
      setClasses(classRes.data?.classes || []);
      setReports(reportsRes.data?.reports || []);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('examinationToken');
        router.push('/login/examination');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, classFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleExportCsv = () => {
    if (reports.length === 0) return;
    const headers = [
      'Subject',
      'Title',
      'Class',
      'Date',
      'Status',
      'Graded',
      'Passed',
      'Absent',
      'Highest Score',
      'Avg (%)',
      'Pass Rate (%)',
    ];
    const rows = reports.map((r) => [
      `"${r.subject}"`,
      `"${r.title}"`,
      `"${r.className}-${r.section}"`,
      formatUtcDate(r.examDate),
      r.status,
      r.gradedCount,
      r.passedCount,
      r.absentCount,
      r.highestScore,
      r.avgPercentage,
      r.passRate,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `examination-reports-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-rose-500 to-pink-400"
      portalLabel="Examination Cell"
      navSections={EXAMINATION_NAV}
      searchPlaceholder="Search exam reports…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Examination Reports"
        subtitle="Exam-by-exam pass rates, average scores, and highest marks"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchReports} disabled={isLoading}>
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={handleExportCsv} disabled={reports.length === 0}>
              <Download className="mr-1.5 h-4 w-4" /> Export CSV
            </Button>
          </div>
        }
      />

      <DashCard title="Exam Performance Summary" icon={BarChart3}>
        <div className="mb-4 max-w-xs space-y-1.5">
          <Label>Filter by Class</Label>
          <Select value={classFilter} onValueChange={setClassFilter}>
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

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">Exam</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Class</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Date</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Graded / Pass</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Highest</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Avg %</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Pass Rate</th>
                <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-muted-foreground">
                    Generating examination reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-muted-foreground">
                    No examinations found.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r._id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-medium">{r.subject}</div>
                      <div className="text-xs text-muted-foreground">{r.title}</div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                      {r.className ? `${r.className} - ${r.section}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                      {formatUtcDate(r.examDate)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {r.gradedCount} ({r.passedCount} pass · {r.absentCount} AB)
                    </td>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">
                      {r.highestScore} / {r.maxMarks}
                    </td>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">
                      {r.avgPercentage}%
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Badge variant="secondary">{r.passRate}%</Badge>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <Badge variant="outline" className={getExamStatusBadgeClasses(r.status)}>
                        {r.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DashCard>
    </DashboardFrame>
  );
}
