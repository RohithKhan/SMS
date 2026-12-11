'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  Clock,
  Download,
  Megaphone,
  MessageSquare,
  Receipt,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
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
  ParentAiChatbot,
  type ParentOverviewMetrics,
} from '@/components/dashboard/parent/parent-ai-chatbot';
import {
  formatUtcDate,
  getFeeBadgeClasses,
  getHomeworkBadgeClasses,
  getParentNav,
  getStoredChildId,
  setStoredChildId,
  type IParentChildItem,
} from '@/components/dashboard/parent/parent-shared';

const EMPTY_OVERVIEW: ParentOverviewMetrics = {
  attendanceRate: 0,
  presentDays: 0,
  absentDays: 0,
  lateDays: 0,
  totalDays: 0,
  pendingHomeworkCount: 0,
  totalHomeworkCount: 0,
  averageScore: 0,
  latestGrade: '—',
  examsCompleted: 0,
  feeStatusLabel: 'No Invoices',
  totalFeesPending: 0,
  totalFeesPaid: 0,
  unreadMessagesCount: 0,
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

export default function ParentDashboardPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [schoolName, setSchoolName] = useState('Your School');

  const [children, setChildren] = useState<IParentChildItem[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => getStoredChildId());
  const [activeChild, setActiveChild] = useState<IParentChildItem | null>(null);

  const [overview, setOverview] = useState<ParentOverviewMetrics>(EMPTY_OVERVIEW);
  const [attendanceTrend, setAttendanceTrend] = useState<Array<{ date: string; rate: number }>>([]);
  const [gradeBreakdown, setGradeBreakdown] = useState<Array<{ grade: string; count: number }>>([]);
  const [subjectScores, setSubjectScores] = useState<
    Array<{ subject: string; score: number; grade: string }>
  >([]);
  const [homework, setHomework] = useState<
    Array<{ _id: string; subject: string; title: string; dueDate: string; status: string }>
  >([]);
  const [announcements, setAnnouncements] = useState<
    Array<{ _id: string; title: string; content: string; publishedAt: string }>
  >([]);
  const [recentMessages, setRecentMessages] = useState<
    Array<{
      _id: string;
      subject: string;
      body: string;
      senderRole: string;
      createdAt: string;
      staffId?: { name: string } | null;
    }>
  >([]);
  const [fees, setFees] = useState<
    Array<{ _id: string; title: string; term: string; amount: number; status: string; dueDate: string }>
  >([]);

  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('parentToken');
    if (!token) {
      router.push('/login/parent');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (selectedStudentId) params.studentId = selectedStudentId;

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/profile`, { headers, params }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/dashboard/analytics`, { headers, params }),
      ]);

      if (profileRes.data?.profile) {
        const name = profileRes.data.profile.name || 'Parent';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      const data = analyticsRes.data || {};
      setSchoolName(data.school?.schoolName || 'Your School');
      setChildren(data.children || []);
      setActiveChild(data.activeChild || null);
      if (data.activeChild?._id) {
        setSelectedStudentId(data.activeChild._id);
        setStoredChildId(data.activeChild._id);
      }

      setOverview(data.overview || EMPTY_OVERVIEW);
      setAttendanceTrend(data.attendanceTrend || []);
      setGradeBreakdown(data.gradeBreakdown || []);
      setSubjectScores(data.subjectScores || []);
      setHomework(data.homework || []);
      setAnnouncements(data.announcements || []);
      setRecentMessages(data.recentMessages || []);
      setFees(data.fees || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('parentToken');
        router.push('/login/parent');
        return;
      }
      setErrorMsg(err.response?.data?.message || 'Failed to load parent portal');
    } finally {
      setIsLoading(false);
    }
  }, [router, selectedStudentId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const navSections = useMemo(
    () =>
      getParentNav({
        pendingHomework: overview.pendingHomeworkCount,
        unreadMessages: overview.unreadMessagesCount,
      }),
    [overview.pendingHomeworkCount, overview.unreadMessagesCount]
  );

  const donutData = useMemo(
    () =>
      gradeBreakdown.map((g) => ({
        name: g.grade,
        value: g.count,
        fill: GRADE_COLORS[g.grade] || 'hsl(215 16% 56%)',
      })),
    [gradeBreakdown]
  );

  const downloadSummaryCsv = () => {
    if (!activeChild) return;
    const rows = [
      ['Student', 'Admission No', 'Class', 'Attendance %', 'Avg Exam %', 'Latest Grade', 'Fee Status'],
      [
        activeChild.name,
        activeChild.admissionNumber,
        activeChild.classId ? `${activeChild.classId.className}-${activeChild.classId.section}` : '—',
        `${overview.attendanceRate}%`,
        `${overview.averageScore}%`,
        overview.latestGrade,
        overview.feeStatusLabel,
      ],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeChild.name.replace(/\s+/g, '_')}_progress_summary.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const childSubtitle = activeChild
    ? `${activeChild.name}'s progress at ${schoolName} · ${activeChild.classId ? `${activeChild.classId.className} - ${activeChild.classId.section}` : 'Class'
    }`
    : `${schoolName} · Family Overview`;

  const summarySentence = useMemo(() => {
    if (isLoading) return 'Fetching real-time attendance, coursework, and examination updates…';
    if (!activeChild) {
      return `Welcome to ${schoolName}. No linked student records were found for your email yet.`;
    }
    return `${activeChild.name} has ${overview.attendanceRate}% attendance across ${overview.totalDays} recorded day(s), ${overview.pendingHomeworkCount} pending homework item(s), an average exam score of ${overview.averageScore}% (latest grade ${overview.latestGrade}), and fee status: ${overview.feeStatusLabel}.`;
  }, [isLoading, activeChild, schoolName, overview]);

  return (
    <DashboardFrame
      brandGradient="from-orange-500 to-amber-400"
      portalLabel="Parent Portal"
<<<<<<< HEAD
      navSections={navSections}
      searchPlaceholder="Search announcements, messages…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        ...(overview.pendingHomeworkCount > 0
          ? [{ title: `${overview.pendingHomeworkCount} homework item(s) pending`, sub: activeChild?.name || 'Homework' }]
          : []),
        ...(overview.totalFeesPending > 0
          ? [{ title: `$${overview.totalFeesPending.toLocaleString()} fee invoice pending`, sub: 'Fees' }]
          : []),
        ...(overview.unreadMessagesCount > 0
          ? [{ title: `${overview.unreadMessagesCount} unread teacher message(s)`, sub: 'Messages' }]
          : []),
      ]}
      rightPanelLabel="Family AI"
      rightPanel={
        <ParentAiChatbot
          profileName={profileName}
          childName={activeChild?.name || ''}
          studentId={activeChild?._id || ''}
          overview={overview}
          isLoadingDashboard={isLoading}
          externalTrigger={aiTrigger}
          onRefreshDashboard={fetchDashboard}
        />
      }
    >
      <DashHeader
        title="Parent Portal"
        subtitle={childSubtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {children.length > 1 && (
              <Select
                value={selectedStudentId}
                onValueChange={(id) => {
                  setSelectedStudentId(id);
                  setStoredChildId(id);
                }}
              >
                <SelectTrigger className="h-9 w-44">
                  <SelectValue placeholder="Select child" />
                </SelectTrigger>
                <SelectContent>
                  {children.map((c) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.name} ({c.classId ? `${c.classId.className}-${c.classId.section}` : '—'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={downloadSummaryCsv} disabled={!activeChild}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Report
            </Button>
            <Button size="sm" onClick={() => router.push('/parent/messages')}>
              <MessageSquare className="mr-1.5 h-3.5 w-3.5" /> Message Teacher
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Student Progress Brief
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{summarySentence}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full border-orange-500/30 bg-orange-500/5 text-orange-600 hover:bg-orange-500/10 dark:text-orange-400"
            onClick={() =>
              setAiTrigger({
                id: Date.now(),
                prompt:
                  'Give me an overall progress summary covering attendance, homework, exam scores, and fees.',
              })
            }
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Dive deeper with AI
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Child Attendance"
          value={`${overview.attendanceRate}%`}
          delta={`${overview.presentDays + overview.lateDays}/${overview.totalDays} days`}
          trend={overview.attendanceRate >= 85 || overview.totalDays === 0 ? 'up' : 'down'}
          icon={CalendarCheck}
          accent="from-orange-500 to-amber-400"
        />
        <StatCard
          index={1}
          label="Homework"
          value={String(overview.totalHomeworkCount)}
          delta={`${overview.pendingHomeworkCount} pending`}
          trend={overview.pendingHomeworkCount > 0 ? 'down' : 'up'}
          icon={BookOpen}
          accent="from-amber-500 to-orange-400"
        />
        <StatCard
          index={2}
          label="Latest Grade"
          value={overview.latestGrade}
          delta={`Avg ${overview.averageScore}%`}
          icon={Award}
          accent="from-orange-500 to-yellow-400"
        />
        <StatCard
          index={3}
          label="Fee Status"
          value={overview.feeStatusLabel}
          delta={`$${overview.totalFeesPaid.toLocaleString()} paid`}
          trend={overview.totalFeesPending > 0 ? 'down' : 'up'}
          icon={Receipt}
          accent="from-amber-500 to-orange-400"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Child Attendance"
          subtitle="Recent attendance rate (%)"
          icon={CalendarCheck}
          className="lg:col-span-2"
        >
          {attendanceTrend.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No attendance logs recorded yet.
            </div>
          ) : (
            <AreaTrend
              data={attendanceTrend}
              xKey="date"
              series={[{ key: 'rate', color: 'hsl(30 80% 50%)', name: 'Attendance %' }]}
              height={220}
            />
          )}
        </DashCard>

        <DashCard title="Grade Breakdown" subtitle="By grade band" icon={Award}>
          {donutData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No graded exams posted yet.
            </div>
          ) : (
            <DonutChart data={donutData} height={220} />
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Examination Results"
          subtitle="Latest subject scores (%)"
          icon={TrendingUp}
          className="lg:col-span-2"
        >
          {subjectScores.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              No subject exam results available yet.
            </div>
          ) : (
            <BarTrend
              data={subjectScores}
              xKey="subject"
              series={[{ key: 'score', color: 'hsl(30 80% 50%)', name: 'Score %', maxBarSize: 36 }]}
              height={200}
            />
          )}
        </DashCard>

        <DashCard title="Homework" subtitle="Upcoming & submitted" icon={BookOpen}>
          {homework.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No assignments posted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {homework.slice(0, 4).map((h) => (
                <div key={h._id} className="rounded-xl border border-border bg-surface-2 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">{h.subject}</p>
                    <Badge className={getHomeworkBadgeClasses(h.status)}>{h.status}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {h.title} · Due {formatUtcDate(h.dueDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard title="School Announcements" icon={Megaphone}>
          {announcements.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No announcements published.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {announcements.map((a) => (
                <div key={a._id} className="flex items-start gap-2.5 py-3">
                  <Bell className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                  <div>
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{formatUtcDate(a.publishedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>

        <DashCard title="Messages" icon={MessageSquare}>
          {recentMessages.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No recent messages.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {recentMessages.map((m) => (
                <div key={m._id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">
                      {m.senderRole === 'STAFF' ? m.staffId?.name || 'School Staff' : 'You'}
                    </p>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatUtcDate(m.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {m.subject} — {m.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DashCard>

        <DashCard title="Fee Status" subtitle={overview.feeStatusLabel} icon={Receipt}>
          {fees.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
              <Clock className="h-4 w-4" /> No fee invoices on file right now.
            </div>
          ) : (
            <div className="space-y-3">
              {fees.slice(0, 3).map((fee) => (
                <div key={fee._id} className="rounded-xl border border-border bg-surface-2 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{fee.title}</span>
                    <Badge className={getFeeBadgeClasses(fee.status)}>{fee.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ${fee.amount.toLocaleString()} · {fee.term} · Due {formatUtcDate(fee.dueDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>
=======
      navSections={NAV}
      searchPlaceholder="Search announcements, messages…"
      profileName="Parent"
      profileInitials="PA"
      notifications={[
        { title: 'Science fair notice posted', sub: 'School · 10m ago' },
        { title: 'Aria’s Math test graded: A−', sub: 'Ms. Tan · 2h ago' },
        { title: 'Term 2 fee receipt issued', sub: 'Accounts · 1d ago' },
      ]}
    >
      <DashHeader
        title="Parent Portal"
        subtitle="Aria’s progress at Northfield Academy · Grade 6-B"
        actions={
          <>
            <Button variant="outline" size="sm"><Download className="mr-1.5 h-4 w-4" /> Download Report</Button>
            <Button size="sm"><MessageSquare className="mr-1.5 h-4 w-4" /> Message Teacher</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label="Child Attendance" value="97.8%" delta="Excellent" icon={CalendarCheck} accent="from-orange-500 to-amber-400" />
        <StatCard index={1} label="Homework" value="3" delta="2 pending" trend="down" icon={BookOpen} accent="from-amber-500 to-orange-400" />
        <StatCard index={2} label="Current Grade" value="A−" delta="Stable" icon={Award} accent="from-orange-500 to-yellow-400" />
        <StatCard index={3} label="Fee Status" value="Paid" delta="Term 2" icon={Receipt} accent="from-amber-500 to-orange-400" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard title="Child Attendance" subtitle="Weekly rate (%)" icon={CalendarCheck} className="lg:col-span-2">
          <AreaTrend
            data={ATT_TREND}
            xKey="week"
            series={[{ key: 'rate', color: 'hsl(30 80% 50%)', name: 'Attendance' }]}
            height={220}
          />
        </DashCard>

        <DashCard title="Grade Breakdown" subtitle="By grade band" icon={Award}>
          <DonutChart data={GRADE_PIE} height={220} />
        </DashCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard title="Examination Results" subtitle="Latest subject scores" icon={TrendingUp} className="lg:col-span-2">
          <BarTrend
            data={SUBJECT_BAR}
            xKey="name"
            series={[{ key: 'score', color: 'hsl(30 80% 50%)', maxBarSize: 36 }]}
            height={200}
          />
        </DashCard>

        <DashCard title="Homework" subtitle="Upcoming & submitted" icon={BookOpen}>
          <div className="space-y-3">
            {HOMEWORK.map((h) => (
              <div key={h.title} className="rounded-xl border border-border bg-surface-2 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{h.subject}</p>
                  <Badge variant={h.status === 'Submitted' ? 'default' : 'secondary'} className={h.status === 'Submitted' ? 'bg-chart-5/15 text-chart-5 hover:bg-chart-5/15' : 'bg-chart-4/15 text-chart-4 hover:bg-chart-4/15'}>
                    {h.status}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{h.title} · Due {h.due}</p>
              </div>
            ))}
          </div>
        </DashCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard title="School Announcements" icon={Megaphone}>
          <div className="divide-y divide-border/50">
            {ANNOUNCEMENTS.map((a) => (
              <div key={a.title} className="flex items-start gap-2.5 py-3">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                <div>
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
        </DashCard>

        <DashCard title="Messages" icon={MessageSquare}>
          <div className="divide-y divide-border/50">
            {MESSAGES.map((m) => (
              <div key={m.from} className="py-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{m.from}</p>
                  <span className="text-xs text-muted-foreground">{m.time}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{m.preview}</p>
              </div>
            ))}
          </div>
        </DashCard>

        <DashCard title="Fee Status" subtitle="Term 2 — Paid" icon={Receipt}>
          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-surface-2 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Term 2 Tuition</span>
                <Badge className="bg-chart-5/15 text-chart-5 hover:bg-chart-5/15">Paid</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">$1,240 · Jul 15</p>
            </div>
            <div className="rounded-xl border border-border bg-surface-2 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Transport (Term 2)</span>
                <Badge className="bg-chart-5/15 text-chart-5 hover:bg-chart-5/15">Paid</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">$320 · Jul 15</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
              <Clock className="h-4 w-4" /> Term 3 invoice issued Aug 15
            </div>
          </div>
        </DashCard>
      </div>

      <div className="mt-4">
        <EmptyBlock
          title="Module content lives here"
          description="Each sidebar item — Overview, Attendance, Homework, Results, Fees, Messages, Profile — maps to an independent module page."
        />
      </div>
>>>>>>> bfefa434a364e8e9d8f2a09de888a59840bf1070
    </DashboardFrame>
  );
}
