'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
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
  getAssignmentBadgeClasses,
  getSubmissionBadgeClasses,
  toDateInput,
  type AssignmentStatus,
  type IStaffAssignmentItem,
  type IStaffClassItem,
  type SubmissionStatus,
} from '@/components/dashboard/staff/staff-shared';

interface SubmissionEntry {
  studentId: string;
  name: string;
  rollNumber: string;
  admissionNumber: string;
  status: SubmissionStatus;
  score: number | '';
  remarks: string;
}

export default function StaffAssignmentsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Educator');
  const [profileInitials, setProfileInitials] = useState('ED');

  const [classes, setClasses] = useState<IStaffClassItem[]>([]);
  const [assignments, setAssignments] = useState<IStaffAssignmentItem[]>([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formClassId, setFormClassId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDueDate, setFormDueDate] = useState(() => toDateInput());
  const [formMaxScore, setFormMaxScore] = useState('100');
  const [formStatus, setFormStatus] = useState<AssignmentStatus>('ACTIVE');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [gradingAssignment, setGradingAssignment] = useState<IStaffAssignmentItem | null>(null);
  const [submissionEntries, setSubmissionEntries] = useState<SubmissionEntry[]>([]);
  const [isSavingGrades, setIsSavingGrades] = useState(false);

  const loadData = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) {
      router.push('/login/staff');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, classesRes, assignRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/classes`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/assignments`, {
          headers,
          params: {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(classFilter !== 'ALL' ? { classId: classFilter } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          },
        }),
      ]);

      if (profileRes.data?.staff) {
        const name = profileRes.data.staff.name || 'Educator';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      const clsList: IStaffClassItem[] = classesRes.data?.classes || [];
      setClasses(clsList);
      if (!formClassId && clsList.length > 0) setFormClassId(clsList[0]._id);

      setAssignments(assignRes.data?.assignments || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('staffToken');
        router.push('/login/staff');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, search, classFilter, statusFilter, formClassId]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormClassId(classes[0]?._id || '');
    setFormTitle('');
    setFormSubject('');
    setFormDescription('');
    setFormDueDate(toDateInput());
    setFormMaxScore('100');
    setFormStatus('ACTIVE');
    setModalOpen(true);
  };

  const openEditModal = (item: IStaffAssignmentItem) => {
    setEditingId(item._id);
    setFormClassId(item.classId?._id || classes[0]?._id || '');
    setFormTitle(item.title);
    setFormSubject(item.subject);
    setFormDescription(item.description || '');
    setFormDueDate(toDateInput(item.dueDate));
    setFormMaxScore(String(item.maxScore || 100));
    setFormStatus(item.status);
    setModalOpen(true);
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('staffToken');
    if (!token) return;

    try {
      setIsSubmitting(true);
      setFeedback(null);
      const payload = {
        classId: formClassId,
        title: formTitle,
        subject: formSubject,
        description: formDescription,
        dueDate: formDueDate,
        maxScore: Number(formMaxScore) || 100,
        status: formStatus,
      };

      if (editingId) {
        await axios.put(`${process.env.NEXT_PUBLIC_URL}/staff/assignments/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFeedback({ type: 'success', text: 'Assignment updated successfully' });
      } else {
        await axios.post(`${process.env.NEXT_PUBLIC_URL}/staff/assignments`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFeedback({ type: 'success', text: 'Assignment created successfully' });
      }

      setModalOpen(false);
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save assignment',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    const token = localStorage.getItem('staffToken');
    if (!token || !window.confirm('Delete this assignment permanently?')) return;

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_URL}/staff/assignments/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFeedback({ type: 'success', text: 'Assignment deleted' });
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete assignment',
      });
    }
  };

  const openGradingDrawer = async (assignment: IStaffAssignmentItem) => {
    const token = localStorage.getItem('staffToken');
    if (!token) return;

    try {
      setGradingAssignment(assignment);
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/staff/assignments/${assignment._id}/submissions`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSubmissionEntries(res.data?.entries || []);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load student submissions',
      });
    }
  };

  const handleSaveGrades = async () => {
    const token = localStorage.getItem('staffToken');
    if (!token || !gradingAssignment) return;

    try {
      setIsSavingGrades(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/staff/assignments/${gradingAssignment._id}/submissions/bulk`,
        { entries: submissionEntries },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: 'Student grades saved' });
      setGradingAssignment(null);
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save grades',
      });
    } finally {
      setIsSavingGrades(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={STAFF_NAV}
      searchPlaceholder="Search assignments…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Assignments & Homework"
        subtitle="Create coursework, track parent/student submissions, and record grades"
        actions={
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="mr-1.5 h-4 w-4" /> New Assignment
          </Button>
        }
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

      <DashCard title="Coursework List" subtitle="Filtered via database aggregation" icon={ClipboardList}>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or subject…"
              className="pl-9"
            />
          </div>

          <Select value={classFilter} onValueChange={setClassFilter}>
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

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">ACTIVE</SelectItem>
              <SelectItem value="COMPLETED">COMPLETED</SelectItem>
              <SelectItem value="ARCHIVED">ARCHIVED</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading assignments…</div>
        ) : assignments.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No assignments found. Click &ldquo;New Assignment&rdquo; to create one.
          </div>
        ) : (
          <div className="space-y-3">
            {assignments.map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface-2 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium">{item.title}</h3>
                    <Badge variant="outline">{item.subject}</Badge>
                    <Badge className={getAssignmentBadgeClasses(item.status)}>{item.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.classId ? `${item.classId.className} - ${item.classId.section}` : 'Class'} · Due{' '}
                    {formatUtcDate(item.dueDate)} · Max {item.maxScore} pts ·{' '}
                    {item.submittedCount}/{item.totalStudents} submitted · {item.gradedCount} graded
                  </p>
                  {item.description && (
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{item.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openGradingDrawer(item)}>
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Grade Submissions
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => openEditModal(item)}>
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDeleteAssignment(item._id)}
                  >
                    <Trash2 className="h-4 w-4" />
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
              <h2 className="font-display text-lg font-semibold">
                {editingId ? 'Edit Assignment' : 'Create Assignment'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Class</Label>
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
                  <Label>Subject</Label>
                  <Input
                    required
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    placeholder="e.g. Mathematics"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Algebra Worksheet 4"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Instructions / Description</Label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Chapter problems or homework details…"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Max Score</Label>
                  <Input
                    type="number"
                    min={1}
                    value={formMaxScore}
                    onChange={(e) => setFormMaxScore(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={formStatus}
                    onValueChange={(v: AssignmentStatus) => setFormStatus(v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                      <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                      <SelectItem value="ARCHIVED">ARCHIVED</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Create Assignment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {gradingAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Grade Submissions — {gradingAssignment.title}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {gradingAssignment.subject} · Max {gradingAssignment.maxScore} points
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradingAssignment(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="scrollbar-thin flex-1 overflow-y-auto">
              {submissionEntries.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No students enrolled in this class yet.
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2 pr-3">Student</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Score</th>
                      <th className="py-2">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {submissionEntries.map((entry, idx) => (
                      <tr key={entry.studentId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-medium">{entry.name}</p>
                          <p className="text-xs text-muted-foreground">Roll {entry.rollNumber}</p>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Select
                            value={entry.status}
                            onValueChange={(v: SubmissionStatus) => {
                              setSubmissionEntries((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, status: v } : r))
                              );
                            }}
                          >
                            <SelectTrigger className="h-8 w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PENDING">PENDING</SelectItem>
                              <SelectItem value="SUBMITTED">SUBMITTED</SelectItem>
                              <SelectItem value="GRADED">GRADED</SelectItem>
                            </SelectContent>
                          </Select>
                          <Badge className={`mt-1 ${getSubmissionBadgeClasses(entry.status)}`}>
                            {entry.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Input
                            type="number"
                            min={0}
                            max={gradingAssignment.maxScore}
                            value={entry.score}
                            onChange={(e) => {
                              const val = e.target.value === '' ? '' : Number(e.target.value);
                              setSubmissionEntries((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        score: val,
                                        status: val !== '' ? 'GRADED' : r.status,
                                      }
                                    : r
                                )
                              );
                            }}
                            className="h-8 w-24"
                          />
                        </td>
                        <td className="py-2.5">
                          <Input
                            value={entry.remarks}
                            placeholder="Optional feedback"
                            onChange={(e) => {
                              const val = e.target.value;
                              setSubmissionEntries((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, remarks: val } : r))
                              );
                            }}
                            className="h-8"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setGradingAssignment(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveGrades} disabled={isSavingGrades || submissionEntries.length === 0}>
                {isSavingGrades && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Save Grades
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
