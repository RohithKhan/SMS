'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Clock,
  Download,
  FileText,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { AreaTrend, BarTrend, DonutChart } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  NoticeAiChatbot,
  type NoticeOverviewMetrics,
} from '@/components/dashboard/notice/notice-ai-chatbot';
import {
  formatUtcDate,
  getNoticeNav,
  getNoticePriorityClasses,
  getNoticeStatusClasses,
  type INoticeItem,
} from '@/components/dashboard/notice/notice-shared';

const EMPTY_OVERVIEW: NoticeOverviewMetrics = {
  totalNotices: 0,
  publishedCount: 0,
  scheduledCount: 0,
  draftCount: 0,
  archivedCount: 0,
  urgentCount: 0,
  templatesCount: 0,
  pinnedCount: 0,
};

const AUDIENCE_COLORS: Record<string, string> = {
  ALL: 'hsl(270 70% 55%)',
  PARENTS: 'hsl(290 70% 60%)',
  STAFF: 'hsl(43 74% 56%)',
  STUDENTS: 'hsl(173 58% 45%)',
};

export default function NoticeManagementDashboardPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Notice Management');
  const [profileInitials, setProfileInitials] = useState('NM');
  const [schoolName, setSchoolName] = useState('Your School');

  const [overview, setOverview] = useState<NoticeOverviewMetrics>(EMPTY_OVERVIEW);
  const [publishTrend, setPublishTrend] = useState<Array<{ month: string; notices: number }>>([]);
  const [audienceBreakdown, setAudienceBreakdown] = useState<
    Array<{ name: string; value: number }>
  >([]);
  const [priorityHealth, setPriorityHealth] = useState<
    Array<{ name: string; published: number; pending: number }>
  >([]);
  const [scheduledNotices, setScheduledNotices] = useState<INoticeItem[]>([]);
  const [recentNotices, setRecentNotices] = useState<INoticeItem[]>([]);

  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('noticeToken');
    if (!token) {
      router.push('/login/notice-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/dashboard/analytics`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Notice Management';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      const data = analyticsRes.data || {};
      if (data.school?.schoolName) {
        setSchoolName(data.school.schoolName);
      }

      setOverview(data.overview || EMPTY_OVERVIEW);
      setPublishTrend(data.publishTrend || []);
      setAudienceBreakdown(data.audienceBreakdown || []);
      setPriorityHealth(data.priorityHealth || []);
      setScheduledNotices(data.scheduledNotices || []);
      setRecentNotices(data.recentNotices || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('noticeToken');
        router.push('/login/notice-management');
        return;
      }
      setErrorMsg(err.response?.data?.message || 'Failed to load Communication Center');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const navSections = useMemo(
    () =>
      getNoticeNav({
        totalNotices: overview.totalNotices,
        scheduledCount: overview.scheduledCount,
      }),
    [overview.totalNotices, overview.scheduledCount]
  );

  const donutData = useMemo(
    () =>
      audienceBreakdown.map((item) => ({
        name: item.name,
        value: item.value,
        fill: AUDIENCE_COLORS[item.name] || 'hsl(270 70% 55%)',
      })),
    [audienceBreakdown]
  );

  const handleQuickPublish = async (id: string) => {
    const token = localStorage.getItem('noticeToken');
    if (!token) return;

    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_URL}/notice/${id}/publish`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchDashboard();
    } catch (err) {
      console.error('Failed to publish notice', err);
    }
  };

  const exportCsv = () => {
    const rows = [
      ['Title', 'Category', 'Audience', 'Priority', 'Status', 'Published Date'],
      ...recentNotices.map((n) => [
        n.title,
        n.category,
        n.audience,
        n.priority,
        n.status,
        formatUtcDate(n.publishedAt),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'notice_center_summary.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const summarySentence = useMemo(() => {
    if (isLoading) return 'Loading live circulars, audience splits, and scheduled broadcasts…';
    return `${schoolName} Communication Center tracks ${overview.totalNotices} notice(s): ${overview.publishedCount} published, ${overview.scheduledCount} scheduled, ${overview.draftCount} draft(s), ${overview.urgentCount} urgent active circular(s), and ${overview.templatesCount} reusable template(s).`;
  }, [isLoading, schoolName, overview]);

  return (
    <DashboardFrame
      brandGradient="from-violet-500 to-fuchsia-400"
      portalLabel="Notice Management"
<<<<<<< HEAD
      navSections={navSections}
      searchPlaceholder="Search notices, announcements…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        ...(overview.scheduledCount > 0
          ? [{ title: `${overview.scheduledCount} scheduled notice(s)`, sub: 'Queued for release' }]
          : []),
        ...(overview.urgentCount > 0
          ? [{ title: `${overview.urgentCount} urgent alert(s) published`, sub: 'High priority' }]
          : []),
        ...(overview.draftCount > 0
          ? [{ title: `${overview.draftCount} draft notice(s) saved`, sub: 'Ready to publish' }]
          : []),
      ]}
      rightPanelLabel="Broadcast AI"
      rightPanel={
        <NoticeAiChatbot
          profileName={profileName}
          overview={overview}
          isLoadingDashboard={isLoading}
          externalTrigger={aiTrigger}
          onRefreshDashboard={fetchDashboard}
        />
      }
    >
      <DashHeader
        title="Communication Center"
        subtitle={`${schoolName} · Broadcasts, target audiences & notice archive`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={exportCsv} disabled={recentNotices.length === 0}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Export
            </Button>
            <Button size="sm" onClick={() => router.push('/notice-management/create')}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Create Notice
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
            <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Broadcast AI Brief
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{summarySentence}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full border-violet-500/30 bg-violet-500/5 text-violet-600 hover:bg-violet-500/10 dark:text-violet-400"
            onClick={() =>
              setAiTrigger({
                id: Date.now(),
                prompt:
                  'Give me an overview of published notices, scheduled queue, urgent alerts, and templates.',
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
          label="Published Notices"
          value={String(overview.publishedCount)}
          delta={`${overview.pinnedCount} pinned`}
          icon={Megaphone}
          accent="from-violet-500 to-fuchsia-400"
        />
        <StatCard
          index={1}
          label="Scheduled Queue"
          value={String(overview.scheduledCount)}
          delta={`${overview.draftCount} drafts`}
          icon={Clock}
          accent="from-fuchsia-500 to-purple-400"
        />
        <StatCard
          index={2}
          label="Urgent Alerts"
          value={String(overview.urgentCount)}
          delta="High priority"
          trend={overview.urgentCount > 0 ? 'down' : 'up'}
          icon={AlertTriangle}
          accent="from-rose-500 to-fuchsia-400"
        />
        <StatCard
          index={3}
          label="Templates Saved"
          value={String(overview.templatesCount)}
          delta={`${overview.archivedCount} archived`}
          icon={FileText}
          accent="from-purple-500 to-violet-400"
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Circular Volume"
          subtitle="Notices published by month"
          icon={BarChart3}
          className="lg:col-span-2"
        >
          {publishTrend.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No notices published yet.
            </div>
          ) : (
            <AreaTrend
              data={publishTrend}
              xKey="month"
              series={[{ key: 'notices', color: 'hsl(270 70% 55%)', name: 'Notices' }]}
              height={220}
            />
          )}
        </DashCard>

        <DashCard title="Audience Breakdown" subtitle="By recipient group" icon={Users}>
          {donutData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No audience breakdown yet.
            </div>
          ) : (
            <DonutChart data={donutData} height={220} />
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Priority & Status Mix"
          subtitle="Published vs pending (Scheduled/Draft)"
          icon={Send}
          className="lg:col-span-2"
        >
          {priorityHealth.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              No priority breakdown available yet.
            </div>
          ) : (
            <BarTrend
              data={priorityHealth}
              xKey="name"
              series={[
                { key: 'published', color: 'hsl(270 70% 55%)', name: 'Published' },
                { key: 'pending', color: 'hsl(43 74% 56%)', name: 'Scheduled / Draft' },
              ]}
              height={200}
            />
          )}
        </DashCard>

        <DashCard title="Scheduled Notices" subtitle="Queued announcements" icon={Clock}>
          {scheduledNotices.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No scheduled notices queued.
            </div>
          ) : (
            <div className="space-y-3">
              {scheduledNotices.map((s) => (
                <div key={s._id} className="rounded-xl border border-border bg-surface-2 p-3">
                  <p className="truncate text-sm font-medium">{s.title}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      To: {s.audience} · {formatUtcDate(s.publishedAt)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => handleQuickPublish(s._id)}
                    >
                      Publish Now
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>

      <div className="mt-5">
        <DashCard
          title="Recent Announcements"
          subtitle="Latest published, scheduled & pinned circulars"
          icon={Megaphone}
          action={
            <Button variant="ghost" size="sm" onClick={() => router.push('/notice-management/notices')}>
              All notices <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          }
        >
          {recentNotices.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No announcements created yet. Click &ldquo;Create Notice&rdquo; to publish one.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {recentNotices.map((n) => (
                <div key={n._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {n.isPinned && <Pin className="h-3.5 w-3.5 text-violet-500" />}
                      <p className="truncate text-sm font-medium">{n.title}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {n.category} · To: {n.audience} · {formatUtcDate(n.publishedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getNoticePriorityClasses(n.priority)}>{n.priority}</Badge>
                    <Badge className={getNoticeStatusClasses(n.status)}>{n.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>
=======
      navSections={NAV}
      searchPlaceholder="Search notices, announcements…"
      profileName="Notice Management"
      profileInitials="NM"
      notifications={[
        { title: 'Holiday circular published', sub: 'To all · 6m ago' },
        { title: 'PTM notice pending approval', sub: 'HR · 30m ago' },
        { title: '1,284 notices delivered', sub: '99.6% rate · 1h ago' },
      ]}
    >
      <DashHeader
        title="Communication Center"
        subtitle="Broadcasts, audiences and delivery health"
        actions={
          <>
            <Button variant="outline" size="sm"><Download className="mr-1.5 h-4 w-4" /> Export</Button>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Create Notice</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label="Active Notices" value="42" delta="+8 today" icon={Megaphone} accent="from-violet-500 to-fuchsia-400" />
        <StatCard index={1} label="Scheduled Notices" value="7" delta="3 this week" icon={Clock} accent="from-fuchsia-500 to-purple-400" />
        <StatCard index={2} label="Recent Announcements" value="1,284" delta="+42" icon={Bell} accent="from-violet-500 to-indigo-400" />
        <StatCard index={3} label="Delivery Rate" value="99.6%" delta="Healthy" icon={CheckCircle2} accent="from-purple-500 to-violet-400" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard title="Circular Statistics" subtitle="Notices published per month" icon={BarChart3} className="lg:col-span-2">
          <AreaTrend
            data={PUBLISH_TREND}
            xKey="month"
            series={[{ key: 'notices', color: 'hsl(270 70% 55%)', name: 'Notices' }]}
            height={220}
          />
        </DashCard>

        <DashCard title="Audience Breakdown" subtitle="By recipient group" icon={Users}>
          <DonutChart data={AUDIENCE_PIE} height={220} />
        </DashCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard title="Delivery Health" subtitle="Delivered vs failed this week" icon={Send} className="lg:col-span-2">
          <BarTrend
            data={DELIVERY}
            xKey="name"
            series={[
              { key: 'delivered', color: 'hsl(270 70% 55%)', name: 'Delivered' },
              { key: 'failed', color: 'hsl(27 87% 62%)', name: 'Failed' },
            ]}
            height={200}
          />
        </DashCard>

        <DashCard title="Scheduled Notices" icon={Clock}>
          <div className="space-y-3">
            {SCHEDULED.map((s) => (
              <div key={s.title} className="rounded-xl border border-border bg-surface-2 p-3">
                <p className="text-sm font-medium">{s.title}</p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">To: {s.audience}</span>
                  <Badge variant="secondary" className="bg-violet-500/10 text-violet-600 hover:bg-violet-500/10">{s.when}</Badge>
                </div>
              </div>
            ))}
          </div>
        </DashCard>
      </div>

      <div className="mt-4">
        <DashCard title="Recent Announcements" subtitle="Latest published and scheduled" icon={Megaphone}>
          <div className="divide-y divide-border/50">
            {RECENT.map((n) => (
              <div key={n.title} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">To: {n.audience} · {n.time}</p>
                </div>
                <Badge variant={n.status === 'Published' ? 'default' : 'secondary'} className={n.status === 'Published' ? 'bg-chart-5/15 text-chart-5 hover:bg-chart-5/15' : 'bg-violet-500/10 text-violet-600 hover:bg-violet-500/10'}>
                  {n.status}
                </Badge>
              </div>
            ))}
          </div>
        </DashCard>
      </div>

      <div className="mt-4">
        <EmptyBlock
          title="Module content lives here"
          description="Each sidebar item — Create Notice, All Notices, Announcements, Templates, Reports — maps to an independent module page."
        />
      </div>
>>>>>>> bfefa434a364e8e9d8f2a09de888a59840bf1070
    </DashboardFrame>
  );
}
