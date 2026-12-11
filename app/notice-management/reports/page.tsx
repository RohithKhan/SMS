'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { BarChart3, Download, Megaphone, Users } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  NOTICE_NAV,
  formatUtcDate,
  getNoticePriorityClasses,
  getNoticeStatusClasses,
  type INoticeItem,
} from '@/components/dashboard/notice/notice-shared';

interface AudienceReportRow {
  _id: string;
  total: number;
  published: number;
  scheduled: number;
  urgent: number;
}

interface CategoryReportRow {
  _id: string;
  count: number;
}

export default function NoticeReportsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Notice Management');
  const [profileInitials, setProfileInitials] = useState('NM');
  const [byAudience, setByAudience] = useState<AudienceReportRow[]>([]);
  const [byCategory, setByCategory] = useState<CategoryReportRow[]>([]);
  const [dispatchLog, setDispatchLog] = useState<INoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = useCallback(async () => {
    const token = localStorage.getItem('noticeToken');
    if (!token) {
      router.push('/login/notice-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, repRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/reports`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Notice Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      setByAudience(repRes.data?.byAudience || []);
      setByCategory(repRes.data?.byCategory || []);
      setDispatchLog(repRes.data?.dispatchLog || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('noticeToken');
        router.push('/login/notice-management');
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
      ['Title', 'Category', 'Audience', 'Priority', 'Status', 'Published By', 'Date'],
      ...dispatchLog.map((n) => [
        n.title,
        n.category,
        n.audience,
        n.priority,
        n.status,
        n.publishedBy?.name || 'Admin',
        formatUtcDate(n.publishedAt),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'notice_dispatch_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-violet-500 to-fuchsia-400"
      portalLabel="Notice Management"
      navSections={NOTICE_NAV}
      searchPlaceholder="Search reports…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Communication Reports"
        subtitle="Audience reach summary, category volume, and full circular dispatch log"
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={dispatchLog.length === 0}>
            <Download className="mr-1.5 h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <DashCard title="Breakdown by Audience" icon={Users}>
          {isLoading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
          ) : byAudience.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">No data available.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-3">Audience</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 pr-3">Published</th>
                  <th className="py-2 pr-3">Scheduled</th>
                  <th className="py-2">Urgent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {byAudience.map((row) => (
                  <tr key={row._id}>
                    <td className="py-2.5 pr-3 font-medium">{row._id}</td>
                    <td className="py-2.5 pr-3">{row.total}</td>
                    <td className="py-2.5 pr-3">{row.published}</td>
                    <td className="py-2.5 pr-3">{row.scheduled}</td>
                    <td className="py-2.5">{row.urgent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </DashCard>

        <DashCard title="Volume by Category" icon={BarChart3}>
          {isLoading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
          ) : byCategory.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">No data available.</div>
          ) : (
            <div className="space-y-3">
              {byCategory.map((cat) => (
                <div
                  key={cat._id}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm"
                >
                  <span className="font-medium">{cat._id}</span>
                  <Badge variant="secondary">{cat.count} circulars</Badge>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>

      <div className="mt-5">
        <DashCard title="Recent Dispatch Log" icon={Megaphone}>
          {isLoading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
          ) : dispatchLog.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No dispatch records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="py-3 pr-4">Title</th>
                    <th className="py-3 pr-4">Audience</th>
                    <th className="py-3 pr-4">Priority</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {dispatchLog.map((n) => (
                    <tr key={n._id}>
                      <td className="py-3 pr-4 font-medium">{n.title}</td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">{n.audience}</td>
                      <td className="py-3 pr-4">
                        <Badge className={getNoticePriorityClasses(n.priority)}>{n.priority}</Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge className={getNoticeStatusClasses(n.status)}>{n.status}</Badge>
                      </td>
                      <td className="py-3 text-xs text-muted-foreground">
                        {formatUtcDate(n.publishedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
