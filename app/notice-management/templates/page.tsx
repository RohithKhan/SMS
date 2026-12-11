'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ArrowRight, FileText, Loader2, Plus, Trash2, X } from 'lucide-react';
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
  type INoticeItem,
  type NoticeAudience,
  type NoticePriority,
} from '@/components/dashboard/notice/notice-shared';

export default function NoticeTemplatesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Notice Management');
  const [profileInitials, setProfileInitials] = useState('NM');
  const [templates, setTemplates] = useState<INoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Circular');
  const [audience, setAudience] = useState<NoticeAudience>('ALL');
  const [priority, setPriority] = useState<NoticePriority>('NORMAL');
  const [isSaving, setIsSaving] = useState(false);

  const loadTemplates = useCallback(async () => {
    const token = localStorage.getItem('noticeToken');
    if (!token) {
      router.push('/login/notice-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, tplRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/all`, {
          headers,
          params: { isTemplate: 'true' },
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Notice Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      setTemplates(tplRes.data?.notices || []);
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
    loadTemplates();
  }, [loadTemplates]);

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('noticeToken');
    if (!token) return;

    try {
      setIsSaving(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/notice/create`,
        {
          title,
          content,
          category,
          audience,
          priority,
          status: 'DRAFT',
          isTemplate: true,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setModalOpen(false);
      setTitle('');
      setContent('');
      loadTemplates();
    } catch (err) {
      console.error('Failed to save template', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    const token = localStorage.getItem('noticeToken');
    if (!token || !window.confirm('Delete this template?')) return;

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_URL}/notice/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadTemplates();
    } catch (err) {
      console.error('Failed to delete template', err);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-violet-500 to-fuchsia-400"
      portalLabel="Notice Management"
      navSections={NOTICE_NAV}
      searchPlaceholder="Search templates…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Circular Templates"
        subtitle="Save reusable school notice formats for holidays, PTMs, fee reminders & exams"
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> New Template
          </Button>
        }
      />

      <DashCard title="Saved Templates" icon={FileText}>
        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading templates…</div>
        ) : templates.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No notice templates saved yet. Create one to speed up recurring circulars!
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {templates.map((tpl) => (
              <div
                key={tpl._id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface-2 p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{tpl.category}</Badge>
                    <Badge variant="outline">Audience: {tpl.audience}</Badge>
                    <Badge variant="outline">{tpl.priority}</Badge>
                  </div>
                  <h3 className="mt-2 font-semibold">{tpl.title}</h3>
                  <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{tpl.content}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDeleteTemplate(tpl._id)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => router.push(`/notice-management/create?templateId=${tpl._id}`)}
                  >
                    Use Template <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashCard>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Create Circular Template</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTemplate} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Template Title</Label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Monthly Fee Reminder Circular"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Input value={category} onChange={(e) => setCategory(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Audience</Label>
                  <Select value={audience} onValueChange={(v: NoticeAudience) => setAudience(v)}>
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
                  <Select value={priority} onValueChange={(v: NoticePriority) => setPriority(v)}>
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
              </div>

              <div className="space-y-1.5">
                <Label>Template Body</Label>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Reusable notice body text…"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Save Template
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
