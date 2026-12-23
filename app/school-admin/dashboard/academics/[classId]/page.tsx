'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck,
  ClipboardList,
  DollarSign,
  GraduationCap,
  PieChart as PieChartIcon,
  RefreshCw,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { BarTrend, DonutChart } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  SCHOOL_ADMIN_NAV,
  formatUtcDate,
} from '@/components/dashboard/school-admin/school-admin-shared';

const GRADE_COLORS: Record<string, string> = {
  'A+': 'hsl(152 69% 42%)',
  A: 'hsl(160 70% 40%)',
  'B+': 'hsl(173 58% 45%)',
  B: 'hsl(210 75% 52%)',
  C: 'hsl(43 74% 56%)',
  D: 'hsl(27 87% 62%)',
  F: 'hsl(347 77% 58%)',
  AB: 'hsl(215 16% 56%)',
};

export default function SchoolClassDetailAnalyticsPage() {
  const router = useRouter();
  const params = useParams<{ classId: string }>();
  const classId = params?.classId;

  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [classInfo, setClassInfo] = useState<any>(null);
  const [overview, setOverview] = useState({
    totalStudents: 0,
    activeStudents: 0,
    attendanceRate: 0,
    avgExamPercentage: 0,
    passRate: 0,
    totalExams: 0,
    totalBilled: 0,
    totalPaid: 0,
    totalBalance: 0,
    pendingLeaves: 0,
  });
  const [subjectPerformance, setSubjectPerformance] = useState<any[]>([]);
  const [gradeDistribution, setGradeDistribution] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [examinations, setExaminations] = useState<any[]>([]);
  const [examResults, setExamResults] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    if (!classId) return;
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    try {
      setIsLoading(true);
      setErrorMsg('');
      const [profileRes, classRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/academics/class/${classId}/analytics`, {
          headers,
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      const d = classRes.data || {};
      setClassInfo(d.classInfo || null);
      if (d.overview) setOverview(d.overview);
      setSubjectPerformance(d.subjectPerformance || []);
      setGradeDistribution(d.gradeDistribution || []);
      setStudents(d.students || []);
      setExaminations(d.examinations || []);
      setExamResults(d.examResults || []);
      setFees(d.fees || []);
      setLeaves(d.leaves || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
        return;
      }
      setErrorMsg(err.response?.data?.message || 'Failed to load class analytics');
    } finally {
      setIsLoading(false);
    }
  }, [classId, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const donutData = useMemo(
    () =>
      gradeDistribution.map((g) => ({
        name: g.grade,
        value: g.count,
        fill: GRADE_COLORS[g.grade] || 'hsl(217 76% 45%)',
      })),
    [gradeDistribution]
  );

  const classTitle = classInfo ? `${classInfo.className} — ${classInfo.section}` : 'Class Analytics';

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search students, exams, fees…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title={classTitle}
        subtitle={`Teacher: ${classInfo?.teacher?.name || 'Unassigned'} · Students, exam marks, fees, attendance & leave analytics`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/school-admin/dashboard/academics')}
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" /> All Classes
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
          label="Enrolled Students"
          value={String(overview.totalStudents)}
          delta={`${overview.activeStudents} active`}
          icon={Users}
          accent="from-blue-500 to-cyan-400"
        />
        <StatCard
          index={1}
          label="Class Attendance"
          value={`${overview.attendanceRate}%`}
          delta={`${overview.pendingLeaves} pending leaves`}
          icon={CalendarCheck}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Exam Performance"
          value={`${overview.avgExamPercentage}%`}
          delta={`${overview.passRate}% pass · ${overview.totalExams} exams`}
          icon={Award}
          accent="from-indigo-500 to-violet-400"
        />
        <StatCard
          index={3}
          label="Fees Collected"
          value={`$${overview.totalPaid.toLocaleString()}`}
          delta={`$${overview.totalBalance.toLocaleString()} balance`}
          trend={overview.totalBalance > 0 ? 'down' : 'up'}
          icon={DollarSign}
          accent="from-amber-500 to-orange-400"
        />
      </div>

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Subject Examination Performance"
          subtitle="Average score & pass rate by subject"
          icon={BarChart3}
          className="lg:col-span-2"
        >
          {subjectPerformance.length === 0 ? (
            <div className="flex h-[210px] items-center justify-center text-sm text-muted-foreground">
              No graded exam results for this class yet.
            </div>
          ) : (
            <BarTrend
              data={subjectPerformance}
              xKey="subject"
              series={[
                { key: 'avgScore', color: 'hsl(217 76% 45%)', name: 'Avg Score (%)' },
                { key: 'passRate', color: 'hsl(152 69% 42%)', name: 'Pass Rate (%)' },
              ]}
              height={210}
            />
          )}
        </DashCard>

        <DashCard title="Grade Distribution" subtitle="Across graded entries" icon={PieChartIcon}>
          {donutData.length === 0 ? (
            <div className="flex h-[210px] items-center justify-center text-sm text-muted-foreground">
              No grades recorded.
            </div>
          ) : (
            <DonutChart data={donutData} height={210} />
          )}
        </DashCard>
      </div>

      <Tabs defaultValue="students" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="students">
            <GraduationCap className="mr-1.5 h-4 w-4" /> Students ({students.length})
          </TabsTrigger>
          <TabsTrigger value="exams">
            <Award className="mr-1.5 h-4 w-4" /> Exams & Marks ({examResults.length})
          </TabsTrigger>
          <TabsTrigger value="fees">
            <DollarSign className="mr-1.5 h-4 w-4" /> Fees ({fees.length})
          </TabsTrigger>
          <TabsTrigger value="leaves">
            <ClipboardList className="mr-1.5 h-4 w-4" /> Leave Requests ({leaves.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="students">
          <DashCard
            title="Class Student Directory & 360° Summary"
            subtitle="Click any student to open their full individual exam, fee, attendance & leave analytics"
            icon={GraduationCap}
          >
            {isLoading ? (
              <div className="py-10 text-center text-sm text-muted-foreground">Loading students…</div>
            ) : students.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">No students in this class.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-3 pr-4">Student</th>
                      <th className="py-3 pr-4">Attendance</th>
                      <th className="py-3 pr-4">Exam Avg</th>
                      <th className="py-3 pr-4">Fees (Paid / Bal)</th>
                      <th className="py-3 pr-4">Leaves</th>
                      <th className="py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {students.map((stu) => (
                      <tr
                        key={stu._id}
                        onClick={() => router.push(`/school-admin/dashboard/students/${stu._id}`)}
                        className="cursor-pointer transition-colors hover:bg-accent/40"
                      >
                        <td className="py-3 pr-4">
                          <div className="font-medium">{stu.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {stu.admissionNumber} · Roll {stu.rollNumber}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline">{stu.attendanceRate}%</Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="font-medium">{stu.avgExamScore}%</span>
                          <span className="ml-1 text-xs text-muted-foreground">
                            ({stu.examsTaken} exams{stu.examsFailed > 0 ? `, ${stu.examsFailed} failed` : ''})
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            ${Number(stu.paidFees || 0).toLocaleString()}
                          </span>
                          {' / '}
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            ${Number(stu.balanceFees || 0).toLocaleString()}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          {stu.totalLeaves} total
                          {stu.pendingLeaves > 0 && (
                            <Badge variant="secondary" className="ml-1.5 text-[10px]">
                              {stu.pendingLeaves} pending
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <Button variant="ghost" size="sm">
                            View <ArrowRight className="ml-1 h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DashCard>
        </TabsContent>

        <TabsContent value="exams">
          <div className="grid gap-4 lg:grid-cols-3">
            <DashCard title="Scheduled & Completed Exams" icon={Award}>
              {examinations.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No exams yet.</div>
              ) : (
                <div className="space-y-2.5">
                  {examinations.map((ex) => (
                    <div key={ex._id} className="rounded-xl border border-border bg-surface-2 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{ex.subject}</span>
                        <Badge variant="outline">{ex.status}</Badge>
                      </div>
                      <p className="mt-0.5 text-muted-foreground">{ex.title}</p>
                      <p className="mt-1 text-muted-foreground">
                        Max {ex.maxMarks} · {formatUtcDate(ex.examDate)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </DashCard>

            <DashCard title="Student Marks & Grades" icon={BarChart3} className="lg:col-span-2">
              {examResults.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No marks recorded yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                        <th className="py-2.5 pr-3">Student</th>
                        <th className="py-2.5 pr-3">Exam / Subject</th>
                        <th className="py-2.5 pr-3">Marks</th>
                        <th className="py-2.5 pr-3">%</th>
                        <th className="py-2.5">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {examResults.map((r) => (
                        <tr key={r._id}>
                          <td className="py-2.5 pr-3 font-medium">
                            {r.studentId?.name || 'Student'}
                          </td>
                          <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                            {r.examId?.subject} ({r.examId?.title})
                          </td>
                          <td className="py-2.5 pr-3">
                            {r.isAbsent ? 'Absent' : `${r.marksObtained} / ${r.examId?.maxMarks || 100}`}
                          </td>
                          <td className="py-2.5 pr-3">{r.isAbsent ? '—' : `${r.percentage}%`}</td>
                          <td className="py-2.5">
                            <Badge variant={r.passed ? 'outline' : 'destructive'}>{r.grade}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </DashCard>
          </div>
        </TabsContent>

        <TabsContent value="fees">
          <DashCard title="Class Fee Invoices" icon={DollarSign}>
            {fees.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">No fee invoices found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 pr-3">Student</th>
                      <th className="py-2.5 pr-3">Title / Term</th>
                      <th className="py-2.5 pr-3">Billed</th>
                      <th className="py-2.5 pr-3">Paid</th>
                      <th className="py-2.5 pr-3">Balance</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {fees.map((f) => {
                      const billed = Number(f.amount || 0);
                      const paid =
                        Number(f.paidAmount || 0) > 0
                          ? Number(f.paidAmount)
                          : f.status === 'PAID'
                          ? billed
                          : 0;
                      const bal = Math.max(0, billed - paid);
                      return (
                        <tr key={f._id}>
                          <td className="py-2.5 pr-3 font-medium">{f.studentId?.name || 'Student'}</td>
                          <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                            {f.title} · {f.term}
                          </td>
                          <td className="py-2.5 pr-3">${billed.toLocaleString()}</td>
                          <td className="py-2.5 pr-3 text-emerald-600 dark:text-emerald-400">
                            ${paid.toLocaleString()}
                          </td>
                          <td className="py-2.5 pr-3 text-amber-600 dark:text-amber-400">
                            ${bal.toLocaleString()}
                          </td>
                          <td className="py-2.5">
                            <Badge variant="outline">{f.status}</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </DashCard>
        </TabsContent>

        <TabsContent value="leaves">
          <DashCard title="Class Leave Requests" icon={ClipboardList}>
            {leaves.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No leave requests submitted for this class.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 pr-3">Student</th>
                      <th className="py-2.5 pr-3">Type</th>
                      <th className="py-2.5 pr-3">Dates</th>
                      <th className="py-2.5 pr-3">Reason</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {leaves.map((l) => (
                      <tr key={l._id}>
                        <td className="py-2.5 pr-3 font-medium">{l.studentId?.name || 'Student'}</td>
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
