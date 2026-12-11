'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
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
  ATTENDANCE_NAV,
  LEAVE_STATUSES,
  LEAVE_TYPES,
  type IClassItem,
  type ILeaveRecord,
  type IStudentItem,
  type LeaveStatus,
  type LeaveType,
  formatUtcDateDisplay,
  getLeaveStatusBadgeClasses,
  getTodayDateInput,
} from '@/components/dashboard/attendance/attendance-shared';
import { cn } from '@/lib/utils';

type FeedbackBanner = { type: 'success' | 'error'; message: string } | null;

export default function AttendanceLeavesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Attendance Cell');
  const [profileInitials, setProfileInitials] = useState('AC');
  const [classes, setClasses] = useState<IClassItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackBanner>(null);

  const [leaves, setLeaves] = useState<ILeaveRecord[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);

  // Database filters & search
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterClassId, setFilterClassId] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterLeaveType, setFilterLeaveType] = useState('all');

  // Create Leave Dialog
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createClassId, setCreateClassId] = useState('');
  const [createStudents, setCreateStudents] = useState<IStudentItem[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [createStudentId, setCreateStudentId] = useState('');
  const [createLeaveType, setCreateLeaveType] = useState<LeaveType>('SICK');
  const [createStartDate, setCreateStartDate] = useState(getTodayDateInput());
  const [createEndDate, setCreateEndDate] = useState(getTodayDateInput());
  const [createReason, setCreateReason] = useState('');
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

  // Review Dialog (Approve / Reject with optional remarks)
  const [reviewTarget, setReviewTarget] = useState<{
    leave: ILeaveRecord;
    action: LeaveStatus;
  } | null>(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<ILeaveRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleUnauthorized = useCallback(
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('attendanceToken');
        router.push('/login/attendance');
        return true;
      }
      return false;
    },
    [router]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) {
        router.push('/login/attendance');
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [profileRes, classesRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/all/class`, { headers }),
        ]);

        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Attendance Cell';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }
        const fetchedClasses: IClassItem[] = classesRes.data?.classes || [];
        setClasses(fetchedClasses);
        if (fetchedClasses.length > 0 && fetchedClasses[0]) {
          setCreateClassId(fetchedClasses[0]._id);
        }
      } catch (error) {
        console.error('Failed to load profile/classes', error);
        handleUnauthorized(error);
      }
    };
    init();
  }, [router, handleUnauthorized]);

  const fetchLeaves = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) return;

      const params: Record<string, string | number> = {
        page: pageToFetch,
        limit: 20,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterClassId !== 'all') params.classId = filterClassId;
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterLeaveType !== 'all') params.leaveType = filterLeaveType;

      try {
        setIsLoading(true);
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/leave/get/all`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (res.data?.data) {
          setLeaves(res.data.data.leaves || []);
          setStats(res.data.data.stats || { total: 0, pending: 0, approved: 0, rejected: 0 });
          setPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error) {
        console.error('Failed to fetch leaves', error);
        if (!handleUnauthorized(error)) {
          setFeedback({ type: 'error', message: 'Failed to load leave requests.' });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedSearch, filterClassId, filterStatus, filterLeaveType, handleUnauthorized]
  );

  useEffect(() => {
    fetchLeaves(1);
  }, [fetchLeaves]);

  useEffect(() => {
    if (!isCreateOpen || !createClassId) {
      setCreateStudents([]);
      setCreateStudentId('');
      return;
    }

    const loadClassStudents = async () => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) return;
      try {
        setIsLoadingStudents(true);
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_URL}/attendance/get/students/${createClassId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setCreateStudents(res.data?.students || []);
        setCreateStudentId('');
      } catch (error) {
        console.error('Failed to load students', error);
      } finally {
        setIsLoadingStudents(false);
      }
    };
    loadClassStudents();
  }, [isCreateOpen, createClassId]);

  const handleCreateLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    if (!createClassId || !createStudentId || !createStartDate || !createEndDate || !createReason.trim()) {
      setFeedback({ type: 'error', message: 'All leave fields are required.' });
      return;
    }

    try {
      setIsSubmittingCreate(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/attendance/leave/create`,
        {
          classId: createClassId,
          studentId: createStudentId,
          leaveType: createLeaveType,
          startDate: createStartDate,
          endDate: createEndDate,
          reason: createReason.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsCreateOpen(false);
      setCreateReason('');
      setFeedback({ type: 'success', message: 'Leave request created successfully.' });
      fetchLeaves(1);
    } catch (error: any) {
      console.error('Failed to create leave', error);
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to create leave request.',
        });
      }
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const handleReviewLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    try {
      setIsSubmittingReview(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/attendance/leave/update/${reviewTarget.leave._id}`,
        {
          status: reviewTarget.action,
          remarks: reviewRemarks.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReviewTarget(null);
      setReviewRemarks('');
      setFeedback({
        type: 'success',
        message: `Leave request ${reviewTarget.action.toLowerCase()} successfully.`,
      });
      fetchLeaves(pagination.page);
    } catch (error: any) {
      console.error('Failed to update leave', error);
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to update leave request.',
        });
      }
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteLeave = async () => {
    if (!deleteTarget) return;
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    try {
      setIsDeleting(true);
      setFeedback(null);
      await axios.delete(
        `${process.env.NEXT_PUBLIC_URL}/attendance/leave/delete/${deleteTarget._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: 'Leave request deleted successfully.' });
      fetchLeaves(pagination.page);
    } catch (error: any) {
      console.error('Failed to delete leave', error);
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to delete leave request.',
        });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-sky-500 to-indigo-400"
      portalLabel="Attendance Cell"
      navSections={ATTENDANCE_NAV}
      searchPlaceholder="Search student leaves…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Student Leave Management"
        subtitle="Review, approve, reject, or log student leave requests across classes"
        actions={
          <Button size="sm" onClick={() => setIsCreateOpen(true)} disabled={classes.length === 0}>
            <Plus className="mr-1.5 h-4 w-4" /> New Leave Request
          </Button>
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
          label="Total Requests"
          value={String(stats.total)}
          delta="Filtered count"
          icon={ClipboardList}
          accent="from-sky-500 to-indigo-400"
        />
        <StatCard
          index={1}
          label="Pending Review"
          value={String(stats.pending)}
          delta="Awaiting action"
          icon={Clock}
          accent="from-amber-500 to-yellow-400"
        />
        <StatCard
          index={2}
          label="Approved"
          value={String(stats.approved)}
          delta="Cleared"
          icon={CheckCircle2}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={3}
          label="Rejected"
          value={String(stats.rejected)}
          trend="down"
          delta="Declined"
          icon={XCircle}
          accent="from-rose-500 to-orange-400"
        />
      </div>

      <DashCard
        title="Leave Requests"
        subtitle="Filtered and searched directly from the database"
        icon={ClipboardList}
        className="mt-4"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchLeaves(pagination.page)}
            disabled={isLoading}
          >
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="leave-search">Search Student / Reason</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="leave-search"
                placeholder="Name, roll, reason..."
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
            <Label>Leave Type</Label>
            <Select value={filterLeaveType} onValueChange={setFilterLeaveType}>
              <SelectTrigger>
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {LEAVE_TYPES.map((lt) => (
                  <SelectItem key={lt} value={lt}>
                    {lt}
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
                {LEAVE_STATUSES.map((st) => (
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
                <th className="pb-3 font-medium">Student</th>
                <th className="pb-3 font-medium">Class</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Duration</th>
                <th className="pb-3 font-medium">Reason</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    Loading leave requests...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    No leave requests found.
                  </td>
                </tr>
              ) : (
                leaves.map((leave) => (
                  <tr
                    key={leave._id}
                    className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                  >
                    <td className="py-3">
                      <div className="font-medium">{leave.studentId?.name || 'Unknown'}</div>
                      <div className="text-xs text-muted-foreground">
                        #{leave.studentId?.rollNumber || '—'} ·{' '}
                        {leave.studentId?.admissionNumber || '—'}
                      </div>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {leave.classId
                        ? `${leave.classId.className} - ${leave.classId.section}`
                        : '—'}
                    </td>
                    <td className="py-3">
                      <Badge variant="secondary">{leave.leaveType}</Badge>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {formatUtcDateDisplay(leave.startDate)} –{' '}
                      {formatUtcDateDisplay(leave.endDate)}
                    </td>
                    <td className="max-w-xs py-3">
                      <p className="truncate text-sm">{leave.reason}</p>
                      {leave.remarks && (
                        <p className="truncate text-xs text-muted-foreground">
                          Note: {leave.remarks}
                        </p>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-col items-start gap-1">
                        <Badge variant="outline" className={getLeaveStatusBadgeClasses(leave.status)}>
                          {leave.status}
                        </Badge>
                        {leave.reviewedBy?.name && (
                          <span className="text-[11px] text-muted-foreground">
                            by {leave.reviewedBy.name}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1">
                        {leave.status !== 'APPROVED' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setReviewRemarks(leave.remarks || '');
                              setReviewTarget({ leave, action: 'APPROVED' });
                            }}
                          >
                            Approve
                          </Button>
                        )}
                        {leave.status !== 'REJECTED' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-rose-600 hover:text-rose-600"
                            onClick={() => {
                              setReviewRemarks(leave.remarks || '');
                              setReviewTarget({ leave, action: 'REJECTED' });
                            }}
                          >
                            Reject
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(leave)}
                          aria-label="Delete leave"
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

        {!isLoading && leaves.length > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <div className="text-sm text-muted-foreground">
              Page <span className="font-medium text-foreground">{pagination.page}</span> of{' '}
              <span className="font-medium text-foreground">
                {Math.max(pagination.totalPages, 1)}
              </span>{' '}
              ({pagination.total} total)
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchLeaves(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchLeaves(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DashCard>

      {/* Create Leave Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Student Leave Request</DialogTitle>
            <DialogDescription>Log a student leave request for tracking and approval.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateLeave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Class &amp; Section</Label>
              <Select value={createClassId} onValueChange={setCreateClassId}>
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
              <Label>Student</Label>
              <Select
                value={createStudentId}
                onValueChange={setCreateStudentId}
                disabled={isLoadingStudents || createStudents.length === 0}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isLoadingStudents
                        ? 'Loading students...'
                        : createStudents.length === 0
                        ? 'No students in class'
                        : 'Select student'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {createStudents.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      #{s.rollNumber} · {s.name} ({s.admissionNumber})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Leave Type</Label>
              <Select
                value={createLeaveType}
                onValueChange={(v) => setCreateLeaveType(v as LeaveType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEAVE_TYPES.map((lt) => (
                    <SelectItem key={lt} value={lt}>
                      {lt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="leave-start">Start Date</Label>
                <Input
                  id="leave-start"
                  type="date"
                  value={createStartDate}
                  onChange={(e) => setCreateStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="leave-end">End Date</Label>
                <Input
                  id="leave-end"
                  type="date"
                  value={createEndDate}
                  onChange={(e) => setCreateEndDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="leave-reason">Reason</Label>
              <Textarea
                id="leave-reason"
                placeholder="Enter reason for leave..."
                value={createReason}
                onChange={(e) => setCreateReason(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                disabled={isSubmittingCreate}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmittingCreate}>
                {isSubmittingCreate && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Approve/Reject Dialog */}
      <Dialog open={!!reviewTarget} onOpenChange={(open) => !open && setReviewTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {reviewTarget?.action === 'APPROVED' ? 'Approve' : 'Reject'} Leave Request
            </DialogTitle>
            <DialogDescription>
              {reviewTarget?.leave.studentId?.name
                ? `Reviewing leave for ${reviewTarget.leave.studentId.name}`
                : 'Add optional remarks for this leave decision.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewLeave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="review-remarks">Remarks (Optional)</Label>
              <Textarea
                id="review-remarks"
                placeholder="Add a note for the record..."
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReviewTarget(null)}
                disabled={isSubmittingReview}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingReview}
                variant={reviewTarget?.action === 'REJECTED' ? 'destructive' : 'default'}
              >
                {isSubmittingReview && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm {reviewTarget?.action === 'APPROVED' ? 'Approval' : 'Rejection'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Leave Request?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this leave request for{' '}
              <span className="font-medium text-foreground">
                {deleteTarget?.studentId?.name || 'this student'}
              </span>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteLeave}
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
