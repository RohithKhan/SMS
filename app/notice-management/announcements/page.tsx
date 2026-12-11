'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Bell, Megaphone, Pin, Plus } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  NOTICE_AUDIENCES,
  NOTICE_NAV,
  formatUtcDate,
  getNoticePriorityClasses,
  type INoticeItem,
} from '@/components/dashboard/notice/notice-shared';

export default function NoticeAnnouncementsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Notice Management');
  const [profileInitials, setProfileInitials] = useState('NM');
  const [notices, setNotices] = useState<INoticeItem[]>([]);
  const [audience, setAudience] = useState('ALL_FILTER');
  const [isLoading, setIsLoading] = useState(true);

  const loadFeed = useCallback(async () => {
    const token = localStorage.getItem('noticeToken');
    if (!token) {
      router.push('/login/notice-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, listRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/all`, {
          headers,
          params: {
            isTemplate: 'false',
            status: 'PUBLISHED',
            ...(audience !== 'ALL_FILTER' ? { audience } : {}),
          },
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Notice Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      setNotices(listRes.data?.notices || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('noticeToken');
        router.push('/login/notice-management');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, audience]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  return (
    <DashboardFrame
      brandGradient="from-violet-500 to-fuchsia-400"
      portalLabel="Notice Management"
      navSections={NOTICE_NAV}
      searchPlaceholder="Search broadcasts…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Live Announcements Board"
        subtitle="Published campus circulars currently visible to students, parents & staff"
        actions={
          <Button size="sm" onClick={() => router.push('/notice-management/create')}>
            <Plus className="mr-1.5 h-4 w-4" /> New Broadcast
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={audience === 'ALL_FILTER' ? 'default' : 'outline'}
          onClick={() => setAudience('ALL_FILTER')}
        >
          All Audiences
        </Button>
        {NOTICE_AUDIENCES.map((aud) => (
          <Button
            key={aud}
            size="sm"
            variant={audience === aud ? 'default' : 'outline'}
            onClick={() => setAudience(aud)}
          >
            {aud}
          </Button>
        ))}
      </div>

      <DashCard title="Active Notice Feed" icon={Megaphone}>
        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Loading active broadcasts…
          </div>
        ) : notices.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No active published announcements for this audience.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {notices.map((n) => (
              <div key={n._id} className="rounded-2xl border border-border bg-surface-2 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {n.isPinned ? (
                      <Pin className="h-4 w-4 text-violet-500" />
                    ) : (
                      <Bell className="h-4 w-4 text-violet-500" />
                    )}
                    <Badge variant="outline">{n.category}</Badge>
                    <Badge className={getNoticePriorityClasses(n.priority)}>{n.priority}</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatUtcDate(n.publishedAt)}</span>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold">{n.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">Audience: {n.audience}</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                  {n.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
