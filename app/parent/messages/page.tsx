'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Bell, Loader2, Megaphone, MessageSquare, Send } from 'lucide-react';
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
  PARENT_NAV,
  formatUtcDate,
  getStoredChildId,
} from '@/components/dashboard/parent/parent-shared';

interface TeacherOption {
  _id: string;
  name: string;
  designation?: string;
  role: string;
}

interface ParentMsgRow {
  _id: string;
  senderRole: 'PARENT' | 'STAFF';
  subject: string;
  body: string;
  createdAt: string;
  staffId?: { name: string; designation?: string } | null;
}

interface NoticeRow {
  _id: string;
  title: string;
  content: string;
  category: string;
  priority: string;
  publishedAt: string;
}

export default function ParentMessagesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [studentId, setStudentId] = useState(() => getStoredChildId());

  const [messages, setMessages] = useState<ParentMsgRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [notices, setNotices] = useState<NoticeRow[]>([]);

  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    const token = localStorage.getItem('parentToken');
    if (!token) {
      router.push('/login/parent');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (studentId) params.studentId = studentId;

    try {
      setIsLoading(true);
      const [profileRes, msgRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/profile`, { headers, params }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/messages`, { headers, params }),
      ]);

      if (profileRes.data?.profile?.name) {
        const n = profileRes.data.profile.name;
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      if (profileRes.data?.activeChild) {
        setStudentId(profileRes.data.activeChild._id);
      }

      setMessages(msgRes.data?.messages || []);
      const staffList: TeacherOption[] = msgRes.data?.teachers || [];
      setTeachers(staffList);
      if (!selectedStaffId && staffList.length > 0) {
        setSelectedStaffId(staffList[0]._id);
      }
      setNotices(msgRes.data?.notices || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('parentToken');
        router.push('/login/parent');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, studentId, selectedStaffId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('parentToken');
    if (!token) return;

    try {
      setIsSending(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/parent/messages`,
        { studentId, staffId: selectedStaffId, subject, body },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSubject('');
      setBody('');
      setFeedback({ type: 'success', text: 'Message sent to school teacher.' });
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send message',
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-orange-500 to-amber-400"
      portalLabel="Parent Portal"
      navSections={PARENT_NAV}
      searchPlaceholder="Search messages…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Messages & Announcements"
        subtitle="Connect directly with teachers and read official school circulars"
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
        <DashCard title="Message Teacher" subtitle="Send a note to faculty" icon={Send}>
          <form onSubmit={handleSend} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Recipient</Label>
              <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose teacher or staff" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => (
                    <SelectItem key={t._id} value={t._id}>
                      {t.name} ({t.designation || t.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Homework question / PTM request"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Message</Label>
              <textarea
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Write your message here…"
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSending || !studentId}>
              {isSending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-1.5 h-4 w-4" />
              )}
              Send Message
            </Button>
          </form>
        </DashCard>

        <DashCard title="Inbox & Sent" subtitle="Conversation history" icon={MessageSquare} className="lg:col-span-2">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading messages…</div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No messages yet. Start a conversation on the left!
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div key={m._id} className="rounded-xl border border-border bg-surface-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      className={
                        m.senderRole === 'STAFF'
                          ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400'
                          : 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                      }
                    >
                      {m.senderRole === 'STAFF'
                        ? `From ${m.staffId?.name || 'School Staff'}`
                        : `Sent to ${m.staffId?.name || 'Teacher'}`}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{formatUtcDate(m.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">{m.subject}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{m.body}</p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>

      <div className="mt-5">
        <DashCard title="School Circulars & Announcements" icon={Megaphone}>
          {notices.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No school circulars available right now.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {notices.map((n) => (
                <div key={n._id} className="flex items-start gap-3 rounded-xl border border-border bg-surface-2 p-4">
                  <Bell className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{n.title}</p>
                      <Badge variant="outline">{n.category}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{n.content}</p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Published {formatUtcDate(n.publishedAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
