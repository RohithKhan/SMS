'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  CheckCircle2,
  ClipboardList,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Send,
  X,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  computeLocalGrade,
  EXAMINATION_NAV,
  formatUtcDate,
  getExamStatusBadgeClasses,
  getGradeBadgeClasses,
  type IExaminationItem,
} from '@/components/dashboard/examination/examination-shared';
import { cn } from '@/lib/utils';

interface RosterStudent {
  _id: string;
  name: string;
  rollNumber: string;
  admissionNumber: string;
}

interface MarksDraftRow {
  marks: string;
  isAbsent: boolean;
  remarks: string;
}

export default function ExamMarksEntryPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Examination Cell');
  const [profileInitials, setProfileInitials] = useState('EX');

  const [exams, setExams] = useState<IExaminationItem[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedExam, setSelectedExam] = useState<IExaminationItem | null>(null);
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [draft, setDraft] = useState<Record<string, MarksDraftRow>>({});

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoadingExams, setIsLoadingExams] = useState(true);
  const [isLoadingMarks, setIsLoadingMarks] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleUnauthorized = useCallback(
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('examinationToken');
        router.push('/login/examination');
        return true;
      }
      return false;
    },
    [router]
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('examinationToken');
      if (!token) {
        router.push('/login/examination');
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      try {
        setIsLoadingExams(true);
        const [profileRes, examsRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/get/all`, {
            headers,
            params: { limit: 100 },
          }),
        ]);
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Examination Cell';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }
        const list: IExaminationItem[] = examsRes.data?.data?.examinations || [];
        setExams(list);

        const paramId = new URLSearchParams(window.location.search).get('examId');
        if (paramId && list.some((e) => e._id === paramId)) {
          setSelectedExamId(paramId);
        } else if (list.length > 0 && list[0]) {
          setSelectedExamId(list[0]._id);
        }
      } catch (error) {
        handleUnauthorized(error);
      } finally {
        setIsLoadingExams(false);
      }
    };
    init();
  }, [router, handleUnauthorized]);

  const fetchMarks = useCallback(async () => {
    if (!selectedExamId) return;
    const token = localStorage.getItem('examinationToken');
    if (!token) return;

    try {
      setIsLoadingMarks(true);
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/examination/marks/${selectedExamId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params: debouncedSearch ? { search: debouncedSearch } : undefined,
        }
      );
      const data = res.data?.data;
      if (data) {
        setSelectedExam(data.exam || null);
        const stuList: RosterStudent[] = data.students || [];
        setStudents(stuList);

        const resultMap: Record<string, any> = {};
        for (const r of data.results || []) {
          resultMap[String(r.studentId)] = r;
        }

        const nextDraft: Record<string, MarksDraftRow> = {};
        for (const s of stuList) {
          const existing = resultMap[s._id];
          nextDraft[s._id] = existing
            ? {
                marks: existing.isAbsent ? '' : String(existing.marksObtained),
                isAbsent: Boolean(existing.isAbsent),
                remarks: existing.remarks || '',
              }
            : { marks: '', isAbsent: false, remarks: '' };
        }
        setDraft(nextDraft);
      }
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to load marks sheet.',
        });
      }
    } finally {
      setIsLoadingMarks(false);
    }
  }, [selectedExamId, debouncedSearch, handleUnauthorized]);

  useEffect(() => {
    fetchMarks();
  }, [fetchMarks]);

  const handleUpdateDraft = (studentId: string, patch: Partial<MarksDraftRow>) => {
    setDraft((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || { marks: '', isAbsent: false, remarks: '' }),
        ...patch,
      },
    }));
  };

  const summary = useMemo(() => {
    if (!selectedExam) return { entered: 0, passed: 0, absent: 0, avg: 0 };
    let entered = 0;
    let passed = 0;
    let absent = 0;
    let pctSum = 0;

    for (const s of students) {
      const row = draft[s._id];
      if (!row) continue;
      if (row.isAbsent) {
        entered += 1;
        absent += 1;
      } else if (row.marks !== '') {
        const val = Number(row.marks);
        if (!isNaN(val)) {
          entered += 1;
          const computed = computeLocalGrade(
            val,
            selectedExam.maxMarks,
            selectedExam.passingMarks,
            false
          );
          if (computed.passed) passed += 1;
          pctSum += computed.percentage;
        }
      }
    }

    return {
      entered,
      passed,
      absent,
      avg: entered > 0 ? Math.round((pctSum / entered) * 10) / 10 : 0,
    };
  }, [students, draft, selectedExam]);

  const handleSaveMarks = async () => {
    if (!selectedExam) return;
    const token = localStorage.getItem('examinationToken');
    if (!token) return;

    const records: Array<{
      studentId: string;
      marksObtained: number;
      isAbsent: boolean;
      remarks: string;
    }> = [];

    for (const s of students) {
      const row = draft[s._id];
      if (!row) continue;
      if (row.isAbsent) {
        records.push({
          studentId: s._id,
          marksObtained: 0,
          isAbsent: true,
          remarks: row.remarks,
        });
      } else if (row.marks !== '') {
        const marks = Number(row.marks);
        if (isNaN(marks) || marks < 0 || marks > selectedExam.maxMarks) {
          setFeedback({
            type: 'error',
            message: `Invalid marks for ${s.name}. Must be between 0 and ${selectedExam.maxMarks}.`,
          });
          return;
        }
        records.push({
          studentId: s._id,
          marksObtained: marks,
          isAbsent: false,
          remarks: row.remarks,
        });
      }
    }

    if (records.length === 0) {
      setFeedback({ type: 'error', message: 'Enter marks for at least one student to save.' });
      return;
    }

    try {
      setIsSaving(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/examination/marks/bulk`,
        { examId: selectedExam._id, records },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({
        type: 'success',
        message: `Saved marks for ${records.length} student(s).`,
      });
      await fetchMarks();
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to save marks.',
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublishExam = async () => {
    if (!selectedExam) return;
    const token = localStorage.getItem('examinationToken');
    if (!token) return;

    try {
      setIsPublishing(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/examination/update/${selectedExam._id}`,
        { status: 'PUBLISHED' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', message: 'Examination results published!' });
      await fetchMarks();
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to publish exam.',
        });
      }
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-rose-500 to-pink-400"
      portalLabel="Examination Cell"
      navSections={EXAMINATION_NAV}
      searchPlaceholder="Search marks…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Marks Entry & Grading"
        subtitle="Enter student scores, mark absentees, and auto-calculate grades"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={fetchMarks} disabled={isLoadingMarks}>
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoadingMarks && 'animate-spin')} />
              Refresh
            </Button>
            {selectedExam && selectedExam.status !== 'PUBLISHED' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handlePublishExam}
                disabled={isPublishing}
              >
                {isPublishing ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-1.5 h-4 w-4" />
                )}
                Publish Results
              </Button>
            )}
            <Button
              size="sm"
              onClick={handleSaveMarks}
              disabled={isSaving || isLoadingMarks || students.length === 0}
            >
              {isSaving ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Save All Marks
            </Button>
          </div>
        }
      />

      {feedback && (
        <div
          className={cn(
            'mb-4 flex items-center justify-between rounded-xl border px-4 py-3 text-sm',
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          )}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Students Entered"
          value={`${summary.entered} / ${students.length}`}
          delta={selectedExam ? `Max ${selectedExam.maxMarks}` : 'Select exam'}
          icon={ClipboardList}
          accent="from-rose-500 to-pink-400"
        />
        <StatCard
          index={1}
          label="Passing"
          value={String(summary.passed)}
          delta={selectedExam ? `Pass >= ${selectedExam.passingMarks}` : ''}
          icon={CheckCircle2}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Absent"
          value={String(summary.absent)}
          delta="Marked AB"
          icon={X}
          accent="from-amber-500 to-orange-400"
        />
        <StatCard
          index={3}
          label="Live Average"
          value={`${summary.avg}%`}
          delta={selectedExam?.status || '—'}
          icon={ClipboardList}
          accent="from-pink-500 to-rose-400"
        />
      </div>

      <DashCard
        title={
          selectedExam
            ? `${selectedExam.subject} — ${selectedExam.title}`
            : 'Select Examination'
        }
        subtitle={
          selectedExam
            ? `${selectedExam.classId?.className || ''}-${selectedExam.classId?.section || ''} · ${formatUtcDate(
                selectedExam.examDate
              )} · Max ${selectedExam.maxMarks} / Pass ${selectedExam.passingMarks}`
            : 'Choose an examination to load student roster'
        }
        icon={ClipboardList}
        className="mt-4"
        action={
          selectedExam ? (
            <Badge variant="outline" className={getExamStatusBadgeClasses(selectedExam.status)}>
              {selectedExam.status}
            </Badge>
          ) : null
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Examination</Label>
            <Select
              value={selectedExamId}
              onValueChange={setSelectedExamId}
              disabled={isLoadingExams || exams.length === 0}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={isLoadingExams ? 'Loading exams...' : 'Select examination'}
                />
              </SelectTrigger>
              <SelectContent>
                {exams.map((ex) => (
                  <SelectItem key={ex._id} value={ex._id}>
                    {ex.subject} · {ex.title} (
                    {ex.classId ? `${ex.classId.className}-${ex.classId.section}` : ''})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="marks-search">Search Student (Database)</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="marks-search"
                placeholder="Name, roll or admission no..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">Roll No</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Student</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Absent</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">
                  Marks (/{selectedExam?.maxMarks ?? 100})
                </th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Grade</th>
                <th className="py-3 pl-3 font-medium whitespace-nowrap">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingExams || isLoadingMarks ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    Loading marks sheet...
                  </td>
                </tr>
              ) : !selectedExam ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    No examinations available. Schedule an examination first.
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    No students found in this class.
                  </td>
                </tr>
              ) : (
                students.map((s) => {
                  const row = draft[s._id] || { marks: '', isAbsent: false, remarks: '' };
                  const hasInput = row.isAbsent || row.marks !== '';
                  const computed =
                    hasInput && selectedExam
                      ? computeLocalGrade(
                          Number(row.marks || 0),
                          selectedExam.maxMarks,
                          selectedExam.passingMarks,
                          row.isAbsent
                        )
                      : null;

                  return (
                    <tr key={s._id} className="border-b border-border/50 last:border-0">
                      <td className="py-3 pr-3 font-medium text-muted-foreground whitespace-nowrap">
                        #{s.rollNumber || '—'}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-medium">{s.name}</div>
                        <div className="text-xs text-muted-foreground">{s.admissionNumber}</div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Checkbox
                          checked={row.isAbsent}
                          onCheckedChange={(checked) =>
                            handleUpdateDraft(s._id, {
                              isAbsent: Boolean(checked),
                              marks: checked ? '' : row.marks,
                            })
                          }
                          aria-label={`Mark ${s.name} absent`}
                        />
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Input
                          type="number"
                          min={0}
                          max={selectedExam.maxMarks}
                          step="0.5"
                          disabled={row.isAbsent}
                          value={row.marks}
                          onChange={(e) => handleUpdateDraft(s._id, { marks: e.target.value })}
                          placeholder="0"
                          className="h-8 w-24"
                        />
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {computed ? (
                          <Badge variant="outline" className={getGradeBadgeClasses(computed.grade)}>
                            {computed.grade} ({computed.percentage}%)
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3 pl-3">
                        <Input
                          value={row.remarks}
                          onChange={(e) => handleUpdateDraft(s._id, { remarks: e.target.value })}
                          placeholder="Optional note..."
                          className="h-8 min-w-[160px]"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </DashCard>
    </DashboardFrame>
  );
}
