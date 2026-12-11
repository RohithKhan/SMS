'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Award, CalendarDays, Download, Search } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  PARENT_NAV,
  formatUtcDate,
  getGradeBadgeClasses,
  getStoredChildId,
} from '@/components/dashboard/parent/parent-shared';

interface ParentResultRow {
  _id: string;
  marksObtained: number;
  isAbsent: boolean;
  percentage: number;
  grade: string;
  passed: boolean;
  remarks?: string;
  examId: {
    _id: string;
    title: string;
    subject: string;
    examType: string;
    examDate: string;
    maxMarks: number;
  } | null;
}

interface UpcomingExamRow {
  _id: string;
  title: string;
  subject: string;
  examType: string;
  examDate: string;
  startTime: string;
  room: string;
}

export default function ParentResultsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [childName, setChildName] = useState('');
  const [studentId, setStudentId] = useState(() => getStoredChildId());

  const [results, setResults] = useState<ParentResultRow[]>([]);
  const [upcomingExams, setUpcomingExams] = useState<UpcomingExamRow[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadResults = useCallback(async () => {
    const token = localStorage.getItem('parentToken');
    if (!token) {
      router.push('/login/parent');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (studentId) params.studentId = studentId;
    if (search.trim()) params.search = search.trim();

    try {
      setIsLoading(true);
      const [profileRes, resData] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/profile`, { headers, params }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/results`, { headers, params }),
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

      setResults(resData.data?.results || []);
      setUpcomingExams(resData.data?.upcomingExams || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('parentToken');
        router.push('/login/parent');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, studentId, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadResults();
    }, 200);
    return () => clearTimeout(t);
  }, [loadResults]);

  const exportCsv = () => {
    const rows = [
      ['Subject', 'Exam', 'Date', 'Score', 'Max Marks', 'Percentage', 'Grade', 'Status'],
      ...results.map((r) => [
        r.examId?.subject || '',
        r.examId?.title || '',
        formatUtcDate(r.examId?.examDate),
        r.isAbsent ? 'AB' : String(r.marksObtained),
        String(r.examId?.maxMarks || 100),
        r.isAbsent ? '—' : `${r.percentage}%`,
        r.grade,
        r.isAbsent ? 'ABSENT' : r.passed ? 'PASS' : 'FAIL',
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(childName || 'student').replace(/\s+/g, '_')}_exam_results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-orange-500 to-amber-400"
      portalLabel="Parent Portal"
      navSections={PARENT_NAV}
      searchPlaceholder="Search exams…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Examination Results & Schedule"
        subtitle={childName ? `Academic scorecard & upcoming exam timetable for ${childName}` : 'Results'}
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={results.length === 0}>
            <Download className="mr-1.5 h-4 w-4" /> Export Report Card
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Graded Scorecards"
          subtitle="Published & completed examinations"
          icon={Award}
          className="lg:col-span-2"
        >
          <div className="mb-4 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, exam title, or grade…"
              className="pl-9"
            />
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading results…</div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No examination results published yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="py-3 pr-4">Subject / Exam</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Marks</th>
                    <th className="py-3 pr-4">Grade</th>
                    <th className="py-3">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {results.map((r) => (
                    <tr key={r._id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{r.examId?.subject || 'Subject'}</p>
                        <p className="text-xs text-muted-foreground">{r.examId?.title || ''}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        {formatUtcDate(r.examId?.examDate)}
                      </td>
                      <td className="py-3 pr-4 font-medium">
                        {r.isAbsent ? 'AB' : `${r.marksObtained}/${r.examId?.maxMarks || 100}`}{' '}
                        <span className="text-xs text-muted-foreground">
                          ({r.isAbsent ? '—' : `${r.percentage}%`})
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge className={getGradeBadgeClasses(r.grade)}>{r.grade}</Badge>
                      </td>
                      <td className="py-3">
                        <Badge
                          className={
                            r.isAbsent
                              ? 'bg-muted text-muted-foreground'
                              : r.passed
                              ? 'bg-emerald-500/15 text-emerald-600'
                              : 'bg-rose-500/15 text-rose-600'
                          }
                        >
                          {r.isAbsent ? 'ABSENT' : r.passed ? 'PASS' : 'FAIL'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashCard>

        <DashCard title="Upcoming Exam Timetable" subtitle="Scheduled assessments" icon={CalendarDays}>
          {upcomingExams.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No upcoming exams scheduled right now.
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingExams.map((ex) => (
                <div key={ex._id} className="rounded-xl border border-border bg-surface-2 p-3 text-xs">
                  <p className="text-sm font-semibold">{ex.subject}</p>
                  <p className="text-muted-foreground">{ex.title}</p>
                  <p className="mt-1.5 font-medium text-foreground">
                    {formatUtcDate(ex.examDate)} · {ex.startTime} · {ex.room}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
