'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  DollarSign,
  Download,
  GraduationCap,
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { useAiAccess } from '@/components/dashboard/use-ai-access';
import { ActivityRow, DashCard, StatCard } from '@/components/dashboard/primitives';
import { AreaTrend, BarTrend, DonutChart } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  SchoolAdminAiChatbot,
  type SchoolDashboardFilterPayload,
  type SchoolOverviewMetrics,
} from '@/components/dashboard/school-admin/school-admin-ai-chatbot';
import {
  formatUtcDate,
  getSchoolAdminNav,
} from '@/components/dashboard/school-admin/school-admin-shared';

const EMPTY_OVERVIEW: SchoolOverviewMetrics = {
  totalStudents: 0,
  activeStudents: 0,
  totalStaff: 0,
  activeStaff: 0,
  totalClasses: 0,
  todayAttendanceRate: 0,
  todayMarked: 0,
  presentToday: 0,
  absentToday: 0,
  avgExamScore: 0,
  totalGraded: 0,
  totalFeesCollected: 0,
  totalFeesPending: 0,
  totalFeeInvoices: 0,
  upcomingExamsCount: 0,
  noticesCount: 0,
};

const GRADE_COLORS: Record<string, string> = {
  'A+': 'hsl(152 69% 42%)',
  A: 'hsl(160 70% 40%)',
  'B+': 'hsl(173 58% 45%)',
  B: 'hsl(210 75% 52%)',
  C: 'hsl(43 74% 56%)',
  D: 'hsl(27 87% 62%)',
  F: 'hsl(347 77% 58%)',
};

export default function SchoolAdminDashboardPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('School Admin');
  const [profileInitials, setProfileInitials] = useState('AD');
  const [schoolName, setSchoolName] = useState('Your School');
  const [schoolCode, setSchoolCode] = useState('');

  const [overview, setOverview] = useState<SchoolOverviewMetrics>(EMPTY_OVERVIEW);
  const [attendanceOverview, setAttendanceOverview] = useState<
    Array<{ day: string; date: string; present: number; absent: number }>
  >([]);
  const [gradeDistribution, setGradeDistribution] = useState<
    Array<{ grade: string; count: number }>
  >([]);
  const [feeTrend, setFeeTrend] = useState<
    Array<{ term: string; collected: number; pending: number }>
  >([]);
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
  const [recentNotices, setRecentNotices] = useState<
    Array<{ _id: string; title: string; audience: string; publishedAt: string }>
  >([]);
  const [recentActivities, setRecentActivities] = useState<
    Array<{ actor: string; action: string; target: string; time: string }>
  >([]);

  const [selectedClassId, setSelectedClassId] = useState('all');
  const [selectedClassLabel, setSelectedClassLabel] = useState('');
  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const { aiEnabled } = useAiAccess('schoolToken');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeAudience, setNoticeAudience] = useState<'ALL' | 'PARENTS' | 'STAFF'>('ALL');
  const [isPublishingNotice, setIsPublishingNotice] = useState(false);

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (selectedClassId !== 'all') params.classId = selectedClassId;

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/dashboard/analytics`, { headers, params }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'School Admin';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      const data = analyticsRes.data || {};
      if (data.school) {
        setSchoolName(data.school.schoolName || 'Your School');
        setSchoolCode(data.school.schoolCode || '');
      }

      setOverview(data.overview || EMPTY_OVERVIEW);
      setAttendanceOverview(data.attendanceOverview || []);
      setGradeDistribution(data.gradeDistribution || []);
      setFeeTrend(data.feeTrend || []);
      setUpcomingExams(data.upcomingExams || []);
      setRecentNotices(data.recentNotices || []);
      setRecentActivities(data.recentActivities || []);
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
        return;
      }
      setErrorMsg(error.response?.data?.message || 'Failed to load school dashboard');
    } finally {
      setIsLoading(false);
    }
  }, [router, selectedClassId]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const navSections = useMemo(
    () =>
      getSchoolAdminNav({
        studentsCount: overview.totalStudents,
        staffCount: overview.totalStaff,
      }),
    [overview.totalStudents, overview.totalStaff]
  );

  const donutData = useMemo(
    () =>
      gradeDistribution.map((g) => ({
        name: g.grade,
        value: g.count,
        fill: GRADE_COLORS[g.grade] || 'hsl(173 58% 45%)',
      })),
    [gradeDistribution]
  );

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      setIsPublishingNotice(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/school/notices`,
        {
          title: noticeTitle,
          content: noticeContent,
          audience: noticeAudience,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeModalOpen(false);
      fetchDashboard();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to publish notice');
    } finally {
      setIsPublishingNotice(false);
    }
  };

  const exportSchoolSummary = () => {
    const rows = [
      ['School', 'Code', 'Students', 'Staff', 'Classes', 'Attendance Today', 'Fees Collected', 'Fees Pending'],
      [
        schoolName,
        schoolCode,
        String(overview.totalStudents),
        String(overview.totalStaff),
        String(overview.totalClasses),
        `${overview.todayAttendanceRate}%`,
        String(overview.totalFeesCollected),
        String(overview.totalFeesPending),
      ],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${schoolName.replace(/\s+/g, '_')}_overview.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summarySentence = useMemo(() => {
    if (isLoading) return 'Synchronizing live campus records, attendance, and financial metrics…';
    return `${schoolName} currently serves ${overview.totalStudents} enrolled student(s) with ${overview.activeStaff} active staff across ${overview.totalClasses} class(es). Today's roll-call rate stands at ${overview.todayAttendanceRate}% (${overview.todayMarked} marked), while fee collection has reached $${overview.totalFeesCollected.toLocaleString()} ($${overview.totalFeesPending.toLocaleString()} pending).`;
  }, [isLoading, schoolName, overview]);

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={navSections}
      searchPlaceholder="Search students, staff, classes…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        ...(overview.totalFeesPending > 0
          ? [{ title: `$${overview.totalFeesPending.toLocaleString()} fees pending`, sub: 'Accounts' }]
          : []),
        ...(overview.upcomingExamsCount > 0
          ? [{ title: `${overview.upcomingExamsCount} upcoming exam(s)`, sub: 'Academics' }]
          : []),
        ...(overview.todayMarked > 0
          ? [{ title: `${overview.todayAttendanceRate}% attendance today`, sub: `${overview.todayMarked} marked` }]
          : []),
      ]}
      rightPanelLabel="School AI"
      rightPanel={
        aiEnabled ? (
          <SchoolAdminAiChatbot
            profileName={profileName}
            schoolName={schoolName}
            overview={overview}
            isLoadingDashboard={isLoading}
            externalTrigger={aiTrigger}
            onRefreshDashboard={fetchDashboard}
            onApplyFilter={(filter: SchoolDashboardFilterPayload) => {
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
        title="School Administration"
        subtitle={`${schoolName}${schoolCode ? ` · ${schoolCode}` : ''} · Campus operations & analytics`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={exportSchoolSummary}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Export
            </Button>
            <Button variant="outline" size="sm" onClick={() => setNoticeModalOpen(true)}>
              <Megaphone className="mr-1.5 h-3.5 w-3.5" /> Publish Notice
            </Button>
            <Button size="sm" onClick={() => router.push('/school-admin/dashboard/students')}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Enroll Student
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
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-2 text-xs">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">Active AI Filter:</span>
          <span className="rounded-md border border-emerald-500/40 bg-card px-2 py-0.5 font-medium">
            Class: {selectedClassLabel || selectedClassId}
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedClassId('all');
              setSelectedClassLabel('');
            }}
            className="ml-auto font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Clear filter
          </button>
        </div>
      )}

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Campus Intelligence Brief
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{summarySentence}</p>
          </div>
          {aiEnabled && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-emerald-500/30 bg-emerald-500/5 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
              onClick={() =>
                setAiTrigger({
                  id: Date.now(),
                  prompt:
                    'Give me an executive overview of enrollment, attendance, fees, and academics.',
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
          label="Students"
          value={overview.totalStudents.toLocaleString()}
          delta={`${overview.activeStudents} active`}
          icon={GraduationCap}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Staff"
          value={String(overview.totalStaff)}
          delta={`${overview.activeStaff} active`}
          icon={Users}
          accent="from-teal-500 to-cyan-400"
        />
        <StatCard
          index={2}
          label="Classes"
          value={String(overview.totalClasses)}
          delta={`${overview.upcomingExamsCount} scheduled exams`}
          icon={BookOpen}
          accent="from-green-500 to-emerald-400"
        />
        <StatCard
          index={3}
          label="Attendance Today"
          value={`${overview.todayAttendanceRate}%`}
          delta={`${overview.todayMarked} marked`}
          trend={overview.todayAttendanceRate >= 85 || overview.todayMarked === 0 ? 'up' : 'down'}
          icon={CalendarCheck}
          accent="from-emerald-500 to-green-400"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Attendance Overview"
          subtitle="Recent campus roll-call (%)"
          icon={CalendarCheck}
          className="lg:col-span-2"
        >
          {attendanceOverview.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No attendance data recorded yet.
            </div>
          ) : (
            <BarTrend
              data={attendanceOverview}
              xKey="day"
              series={[
                { key: 'present', color: 'hsl(160 70% 40%)', name: 'Present %' },
                { key: 'absent', color: 'hsl(27 87% 62%)', name: 'Absent %' },
              ]}
              height={220}
            />
          )}
        </DashCard>

        <DashCard title="Grade Distribution" subtitle={`Avg ${overview.avgExamScore}%`} icon={TrendingUp}>
          {donutData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No exam grades recorded yet.
            </div>
          ) : (
            <DonutChart data={donutData} height={220} />
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Fee Collection"
          subtitle="Collected vs pending by term ($)"
          icon={DollarSign}
          className="lg:col-span-2"
        >
          {feeTrend.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              No fee invoices issued yet. Visit Fees to generate invoices.
            </div>
          ) : (
            <AreaTrend
              data={feeTrend}
              xKey="term"
              series={[
                { key: 'collected', color: 'hsl(160 70% 40%)', name: 'Collected' },
                { key: 'pending', color: 'hsl(27 87% 62%)', name: 'Pending' },
              ]}
              height={200}
            />
          )}
        </DashCard>

        <DashCard title="Upcoming Examinations" icon={CalendarDays}>
          {upcomingExams.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No upcoming examinations scheduled.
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
                      {exam.classId ? `${exam.classId.className}-${exam.classId.section}` : 'Class'} ·{' '}
                      {exam.room}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    {formatUtcDate(exam.examDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Recent Notices"
          icon={Megaphone}
          className="lg:col-span-2"
          action={
            <Button variant="ghost" size="sm" onClick={() => setNoticeModalOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" /> New Notice
            </Button>
          }
        >
          {recentNotices.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No notices published yet.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {recentNotices.map((n) => (
                <div key={n._id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="text-xs text-muted-foreground">Audience: {n.audience}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      Published
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatUtcDate(n.publishedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>

        <DashCard title="Recent Activity" icon={Bell}>
          {recentActivities.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No recent campus activity yet.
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
                  tone={idx % 2 === 0 ? 'bg-emerald-500' : 'bg-teal-500'}
                />
              ))}
            </div>
          )}
        </DashCard>
      </div>

      {noticeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Publish School Notice</h2>
              <button
                type="button"
                onClick={() => setNoticeModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePublishNotice} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input
                  required
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="e.g. PTM Scheduled for Saturday"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Audience</Label>
                <Select
                  value={noticeAudience}
                  onValueChange={(v: 'ALL' | 'PARENTS' | 'STAFF') => setNoticeAudience(v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Everyone (All)</SelectItem>
                    <SelectItem value="PARENTS">Parents</SelectItem>
                    <SelectItem value="STAFF">Staff &amp; Teachers</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Message Content</Label>
                <textarea
                  rows={4}
                  required
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Circular announcement details…"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setNoticeModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isPublishingNotice}>
                  {isPublishingNotice ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-4 w-4" />
                  )}
                  Publish
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
