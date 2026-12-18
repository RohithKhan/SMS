'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  STATUS_OPTIONS,
  type AttendanceStatus,
  type IAttendanceRecord,
  type IClassItem,
  type IStudentItem,
  type SessionType,
  formatUtcDateDisplay,
  getStatusBadgeClasses,
  getTodayDateInput,
  toUtcDateInput,
} from '@/components/dashboard/attendance/attendance-shared';
import { cn } from '@/lib/utils';

type FeedbackBanner = {
  type: 'success' | 'error';
  message: string;
} | null;

export default function AttendancePage() {
  const router = useRouter();

  const [profileName, setProfileName] = useState('Attendance Cell');
  const [profileInitials, setProfileInitials] = useState('AC');

  // Shared class list
  const [classes, setClasses] = useState<IClassItem[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);

  // Feedback banner
  const [feedback, setFeedback] = useState<FeedbackBanner>(null);

  // --- Tab 1: Mark Class Attendance ---
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateInput());
  const [selectedSession, setSelectedSession] = useState<SessionType>(() =>
    new Date().getHours() < 12 ? 'morning' : 'afternoon'
  );
  const [studentSearch, setStudentSearch] = useState('');
  const [debouncedStudentSearch, setDebouncedStudentSearch] = useState('');
  const [classStudents, setClassStudents] = useState<IStudentItem[]>([]);
  const [existingByStudent, setExistingByStudent] = useState<Record<string, IAttendanceRecord>>({});
  const [statusDraft, setStatusDraft] = useState<Record<string, AttendanceStatus | undefined>>({});
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [isSavingBulk, setIsSavingBulk] = useState(false);
  const [staffAttendanceEnabled, setStaffAttendanceEnabled] = useState(true);
  const [dateLockedAll, setDateLockedAll] = useState(false);
  const [lockedClassIds, setLockedClassIds] = useState<string[]>([]);
  const [isUpdatingControl, setIsUpdatingControl] = useState(false);

  // --- Tab 2: Attendance Records ---
  const [activeTab, setActiveTab] = useState<'mark' | 'records'>('mark');
  const [records, setRecords] = useState<IAttendanceRecord[]>([]);
  const [recordsPagination, setRecordsPagination] = useState({
    page: 1,
    limit: 20,
    totalPages: 1,
    total: 0,
  });
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [recordSearch, setRecordSearch] = useState('');
  const [debouncedRecordSearch, setDebouncedRecordSearch] = useState('');
  const [filterClassId, setFilterClassId] = useState<string>('all');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');
  const [filterSession, setFilterSession] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // --- Single Attendance Create Dialog ---
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createClassId, setCreateClassId] = useState('');
  const [createStudents, setCreateStudents] = useState<IStudentItem[]>([]);
  const [isLoadingCreateStudents, setIsLoadingCreateStudents] = useState(false);
  const [createStudentId, setCreateStudentId] = useState('');
  const [createDate, setCreateDate] = useState(getTodayDateInput());
  const [createMorningStatus, setCreateMorningStatus] = useState<string>('none');
  const [createAfternoonStatus, setCreateAfternoonStatus] = useState<string>('none');
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

  // --- Edit Attendance Dialog ---
  const [editRecord, setEditRecord] = useState<IAttendanceRecord | null>(null);
  const [editClassId, setEditClassId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editMorningStatus, setEditMorningStatus] = useState<string>('none');
  const [editAfternoonStatus, setEditAfternoonStatus] = useState<string>('none');
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // --- Delete Attendance AlertDialog ---
  const [deleteTarget, setDeleteTarget] = useState<IAttendanceRecord | null>(null);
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

  // Fetch initial profile and classes
  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) {
        router.push('/login/attendance');
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };

      try {
        setIsLoadingClasses(true);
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

        const paramClassId = new URLSearchParams(window.location.search).get('classId');
        if (paramClassId && fetchedClasses.some((c) => c._id === paramClassId)) {
          setSelectedClassId(paramClassId);
        } else if (fetchedClasses.length > 0 && fetchedClasses[0]) {
          setSelectedClassId(fetchedClasses[0]._id);
        }
      } catch (error) {
        console.error('Failed to initialize attendance page', error);
        if (!handleUnauthorized(error)) {
          setFeedback({ type: 'error', message: 'Failed to load profile or classes.' });
        }
      } finally {
        setIsLoadingClasses(false);
      }
    };

    init();
  }, [router, handleUnauthorized]);

  // Debounce database search queries
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedStudentSearch(studentSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [studentSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRecordSearch(recordSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [recordSearch]);

  // Fetch roster & existing attendance when classId, date, or DB search changes
  const fetchClassRosterAndAttendance = useCallback(async () => {
    if (!selectedClassId || !selectedDate) return;
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoadingRoster(true);
      const [studentsRes, attendanceRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/students/${selectedClassId}`, {
          headers,
          params: debouncedStudentSearch ? { search: debouncedStudentSearch } : undefined,
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/all`, {
          headers,
          params: {
            classId: selectedClassId,
            date: selectedDate,
            limit: 100,
          },
        }),
      ]);

      const students: IStudentItem[] = studentsRes.data?.students || [];
      const existingList: IAttendanceRecord[] = attendanceRes.data?.data?.attendance || [];

      const mappedExisting: Record<string, IAttendanceRecord> = {};
      for (const rec of existingList) {
        if (rec.studentId?._id) {
          mappedExisting[rec.studentId._id] = rec;
        }
      }

      setClassStudents(students);
      setExistingByStudent(mappedExisting);
    } catch (error) {
      console.error('Failed to fetch class roster', error);
      if (!handleUnauthorized(error)) {
        setFeedback({ type: 'error', message: 'Failed to load students for the selected class.' });
      }
    } finally {
      setIsLoadingRoster(false);
    }
  }, [selectedClassId, selectedDate, debouncedStudentSearch, handleUnauthorized]);

  useEffect(() => {
    fetchClassRosterAndAttendance();
  }, [fetchClassRosterAndAttendance]);

  // Reset draft statuses when class, date, or session changes
  useEffect(() => {
    const nextDraft: Record<string, AttendanceStatus | undefined> = {};
    for (const [studentId, rec] of Object.entries(existingByStudent)) {
      nextDraft[studentId] = rec.session?.[selectedSession]?.status;
    }
    setStatusDraft(nextDraft);
  }, [selectedClassId, selectedDate, selectedSession, existingByStudent]);

  // Fetch paginated records for Tab 2 via backend aggregation
  const fetchAttendanceRecords = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) return;

      const headers = { Authorization: `Bearer ${token}` };
      const params: Record<string, string | number> = {
        page: pageToFetch,
        limit: 20,
      };

      if (debouncedRecordSearch) params.search = debouncedRecordSearch;
      if (filterClassId !== 'all') params.classId = filterClassId;
      if (filterStartDate) params.startDate = filterStartDate;
      if (filterEndDate) params.endDate = filterEndDate;
      if (filterStatus !== 'all') {
        params.status = filterStatus;
        if (filterSession !== 'all') {
          params.sessionType = filterSession;
        }
      }

      try {
        setIsLoadingRecords(true);
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/all`, {
          headers,
          params,
        });
        if (res.data?.data) {
          setRecords(res.data.data.attendance || []);
          setRecordsPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error) {
        console.error('Failed to fetch attendance records', error);
        if (!handleUnauthorized(error)) {
          setFeedback({ type: 'error', message: 'Failed to load attendance records.' });
        }
      } finally {
        setIsLoadingRecords(false);
      }
    },
    [
      debouncedRecordSearch,
      filterClassId,
      filterStartDate,
      filterEndDate,
      filterSession,
      filterStatus,
      handleUnauthorized,
    ]
  );

  useEffect(() => {
    if (activeTab === 'records') {
      fetchAttendanceRecords(1);
    }
  }, [activeTab, fetchAttendanceRecords]);

  // Load students inside Create Single Attendance dialog
  useEffect(() => {
    if (!isCreateOpen || !createClassId) {
      setCreateStudents([]);
      setCreateStudentId('');
      return;
    }

    const fetchCreateStudents = async () => {
      const token = localStorage.getItem('attendanceToken');
      if (!token) return;
      try {
        setIsLoadingCreateStudents(true);
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_URL}/attendance/get/students/${createClassId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setCreateStudents(res.data?.students || []);
        setCreateStudentId('');
      } catch (error) {
        console.error('Failed to load students for single attendance', error);
      } finally {
        setIsLoadingCreateStudents(false);
      }
    };

    fetchCreateStudents();
  }, [isCreateOpen, createClassId]);

  const draftSummary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let unmarked = 0;

    for (const student of classStudents) {
      const status = statusDraft[student._id];
      if (status === 'PRESENT') present += 1;
      else if (status === 'ABSENT') absent += 1;
      else if (status === 'LATE') late += 1;
      else unmarked += 1;
    }

    return {
      total: classStudents.length,
      present,
      absent,
      late,
      unmarked,
      marked: present + absent + late,
    };
  }, [classStudents, statusDraft]);

  const handleSetStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setStatusDraft((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    const updated: Record<string, AttendanceStatus | undefined> = { ...statusDraft };
    for (const student of classStudents) {
      updated[student._id] = status;
    }
    setStatusDraft(updated);
  };

  const fetchStaffControls = useCallback(async () => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/staff-controls`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { date: selectedDate },
      });
      setStaffAttendanceEnabled(res.data?.staffAttendanceEnabled !== false);
      setDateLockedAll(Boolean(res.data?.dateLockedAll));
      setLockedClassIds(res.data?.lockedClassIds || []);
    } catch (err) {
      console.error('Failed to fetch staff attendance controls', err);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchStaffControls();
  }, [fetchStaffControls]);

  const handleToggleStaffPermission = async (enabled: boolean) => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;
    try {
      setIsUpdatingControl(true);
      setStaffAttendanceEnabled(enabled);
      const res = await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/attendance/staff-controls/permission`,
        { enabled },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', message: res.data?.message || 'Permission updated' });
    } catch (err: any) {
      setStaffAttendanceEnabled(!enabled);
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update staff permission',
      });
    } finally {
      setIsUpdatingControl(false);
    }
  };

  const isSelectedClassLocked =
    dateLockedAll || (Boolean(selectedClassId) && lockedClassIds.includes(selectedClassId));

  const handleToggleClassLock = async (nextLocked: boolean) => {
    const token = localStorage.getItem('attendanceToken');
    if (!token || !selectedClassId) return;
    try {
      setIsUpdatingControl(true);
      const res = await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/attendance/staff-controls/lock`,
        { date: selectedDate, classId: selectedClassId, isLocked: nextLocked },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', message: res.data?.message || 'Lock updated' });
      await fetchStaffControls();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update lock',
      });
    } finally {
      setIsUpdatingControl(false);
    }
  };

  const handleSaveBulkAttendance = async () => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) {
      router.push('/login/attendance');
      return;
    }

    const recordsToSave = classStudents
      .filter((s) => statusDraft[s._id] !== undefined)
      .map((s) => ({
        studentId: s._id,
        status: statusDraft[s._id] as AttendanceStatus,
      }));

    if (recordsToSave.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Please select a status for at least one student before saving.',
      });
      return;
    }

    try {
      setIsSavingBulk(true);
      setFeedback(null);
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/attendance/bulk`,
        {
          classId: selectedClassId,
          date: selectedDate,
          sessionType: selectedSession,
          records: recordsToSave,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const summary = res.data?.result;
      setFeedback({
        type: 'success',
        message: `Saved ${selectedSession} attendance for ${recordsToSave.length} student(s)${summary ? ` (${summary.upsertedCount} created, ${summary.modifiedCount} updated)` : ''
          }.`,
      });
      await fetchClassRosterAndAttendance();
    } catch (error: any) {
      console.error('Failed to save bulk attendance', error);
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to save attendance.',
        });
      }
    } finally {
      setIsSavingBulk(false);
    }
  };

  const handleCreateSingleAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    if (!createClassId || !createStudentId || !createDate) {
      setFeedback({ type: 'error', message: 'Please select class, student, and date.' });
      return;
    }

    const session: Record<string, { status: AttendanceStatus }> = {};
    if (createMorningStatus !== 'none') {
      session.morning = { status: createMorningStatus as AttendanceStatus };
    }
    if (createAfternoonStatus !== 'none') {
      session.afternoon = { status: createAfternoonStatus as AttendanceStatus };
    }

    if (!session.morning && !session.afternoon) {
      setFeedback({
        type: 'error',
        message: 'Select at least Morning or Afternoon status.',
      });
      return;
    }

    try {
      setIsSubmittingCreate(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/attendance/create`,
        {
          classId: createClassId,
          studentId: createStudentId,
          date: createDate,
          session,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setIsCreateOpen(false);
      setCreateMorningStatus('none');
      setCreateAfternoonStatus('none');
      setFeedback({ type: 'success', message: 'Single student attendance created successfully.' });
      fetchClassRosterAndAttendance();
      if (activeTab === 'records') {
        fetchAttendanceRecords(recordsPagination.page);
      }
    } catch (error: any) {
      console.error('Failed to create attendance', error);
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to create attendance record.',
        });
      }
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const openEditDialog = async (record: IAttendanceRecord) => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    setEditRecord(record);
    setEditClassId(record.classId?._id || '');
    setEditDate(toUtcDateInput(record.date));
    setEditMorningStatus(record.session?.morning?.status || 'none');
    setEditAfternoonStatus(record.session?.afternoon?.status || 'none');

    try {
      setIsLoadingEdit(true);
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/get/${record._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const fresh: IAttendanceRecord | undefined = res.data?.attendance;
      if (fresh) {
        setEditRecord(fresh);
        setEditClassId(fresh.classId?._id || '');
        setEditDate(toUtcDateInput(fresh.date));
        setEditMorningStatus(fresh.session?.morning?.status || 'none');
        setEditAfternoonStatus(fresh.session?.afternoon?.status || 'none');
      }
    } catch (error) {
      console.error('Failed to load attendance record', error);
    } finally {
      setIsLoadingEdit(false);
    }
  };

  const handleUpdateAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRecord) return;
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    const sessionPayload: Record<string, { status: AttendanceStatus }> = {};
    if (editMorningStatus !== 'none') {
      sessionPayload.morning = { status: editMorningStatus as AttendanceStatus };
    }
    if (editAfternoonStatus !== 'none') {
      sessionPayload.afternoon = { status: editAfternoonStatus as AttendanceStatus };
    }

    const payload: Record<string, unknown> = {};
    if (editClassId) payload.classId = editClassId;
    if (editDate) payload.date = editDate;
    if (Object.keys(sessionPayload).length > 0) payload.session = sessionPayload;

    try {
      setIsSubmittingEdit(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/attendance/update/${editRecord._id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditRecord(null);
      setFeedback({ type: 'success', message: 'Attendance record updated successfully.' });
      fetchAttendanceRecords(recordsPagination.page);
      fetchClassRosterAndAttendance();
    } catch (error: any) {
      console.error('Failed to update attendance', error);
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to update attendance record.',
        });
      }
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleDeleteAttendance = async () => {
    if (!deleteTarget) return;
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    try {
      setIsDeleting(true);
      setFeedback(null);
      await axios.delete(
        `${process.env.NEXT_PUBLIC_URL}/attendance/delete/${deleteTarget._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: 'Attendance record deleted successfully.' });
      fetchAttendanceRecords(recordsPagination.page);
      fetchClassRosterAndAttendance();
    } catch (error: any) {
      console.error('Failed to delete attendance', error);
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to delete attendance record.',
        });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedClassObj = classes.find((c) => c._id === selectedClassId);
  const otherSession: SessionType = selectedSession === 'morning' ? 'afternoon' : 'morning';

  return (
    <DashboardFrame
      brandGradient="from-sky-500 to-indigo-400"
      portalLabel="Attendance Cell"
      navSections={ATTENDANCE_NAV}
      searchPlaceholder="Search students, attendance records…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Student Attendance"
        subtitle="Mark morning and afternoon session attendance for each class or manage past records"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCreateClassId(selectedClassId || classes[0]?._id || '');
                setCreateDate(selectedDate || getTodayDateInput());
                setIsCreateOpen(true);
              }}
              disabled={classes.length === 0}
            >
              <Plus className="mr-1.5 h-4 w-4" /> Mark Single Student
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
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-4 opacity-70 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'mark' | 'records')}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="mark">
            <CalendarCheck className="mr-1.5 h-4 w-4" /> Mark Class Attendance
          </TabsTrigger>
          <TabsTrigger value="records">
            <Clock className="mr-1.5 h-4 w-4" /> Attendance Records
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: MARK CLASS ATTENDANCE */}
        <TabsContent value="mark" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              index={0}
              label="Total Students"
              value={String(draftSummary.total)}
              delta={selectedClassObj ? `${selectedClassObj.className} - ${selectedClassObj.section}` : 'No class'}
              icon={Users}
              accent="from-sky-500 to-indigo-400"
            />
            <StatCard
              index={1}
              label="Present"
              value={String(draftSummary.present)}
              delta={`${selectedSession} session`}
              icon={CheckCircle2}
              accent="from-emerald-500 to-teal-400"
            />
            <StatCard
              index={2}
              label="Absent"
              value={String(draftSummary.absent)}
              trend="down"
              delta={`${draftSummary.unmarked} unmarked`}
              icon={XCircle}
              accent="from-rose-500 to-orange-400"
            />
            <StatCard
              index={3}
              label="Late"
              value={String(draftSummary.late)}
              delta={`${draftSummary.marked}/${draftSummary.total} marked`}
              icon={Clock}
              accent="from-amber-500 to-yellow-400"
            />
          </div>

          <DashCard
            title="Class Roll Call"
            subtitle="Select a class, date, and session to mark or update attendance"
            icon={CalendarCheck}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs">
                  <ShieldCheck className={cn('h-3.5 w-3.5', staffAttendanceEnabled ? 'text-emerald-500' : 'text-rose-500')} />
                  <span className="font-medium">Staff Access</span>
                  <Switch
                    checked={staffAttendanceEnabled}
                    onCheckedChange={handleToggleStaffPermission}
                    disabled={isUpdatingControl}
                    aria-label="Toggle staff attendance permission"
                  />
                  <span className="font-semibold">{staffAttendanceEnabled ? 'ON' : 'OFF'}</span>
                </div>
                {selectedClassId && (
                  <Button
                    variant={isSelectedClassLocked ? 'default' : 'outline'}
                    size="sm"
                    disabled={isUpdatingControl || dateLockedAll}
                    onClick={() => handleToggleClassLock(!isSelectedClassLocked)}
                  >
                    {isSelectedClassLocked ? (
                      <>
                        <Unlock className="mr-1.5 h-3.5 w-3.5" />
                        {dateLockedAll ? 'Locked (All Classes)' : 'Unlock for Staff'}
                      </>
                    ) : (
                      <>
                        <Lock className="mr-1.5 h-3.5 w-3.5" /> Lock for Staff
                      </>
                    )}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchClassRosterAndAttendance}
                  disabled={isLoadingRoster || !selectedClassId}
                >
                  <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoadingRoster && 'animate-spin')} />
                  Refresh
                </Button>
              </div>
            }
          >
            {/* Filter Controls */}
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Class &amp; Section</Label>
                <Select
                  value={selectedClassId}
                  onValueChange={setSelectedClassId}
                  disabled={isLoadingClasses || classes.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingClasses ? 'Loading classes...' : 'Select class'} />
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
                <Label htmlFor="attendance-date">Date</Label>
                <Input
                  id="attendance-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Session</Label>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-surface-2 p-1">
                  {(['morning', 'afternoon'] as SessionType[]).map((sess) => (
                    <button
                      key={sess}
                      type="button"
                      onClick={() => setSelectedSession(sess)}
                      className={cn(
                        'rounded-md py-1.5 text-xs font-medium capitalize transition-colors',
                        selectedSession === sess
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {sess}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="roster-search">Search Student</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="roster-search"
                    placeholder="Name, roll or adm no..."
                    className="pl-9"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Bulk Quick Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Quick Fill:</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMarkAll('PRESENT')}
                  disabled={classStudents.length === 0}
                >
                  <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" /> All Present
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMarkAll('ABSENT')}
                  disabled={classStudents.length === 0}
                >
                  <X className="mr-1 h-3.5 w-3.5 text-rose-600" /> All Absent
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMarkAll('LATE')}
                  disabled={classStudents.length === 0}
                >
                  <Clock className="mr-1 h-3.5 w-3.5 text-amber-600" /> All Late
                </Button>
              </div>

              <Button
                type="button"
                onClick={handleSaveBulkAttendance}
                disabled={isSavingBulk || isLoadingRoster || classStudents.length === 0}
              >
                {isSavingBulk ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save {selectedSession === 'morning' ? 'Morning' : 'Afternoon'} Attendance
              </Button>
            </div>

            {/* Roster Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-3 font-medium">Roll No</th>
                    <th className="pb-3 font-medium">Student</th>
                    <th className="pb-3 font-medium">Admission No</th>
                    <th className="pb-3 font-medium capitalize">{otherSession} Status</th>
                    <th className="pb-3 font-medium text-right capitalize">{selectedSession} Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingClasses || isLoadingRoster ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-muted-foreground">
                        Loading students...
                      </td>
                    </tr>
                  ) : !selectedClassId ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-muted-foreground">
                        No classes available. Create classes in the Management portal first.
                      </td>
                    </tr>
                  ) : classStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-muted-foreground">
                        No students found in this class.
                      </td>
                    </tr>
                  ) : (
                    classStudents.map((student) => {
                      const currentStatus = statusDraft[student._id];
                      const otherStatus = existingByStudent[student._id]?.session?.[otherSession]?.status;

                      return (
                        <tr
                          key={student._id}
                          className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                        >
                          <td className="py-3 font-medium text-muted-foreground">
                            #{student.rollNumber || '—'}
                          </td>
                          <td className="py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                {student.name.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-medium">{student.name}</div>
                                {student.status && student.status !== 'active' && (
                                  <div className="text-xs capitalize text-muted-foreground">
                                    {student.status}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 text-muted-foreground">{student.admissionNumber}</td>
                          <td className="py-3">
                            <Badge variant="outline" className={getStatusBadgeClasses(otherStatus)}>
                              {otherStatus || 'Not Marked'}
                            </Badge>
                          </td>
                          <td className="py-3">
                            <div className="flex justify-end gap-1.5">
                              {STATUS_OPTIONS.map((statusOption) => {
                                const active = currentStatus === statusOption;
                                return (
                                  <button
                                    key={statusOption}
                                    type="button"
                                    onClick={() => handleSetStudentStatus(student._id, statusOption)}
                                    className={cn(
                                      'rounded-lg border px-2.5 py-1 text-xs font-medium transition-all',
                                      active
                                        ? statusOption === 'PRESENT'
                                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                          : statusOption === 'ABSENT'
                                            ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                                            : 'border-amber-500 bg-amber-500 text-white shadow-sm'
                                        : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground'
                                    )}
                                  >
                                    {statusOption}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </DashCard>
        </TabsContent>

        {/* TAB 2: ATTENDANCE RECORDS */}
        <TabsContent value="records" className="space-y-4">
          <DashCard
            title="Attendance History &amp; Logs"
            subtitle="Filter, inspect, edit, or delete saved student attendance records"
            icon={Clock}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchAttendanceRecords(recordsPagination.page)}
                disabled={isLoadingRecords}
              >
                <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoadingRecords && 'animate-spin')} />
                Refresh
              </Button>
            }
          >
            {/* Filters */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="space-y-1.5">
                <Label htmlFor="record-search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="record-search"
                    placeholder="Student, roll, class..."
                    className="pl-9"
                    value={recordSearch}
                    onChange={(e) => setRecordSearch(e.target.value)}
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
                <Label htmlFor="filter-start">From Date</Label>
                <Input
                  id="filter-start"
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filter-end">To Date</Label>
                <Input
                  id="filter-end"
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Session</Label>
                <Select value={filterSession} onValueChange={setFilterSession}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Sessions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sessions</SelectItem>
                    <SelectItem value="morning">Morning</SelectItem>
                    <SelectItem value="afternoon">Afternoon</SelectItem>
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
                    {STATUS_OPTIONS.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Records Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Student</th>
                    <th className="pb-3 font-medium">Class</th>
                    <th className="pb-3 font-medium">Morning</th>
                    <th className="pb-3 font-medium">Afternoon</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingRecords ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-muted-foreground">
                        Loading records...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-muted-foreground">
                        No attendance records match the current filters.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => {
                      const morningBy =
                        typeof rec.session?.morning?.markedBy === 'object'
                          ? rec.session.morning.markedBy?.name
                          : undefined;
                      const afternoonBy =
                        typeof rec.session?.afternoon?.markedBy === 'object'
                          ? rec.session.afternoon.markedBy?.name
                          : undefined;

                      return (
                        <tr
                          key={rec._id}
                          className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                        >
                          <td className="py-3 font-medium">{formatUtcDateDisplay(rec.date)}</td>
                          <td className="py-3">
                            <div className="font-medium">
                              {rec.studentId?.name || 'Unknown Student'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Roll #{rec.studentId?.rollNumber || '—'} ·{' '}
                              {rec.studentId?.admissionNumber || '—'}
                            </div>
                          </td>
                          <td className="py-3 text-muted-foreground">
                            {rec.classId
                              ? `${rec.classId.className} - ${rec.classId.section}`
                              : '—'}
                          </td>
                          <td className="py-3">
                            <div className="flex flex-col items-start gap-1">
                              <Badge
                                variant="outline"
                                className={getStatusBadgeClasses(rec.session?.morning?.status)}
                              >
                                {rec.session?.morning?.status || '—'}
                              </Badge>
                              {morningBy && (
                                <span className="text-[11px] text-muted-foreground">
                                  by {morningBy}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="flex flex-col items-start gap-1">
                              <Badge
                                variant="outline"
                                className={getStatusBadgeClasses(rec.session?.afternoon?.status)}
                              >
                                {rec.session?.afternoon?.status || '—'}
                              </Badge>
                              {afternoonBy && (
                                <span className="text-[11px] text-muted-foreground">
                                  by {afternoonBy}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => openEditDialog(rec)}
                                aria-label="Edit attendance"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeleteTarget(rec)}
                                aria-label="Delete attendance"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {!isLoadingRecords && records.length > 0 && (
              <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                <div className="text-sm text-muted-foreground">
                  Page <span className="font-medium text-foreground">{recordsPagination.page}</span>{' '}
                  of{' '}
                  <span className="font-medium text-foreground">
                    {Math.max(recordsPagination.totalPages, 1)}
                  </span>{' '}
                  ({recordsPagination.total} total)
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fetchAttendanceRecords(recordsPagination.page - 1)}
                    disabled={recordsPagination.page <= 1}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fetchAttendanceRecords(recordsPagination.page + 1)}
                    disabled={recordsPagination.page >= recordsPagination.totalPages}
                  >
                    Next <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </DashCard>
        </TabsContent>
      </Tabs>

      {/* Create Single Student Attendance Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Single Student Attendance</DialogTitle>
            <DialogDescription>
              Create a new attendance record for an individual student.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSingleAttendance} className="space-y-4">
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
                disabled={isLoadingCreateStudents || createStudents.length === 0}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isLoadingCreateStudents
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
              <Label htmlFor="create-date">Date</Label>
              <Input
                id="create-date"
                type="date"
                value={createDate}
                onChange={(e) => setCreateDate(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Morning Session</Label>
                <Select value={createMorningStatus} onValueChange={setCreateMorningStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Optional" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not Marked</SelectItem>
                    {STATUS_OPTIONS.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Afternoon Session</Label>
                <Select value={createAfternoonStatus} onValueChange={setCreateAfternoonStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Optional" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not Marked</SelectItem>
                    {STATUS_OPTIONS.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                Save Record
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Attendance Dialog */}
      <Dialog open={!!editRecord} onOpenChange={(open) => !open && setEditRecord(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Attendance</DialogTitle>
            <DialogDescription>
              {editRecord?.studentId?.name
                ? `Update attendance for ${editRecord.studentId.name}`
                : 'Update student attendance record'}
            </DialogDescription>
          </DialogHeader>
          {isLoadingEdit ? (
            <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading details...
            </div>
          ) : (
            <form onSubmit={handleUpdateAttendance} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Class &amp; Section</Label>
                <Select value={editClassId} onValueChange={setEditClassId}>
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
                <Label htmlFor="edit-date">Date</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Morning Session</Label>
                  <Select value={editMorningStatus} onValueChange={setEditMorningStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Leave Unchanged</SelectItem>
                      {STATUS_OPTIONS.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Afternoon Session</Label>
                  <Select value={editAfternoonStatus} onValueChange={setEditAfternoonStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Leave Unchanged</SelectItem>
                      {STATUS_OPTIONS.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditRecord(null)}
                  disabled={isSubmittingEdit}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmittingEdit}>
                  {isSubmittingEdit && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Update Attendance
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Attendance Record?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the attendance record for{' '}
              <span className="font-medium text-foreground">
                {deleteTarget?.studentId?.name || 'this student'}
              </span>{' '}
              on {formatUtcDateDisplay(deleteTarget?.date)}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAttendance}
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
