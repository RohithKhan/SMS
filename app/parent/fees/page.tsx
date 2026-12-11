'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CheckCircle2, CreditCard, Download, Loader2, Receipt, Wallet } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  PARENT_NAV,
  formatUtcDate,
  getFeeBadgeClasses,
  getStoredChildId,
} from '@/components/dashboard/parent/parent-shared';

interface FeeRow {
  _id: string;
  title: string;
  term: string;
  category: string;
  amount: number;
  dueDate: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  paidAt?: string;
  paymentMethod?: string;
  receiptNumber?: string;
}

export default function ParentFeesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [childName, setChildName] = useState('');
  const [studentId, setStudentId] = useState(() => getStoredChildId());

  const [fees, setFees] = useState<FeeRow[]>([]);
  const [summary, setSummary] = useState({
    totalPaid: 0,
    totalPending: 0,
    totalCount: 0,
    pendingCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadFees = useCallback(async () => {
    const token = localStorage.getItem('parentToken');
    if (!token) {
      router.push('/login/parent');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (studentId) params.studentId = studentId;
    if (statusFilter !== 'ALL') params.status = statusFilter;

    try {
      setIsLoading(true);
      const [profileRes, feeRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/profile`, { headers, params }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/fees`, { headers, params }),
      ]);

      if (profileRes.data?.profile?.name) {
        const n = profileRes.data.profile.name;
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      if (profileRes.data?.activeChild) {
        setChildName(profileRes.data.activeChild.name);
        setStudentId(profileRes.data.activeChild._id);
      }

      setFees(feeRes.data?.fees || []);
      setSummary(
        feeRes.data?.summary || { totalPaid: 0, totalPending: 0, totalCount: 0, pendingCount: 0 }
      );
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('parentToken');
        router.push('/login/parent');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, studentId, statusFilter]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const handlePayFee = async (feeId: string) => {
    const token = localStorage.getItem('parentToken');
    if (!token) return;

    try {
      setPayingId(feeId);
      setFeedback(null);
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/parent/fees/${feeId}/pay`,
        { paymentMethod: 'Online Portal' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: 'Fee payment recorded and receipt issued.' });
      loadFees();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Payment failed',
      });
    } finally {
      setPayingId(null);
    }
  };

  const downloadReceipt = (fee: FeeRow) => {
    const lines = [
      'SCHOOL FEE RECEIPT',
      `Student: ${childName || 'Student'}`,
      `Invoice: ${fee.title} (${fee.term})`,
      `Category: ${fee.category}`,
      `Amount: $${fee.amount.toLocaleString()}`,
      `Status: ${fee.status}`,
      `Receipt No: ${fee.receiptNumber || 'N/A'}`,
      `Paid On: ${formatUtcDate(fee.paidAt)}`,
      `Method: ${fee.paymentMethod || 'Portal'}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fee.receiptNumber || fee._id}_receipt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-orange-500 to-amber-400"
      portalLabel="Parent Portal"
      navSections={PARENT_NAV}
      searchPlaceholder="Search invoices…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Fees & Payments"
        subtitle={childName ? `Tuition, transport & receipts for ${childName}` : 'Fee Invoices'}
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
          label="Pending Balance"
          value={`$${summary.totalPending.toLocaleString()}`}
          delta={`${summary.pendingCount} unpaid`}
          trend={summary.totalPending > 0 ? 'down' : 'up'}
          icon={Wallet}
          accent="from-orange-500 to-amber-400"
        />
        <StatCard
          index={1}
          label="Total Paid"
          value={`$${summary.totalPaid.toLocaleString()}`}
          delta="Cleared invoices"
          icon={CheckCircle2}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Total Invoices"
          value={String(summary.totalCount)}
          delta="Academic year"
          icon={Receipt}
          accent="from-amber-500 to-orange-400"
        />
      </div>

      <DashCard title="Invoices & Receipts" subtitle="Review pending charges and payment history" icon={Receipt}>
        <div className="mb-4 flex flex-wrap gap-2">
          {(['ALL', 'PENDING', 'PAID', 'OVERDUE'] as const).map((st) => (
            <Button
              key={st}
              size="sm"
              variant={statusFilter === st ? 'default' : 'outline'}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading invoices…</div>
        ) : fees.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No fee invoices recorded yet.
          </div>
        ) : (
          <div className="space-y-3">
            {fees.map((fee) => (
              <div
                key={fee._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface-2 p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium">{fee.title}</h3>
                    <Badge variant="outline">{fee.term}</Badge>
                    <Badge className={getFeeBadgeClasses(fee.status)}>{fee.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ${fee.amount.toLocaleString()} · {fee.category} · Due {formatUtcDate(fee.dueDate)}
                    {fee.receiptNumber ? ` · Receipt ${fee.receiptNumber}` : ''}
                  </p>
                </div>

                {fee.status === 'PAID' ? (
                  <Button variant="outline" size="sm" onClick={() => downloadReceipt(fee)}>
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Receipt
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={payingId === fee._id}
                    onClick={() => handlePayFee(fee._id)}
                  >
                    {payingId === fee._id ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    Pay ${fee.amount.toLocaleString()}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
