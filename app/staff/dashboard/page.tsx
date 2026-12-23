'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  Clock,
  MessageSquare,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { useAiAccess } from '@/components/dashboard/use-ai-access';
import { ActivityRow, DashCard, StatCard } from '@/components/dashboard/primitives';
import { BarTrend, DonutChart, LineTrend } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  StaffAiChatbot,
  type StaffDashboardFilterPayload,
  type StaffOverviewMetrics,
} from '@/components/dashboard/staff/staff-ai-chatbot';
import {
  formatUtcDate,
  getAssignmentBadgeClasses,
  getStaffNav,
  type IStaffAssignmentItem,
} from '@/components/dashboard/staff/staff-shared';

const EMPTY_OVERVIEW: StaffOverviewMetrics = {
  myClassesCount: 0,
  activeClassesCount: 0,
  allSchoolClassesCount: 0,
  hasAssignedClasses: false,
  totalStudents: 0,
  todayAttendanceRate: 0,
  todayMarked: 0,
  presentToday: 0,
  lateToday: 0,
  absentToday: 0,
  activeAssignmentsCount: 0,
  pendingGradingCount: 0,
  averageExamScore: 0,
  pendingLeavesCount: 0,
  unreadMessagesCount: 0,
};

const CLASS_COLORS = [
  'hsl(175 65% 40%)',
  'hsl(190 80% 45%)',
  'hsl(152 65% 45%)',
  'hsl(43 74% 56%)',
  'hsl(210 75% 52%)',
  'hsl(262 65% 55%)',
];

export default function StaffDashboardPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Educator');
  const [profileInitials, setProfileInitials] = useState('ED');
  const [schoolName, setSchoolName] = useState('Your School');

  const [overview, setOverview] = useState<StaffOverviewMetrics>(EMPTY_OVERVIEW);
  const [classDistribution, setClassDistribution] = useState<
    Array<{ _id: string; name: string; value: number; isAssignedToMe: boolean }>
  >([]);
  const [weeklyAttendance, setWeeklyAttendance] = useState<
    Array<{ day: string; date: string; present: number }>
  >([]);
  const [scoreTrend, setScoreTrend] = useState<Array<{ label: string; score: number }>>([]);
  const [upcomingAssignments, setUpcomingAssignments] = useState<IStaffAssignmentItem[]>([]);
  const [upcomingExams, setUpcomingExams] = useState<
    Array<{
      _id: string;
      title: string;
      subject: string;
      examDate: string;
      startTime: string;
      room: string;
      classId?: { className: string; section: string } | null;
    }>
  >([]);
  const [recentActivities, setRecentActivities] = useState<
    Array<{ actor: string; action: string; target: string; time: string }>
  >([]);

  const [selectedClassId, setSelectedClassId] = useState('all');
  const [selectedClassLabel, setSelectedClassLabel] = useState('');
  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const { aiEnabled } = useAiAccess('staffToken');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) {
      router.push('/login/staff');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (selectedClassId !== 'all') params.classId = selectedClassId;

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/dashboard/analytics`, { headers, params }),
      ]);

      if (profileRes.data?.staff) {
        const name = profileRes.data.staff.name || 'Educator';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }
      if (profileRes.data?.school?.schoolName) {
        setSchoolName(profileRes.data.school.schoolName);
      }

      const data = analyticsRes.data || {};
      setOverview(data.overview || EMPTY_OVERVIEW);
      setClassDistribution(data.classDistribution || []);
      setWeeklyAttendance(data.weeklyAttendance || []);
      setScoreTrend(data.scoreTrend || []);
      setUpcomingAssignments(data.upcomingAssignments || []);
      setUpcomingExams(data.upcomingExams || []);
      setRecentActivities(data.recentActivities || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('staffToken');
        router.push('/login/staff');
        return;
      }
      setErrorMsg(err.response?.data?.message || 'Failed to load teacher workspace');
    } finally {
      setIsLoading(false);
    }
  }, [router, selectedClassId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const navSections = useMemo(
    () =>
      getStaffNav({
        classesCount: overview.activeClassesCount,
        assignmentsCount: overview.activeAssignmentsCount,
        unreadMessages: overview.unreadMessagesCount,
      }),
    [overview.activeClassesCount, overview.activeAssignmentsCount, overview.unreadMessagesCount]
  );

  const donutData = useMemo(
    () =>
      classDistribution.map((item, idx) => ({
        name: item.name,
        value: item.value,
        fill: CLASS_COLORS[idx % CLASS_COLORS.length],
      })),
    [classDistribution]
  );

  const summarySentence = useMemo(() => {
    if (isLoading) return 'Synchronizing live classes, attendance records, and homework status…';
    if (overview.activeClassesCount === 0) {
      return `Welcome to ${schoolName}. No classes are configured yet — reach out to your school admin to assign sections.`;
    }
    return `You are overseeing ${overview.activeClassesCount} active class(es) with ${overview.totalStudents} students at ${schoolName}. Today's attendance stands at ${overview.todayAttendanceRate}% (${overview.presentToday + overview.lateToday} present/late, ${overview.absentToday} absent), alongside ${overview.activeAssignmentsCount} active assignment(s) and ${overview.pendingLeavesCount} pending leave approval(s).`;
  }, [isLoading, overview, schoolName]);

  return (
    <DashboardFrame
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={navSections}
      searchPlaceholder="Search classes, students, assignments…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        ...(overview.pendingLeavesCount > 0
          ? [{ title: `${overview.pendingLeavesCount} leave request(s) awaiting review`, sub: 'Attendance' }]
          : []),
        ...(overview.unreadMessagesCount > 0
          ? [{ title: `${overview.unreadMessagesCount} unread parent message(s)`, sub: 'Messages' }]
          : []),
        ...(overview.activeAssignmentsCount > 0
          ? [{ title: `${overview.activeAssignmentsCount} active assignment(s)`, sub: `${overview.pendingGradingCount} pending grade` }]
          : []),
      ]}
      rightPanelLabel="Teaching AI"
      rightPanel={
        aiEnabled ? (
          <StaffAiChatbot
            profileName={profileName}
            overview={overview}
            isLoadingDashboard={isLoading}
            externalTrigger={aiTrigger}
            onRefreshDashboard={fetchDashboard}
            onApplyFilter={(filter: StaffDashboardFilterPayload) => {
              if (filter.reset) {
                setSelectedClassId('all');
                setSelectedClassLabel('');
                return;
              }
              if (filter.classId) {
                setSelectedClassId(filter.classId);
                setSelectedClassLabel(filter.classLabel || filter.classId);
              }
            }}
          />
        ) : undefined
      }
    >
      <DashHeader
        title="Teacher Workspace"
        subtitle={`${schoolName} · Classes, attendance, homework & grading`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchDashboard}
              disabled={isLoading}
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/staff/attendance')}
            >
              <CalendarCheck className="mr-1.5 h-3.5 w-3.5" /> Take Attendance
            </Button>
            <Button size="sm" onClick={() => router.push('/staff/assignments')}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> New Assignment
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      {selectedClassId !== 'all' && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-teal-500/30 bg-teal-500/5 px-3.5 py-2 text-xs">
          <span className="font-semibold text-teal-700 dark:text-teal-400">Active AI Filter:</span>
          <span className="rounded-md border border-teal-500/40 bg-card px-2 py-0.5 font-medium">
            Class: {selectedClassLabel || selectedClassId}
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedClassId('all');
              setSelectedClassLabel('');
            }}
            className="ml-auto font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            Clear filter
          </button>
        </div>
      )}

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Classroom AI Brief
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{summarySentence}</p>
          </div>
          {aiEnabled && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-teal-500/30 bg-teal-500/5 text-teal-600 hover:bg-teal-500/10 dark:text-teal-400"
              onClick={() =>
                setAiTrigger({
                  id: Date.now(),
                  prompt:
                    'Give me a complete summary of my classes, attendance rate, assignments, and parent messages.',
                })
              }
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Dive deeper with AI
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label={overview.hasAssignedClasses ? 'My Classes' : 'School Classes'}
          value={String(overview.activeClassesCount)}
          delta={`${overview.totalStudents} students`}
          icon={BookOpen}
          accent="from-teal-500 to-cyan-400"
        />
        <StatCard
          index={1}
          label="Today's Attendance"
          value={`${overview.todayAttendanceRate}%`}
          delta={`${overview.todayMarked} marked today`}
          trend={overview.todayAttendanceRate >= 80 || overview.todayMarked === 0 ? 'up' : 'down'}
          icon={CalendarCheck}
          accent="from-cyan-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Active Assignments"
          value={String(overview.activeAssignmentsCount)}
          delta={`${overview.pendingGradingCount} pending grade`}
          trend={overview.pendingGradingCount > 0 ? 'down' : 'up'}
          icon={ClipboardList}
          accent="from-teal-500 to-emerald-400"
        />
        <StatCard
          index={3}
          label="Avg Exam Score"
          value={`${overview.averageExamScore}%`}
          delta={`${overview.pendingLeavesCount} leave reqs`}
          icon={Award}
          accent="from-emerald-500 to-cyan-400"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Weekly Attendance Rate"
          subtitle="Recent classroom roll-call %"
          icon={CalendarCheck}
          className="lg:col-span-2"
        >
          {weeklyAttendance.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No attendance logs recorded yet.
            </div>
          ) : (
            <BarTrend
              data={weeklyAttendance}
              xKey="day"
              series={[{ key: 'present', color: 'hsl(175 65% 40%)', name: 'Present %', maxBarSize: 36 }]}
              height={220}
            />
          )}
        </DashCard>

        <DashCard title="Class Distribution" subtitle="Students per section" icon={BookOpen}>
          {donutData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No class distribution data available.
            </div>
          ) : (
            <DonutChart data={donutData} height={220} />
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Exam Score Trend"
          subtitle="Average score across class exams"
          icon={TrendingUp}
        >
          {scoreTrend.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              No graded examination data yet.
            </div>
          ) : (
            <LineTrend
              data={scoreTrend}
              xKey="label"
              series={[{ key: 'score', color: 'hsl(175 65% 40%)', name: 'Avg %' }]}
              height={200}
            />
          )}
        </DashCard>

        <DashCard
          title="Active Assignments"
          subtitle="Homework deadlines & grading progress"
          icon={ClipboardList}
          className="lg:col-span-2"
          action={
            <Button variant="ghost" size="sm" onClick={() => router.push('/staff/assignments')}>
              View all <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          }
        >
          {upcomingAssignments.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              No active assignments right now.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {upcomingAssignments.map((a) => (
                <div key={a._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.subject} · {a.classId ? `${a.classId.className} - ${a.classId.section}` : 'Class'} · Due {formatUtcDate(a.dueDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {a.gradedCount}/{a.totalStudents} graded
                    </span>
                    <Badge className={getAssignmentBadgeClasses(a.status)}>{a.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Upcoming Examinations"
          subtitle="Scheduled assessments"
          icon={Clock}
          className="lg:col-span-2"
        >
          {upcomingExams.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No upcoming examinations scheduled for your classes.
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingExams.map((exam) => (
                <div
                  key={exam._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-2 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {exam.subject} — {exam.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {exam.classId ? `${exam.classId.className} - ${exam.classId.section}` : 'Class'} · {exam.room}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-medium">{formatUtcDate(exam.examDate)}</p>
                    <p className="text-muted-foreground">{exam.startTime}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>

        <DashCard title="Recent Activity" icon={MessageSquare}>
          {recentActivities.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No recent activity logged yet.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {recentActivities.map((act, idx) => (
                <ActivityRow
                  key={`${act.target}-${idx}`}
                  actor={act.actor}
                  action={act.action}
                  target={act.target}
                  time={act.time}
                  tone={idx % 2 === 0 ? 'bg-teal-500' : 'bg-cyan-500'}
                />
              ))}
            </div>
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
