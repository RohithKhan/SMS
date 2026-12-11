'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { BookOpen, CheckCircle2, Search } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
  getHomeworkBadgeClasses,
  getStoredChildId,
} from '@/components/dashboard/parent/parent-shared';

interface HomeworkRow {
  _id: string;
  title: string;
  subject: string;
  description: string;
  dueDate: string;
  maxScore: number;
  teacher?: { name: string } | null;
  submissionStatus: 'PENDING' | 'SUBMITTED' | 'GRADED';
  score: number | null;
  remarks: string;
}

export default function ParentHomeworkPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [childName, setChildName] = useState('');
  const [studentId, setStudentId] = useState(() => getStoredChildId());

  const [homework, setHomework] = useState<HomeworkRow[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadHomework = useCallback(async () => {
    const token = localStorage.getItem('parentToken');
    if (!token) {
      router.push('/login/parent');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (studentId) params.studentId = studentId;
    if (search.trim()) params.search = search.trim();
    if (statusFilter !== 'ALL') params.status = statusFilter;

    try {
      setIsLoading(true);
      const [profileRes, hwRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/profile`, { headers, params }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/homework`, { headers, params }),
      ]);

      if (profileRes.data?.profile?.name) {
        const n = profileRes.data.profile.name;
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      if (profileRes.data?.activeChild) {
        setChildName(profileRes.data.activeChild.name);
        setStudentId(profileRes.data.activeChild._id);
      }

      setHomework(hwRes.data?.homework || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('parentToken');
        router.push('/login/parent');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, studentId, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadHomework();
    }, 200);
    return () => clearTimeout(t);
  }, [loadHomework]);

  const handleMarkSubmitted = async (assignmentId: string) => {
    const token = localStorage.getItem('parentToken');
    if (!token) return;

    try {
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/parent/homework/${assignmentId}/submit`,
        { studentId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: 'Homework marked as submitted.' });
      loadHomework();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update submission',
      });
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-orange-500 to-amber-400"
      portalLabel="Parent Portal"
      navSections={PARENT_NAV}
      searchPlaceholder="Search homework…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Homework & Assignments"
        subtitle={childName ? `Track coursework, teacher remarks & scores for ${childName}` : 'Assignments'}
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

      <DashCard title="Assigned Coursework" subtitle="Filter by subject, title, or status" icon={BookOpen}>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search homework title or subject…"
              className="pl-9"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PENDING">PENDING</SelectItem>
              <SelectItem value="SUBMITTED">SUBMITTED</SelectItem>
              <SelectItem value="GRADED">GRADED</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading homework…</div>
        ) : homework.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No homework matched your filter.
          </div>
        ) : (
          <div className="space-y-3">
            {homework.map((hw) => (
              <div
                key={hw._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface-2 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium">{hw.title}</h3>
                    <Badge variant="outline">{hw.subject}</Badge>
                    <Badge className={getHomeworkBadgeClasses(hw.submissionStatus)}>
                      {hw.submissionStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Teacher: {hw.teacher?.name || 'Subject Teacher'} · Due {formatUtcDate(hw.dueDate)} · Max{' '}
                    {hw.maxScore} pts
                  </p>
                  {hw.description && (
                    <p className="mt-1 text-xs text-muted-foreground">{hw.description}</p>
                  )}
                  {hw.submissionStatus === 'GRADED' && (
                    <p className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Score: {hw.score ?? '—'}/{hw.maxScore}
                      {hw.remarks ? ` · Remarks: ${hw.remarks}` : ''}
                    </p>
                  )}
                </div>

                {hw.submissionStatus === 'PENDING' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMarkSubmitted(hw._id)}
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Mark Submitted
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
