'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CheckCircle2, Loader2, Plus, Receipt, Search, Wallet, X } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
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
  getFeeStatusClasses,
} from '@/components/dashboard/school-admin/school-admin-shared';

interface ClassOption {
  _id: string;
  className: string;
  section: string;
}

interface FeeItem {
  _id: string;
  title: string;
  term: string;
  category: string;
  amount: number;
  dueDate: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  receiptNumber?: string;
  studentId: { _id: string; name: string; admissionNumber: string } | null;
  classId: ClassOption | null;
}

export default function SchoolFeesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [fees, setFees] = useState<FeeItem[]>([]);
  const [summary, setSummary] = useState({ totalCollected: 0, totalPending: 0, count: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [formClassId, setFormClassId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formTerm, setFormTerm] = useState('Term 1');
  const [formCategory, setFormCategory] = useState('Tuition');
  const [formAmount, setFormAmount] = useState('');
  const [formDueDate, setFormDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isIssuing, setIsIssuing] = useState(false);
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
      const [profileRes, acadRes, feesRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/academics`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/fees`, {
          headers,
          params: {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
            ...(classFilter !== 'ALL' ? { classId: classFilter } : {}),
          },
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      const clsList: ClassOption[] = acadRes.data?.classes || [];
      setClasses(clsList);
      if (!formClassId && clsList.length > 0) setFormClassId(clsList[0]._id);

      setFees(feesRes.data?.fees || []);
      setSummary(feesRes.data?.summary || { totalCollected: 0, totalPending: 0, count: 0 });
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, search, statusFilter, classFilter, formClassId]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleIssueInvoices = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      setIsIssuing(true);
      setFeedback(null);
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/school/fees`,
        {
          classId: formClassId,
          title: formTitle,
          term: formTerm,
          category: formCategory,
          amount: Number(formAmount),
          dueDate: formDueDate,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setModalOpen(false);
      setFormTitle('');
      setFormAmount('');
      setFeedback({ type: 'success', text: res.data?.message || 'Invoices issued' });
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to issue invoices',
      });
    } finally {
      setIsIssuing(false);
    }
  };

  const handleMarkPaid = async (id: string) => {
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/school/fees/${id}/pay`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: 'Invoice marked as PAID' });
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update payment',
      });
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search invoices…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Fee Management"
        subtitle="Issue class fee invoices, track pending dues, and record school-desk payments"
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Issue Class Invoice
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

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label="Fees Collected"
          value={`$${summary.totalCollected.toLocaleString()}`}
          delta="Cleared invoices"
          icon={CheckCircle2}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Pending Balance"
          value={`$${summary.totalPending.toLocaleString()}`}
          delta="Awaiting payment"
          trend={summary.totalPending > 0 ? 'down' : 'up'}
          icon={Wallet}
          accent="from-amber-500 to-orange-400"
        />
        <StatCard
          index={2}
          label="Total Invoices"
          value={String(summary.count)}
          delta="Matching filters"
          icon={Receipt}
          accent="from-teal-500 to-cyan-400"
        />
      </div>

      <DashCard title="Student Fee Ledger" subtitle="Search by student, title, or term" icon={Receipt}>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or invoice…"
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
              <SelectItem value="PENDING">PENDING</SelectItem>
              <SelectItem value="PAID">PAID</SelectItem>
              <SelectItem value="OVERDUE">OVERDUE</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading invoices…</div>
        ) : fees.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No fee invoices issued yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 pr-4">Invoice</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Due Date</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {fees.map((fee) => (
                  <tr key={fee._id} className="hover:bg-accent/40">
                    <td className="py-3 pr-4">
                      <p className="font-medium">{fee.studentId?.name || 'Student'}</p>
                      <p className="text-xs text-muted-foreground">
                        {fee.classId ? `${fee.classId.className}-${fee.classId.section}` : 'Class'} ·{' '}
                        {fee.studentId?.admissionNumber || ''}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{fee.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {fee.term} · {fee.category}
                      </p>
                    </td>
                    <td className="py-3 pr-4 font-semibold">${fee.amount.toLocaleString()}</td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                      {formatUtcDate(fee.dueDate)}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge className={getFeeStatusClasses(fee.status)}>{fee.status}</Badge>
                    </td>
                    <td className="py-3 text-right">
                      {fee.status === 'PAID' ? (
                        <span className="text-xs text-muted-foreground">
                          {fee.receiptNumber || 'Cleared'}
                        </span>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => handleMarkPaid(fee._id)}>
                          Mark Paid
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashCard>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Issue Class Fee Invoice</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleIssueInvoices} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Target Class (Generates invoice for every student in class)</Label>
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

              <div className="space-y-1.5">
                <Label>Invoice Title</Label>
                <Input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Term 2 Tuition Fee"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Term</Label>
                  <Input value={formTerm} onChange={(e) => setFormTerm(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Input value={formCategory} onChange={(e) => setFormCategory(e.target.value)} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Amount ($)</Label>
                  <Input
                    type="number"
                    min={1}
                    required
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isIssuing || !formClassId}>
                  {isIssuing && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Generate Invoices
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
