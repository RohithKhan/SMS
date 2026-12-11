'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { BookmarkPlus, Eye, Loader2, Megaphone, Pin, Send } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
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
  formatUtcDate,
  getNoticePriorityClasses,
  getNoticeStatusClasses,
  toDateInput,
  type IClassOption,
  type NoticeAudience,
  type NoticePriority,
  type NoticeStatus,
} from '@/components/dashboard/notice/notice-shared';

const CATEGORIES = ['General', 'Academic', 'Examination', 'Holiday', 'Fees', 'Event', 'Circular'];

export default function CreateNoticePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateId = searchParams.get('templateId') || '';

  const [profileName, setProfileName] = useState('Notice Management');
  const [profileInitials, setProfileInitials] = useState('NM');
  const [classes, setClasses] = useState<IClassOption[]>([]);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [audience, setAudience] = useState<NoticeAudience>('ALL');
  const [priority, setPriority] = useState<NoticePriority>('NORMAL');
  const [status, setStatus] = useState<NoticeStatus>('PUBLISHED');
  const [targetClassId, setTargetClassId] = useState('ALL_CLASSES');
  const [publishedAt, setPublishedAt] = useState(() => toDateInput());
  const [expiresAt, setExpiresAt] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBootstrap = useCallback(async () => {
    const token = localStorage.getItem('noticeToken');
    if (!token) {
      router.push('/login/notice-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [profileRes, classesRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/classes`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Notice Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      setClasses(classesRes.data?.classes || []);

      if (templateId) {
        const tplRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/notice/${templateId}`, {
          headers,
        });
        const tpl = tplRes.data?.notice;
        if (tpl) {
          setTitle(tpl.title || '');
          setContent(tpl.content || '');
          setCategory(tpl.category || 'General');
          setAudience(tpl.audience || 'ALL');
          setPriority(tpl.priority || 'NORMAL');
        }
      }
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('noticeToken');
        router.push('/login/notice-management');
      }
    }
  }, [router, templateId]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleSubmitNotice = async (asTemplate = false) => {
    const token = localStorage.getItem('noticeToken');
    if (!token) return;
    if (!title.trim() || !content.trim()) {
      setFeedback({ type: 'error', text: 'Title and message content are required.' });
      return;
    }

    try {
      setIsSaving(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/notice/create`,
        {
          title,
          content,
          category,
          audience,
          priority,
          status: asTemplate ? 'DRAFT' : status,
          targetClassId: targetClassId !== 'ALL_CLASSES' ? targetClassId : undefined,
          publishedAt,
          expiresAt: expiresAt || undefined,
          isPinned,
          isTemplate: asTemplate,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setFeedback({
        type: 'success',
        text: asTemplate
          ? 'Saved to Notice Templates.'
          : status === 'SCHEDULED'
          ? 'Notice added to scheduled queue.'
          : status === 'DRAFT'
          ? 'Notice saved as draft.'
          : 'Notice published immediately.',
      });

      if (!asTemplate) {
        setTitle('');
        setContent('');
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save notice',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-violet-500 to-fuchsia-400"
      portalLabel="Notice Management"
      navSections={NOTICE_NAV}
      searchPlaceholder="Search notices…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Compose Notice"
        subtitle="Create school circulars, target audiences, schedule broadcasts, or save reusable templates"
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

      <div className="grid gap-4 lg:grid-cols-3">
        <DashCard title="Circular Details" icon={Megaphone} className="lg:col-span-2">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Notice Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Parent-Teacher Conference Schedule — Term 2"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Target Audience</Label>
                <Select
                  value={audience}
                  onValueChange={(v: NoticeAudience) => setAudience(v)}
                >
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
                <Label>Priority Level</Label>
                <Select
                  value={priority}
                  onValueChange={(v: NoticePriority) => setPriority(v)}
                >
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

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Release Status</Label>
                <Select value={status} onValueChange={(v: NoticeStatus) => setStatus(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PUBLISHED">Publish Now</SelectItem>
                    <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Class Filter (Optional)</Label>
                <Select value={targetClassId} onValueChange={setTargetClassId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL_CLASSES">Whole Campus</SelectItem>
                    {classes.map((c) => (
                      <SelectItem key={c._id} value={c._id}>
                        {c.className} - {c.section}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Publish Date</Label>
                <Input
                  type="date"
                  value={publishedAt}
                  onChange={(e) => setPublishedAt(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Expires On (Optional)</Label>
                <Input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Announcement Body</Label>
              <textarea
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed"
                placeholder="Write the full circular text, timings, venue, and contact notes…"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={isPinned} onCheckedChange={(val) => setIsPinned(Boolean(val))} />
                <span>Pin notice to top of boards</span>
              </label>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => handleSubmitNotice(true)}
                >
                  <BookmarkPlus className="mr-1.5 h-4 w-4" /> Save as Template
                </Button>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSubmitNotice(false)}
                >
                  {isSaving ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-4 w-4" />
                  )}
                  {status === 'PUBLISHED'
                    ? 'Publish Circular'
                    : status === 'SCHEDULED'
                    ? 'Schedule Circular'
                    : 'Save Draft'}
                </Button>
              </div>
            </div>
          </div>
        </DashCard>

        <DashCard title="Live Preview" subtitle="How recipients see this notice" icon={Eye}>
          <div className="rounded-2xl border border-border bg-surface-2 p-4">
            <div className="flex flex-wrap items-center gap-2">
              {isPinned && <Pin className="h-3.5 w-3.5 text-violet-500" />}
              <Badge variant="outline">{category}</Badge>
              <Badge className={getNoticePriorityClasses(priority)}>{priority}</Badge>
              <Badge className={getNoticeStatusClasses(status)}>{status}</Badge>
            </div>
            <h3 className="mt-3 font-display text-base font-semibold">
              {title.trim() || 'Circular Headline Preview'}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Audience: {audience} · {formatUtcDate(publishedAt)}
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
              {content.trim() || 'Start typing announcement details to preview your circular…'}
            </p>
          </div>
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
