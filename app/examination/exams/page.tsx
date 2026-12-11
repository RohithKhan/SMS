'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileCheck2,
  Loader2,
  Pencil,
  Plus,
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
  EXAM_STATUSES,
  EXAM_TYPES,
  EXAMINATION_NAV,
  type ExamStatus,
  type ExamType,
  formatUtcDate,
  getExamStatusBadgeClasses,
  type IClassOption,
  type IExaminationItem,
  toDateInput,
} from '@/components/dashboard/examination/examination-shared';
import { cn } from '@/lib/utils';

type Feedback = { type: 'success' | 'error'; message: string } | null;

export default function ExaminationsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Examination Cell');
  const [profileInitials, setProfileInitials] = useState('EX');
  const [classes, setClasses] = useState<IClassOption[]>([]);

  const [exams, setExams] = useState<IExaminationItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterClassId, setFilterClassId] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');

  // Create / Edit Dialog
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<IExaminationItem | null>(null);
  const [formClassId, setFormClassId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formType, setFormType] = useState<ExamType>('MID_TERM');
  const [formDate, setFormDate] = useState(toDateInput());
  const [formTime, setFormTime] = useState('09:00');
  const [formDuration, setFormDuration] = useState('90');
  const [formRoom, setFormRoom] = useState('Hall A');
  const [formMaxMarks, setFormMaxMarks] = useState('100');
  const [formPassingMarks, setFormPassingMarks] = useState('35');
  const [formStatus, setFormStatus] = useState<ExamStatus>('SCHEDULED');
  const [isSavingForm, setIsSavingForm] = useState(false);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<IExaminationItem | null>(null);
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
        const [profileRes, classRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/get/all/class`, { headers }),
        ]);
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Examination Cell';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }
        const clsList: IClassOption[] = classRes.data?.classes || [];
        setClasses(clsList);
        if (clsList.length > 0 && clsList[0]) {
          setFormClassId(clsList[0]._id);
        }
      } catch (error) {
        handleUnauthorized(error);
      }
    };
    init();
  }, [router, handleUnauthorized]);

  const fetchExams = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('examinationToken');
      if (!token) return;

      const params: Record<string, string | number> = {
        page: pageToFetch,
        limit: 20,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterClassId !== 'all') params.classId = filterClassId;
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterType !== 'all') params.examType = filterType;

      try {
        setIsLoading(true);
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/examination/get/all`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (res.data?.data) {
          setExams(res.data.data.examinations || []);
          setPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error: any) {
        if (!handleUnauthorized(error)) {
          setFeedback({
            type: 'error',
            message: error.response?.data?.message || 'Failed to load examinations.',
          });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedSearch, filterClassId, filterStatus, filterType, handleUnauthorized]
  );

  useEffect(() => {
    fetchExams(1);
  }, [fetchExams]);

  const openCreateModal = () => {
    setEditingExam(null);
    setFormClassId(classes[0]?._id || '');
    setFormTitle('');
    setFormSubject('');
    setFormType('MID_TERM');
    setFormDate(toDateInput());
    setFormTime('09:00');
    setFormDuration('90');
    setFormRoom('Hall A');
    setFormMaxMarks('100');
    setFormPassingMarks('35');
    setFormStatus('SCHEDULED');
    setIsFormOpen(true);
  };

  const openEditModal = (exam: IExaminationItem) => {
    setEditingExam(exam);
    setFormClassId(exam.classId?._id || classes[0]?._id || '');
    setFormTitle(exam.title);
    setFormSubject(exam.subject);
    setFormType(exam.examType);
    setFormDate(toDateInput(exam.examDate));
    setFormTime(exam.startTime || '09:00');
    setFormDuration(String(exam.durationMinutes || 90));
    setFormRoom(exam.room || 'Hall A');
    setFormMaxMarks(String(exam.maxMarks));
    setFormPassingMarks(String(exam.passingMarks));
    setFormStatus(exam.status);
    setIsFormOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('examinationToken');
    if (!token) return;

    const payload = {
      classId: formClassId,
      title: formTitle,
      subject: formSubject,
      examType: formType,
      examDate: formDate,
      startTime: formTime,
      durationMinutes: Number(formDuration),
      room: formRoom,
      maxMarks: Number(formMaxMarks),
      passingMarks: Number(formPassingMarks),
      status: formStatus,
    };

    try {
      setIsSavingForm(true);
      setFeedback(null);
      if (editingExam) {
        await axios.put(
          `${process.env.NEXT_PUBLIC_URL}/examination/update/${editingExam._id}`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setFeedback({ type: 'success', message: 'Examination updated successfully.' });
      } else {
        await axios.post(`${process.env.NEXT_PUBLIC_URL}/examination/create`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFeedback({ type: 'success', message: 'Examination scheduled successfully.' });
      }
      setIsFormOpen(false);
      fetchExams(editingExam ? pagination.page : 1);
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to save examination.',
        });
      }
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleDeleteExam = async () => {
    if (!deleteTarget) return;
    const token = localStorage.getItem('examinationToken');
    if (!token) return;

    try {
      setIsDeleting(true);
      setFeedback(null);
      await axios.delete(
        `${process.env.NEXT_PUBLIC_URL}/examination/delete/${deleteTarget._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: 'Examination deleted successfully.' });
      fetchExams(pagination.page);
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to delete examination.',
        });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-rose-500 to-pink-400"
      portalLabel="Examination Cell"
      navSections={EXAMINATION_NAV}
      searchPlaceholder="Search exams…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Examinations Schedule"
        subtitle="Create, edit, and manage examination timetables across all classes"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchExams(pagination.page)}
              disabled={isLoading}
            >
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={openCreateModal} disabled={classes.length === 0}>
              <Plus className="mr-1.5 h-4 w-4" /> Schedule Exam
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

      <DashCard title="All Examinations" icon={FileCheck2}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="exam-search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="exam-search"
                placeholder="Title, subject, room..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Class</Label>
            <Select value={filterClassId} onValueChange={setFilterClassId}>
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
            <Label>Exam Type</Label>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger>
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {EXAM_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {EXAM_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">Exam</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Class</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Date &amp; Time</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Marks</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Grading</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    Loading examinations...
                  </td>
                </tr>
              ) : exams.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    No examinations found.
                  </td>
                </tr>
              ) : (
                exams.map((exam) => (
                  <tr key={exam._id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-medium">{exam.subject}</div>
                      <div className="text-xs text-muted-foreground">
                        {exam.title} · {exam.examType.replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                      {exam.classId
                        ? `${exam.classId.className} - ${exam.classId.section}`
                        : '—'}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div>{formatUtcDate(exam.examDate)}</div>
                      <div className="text-xs text-muted-foreground">
                        {exam.startTime} · {exam.room}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                      Max {exam.maxMarks} (Pass {exam.passingMarks})
                    </td>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">
                      {exam.gradedCount ?? 0} / {exam.studentCount ?? 0}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Badge variant="outline" className={getExamStatusBadgeClasses(exam.status)}>
                        {exam.status}
                      </Badge>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/examination/marks?examId=${exam._id}`)}
                        >
                          <ClipboardList className="mr-1 h-3.5 w-3.5" /> Marks
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditModal(exam)}
                          aria-label="Edit exam"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(exam)}
                          aria-label="Delete exam"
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

        {!isLoading && exams.length > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <div className="text-sm text-muted-foreground">
              Page <span className="font-medium text-foreground">{pagination.page}</span> of{' '}
              <span className="font-medium text-foreground">
                {Math.max(pagination.totalPages, 1)}
              </span>{' '}
              ({pagination.total} exams)
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchExams(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchExams(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DashCard>

      {/* Schedule / Edit Exam Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingExam ? 'Update Examination' : 'Schedule Examination'}</DialogTitle>
            <DialogDescription>
              Configure exam details, schedule, and grading thresholds.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitForm} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Class &amp; Section</Label>
                <Select value={formClassId} onValueChange={setFormClassId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((cls) => (
                      <SelectItem key={cls._id} value={cls._id}>
                        {cls.className} - {cls.section}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Exam Type</Label>
                <Select value={formType} onValueChange={(v) => setFormType(v as ExamType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXAM_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ex-title">Exam Title</Label>
                <Input
                  id="ex-title"
                  placeholder="e.g. Mid-Term 2026"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-subject">Subject</Label>
                <Input
                  id="ex-subject"
                  placeholder="e.g. Mathematics"
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ex-date">Exam Date</Label>
                <Input
                  id="ex-date"
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-time">Start Time</Label>
                <Input
                  id="ex-time"
                  type="time"
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-dur">Duration (min)</Label>
                <Input
                  id="ex-dur"
                  type="number"
                  min={10}
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ex-room">Room / Hall</Label>
                <Input
                  id="ex-room"
                  value={formRoom}
                  onChange={(e) => setFormRoom(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-max">Max Marks</Label>
                <Input
                  id="ex-max"
                  type="number"
                  min={1}
                  value={formMaxMarks}
                  onChange={(e) => setFormMaxMarks(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-pass">Passing Marks</Label>
                <Input
                  id="ex-pass"
                  type="number"
                  min={0}
                  value={formPassingMarks}
                  onChange={(e) => setFormPassingMarks(e.target.value)}
                  required
                />
              </div>
            </div>

            {editingExam && (
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={formStatus} onValueChange={(v) => setFormStatus(v as ExamStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXAM_STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
                disabled={isSavingForm}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingForm}>
                {isSavingForm && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingExam ? 'Update Exam' : 'Schedule Exam'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Examination?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{' '}
              <span className="font-medium text-foreground">
                {deleteTarget?.subject} ({deleteTarget?.title})
              </span>{' '}
              and all associated marks/results.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteExam}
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
