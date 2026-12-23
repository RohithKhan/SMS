'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowLeft,
  Award,
  BarChart3,
  CalendarCheck,
  ClipboardList,
  DollarSign,
  RefreshCw,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { BarTrend } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  SCHOOL_ADMIN_NAV,
  formatUtcDate,
} from '@/components/dashboard/school-admin/school-admin-shared';

export default function SchoolStudentDetailAnalyticsPage() {
  const router = useRouter();
  const params = useParams<{ studentId: string }>();
  const studentId = params?.studentId;

  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [student, setStudent] = useState<any>(null);
  const [overview, setOverview] = useState({
    attendanceRate: 0,
    presentSessions: 0,
    absentSessions: 0,
    lateSessions: 0,
    totalSessions: 0,
    avgExamScore: 0,
    passRate: 0,
    examsTaken: 0,
    examsPassed: 0,
    examsFailed: 0,
    totalBilled: 0,
    totalPaid: 0,
    totalBalance: 0,
    totalLeaves: 0,
    pendingLeaves: 0,
  });
  const [subjectScores, setSubjectScores] = useState<any[]>([]);
  const [examResults, setExamResults] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    if (!studentId) return;
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    try {
      setIsLoading(true);
      setErrorMsg('');
      const [profileRes, stuRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/students/${studentId}/analytics`, {
          headers,
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      const d = stuRes.data || {};
      setStudent(d.student || null);
      if (d.overview) setOverview(d.overview);
      setSubjectScores(d.subjectScores || []);
      setExamResults(d.examResults || []);
      setAttendanceRecords(d.attendanceRecords || []);
      setFees(d.fees || []);
      setLeaves(d.leaves || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
        return;
      }
      setErrorMsg(err.response?.data?.message || 'Failed to load student analytics');
    } finally {
      setIsLoading(false);
    }
  }, [studentId, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const classLabel = student?.classId
    ? `${student.classId.className} - ${student.classId.section}`
    : 'Class';

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search student records…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title={student?.name || 'Student Analytics'}
        subtitle={
          student
            ? `${classLabel} · Adm ${student.admissionNumber} · Roll ${student.rollNumber}`
            : 'Student 360° exams, marks, fees, attendance & leaves'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {student?.classId?._id && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push(`/school-admin/dashboard/academics/${student.classId._id}`)
                }
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to {classLabel}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/school-admin/dashboard/students')}
            >
              All Students
            </Button>
            <Button variant="outline" size="sm" onClick={loadData} disabled={isLoading}>
              <RefreshCw className={`mr-1.5 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Attendance Rate"
          value={`${overview.attendanceRate}%`}
          delta={`${overview.presentSessions + overview.lateSessions}/${overview.totalSessions} sessions`}
          icon={CalendarCheck}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Exam Average"
          value={`${overview.avgExamScore}%`}
          delta={`${overview.examsPassed} pass · ${overview.examsFailed} fail`}
          icon={Award}
          accent="from-indigo-500 to-violet-400"
        />
        <StatCard
          index={2}
          label="Fees Paid / Balance"
          value={`$${overview.totalPaid.toLocaleString()}`}
          delta={`$${overview.totalBalance.toLocaleString()} due`}
          trend={overview.totalBalance > 0 ? 'down' : 'up'}
          icon={DollarSign}
          accent="from-amber-500 to-orange-400"
        />
        <StatCard
          index={3}
          label="Leave Requests"
          value={String(overview.totalLeaves)}
          delta={`${overview.pendingLeaves} pending`}
          icon={ClipboardList}
          accent="from-blue-500 to-cyan-400"
        />
      </div>

      <DashCard
        title="Subject-Wise Examination Scores"
        subtitle="Percentage performance across graded subjects"
        icon={BarChart3}
        className="mb-5"
      >
        {subjectScores.length === 0 ? (
          <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
            No examination marks recorded for this student yet.
          </div>
        ) : (
          <BarTrend
            data={subjectScores}
            xKey="subject"
            series={[{ key: 'percentage', color: 'hsl(217 76% 45%)', name: 'Score (%)' }]}
            height={200}
          />
        )}
      </DashCard>

      <Tabs defaultValue="exams" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="exams">
            <Award className="mr-1.5 h-4 w-4" /> Marks ({examResults.length})
          </TabsTrigger>
          <TabsTrigger value="fees">
            <DollarSign className="mr-1.5 h-4 w-4" /> Fees ({fees.length})
          </TabsTrigger>
          <TabsTrigger value="attendance">
            <CalendarCheck className="mr-1.5 h-4 w-4" /> Attendance ({attendanceRecords.length})
          </TabsTrigger>
          <TabsTrigger value="leaves">
            <ClipboardList className="mr-1.5 h-4 w-4" /> Leave Requests ({leaves.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="exams">
          <DashCard title="Examination Marks & Grades" icon={Award}>
            {examResults.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No marks found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 pr-3">Subject</th>
                      <th className="py-2.5 pr-3">Exam</th>
                      <th className="py-2.5 pr-3">Marks</th>
                      <th className="py-2.5 pr-3">Percentage</th>
                      <th className="py-2.5 pr-3">Grade</th>
                      <th className="py-2.5">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {examResults.map((r) => (
                      <tr key={r._id}>
                        <td className="py-2.5 pr-3 font-medium">{r.examId?.subject || '—'}</td>
                        <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                          {r.examId?.title || '—'}
                        </td>
                        <td className="py-2.5 pr-3">
                          {r.isAbsent ? 'Absent' : `${r.marksObtained} / ${r.examId?.maxMarks || 100}`}
                        </td>
                        <td className="py-2.5 pr-3">{r.isAbsent ? '—' : `${r.percentage}%`}</td>
                        <td className="py-2.5 pr-3">
                          <Badge variant="outline">{r.grade}</Badge>
                        </td>
                        <td className="py-2.5">
                          <Badge variant={r.passed ? 'secondary' : 'destructive'}>
                            {r.isAbsent ? 'ABSENT' : r.passed ? 'PASS' : 'FAIL'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DashCard>
        </TabsContent>

        <TabsContent value="fees">
          <DashCard title="Student Fee Invoices & Payments" icon={DollarSign}>
            {fees.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No fee invoices.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 pr-3">Title</th>
                      <th className="py-2.5 pr-3">Category / Term</th>
                      <th className="py-2.5 pr-3">Billed</th>
                      <th className="py-2.5 pr-3">Paid</th>
                      <th className="py-2.5 pr-3">Balance</th>
                      <th className="py-2.5 pr-3">Due Date</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {fees.map((f) => (
                      <tr key={f._id}>
                        <td className="py-2.5 pr-3 font-medium">{f.title}</td>
                        <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                          {f.category} · {f.term}
                        </td>
                        <td className="py-2.5 pr-3">${Number(f.amount || 0).toLocaleString()}</td>
                        <td className="py-2.5 pr-3 text-emerald-600 dark:text-emerald-400">
                          ${Number(f.paidAmount || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-3 text-amber-600 dark:text-amber-400">
                          ${Number(f.balanceAmount || 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-3 text-xs">{formatUtcDate(f.dueDate)}</td>
                        <td className="py-2.5">
                          <Badge variant="outline">{f.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DashCard>
        </TabsContent>

        <TabsContent value="attendance">
          <DashCard title="Recent Attendance Logs" icon={CalendarCheck}>
            {attendanceRecords.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No attendance logs recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 pr-3">Date</th>
                      <th className="py-2.5 pr-3">Morning</th>
                      <th className="py-2.5">Afternoon</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {attendanceRecords.map((rec) => (
                      <tr key={rec._id}>
                        <td className="py-2.5 pr-3 font-medium">{formatUtcDate(rec.date)}</td>
                        <td className="py-2.5 pr-3">
                          <Badge variant="outline">{rec.session?.morning?.status || '—'}</Badge>
                        </td>
                        <td className="py-2.5">
                          <Badge variant="outline">{rec.session?.afternoon?.status || '—'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DashCard>
        </TabsContent>

        <TabsContent value="leaves">
          <DashCard title="Student Leave Requests" icon={ClipboardList}>
            {leaves.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No leave requests submitted.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 pr-3">Type</th>
                      <th className="py-2.5 pr-3">Dates</th>
                      <th className="py-2.5 pr-3">Reason</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {leaves.map((l) => (
                      <tr key={l._id}>
                        <td className="py-2.5 pr-3">
                          <Badge variant="secondary">{l.leaveType}</Badge>
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                          {formatUtcDate(l.startDate)} – {formatUtcDate(l.endDate)}
                        </td>
                        <td className="py-2.5 pr-3 text-xs">{l.reason}</td>
                        <td className="py-2.5">
                          <Badge variant="outline">{l.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DashCard>
        </TabsContent>
      </Tabs>
    </DashboardFrame>
  );
}
