'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  Percent,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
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
  ExaminationAiChatbot,
  type ExaminationDashboardFilterPayload,
  type ExaminationOverviewMetrics,
} from '@/components/dashboard/examination/examination-ai-chatbot';
import {
  formatUtcDate,
  getExaminationNav,
  getExamStatusBadgeClasses,
  getGradeBadgeClasses,
  type IClassOption,
  type IExaminationItem,
  type IExamResultItem,
} from '@/components/dashboard/examination/examination-shared';
import { cn } from '@/lib/utils';

const EMPTY_OVERVIEW: ExaminationOverviewMetrics = {
  totalExams: 0,
  scheduledExams: 0,
  ongoingExams: 0,
  completedExams: 0,
  publishedExams: 0,
  totalGraded: 0,
  pendingMarks: 0,
  averagePercentage: 0,
  passRate: 0,
  absentCount: 0,
};

const GRADE_COLORS: Record<string, string> = {
  'A+': 'hsl(152 69% 42%)',
  A: 'hsl(160 65% 48%)',
  'B+': 'hsl(210 80% 52%)',
  B: 'hsl(221 75% 58%)',
  C: 'hsl(38 92% 50%)',
  D: 'hsl(27 87% 58%)',
  F: 'hsl(347 77% 58%)',
  AB: 'hsl(215 16% 56%)',
};

export default function ExaminationDashboardPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Examination Cell');
  const [profileInitials, setProfileInitials] = useState('EX');

  const [classes, setClasses] = useState<IClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [overview, setOverview] = useState<ExaminationOverviewMetrics>(EMPTY_OVERVIEW);
  const [upcomingExams, setUpcomingExams] = useState<IExaminationItem[]>([]);
  const [gradeDistribution, setGradeDistribution] = useState<Array<{ grade: string; count: number }>>([]);
  const [subjectPerformance, setSubjectPerformance] = useState<
    Array<{ subject: string; avgScore: number; passRate: number }>
  >([]);
  const [scoreTrend, setScoreTrend] = useState<Array<{ date: string; avgScore: number }>>([]);
  const [recentResults, setRecentResults] = useState<IExamResultItem[]>([]);

  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const { aiEnabled } = useAiAccess('examinationToken');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('examinationToken');
    if (!token) {
      router.push('/login/examination');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (selectedClassId !== 'all') params.classId = selectedClassId;
    if (selectedStatus !== 'all') params.status = selectedStatus;
    if (selectedSubject !== 'all') params.subject = selectedSubject;

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, classesRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/get/all/class`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/dashboard/analytics`, {
          headers,
          params,
        }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Examination Cell';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      setClasses(classesRes.data?.classes || []);

      const data = analyticsRes.data?.data;
      if (data) {
        setOverview(data.overview || EMPTY_OVERVIEW);
        setUpcomingExams(data.upcomingExams || []);
        setGradeDistribution(data.gradeDistribution || []);
        setSubjectPerformance(data.subjectPerformance || []);
        setScoreTrend(data.scoreTrend || []);
        setRecentResults(data.recentResults || []);
      }
    } catch (error: any) {
      console.error('Failed to fetch examination dashboard', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('examinationToken');
        router.push('/login/examination');
      } else {
        setErrorMsg(error.response?.data?.message || 'Failed to load examination analytics.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, selectedClassId, selectedStatus, selectedSubject]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleApplyAiFilter = useCallback((filter: ExaminationDashboardFilterPayload) => {
    if (filter.reset) {
      setSelectedClassId('all');
      setSelectedStatus('all');
      setSelectedSubject('all');
      return;
    }
    setSelectedClassId(filter.classId || 'all');
    setSelectedStatus(filter.status || 'all');
    setSelectedSubject(filter.subject || 'all');
  }, []);

  const hasActiveFilters =
    selectedClassId !== 'all' || selectedStatus !== 'all' || selectedSubject !== 'all';

  const navSections = useMemo(
    () => getExaminationNav(overview.scheduledExams + overview.ongoingExams),
    [overview.scheduledExams, overview.ongoingExams]
  );

  const gradeDonutData = useMemo(
    () =>
      gradeDistribution.map((g) => ({
        name: g.grade,
        value: g.count,
        fill: GRADE_COLORS[g.grade] || 'hsl(340 75% 50%)',
      })),
    [gradeDistribution]
  );

  const formattedTrend = useMemo(
    () =>
      scoreTrend.map((t) => ({
        shortDate: t.date.slice(5),
        avgScore: t.avgScore,
      })),
    [scoreTrend]
  );

  const subjectChartData = useMemo(
    () =>
      subjectPerformance.map((s) => ({
        subject: s.subject,
        avgScore: s.avgScore,
        passRate: s.passRate,
      })),
    [subjectPerformance]
  );

  return (
    <DashboardFrame
      brandGradient="from-rose-500 to-pink-400"
      portalLabel="Examination Cell"
      navSections={navSections}
      searchPlaceholder="Search exams, results, grades…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        {
          title: `${overview.scheduledExams} scheduled exams`,
          sub: `${overview.pendingMarks} marks pending entry`,
        },
        {
          title: `${overview.publishedExams} published exams`,
          sub: `${overview.passRate}% overall pass rate`,
        },
      ]}
      rightPanelLabel="AI Assistant"
      rightPanel={
        aiEnabled ? (
          <ExaminationAiChatbot
            profileName={profileName}
            overview={overview}
            isLoadingDashboard={isLoading}
            externalTrigger={aiTrigger}
            onRefreshDashboard={fetchDashboard}
            onApplyFilter={handleApplyAiFilter}
          />
        ) : undefined
      }
    >
      <DashHeader
        title="Examination Management"
        subtitle="Schedules, marks entry, grade analytics, and result publishing"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger className="h-8 w-[155px] text-xs">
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

            <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
              <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', isLoading && 'animate-spin')} />
              Refresh
            </Button>

            <Button size="sm" onClick={() => router.push('/examination/exams')}>
              <Plus className="mr-1.5 h-4 w-4" /> Schedule Exam
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      {hasActiveFilters && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 px-3.5 py-2 text-xs">
          <span className="font-semibold text-rose-600 dark:text-rose-400">Active Filters:</span>
          {selectedClassId !== 'all' && (
            <Badge variant="outline" className="border-rose-500/40 bg-card">
              Class filtered
            </Badge>
          )}
          {selectedStatus !== 'all' && (
            <Badge variant="outline" className="border-rose-500/40 bg-card">
              Status: {selectedStatus}
            </Badge>
          )}
          {selectedSubject !== 'all' && (
            <Badge variant="outline" className="border-rose-500/40 bg-card">
              Subject: {selectedSubject}
            </Badge>
          )}
          <button
            type="button"
            onClick={() => handleApplyAiFilter({ reset: true })}
            className="ml-auto font-medium text-rose-600 hover:underline dark:text-rose-400"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            index={0}
            label="Upcoming Exams"
            value={String(overview.scheduledExams + overview.ongoingExams)}
            delta={`${overview.totalExams} total`}
            icon={FileCheck2}
            accent="from-rose-500 to-pink-400"
          />
          <StatCard
            index={1}
            label="Pending Marks"
            value={String(overview.pendingMarks)}
            delta={`${overview.totalGraded} graded`}
            icon={ClipboardList}
            accent="from-amber-500 to-orange-400"
          />
          <StatCard
            index={2}
            label="Published Exams"
            value={String(overview.publishedExams)}
            delta={`${overview.completedExams} completed`}
            icon={CheckCircle2}
            accent="from-emerald-500 to-teal-400"
          />
          <StatCard
            index={3}
            label="Pass Rate"
            value={`${overview.passRate}%`}
            delta={`Avg ${overview.averagePercentage}%`}
            icon={Percent}
            accent="from-pink-500 to-rose-400"
          />
        </div>

        {/* Summary Card with "Dive deeper with AI" */}
        <DashCard
          title="Examination cell summary"
          subtitle="Automated assessment and grading overview"
          icon={Sparkles}
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isLoading ? (
              'Compiling examination schedules, grading progress, and subject performance…'
            ) : (
              <>
                Currently managing{' '}
                <span className="font-semibold text-foreground">{overview.totalExams}</span>{' '}
                examination(s) ({overview.scheduledExams} scheduled, {overview.publishedExams}{' '}
                published). A total of{' '}
                <span className="font-semibold text-foreground">{overview.totalGraded}</span>{' '}
                student result(s) have been graded with an average score of{' '}
                <span className="font-semibold text-foreground">
                  {overview.averagePercentage}%
                </span>{' '}
                and a{' '}
                <span className="font-semibold text-foreground">{overview.passRate}%</span> pass
                rate, while{' '}
                <span className="font-semibold text-foreground">{overview.pendingMarks}</span>{' '}
                mark entry(s) remain pending.
              </>
            )}
          </p>

          {aiEnabled && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full border-rose-500/30 bg-rose-500/5 text-xs hover:bg-rose-500/10"
                onClick={() =>
                  setAiTrigger({
                    id: Date.now(),
                    prompt:
                      'Give me a complete summary of upcoming exams, pending marks, pass rate, and subject performance.',
                  })
                }
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-rose-500" />
                Dive deeper with AI
              </Button>
            </div>
          )}
        </DashCard>

        {/* Primary Charts Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="Score Trends"
            subtitle="Average percentage across exam dates"
            icon={TrendingUp}
            className="lg:col-span-2"
          >
            {formattedTrend.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading trend...' : 'Grade student marks to view score trends.'}
              </div>
            ) : (
              <AreaTrend
                data={formattedTrend}
                xKey="shortDate"
                series={[{ key: 'avgScore', color: 'hsl(340 75% 50%)', name: 'Average (%)' }]}
                height={220}
              />
            )}
          </DashCard>

          <DashCard title="Grade Distribution" subtitle="Across graded results" icon={Award}>
            {gradeDonutData.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading...' : 'No graded results yet.'}
              </div>
            ) : (
              <DonutChart data={gradeDonutData} height={220} />
            )}
          </DashCard>
        </div>

        {/* Secondary Row */}
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard
            title="Subject Performance"
            subtitle="Average score & pass rate by subject"
            icon={BarChart3}
            className="lg:col-span-2"
          >
            {subjectChartData.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                {isLoading ? 'Loading subjects...' : 'No subject scores recorded yet.'}
              </div>
            ) : (
              <BarTrend
                data={subjectChartData}
                xKey="subject"
                series={[
                  { key: 'avgScore', color: 'hsl(340 75% 50%)', name: 'Avg Score (%)' },
                  { key: 'passRate', color: 'hsl(152 69% 45%)', name: 'Pass Rate (%)' },
                ]}
                height={220}
              />
            )}
          </DashCard>

          <DashCard
            title="Upcoming Exams"
            subtitle="Scheduled & ongoing"
            icon={CalendarDays}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/examination/exams')}
              >
                All <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            }
          >
            {upcomingExams.length === 0 ? (
              <div className="flex h-[220px] flex-col items-center justify-center text-center text-sm text-muted-foreground">
                <p>No upcoming exams scheduled.</p>
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => router.push('/examination/exams')}
                >
                  Schedule one now
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingExams.slice(0, 4).map((exam) => (
                  <button
                    key={exam._id}
                    type="button"
                    onClick={() => router.push(`/examination/marks?examId=${exam._id}`)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface-2 p-3 text-left transition-colors hover:border-rose-500/40 hover:bg-accent"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {exam.subject} · {exam.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {exam.classId ? `${exam.classId.className}-${exam.classId.section}` : '—'}{' '}
                        · {formatUtcDate(exam.examDate)} · {exam.startTime}
                      </p>
                    </div>
                    <Badge variant="outline" className={getExamStatusBadgeClasses(exam.status)}>
                      {exam.status}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </DashCard>
        </div>

        {/* Recent Graded Results */}
        <DashCard
          title="Recent Graded Results"
          subtitle="Latest marks entered across examinations"
          icon={ClipboardList}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/examination/results')}
            >
              View All Results <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 pr-3 font-medium whitespace-nowrap">Student</th>
                  <th className="px-3 py-3 font-medium whitespace-nowrap">Exam / Subject</th>
                  <th className="px-3 py-3 font-medium whitespace-nowrap">Class</th>
                  <th className="px-3 py-3 font-medium whitespace-nowrap">Marks</th>
                  <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Grade</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      Loading recent results...
                    </td>
                  </tr>
                ) : recentResults.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      No exam marks entered yet.
                    </td>
                  </tr>
                ) : (
                  recentResults.map((res) => (
                    <tr key={res._id} className="border-b border-border/50 last:border-0">
                      <td className="py-3 pr-3 font-medium whitespace-nowrap">
                        {res.studentId?.name || '—'}
                        {res.studentId?.rollNumber ? (
                          <span className="ml-2 text-xs text-muted-foreground">
                            #{res.studentId.rollNumber}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                        {res.examId ? `${res.examId.subject} (${res.examId.title})` : '—'}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                        {res.classId
                          ? `${res.classId.className} - ${res.classId.section}`
                          : '—'}
                      </td>
                      <td className="px-3 py-3 font-medium whitespace-nowrap">
                        {res.isAbsent
                          ? 'Absent'
                          : `${res.marksObtained} / ${res.examId?.maxMarks ?? 100}`}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Badge variant="outline" className={getGradeBadgeClasses(res.grade)}>
                          {res.grade} ({res.percentage}%)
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
    </DashboardFrame>
  );
}
