'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { BookOpen, CalendarDays, Loader2, Plus, Search, X } from 'lucide-react';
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
  SCHOOL_ADMIN_NAV,
  formatUtcDate,
} from '@/components/dashboard/school-admin/school-admin-shared';

interface ClassItem {
  _id: string;
  className: string;
  section: string;
  teacher: { _id: string; name: string } | null;
  studentCount: number;
  examCount: number;
}

interface StaffOption {
  _id: string;
  name: string;
  role: string;
}

interface ExamItem {
  _id: string;
  title: string;
  subject: string;
  examType: string;
  examDate: string;
  status: string;
  classId?: { className: string; section: string } | null;
}

export default function SchoolAcademicsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [teachers, setTeachers] = useState<StaffOption[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [className, setClassName] = useState('');
  const [section, setSection] = useState('');
  const [staffId, setStaffId] = useState('none');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, acadRes, staffRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/academics`, {
          headers,
          params: search.trim() ? { search: search.trim() } : {},
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/get/all/staff`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      setClasses(acadRes.data?.classes || []);
      setExams(acadRes.data?.examinations || []);
      setTeachers(staffRes.data?.staff || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      setIsSaving(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/school/academics/class`,
        {
          className,
          section,
          ...(staffId !== 'none' ? { staffId } : {}),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setModalOpen(false);
      setClassName('');
      setSection('');
      setStaffId('none');
      setFeedback({ type: 'success', text: 'Class created successfully' });
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to create class',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search classes…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Academics & Examinations"
        subtitle="Manage classes, assigned homeroom teachers, and campus examination schedules"
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Create Class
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

      <div className="grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Classes & Sections"
          subtitle="Enrollment & teacher assignments"
          icon={BookOpen}
          className="lg:col-span-2"
        >
          <div className="mb-4 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search class name, section, or teacher…"
              className="pl-9"
            />
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading classes…</div>
          ) : classes.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">No classes found.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {classes.map((cls) => (
                <button
                  key={cls._id}
                  type="button"
                  onClick={() => router.push(`/school-admin/dashboard/academics/${cls._id}`)}
                  className="rounded-xl border border-border bg-surface-2 p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">
                      {cls.className} — {cls.section}
                    </h3>
                    <Badge variant="outline">{cls.studentCount} students</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Teacher: {cls.teacher?.name || 'Unassigned'}
                  </p>
                  <p className="mt-1 text-xs text-primary font-medium">
                    {cls.examCount} examination(s) · View class analytics →
                  </p>
                </button>
              ))}
            </div>
          )}
        </DashCard>

        <DashCard title="Recent Examinations" subtitle="Campus assessment schedule" icon={CalendarDays}>
          {exams.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No examinations scheduled yet.
            </div>
          ) : (
            <div className="space-y-3">
              {exams.slice(0, 8).map((ex) => (
                <div key={ex._id} className="rounded-xl border border-border bg-surface-2 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{ex.subject}</span>
                    <Badge variant="outline">{ex.status}</Badge>
                  </div>
                  <p className="text-muted-foreground">{ex.title}</p>
                  <p className="mt-1 text-muted-foreground">
                    {ex.classId ? `${ex.classId.className}-${ex.classId.section}` : 'Class'} ·{' '}
                    {formatUtcDate(ex.examDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Create New Class</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClass} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Class Name</Label>
                  <Input
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="e.g. Grade 10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Section</Label>
                  <Input
                    required
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="e.g. A"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Class Teacher (Optional)</Label>
                <Select value={staffId} onValueChange={setStaffId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Assign teacher" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {teachers.map((t) => (
                      <SelectItem key={t._id} value={t._id}>
                        {t.name} ({t.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Create Class
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
