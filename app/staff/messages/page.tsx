'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Loader2, MessageSquare, Search, Send } from 'lucide-react';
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
  STAFF_NAV,
  formatUtcDate,
  type IStaffStudentItem,
} from '@/components/dashboard/staff/staff-shared';

interface MessageRow {
  _id: string;
  parentName: string;
  parentEmail: string;
  senderRole: 'PARENT' | 'STAFF';
  subject: string;
  body: string;
  createdAt: string;
  studentId: { _id: string; name: string; rollNumber: string } | null;
  staffId?: { name: string; designation?: string } | null;
}

export default function StaffMessagesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Educator');
  const [profileInitials, setProfileInitials] = useState('ED');
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [students, setStudents] = useState<IStaffStudentItem[]>([]);
  const [search, setSearch] = useState('');

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadMessages = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) {
      router.push('/login/staff');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, msgRes, stuRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/messages`, {
          headers,
          params: search.trim() ? { search: search.trim() } : {},
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/students`, { headers }),
      ]);

      if (profileRes.data?.staff) {
        const name = profileRes.data.staff.name || 'Educator';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      setMessages(msgRes.data?.messages || []);
      const stuList: IStaffStudentItem[] = stuRes.data?.students || [];
      setStudents(stuList);
      if (!selectedStudentId && stuList.length > 0) {
        const withParentEmail = stuList.find((s) => s.parents?.email);
        if (withParentEmail) setSelectedStudentId(withParentEmail._id);
      }
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('staffToken');
        router.push('/login/staff');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, search, selectedStudentId]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadMessages();
    }, 200);
    return () => clearTimeout(t);
  }, [loadMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('staffToken');
    if (!token || !selectedStudentId) return;

    try {
      setIsSending(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/staff/messages`,
        { studentId: selectedStudentId, subject, body },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSubject('');
      setBody('');
      setFeedback({ type: 'success', text: 'Message sent to parent' });
      loadMessages();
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
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={STAFF_NAV}
      searchPlaceholder="Search messages…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Parent Communications"
        subtitle="Read incoming parent inquiries and send classroom updates"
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
        <DashCard title="Compose Message" subtitle="Send directly to parent portal" icon={Send}>
          <form onSubmit={handleSend} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Student</Label>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose student" />
                </SelectTrigger>
                <SelectContent>
                  {students
                    .filter((s) => Boolean(s.parents?.email))
                    .map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name} ({s.rollNumber})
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
                placeholder="Progress update / PTM note…"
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
                placeholder="Write a note to the parent…"
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSending || !selectedStudentId}>
              {isSending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-1.5 h-4 w-4" />
              )}
              Send Message
            </Button>
          </form>
        </DashCard>

        <DashCard
          title="Message Thread"
          subtitle="All conversations with parents"
          icon={MessageSquare}
          className="lg:col-span-2"
        >
          <div className="mb-4 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by parent name, subject, or body…"
              className="pl-9"
            />
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading messages…</div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No messages exchanged yet.
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg._id}
                  className="rounded-xl border border-border bg-surface-2 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        className={
                          msg.senderRole === 'PARENT'
                            ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                            : 'bg-teal-500/15 text-teal-600 dark:text-teal-400'
                        }
                      >
                        {msg.senderRole === 'PARENT' ? `Parent: ${msg.parentName}` : 'Sent by Staff'}
                      </Badge>
                      {msg.studentId && (
                        <span className="text-xs text-muted-foreground">
                          Student: {msg.studentId.name}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{formatUtcDate(msg.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">{msg.subject}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{msg.body}</p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
