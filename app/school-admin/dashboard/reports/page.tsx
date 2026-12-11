'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { BarChart3, Download } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { SCHOOL_ADMIN_NAV } from '@/components/dashboard/school-admin/school-admin-shared';

interface ClassReportRow {
  _id: string;
  className: string;
  section: string;
  teacherName: string;
  studentCount: number;
  attendanceRate: number;
  avgExamScore: number;
  passRate: number;
  feesCollected: number;
  feesPending: number;
}

export default function SchoolReportsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');
  const [classReports, setClassReports] = useState<ClassReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = useCallback(async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, reportsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/reports`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      setClassReports(reportsRes.data?.classReports || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const exportCsv = () => {
    const rows = [
      [
        'Class',
        'Section',
        'Teacher',
        'Students',
        'Attendance %',
        'Avg Exam %',
        'Pass Rate %',
        'Fees Collected',
        'Fees Pending',
      ],
      ...classReports.map((r) => [
        r.className,
        r.section,
        r.teacherName,
        String(r.studentCount),
        String(r.attendanceRate),
        String(r.avgExamScore),
        String(r.passRate),
        String(r.feesCollected),
        String(r.feesPending),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'school_class_reports.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search reports…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Campus Performance Reports"
        subtitle="Class-by-class attendance, exam pass rates, and fee collections"
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={classReports.length === 0}>
            <Download className="mr-1.5 h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <DashCard title="Class-Wise Analytical Breakdown" icon={BarChart3}>
        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Generating reports…</div>
        ) : classReports.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No classes available to report.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 pr-4">Class</th>
                  <th className="py-3 pr-4">Teacher</th>
                  <th className="py-3 pr-4">Students</th>
                  <th className="py-3 pr-4">Attendance</th>
                  <th className="py-3 pr-4">Avg Exam</th>
                  <th className="py-3 pr-4">Pass Rate</th>
                  <th className="py-3">Fees Collected / Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {classReports.map((row) => (
                  <tr key={row._id} className="hover:bg-accent/40">
                    <td className="py-3 pr-4 font-medium">
                      {row.className} - {row.section}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{row.teacherName}</td>
                    <td className="py-3 pr-4">{row.studentCount}</td>
                    <td className="py-3 pr-4">{row.attendanceRate}%</td>
                    <td className="py-3 pr-4">{row.avgExamScore}%</td>
                    <td className="py-3 pr-4">{row.passRate}%</td>
                    <td className="py-3 text-xs">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        ${row.feesCollected.toLocaleString()}
                      </span>{' '}
                      /{' '}
                      <span className="text-amber-600 dark:text-amber-400">
                        ${row.feesPending.toLocaleString()} due
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
