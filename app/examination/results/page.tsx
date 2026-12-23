'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  EXAMINATION_NAV,
  getGradeBadgeClasses,
  GRADE_OPTIONS,
  type IClassOption,
  type IExaminationItem,
  type IExamResultItem,
} from '@/components/dashboard/examination/examination-shared';
import { cn } from '@/lib/utils';

export default function ExamResultsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Examination Cell');
  const [profileInitials, setProfileInitials] = useState('EX');
  const [classes, setClasses] = useState<IClassOption[]>([]);
  const [exams, setExams] = useState<IExaminationItem[]>([]);

  const [results, setResults] = useState<IExamResultItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [examFilter, setExamFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [passedFilter, setPassedFilter] = useState('all');

  // Edit Result Dialog
  const [editTarget, setEditTarget] = useState<IExamResultItem | null>(null);
  const [editMarks, setEditMarks] = useState('');
  const [editAbsent, setEditAbsent] = useState(false);
  const [editRemarks, setEditRemarks] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<IExamResultItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
        const [profileRes, classRes, examsRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/get/all/class`, { headers }),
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
        setClasses(classRes.data?.classes || []);
        setExams(examsRes.data?.data?.examinations || []);
      } catch (error) {
        handleUnauthorized(error);
      }
    };
    init();
  }, [router, handleUnauthorized]);

  const fetchResults = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('examinationToken');
      if (!token) return;

      const params: Record<string, string | number> = {
        page: pageToFetch,
        limit: 20,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (examFilter !== 'all') params.examId = examFilter;
      if (classFilter !== 'all') params.classId = classFilter;
      if (gradeFilter !== 'all') params.grade = gradeFilter;
      if (passedFilter !== 'all') params.passed = passedFilter;

      try {
        setIsLoading(true);
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/results`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (res.data?.data) {
          setResults(res.data.data.results || []);
          setPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error: any) {
        if (!handleUnauthorized(error)) {
          setFeedback({
            type: 'error',
            message: error.response?.data?.message || 'Failed to load results.',
          });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedSearch, examFilter, classFilter, gradeFilter, passedFilter, handleUnauthorized]
  );

  useEffect(() => {
    fetchResults(1);
  }, [fetchResults]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const token = localStorage.getItem('examinationToken');
    if (!token) return;

    try {
      setIsSavingEdit(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/examination/results/${editTarget._id}`,
        {
          marksObtained: editAbsent ? 0 : Number(editMarks),
          isAbsent: editAbsent,
          remarks: editRemarks,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditTarget(null);
      setFeedback({ type: 'success', message: 'Result updated successfully.' });
      fetchResults(pagination.page);
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to update result.',
        });
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteResult = async () => {
    if (!deleteTarget) return;
    const token = localStorage.getItem('examinationToken');
    if (!token) return;

    try {
      setIsDeleting(true);
      await axios.delete(
        `${process.env.NEXT_PUBLIC_URL}/examination/results/${deleteTarget._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: 'Result deleted successfully.' });
      fetchResults(pagination.page);
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to delete result.',
        });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    if (results.length === 0 || isExporting) return;

    let rowsToExport = results;
    const token = localStorage.getItem('examinationToken');
    if (token && pagination.total > results.length) {
      try {
        setIsExporting(true);
        const params: Record<string, string | number> = { exportAll: 'true' };
        if (debouncedSearch) params.search = debouncedSearch;
        if (examFilter !== 'all') params.examId = examFilter;
        if (classFilter !== 'all') params.classId = classFilter;
        if (gradeFilter !== 'all') params.grade = gradeFilter;
        if (passedFilter !== 'all') params.passed = passedFilter;

        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/results`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (Array.isArray(res.data?.data?.results)) {
          rowsToExport = res.data.data.results;
        }
      } catch (err) {
        console.error('Failed to fetch all exam results for export', err);
      } finally {
        setIsExporting(false);
      }
    }

    const headers = ['Student', 'Roll No', 'Class', 'Exam', 'Subject', 'Marks', 'Max Marks', 'Percentage', 'Grade', 'Status'];
    const rows = rowsToExport.map((r) => [
      `"${r.studentId?.name || ''}"`,
      `"${r.studentId?.rollNumber || ''}"`,
      `"${r.classId ? `${r.classId.className}-${r.classId.section}` : ''}"`,
      `"${r.examId?.title || ''}"`,
      `"${r.examId?.subject || ''}"`,
      r.isAbsent ? 'AB' : r.marksObtained,
      r.examId?.maxMarks ?? 100,
      r.percentage,
      r.grade,
      r.isAbsent ? 'ABSENT' : r.passed ? 'PASS' : 'FAIL',
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `exam-results-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-rose-500 to-pink-400"
      portalLabel="Examination Cell"
      navSections={EXAMINATION_NAV}
      searchPlaceholder="Search student results…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Examination Results"
        subtitle="Browse, filter, edit, and export graded student results"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchResults(pagination.page)}
              disabled={isLoading}
            >
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={handleExportCsv} disabled={results.length === 0 || isExporting}>
              <Download className="mr-1.5 h-4 w-4" /> {isExporting ? 'Exporting...' : 'Export CSV'}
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

      <DashCard title="Graded Results" icon={FileText}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5">
            <Label htmlFor="res-search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="res-search"
                placeholder="Student, subject, exam..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Examination</Label>
            <Select value={examFilter} onValueChange={setExamFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Exams" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Exams</SelectItem>
                {exams.map((ex) => (
                  <SelectItem key={ex._id} value={ex._id}>
                    {ex.subject} · {ex.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Class</Label>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls._id} value={cls._id}>
                    {cls.className} - {cls.section}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Grade</Label>
            <Select value={gradeFilter} onValueChange={setGradeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Grades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Grades</SelectItem>
                {GRADE_OPTIONS.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Outcome</Label>
            <Select value={passedFilter} onValueChange={setPassedFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Outcomes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                <SelectItem value="true">Passed</SelectItem>
                <SelectItem value="false">Failed / Absent</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">Student</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Exam / Subject</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Class</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Score</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Grade</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Outcome</th>
                <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    Loading results...
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    No matching results found.
                  </td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr key={r._id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-medium">{r.studentId?.name || '—'}</div>
                      <div className="text-xs text-muted-foreground">
                        #{r.studentId?.rollNumber || '—'} · {r.studentId?.admissionNumber || '—'}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="font-medium">{r.examId?.subject || '—'}</div>
                      <div className="text-xs text-muted-foreground">{r.examId?.title || '—'}</div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                      {r.classId ? `${r.classId.className} - ${r.classId.section}` : '—'}
                    </td>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">
                      {r.isAbsent
                        ? 'Absent'
                        : `${r.marksObtained} / ${r.examId?.maxMarks ?? 100} (${r.percentage}%)`}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Badge variant="outline" className={getGradeBadgeClasses(r.grade)}>
                        {r.grade}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className={
                          r.passed
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                        }
                      >
                        {r.isAbsent ? 'ABSENT' : r.passed ? 'PASS' : 'FAIL'}
                      </Badge>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditTarget(r);
                            setEditMarks(String(r.marksObtained));
                            setEditAbsent(r.isAbsent);
                            setEditRemarks(r.remarks || '');
                          }}
                          aria-label="Edit result"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(r)}
                          aria-label="Delete result"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && results.length > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <div className="text-sm text-muted-foreground">
              Page <span className="font-medium text-foreground">{pagination.page}</span> of{' '}
              <span className="font-medium text-foreground">
                {Math.max(pagination.totalPages, 1)}
              </span>{' '}
              ({pagination.total} results)
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchResults(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchResults(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DashCard>

      {/* Edit Result Dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Student Marks</DialogTitle>
            <DialogDescription>
              {editTarget?.studentId?.name} · {editTarget?.examId?.subject} (Max{' '}
              {editTarget?.examId?.maxMarks ?? 100})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="edit-absent"
                checked={editAbsent}
                onCheckedChange={(v) => setEditAbsent(Boolean(v))}
              />
              <Label htmlFor="edit-absent">Student was absent</Label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-marks">Marks Obtained</Label>
              <Input
                id="edit-marks"
                type="number"
                min={0}
                max={editTarget?.examId?.maxMarks ?? 100}
                step="0.5"
                disabled={editAbsent}
                value={editMarks}
                onChange={(e) => setEditMarks(e.target.value)}
                required={!editAbsent}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-rem">Remarks</Label>
              <Input
                id="edit-rem"
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
                disabled={isSavingEdit}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingEdit}>
                {isSavingEdit && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Result
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Result?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove the graded mark for{' '}
              <span className="font-medium text-foreground">
                {deleteTarget?.studentId?.name || 'this student'}
              </span>
              ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteResult}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardFrame>
  );
}
