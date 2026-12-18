'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Loader2, PlusCircle, Search, User, Users } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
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
  FEE_CATEGORIES,
  FEE_TERMS,
  FEES_NAV,
  type IFeeClassOption,
} from '@/components/dashboard/fees/fees-shared';

interface StudentOption {
  _id: string;
  name: string;
  admissionNumber: string;
  rollNumber: string;
  classId: { _id: string; className: string; section: string } | null;
}

export default function AllocateFeesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Fees Management');
  const [profileInitials, setProfileInitials] = useState('FM');

  const [scope, setScope] = useState<'class' | 'individual'>('class');
  const [classes, setClasses] = useState<IFeeClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');

  const [studentSearch, setStudentSearch] = useState('');
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Tuition');
  const [term, setTerm] = useState('Term 1');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBootstrap = useCallback(async () => {
    const token = localStorage.getItem('feesToken');
    if (!token) {
      router.push('/login/fees-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [profileRes, classesRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/classes`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Fees Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      const clsList: IFeeClassOption[] = classesRes.data?.classes || [];
      setClasses(clsList);
      if (!selectedClassId && clsList.length > 0) setSelectedClassId(clsList[0]._id);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('feesToken');
        router.push('/login/fees-management');
      }
    }
  }, [router, selectedClassId]);

  const loadStudents = useCallback(async () => {
    const token = localStorage.getItem('feesToken');
    if (!token || scope !== 'individual') return;

    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/students`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          ...(selectedClassId && selectedClassId !== 'ALL' ? { classId: selectedClassId } : {}),
          ...(studentSearch.trim() ? { search: studentSearch.trim() } : {}),
        },
      });
      const list: StudentOption[] = res.data?.students || [];
      setStudents(list);
      if (list.length > 0 && !list.some((s) => s._id === selectedStudentId)) {
        setSelectedStudentId(list[0]._id);
      }
    } catch (err) {
      console.error('Failed to fetch students', err);
    }
  }, [scope, selectedClassId, studentSearch, selectedStudentId]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadStudents();
    }, 200);
    return () => clearTimeout(t);
  }, [loadStudents]);

  const selectedClass = classes.find((c) => c._id === selectedClassId);
  const selectedStudent = students.find((s) => s._id === selectedStudentId);
  const numericAmount = Number(amount) || 0;
  const targetCount = scope === 'class' ? selectedClass?.studentCount || 0 : selectedStudent ? 1 : 0;

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('feesToken');
    if (!token) return;

    try {
      setIsSubmitting(true);
      setFeedback(null);
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/fees/allocate`,
        {
          scope,
          classId: scope === 'class' ? selectedClassId : undefined,
          studentId: scope === 'individual' ? selectedStudentId : undefined,
          title,
          category,
          term,
          amount: numericAmount,
          dueDate,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setFeedback({ type: 'success', text: res.data?.message || 'Fees allocated successfully.' });
      setTitle('');
      setAmount('');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to allocate fees',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-lime-400"
      portalLabel="Fees Management"
      navSections={FEES_NAV}
      searchPlaceholder="Search fees…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Allocate Student & Class Fees"
        subtitle="Generate fee invoices for an entire class or target an individual student"
        actions={
          <Button variant="outline" size="sm" onClick={() => router.push('/fees-management/ledger')}>
            View Fee Ledger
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
        <DashCard title="Allocation Details" icon={PlusCircle} className="lg:col-span-2">
          <div className="mb-5 flex gap-2">
            <Button
              type="button"
              variant={scope === 'class' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setScope('class')}
            >
              <Users className="mr-1.5 h-4 w-4" /> Whole Class
            </Button>
            <Button
              type="button"
              variant={scope === 'individual' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setScope('individual')}
            >
              <User className="mr-1.5 h-4 w-4" /> Individual Student
            </Button>
          </div>

          <form onSubmit={handleAllocate} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{scope === 'class' ? 'Select Class' : 'Filter by Class'}</Label>
                <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose class" />
                  </SelectTrigger>
                  <SelectContent>
                    {scope === 'individual' && <SelectItem value="ALL">All Classes</SelectItem>}
                    {classes.map((c) => (
                      <SelectItem key={c._id} value={c._id}>
                        {c.className} - {c.section} ({c.studentCount ?? 0} students)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {scope === 'individual' && (
                <div className="space-y-1.5">
                  <Label>Search Student</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Name, roll no, or admission no…"
                      className="pl-9"
                    />
                  </div>
                </div>
              )}
            </div>

            {scope === 'individual' && (
              <div className="space-y-1.5">
                <Label>Target Student</Label>
                <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select student" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name} · Roll {s.rollNumber} ({s.admissionNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Fee Title / Particulars</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Term 2 Tuition Fee / Annual Bus Fee"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FEE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Academic Term</Label>
                <Select value={term} onValueChange={setTerm}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FEE_TERMS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Amount per Student ($)</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="1200"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <Input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={
                  isSubmitting ||
                  numericAmount <= 0 ||
                  (scope === 'class' ? !selectedClassId : !selectedStudentId)
                }
              >
                {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Allocate Fee ({targetCount} {targetCount === 1 ? 'Student' : 'Students'})
              </Button>
            </div>
          </form>
        </DashCard>

        <DashCard title="Allocation Summary" subtitle="Live billing preview">
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <p className="text-xs text-muted-foreground">Target Scope</p>
              <p className="mt-1 font-semibold">
                {scope === 'class'
                  ? selectedClass
                    ? `Class ${selectedClass.className} - ${selectedClass.section}`
                    : 'No class selected'
                  : selectedStudent
                  ? `${selectedStudent.name} (Roll ${selectedStudent.rollNumber})`
                  : 'No student selected'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-surface-2 p-3">
                <p className="text-xs text-muted-foreground">Students</p>
                <p className="mt-1 text-lg font-bold">{targetCount}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3">
                <p className="text-xs text-muted-foreground">Total Allocation</p>
                <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  ${(targetCount * numericAmount).toLocaleString()}
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Each generated invoice starts with <strong>Paid Amount: $0</strong> and{' '}
              <strong>Balance Amount: ${numericAmount.toLocaleString()}</strong>. You can record
              partial or full payments from the Fee Ledger.
            </p>
          </div>
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
