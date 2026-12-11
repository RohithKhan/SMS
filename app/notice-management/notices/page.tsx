'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Edit3,
  FileText,
  Loader2,
  Pin,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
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
  NOTICE_AUDIENCES,
  NOTICE_NAV,
  NOTICE_PRIORITIES,
  NOTICE_STATUSES,
  formatUtcDate,
  getNoticePriorityClasses,
  getNoticeStatusClasses,
  type INoticeItem,
  type NoticeAudience,
  type NoticePriority,
  type NoticeStatus,
} from '@/components/dashboard/notice/notice-shared';

export default function AllNoticesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Notice Management');
  const [profileInitials, setProfileInitials] = useState('NM');

  const [notices, setNotices] = useState<INoticeItem[]>([]);
  const [search, setSearch] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('ALL_FILTER');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [editing, setEditing] = useState<INoticeItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editAudience, setEditAudience] = useState<NoticeAudience>('ALL');
  const [editPriority, setEditPriority] = useState<NoticePriority>('NORMAL');
  const [editStatus, setEditStatus] = useState<NoticeStatus>('PUBLISHED');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const loadNotices = useCallback(async () => {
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
            page,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(audienceFilter !== 'ALL_FILTER' ? { audience: audienceFilter } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
            ...(priorityFilter !== 'ALL' ? { priority: priorityFilter } : {}),
          },
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Notice Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      setNotices(listRes.data?.notices || []);
      setTotalPages(listRes.data?.pagination?.totalPages || 1);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('noticeToken');
        router.push('/login/notice-management');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, page, search, audienceFilter, statusFilter, priorityFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadNotices();
    }, 200);
    return () => clearTimeout(t);
  }, [loadNotices]);

  const handleTogglePin = async (item: INoticeItem) => {
    const token = localStorage.getItem('noticeToken');
    if (!token) return;

    try {
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/notice/${item._id}`,
        { isPinned: !item.isPinned },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      loadNotices();
    } catch (err) {
      console.error('Failed to pin/unpin', err);
    }
  };

  const handlePublish = async (id: string) => {
    const token = localStorage.getItem('noticeToken');
    if (!token) return;

    try {
      await axios.patch(
        `${process.env.NEXT_PUBLIC_URL}/notice/${id}/publish`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: 'Notice published.' });
      loadNotices();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to publish' });
    }
  };

  const handleDelete = async (id: string) => {
    const token = localStorage.getItem('noticeToken');
    if (!token || !window.confirm('Delete this notice permanently?')) return;

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_URL}/notice/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFeedback({ type: 'success', text: 'Notice deleted.' });
      loadNotices();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to delete' });
    }
  };

  const openEdit = (item: INoticeItem) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditContent(item.content);
    setEditAudience(item.audience);
    setEditPriority(item.priority);
    setEditStatus(item.status);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('noticeToken');
    if (!token || !editing) return;

    try {
      setIsSavingEdit(true);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/notice/${editing._id}`,
        {
          title: editTitle,
          content: editContent,
          audience: editAudience,
          priority: editPriority,
          status: editStatus,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditing(null);
      setFeedback({ type: 'success', text: 'Notice updated successfully.' });
      loadNotices();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-violet-500 to-fuchsia-400"
      portalLabel="Notice Management"
      navSections={NOTICE_NAV}
      searchPlaceholder="Search all notices…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="All Notices Directory"
        subtitle="Search, filter, edit, pin, publish, or archive all campus circulars"
        actions={
          <Button size="sm" onClick={() => router.push('/notice-management/create')}>
            <Plus className="mr-1.5 h-4 w-4" /> Create Notice
          </Button>
        }
      />

      {feedback && (
        <div
          className={`mb-4 rounded-xl border p-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <DashCard title="Circular Archive" subtitle="Filtered via MongoDB aggregation" icon={FileText}>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search title, category, text…"
              className="pl-9"
            />
          </div>

          <Select
            value={audienceFilter}
            onValueChange={(v) => {
              setPage(1);
              setAudienceFilter(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Audiences" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL_FILTER">All Audiences</SelectItem>
              {NOTICE_AUDIENCES.map((aud) => (
                <SelectItem key={aud} value={aud}>
                  {aud}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setPage(1);
              setStatusFilter(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              {NOTICE_STATUSES.map((st) => (
                <SelectItem key={st} value={st}>
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={priorityFilter}
            onValueChange={(v) => {
              setPage(1);
              setPriorityFilter(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Priorities</SelectItem>
              {NOTICE_PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading notices…</div>
        ) : notices.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No notices matched your search criteria.
          </div>
        ) : (
          <div className="space-y-3">
            {notices.map((n) => (
              <div
                key={n._id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-surface-2 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {n.isPinned && <Pin className="h-3.5 w-3.5 text-violet-500" />}
                    <h3 className="font-medium">{n.title}</h3>
                    <Badge variant="outline">{n.category}</Badge>
                    <Badge className={getNoticePriorityClasses(n.priority)}>{n.priority}</Badge>
                    <Badge className={getNoticeStatusClasses(n.status)}>{n.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    To: {n.audience}
                    {n.targetClassId ? ` (${n.targetClassId.className}-${n.targetClassId.section})` : ''} ·{' '}
                    {formatUtcDate(n.publishedAt)}
                    {n.publishedBy?.name ? ` · By ${n.publishedBy.name}` : ''}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{n.content}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  {n.status !== 'PUBLISHED' && (
                    <Button variant="outline" size="sm" onClick={() => handlePublish(n._id)}>
                      <Send className="mr-1 h-3.5 w-3.5" /> Publish
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    title={n.isPinned ? 'Unpin' : 'Pin'}
                    onClick={() => handleTogglePin(n)}
                  >
                    <Pin className={`h-4 w-4 ${n.isPinned ? 'text-violet-500' : ''}`} />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(n)}>
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDelete(n._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </DashCard>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Edit Notice</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Audience</Label>
                  <Select value={editAudience} onValueChange={(v: NoticeAudience) => setEditAudience(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NOTICE_AUDIENCES.map((aud) => (
                        <SelectItem key={aud} value={aud}>
                          {aud}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select value={editPriority} onValueChange={(v: NoticePriority) => setEditPriority(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NOTICE_PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select value={editStatus} onValueChange={(v: NoticeStatus) => setEditStatus(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NOTICE_STATUSES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Content</Label>
                <textarea
                  rows={5}
                  required
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSavingEdit}>
                  {isSavingEdit && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
