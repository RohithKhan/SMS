'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { GraduationCap, Loader2, Plus, Search, X } from 'lucide-react';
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
import { SCHOOL_ADMIN_NAV } from '@/components/dashboard/school-admin/school-admin-shared';

interface ClassOption {
  _id: string;
  className: string;
  section: string;
}

interface StudentRow {
  _id: string;
  name: string;
  admissionNumber: string;
  rollNumber: string;
  gender?: string;
  status: string;
  classId: ClassOption | null;
  parents?: {
    fatherName?: string;
    motherName?: string;
    phone?: number;
    email?: string;
  };
}

export default function SchoolStudentsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formAdmNo, setFormAdmNo] = useState('');
  const [formRollNo, setFormRollNo] = useState('');
  const [formClassId, setFormClassId] = useState('');
  const [formGender, setFormGender] = useState('Male');
  const [formParentName, setFormParentName] = useState('');
  const [formParentEmail, setFormParentEmail] = useState('');
  const [formParentPhone, setFormParentPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      const [profileRes, academicsRes, stuRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/academics`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/students`, {
          headers,
          params: {
            page,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(classId !== 'ALL' ? { classId } : {}),
          },
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      const clsList: ClassOption[] = academicsRes.data?.classes || [];
      setClasses(clsList);
      if (!formClassId && clsList.length > 0) setFormClassId(clsList[0]._id);

      setStudents(stuRes.data?.students || []);
      setTotalPages(stuRes.data?.pagination?.totalPages || 1);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, page, search, classId, formClassId]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      setIsSubmitting(true);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/school/students`,
        {
          name: formName,
          admissionNumber: formAdmNo,
          rollNumber: formRollNo,
          classId: formClassId,
          gender: formGender,
          parents: {
            fatherName: formParentName,
            email: formParentEmail,
            phone: formParentPhone ? Number(formParentPhone) : undefined,
          },
          status: 'active',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setModalOpen(false);
      setFormName('');
      setFormAdmNo('');
      setFormRollNo('');
      setFormParentName('');
      setFormParentEmail('');
      setFormParentPhone('');
      setFeedback({ type: 'success', text: 'Student enrolled successfully' });
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to enroll student',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search students…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Student Directory"
        subtitle="Enroll students and search across classes and guardian contacts"
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Enroll Student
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

      <DashCard title="Enrolled Students" subtitle="MongoDB aggregation search & class filters" icon={GraduationCap}>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name, admission no, roll no, or parent email…"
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
                  <th className="py-3 pr-4">Admission / Roll</th>
                  <th className="py-3 pr-4">Class</th>
                  <th className="py-3 pr-4">Parent / Guardian</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {students.map((stu) => (
                  <tr
                    key={stu._id}
                    onClick={() => router.push(`/school-admin/dashboard/students/${stu._id}`)}
                    className="cursor-pointer transition-colors hover:bg-accent/40"
                  >
                    <td className="py-3 pr-4 font-medium text-primary hover:underline">{stu.name}</td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                      {stu.admissionNumber} · Roll {stu.rollNumber}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant="outline">
                        {stu.classId ? `${stu.classId.className}-${stu.classId.section}` : '—'}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                      <p>{stu.parents?.fatherName || stu.parents?.motherName || 'Parent'}</p>
                      <p>{stu.parents?.email || 'No email'}</p>
                    </td>
                    <td className="py-3">
                      <Badge className="bg-emerald-500/15 text-emerald-600 uppercase">
                        {stu.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Enroll New Student</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEnrollStudent} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Student Name</Label>
                  <Input required value={formName} onChange={(e) => setFormName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Class</Label>
                  <Select value={formClassId} onValueChange={setFormClassId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose class" />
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
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Admission No</Label>
                  <Input required value={formAdmNo} onChange={(e) => setFormAdmNo(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Roll Number</Label>
                  <Input required value={formRollNo} onChange={(e) => setFormRollNo(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select value={formGender} onValueChange={setFormGender}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Parent Name</Label>
                  <Input value={formParentName} onChange={(e) => setFormParentName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Parent Email</Label>
                  <Input
                    type="email"
                    value={formParentEmail}
                    onChange={(e) => setFormParentEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Parent Phone</Label>
                  <Input value={formParentPhone} onChange={(e) => setFormParentPhone(e.target.value)} />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting || !formClassId}>
                  {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Enroll Student
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
