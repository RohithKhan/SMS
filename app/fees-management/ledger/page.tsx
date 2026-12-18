'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  CheckCircle2,
  CreditCard,
  DollarSign,
  Download,
  Loader2,
  Receipt,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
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
  FEE_STATUSES,
  FEES_NAV,
  formatUtcDate,
  getFeeBadgeClasses,
  type IFeeClassOption,
  type IFeeLedgerItem,
} from '@/components/dashboard/fees/fees-shared';
import { downloadFeeReceiptPdf } from '@/components/dashboard/parent/receipt-pdf';

export default function FeesLedgerPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Fees Management');
  const [profileInitials, setProfileInitials] = useState('FM');
  const [schoolInfo, setSchoolInfo] = useState<any>(null);

  const [classes, setClasses] = useState<IFeeClassOption[]>([]);
  const [fees, setFees] = useState<IFeeLedgerItem[]>([]);
  const [summary, setSummary] = useState({ totalAllocated: 0, totalPaid: 0, totalBalance: 0 });
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [payingItem, setPayingItem] = useState<IFeeLedgerItem | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const loadLedger = useCallback(async () => {
    const token = localStorage.getItem('feesToken');
    if (!token) {
      router.push('/login/fees-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, classesRes, ledgerRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/classes`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/ledger`, {
          headers,
          params: {
            page,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(classFilter !== 'ALL' ? { classId: classFilter } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          },
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Fees Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      if (profileRes.data?.school) setSchoolInfo(profileRes.data.school);

      setClasses(classesRes.data?.classes || []);
      setFees(ledgerRes.data?.fees || []);
      setSummary(
        ledgerRes.data?.summary || { totalAllocated: 0, totalPaid: 0, totalBalance: 0 }
      );
      setTotalPages(ledgerRes.data?.pagination?.totalPages || 1);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('feesToken');
        router.push('/login/fees-management');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, page, search, classFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadLedger();
    }, 200);
    return () => clearTimeout(t);
  }, [loadLedger]);

  const openPaymentModal = (item: IFeeLedgerItem) => {
    setPayingItem(item);
    setPaymentAmount(String(item.balanceAmount));
    setPaymentMethod('Cash');
    setPaymentRemarks('');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('feesToken');
    if (!token || !payingItem) return;

    try {
      setIsRecording(true);
      setFeedback(null);
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/fees/${payingItem._id}/payment`,
        {
          paymentAmount: Number(paymentAmount),
          paymentMethod,
          remarks: paymentRemarks,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPayingItem(null);
      setFeedback({ type: 'success', text: res.data?.message || 'Payment recorded.' });
      loadLedger();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to record payment',
      });
    } finally {
      setIsRecording(false);
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    const token = localStorage.getItem('feesToken');
    if (!token || !window.confirm('Delete this fee invoice permanently?')) return;

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_URL}/fees/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFeedback({ type: 'success', text: 'Invoice deleted.' });
      loadLedger();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete invoice',
      });
    }
  };

  const handleDownloadPdf = (fee: IFeeLedgerItem) => {
    const addressParts = [
      schoolInfo?.address?.addressline1,
      schoolInfo?.address?.city,
      schoolInfo?.address?.state,
    ].filter(Boolean);

    downloadFeeReceiptPdf({
      schoolName: schoolInfo?.schoolName || 'School Institution',
      schoolCode: schoolInfo?.schoolCode,
      schoolAddress: addressParts.join(', '),
      schoolPhone: schoolInfo?.contact?.phone ? String(schoolInfo.contact.phone) : undefined,
      schoolEmail: schoolInfo?.contact?.email,
      studentName: fee.studentId?.name || 'Student',
      admissionNumber: fee.studentId?.admissionNumber,
      rollNumber: fee.studentId?.rollNumber,
      className: fee.classId ? `${fee.classId.className} - ${fee.classId.section}` : undefined,
      parentName:
        fee.studentId?.parents?.fatherName || fee.studentId?.parents?.motherName || 'Parent',
      invoiceTitle: fee.title,
      term: fee.term,
      category: fee.category,
      amount: fee.paidAmount > 0 ? fee.paidAmount : fee.amount,
      dueDate: formatUtcDate(fee.dueDate),
      paidDate: formatUtcDate(fee.paidAt || new Date()),
      paymentMethod: fee.paymentMethod || 'School Accounts',
      receiptNumber: fee.receiptNumber || `RCPT-${fee._id.slice(-6).toUpperCase()}`,
    });
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-lime-400"
      portalLabel="Fees Management"
      navSections={FEES_NAV}
      searchPlaceholder="Search ledger…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Fee Ledger & Payments"
        subtitle="Record partial or full payments and download official PDF receipts"
        actions={
          <Button size="sm" onClick={() => router.push('/fees-management/allocate')}>
            Allocate Fees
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
          label="Total Allocated"
          value={`$${summary.totalAllocated.toLocaleString()}`}
          delta="Filtered invoices"
          icon={DollarSign}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Paid Amount"
          value={`$${summary.totalPaid.toLocaleString()}`}
          delta="Collected"
          icon={CheckCircle2}
          accent="from-lime-500 to-emerald-400"
        />
        <StatCard
          index={2}
          label="Balance Amount"
          value={`$${summary.totalBalance.toLocaleString()}`}
          delta="Remaining due"
          trend={summary.totalBalance > 0 ? 'down' : 'up'}
          icon={Wallet}
          accent="from-amber-500 to-orange-400"
        />
      </div>

      <DashCard title="Student Fee Ledger" subtitle="Search by student, roll no, or receipt no" icon={Receipt}>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search student, invoice, receipt…"
              className="pl-9"
            />
          </div>

          <Select
            value={classFilter}
            onValueChange={(v) => {
              setPage(1);
              setClassFilter(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Classes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Classes</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c._id} value={c._id}>
                  {c.className} - {c.section}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setPage(1);
              setStatusFilter(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              {FEE_STATUSES.map((st) => (
                <SelectItem key={st} value={st}>
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading ledger…</div>
        ) : fees.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No fee invoices matched your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 pr-4">Invoice</th>
                  <th className="py-3 pr-4">Allocated</th>
                  <th className="py-3 pr-4">Paid</th>
                  <th className="py-3 pr-4">Balance</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {fees.map((fee) => (
                  <tr key={fee._id} className="hover:bg-accent/40">
                    <td className="py-3 pr-4">
                      <p className="font-medium">{fee.studentId?.name || 'Student'}</p>
                      <p className="text-xs text-muted-foreground">
                        {fee.classId ? `${fee.classId.className}-${fee.classId.section}` : 'Class'} ·
                        Roll {fee.studentId?.rollNumber || '—'}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{fee.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {fee.term} · {fee.category} · Due {formatUtcDate(fee.dueDate)}
                      </p>
                    </td>
                    <td className="py-3 pr-4 font-medium">${fee.amount.toLocaleString()}</td>
                    <td className="py-3 pr-4 font-semibold text-emerald-600 dark:text-emerald-400">
                      ${fee.paidAmount.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-amber-600 dark:text-amber-400">
                      ${fee.balanceAmount.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge className={getFeeBadgeClasses(fee.status)}>{fee.status}</Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {fee.balanceAmount > 0 && (
                          <Button size="sm" variant="outline" onClick={() => openPaymentModal(fee)}>
                            <CreditCard className="mr-1 h-3.5 w-3.5" /> Pay
                          </Button>
                        )}
                        {fee.paidAmount > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadPdf(fee)}
                            title="Download Official PDF Receipt"
                          >
                            <Download className="mr-1 h-3.5 w-3.5" /> PDF
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteInvoice(fee._id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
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

      {payingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">Record Fee Payment</h2>
                <p className="text-xs text-muted-foreground">
                  {payingItem.studentId?.name} · {payingItem.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingItem(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-border bg-surface-2 p-3 text-center text-xs">
              <div>
                <p className="text-muted-foreground">Allocated</p>
                <p className="font-semibold">${payingItem.amount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Already Paid</p>
                <p className="font-semibold text-emerald-600">
                  ${payingItem.paidAmount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Balance</p>
                <p className="font-semibold text-amber-600">
                  ${payingItem.balanceAmount.toLocaleString()}
                </p>
              </div>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Amount Paying Now ($)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={payingItem.balanceAmount}
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Payment Method</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="Card">Card</SelectItem>
                      <SelectItem value="Cheque">Cheque</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Remarks (Optional)</Label>
                <Input
                  value={paymentRemarks}
                  onChange={(e) => setPaymentRemarks(e.target.value)}
                  placeholder="Reference no or installment note…"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setPayingItem(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isRecording}>
                  {isRecording && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Confirm Payment
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
