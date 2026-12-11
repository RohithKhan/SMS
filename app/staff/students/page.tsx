'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { GraduationCap, Loader2, MessageSquare, Search, Send, X } from 'lucide-react';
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
  type IStaffClassItem,
  type IStaffStudentItem,
} from '@/components/dashboard/staff/staff-shared';

export default function StaffStudentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [profileName, setProfileName] = useState('Educator');
  const [profileInitials, setProfileInitials] = useState('ED');
  const [classes, setClasses] = useState<IStaffClassItem[]>([]);
  const [students, setStudents] = useState<IStaffStudentItem[]>([]);

  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState(searchParams.get('classId') || 'ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [messageStudent, setMessageStudent] = useState<IStaffStudentItem | null>(null);
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadStudents = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) {
      router.push('/login/staff');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, classesRes, studentsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/classes`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/students`, {
          headers,
          params: {
            page,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(classId !== 'ALL' ? { classId } : {}),
          },
        }),
      ]);

      if (profileRes.data?.staff) {
        const name = profileRes.data.staff.name || 'Educator';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      setClasses(classesRes.data?.classes || []);
      setStudents(studentsRes.data?.students || []);
      setTotalPages(studentsRes.data?.pagination?.totalPages || 1);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('staffToken');
        router.push('/login/staff');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, page, search, classId]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadStudents();
    }, 200);
    return () => clearTimeout(t);
  }, [loadStudents]);

  const handleSendParentMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('staffToken');
    if (!token || !messageStudent) return;

    try {
      setIsSendingMsg(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/staff/messages`,
        {
          studentId: messageStudent._id,
          subject: msgSubject,
          body: msgBody,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: `Message sent to ${messageStudent.name}'s parent.` });
      setMessageStudent(null);
      setMsgSubject('');
      setMsgBody('');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send parent message',
      });
    } finally {
      setIsSendingMsg(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={STAFF_NAV}
      searchPlaceholder="Search students…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Students Roster"
        subtitle="Inspect student attendance rates, academic averages, and parent contact info"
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

      <DashCard title="Student Directory" subtitle="Server-side database search & class filtering" icon={GraduationCap}>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name, admission no, roll no, or parent…"
              className="pl-9"
            />
          </div>

          <Select
            value={classId}
            onValueChange={(v) => {
              setPage(1);
              setClassId(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Classes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Classes</SelectItem>
              {classes.map((cls) => (
                <SelectItem key={cls._id} value={cls._id}>
                  {cls.className} - {cls.section}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading students…</div>
        ) : students.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No students found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 pr-4">Class</th>
                  <th className="py-3 pr-4">Attendance</th>
                  <th className="py-3 pr-4">Avg Exam</th>
                  <th className="py-3 pr-4">Parent Contact</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {students.map((stu) => (
                  <tr key={stu._id} className="hover:bg-accent/40">
                    <td className="py-3 pr-4">
                      <p className="font-medium">{stu.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Roll {stu.rollNumber} · {stu.admissionNumber}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant="outline">
                        {stu.classId ? `${stu.classId.className}-${stu.classId.section}` : '—'}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4">
                      {stu.attendanceRate !== null ? (
                        <span className="font-medium">{stu.attendanceRate}%</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">No logs</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      {stu.avgExamScore !== null ? (
                        <span className="font-medium">{stu.avgExamScore}%</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">No exams</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                      <p>{stu.parents?.fatherName || stu.parents?.motherName || 'Parent'}</p>
                      <p>{stu.parents?.email || 'No email'}</p>
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!stu.parents?.email}
                        onClick={() => {
                          setMessageStudent(stu);
                          setMsgSubject(`Update regarding ${stu.name}`);
                        }}
                      >
                        <MessageSquare className="mr-1 h-3.5 w-3.5" /> Message Parent
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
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

      {messageStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">
                Message Parent — {messageStudent.name}
              </h2>
              <button
                type="button"
                onClick={() => setMessageStudent(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSendParentMessage} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Input
                  required
                  value={msgSubject}
                  onChange={(e) => setMsgSubject(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Message</Label>
                <textarea
                  rows={4}
                  required
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Share classroom progress, attendance follow-ups, or reminders…"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setMessageStudent(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSendingMsg}>
                  {isSendingMsg ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-4 w-4" />
                  )}
                  Send Message
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
