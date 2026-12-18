'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CheckCircle2, Download, Info, Receipt, Wallet } from 'lucide-react';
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
import { downloadFeeReceiptPdf } from '@/components/dashboard/parent/receipt-pdf';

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

interface SchoolMeta {
  schoolName?: string;
  schoolCode?: string;
  address?: {
    addressline1?: string;
    city?: string;
    state?: string;
    pincode?: number;
  };
  contact?: {
    phone?: number;
    email?: string;
  };
}

interface ChildMeta {
  _id: string;
  name: string;
  admissionNumber?: string;
  rollNumber?: string;
  classId?: { className: string; section: string } | null;
  parents?: { fatherName?: string; motherName?: string; guardianName?: string };
}

export default function ParentFeesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [studentId, setStudentId] = useState(() => getStoredChildId());

  const [schoolMeta, setSchoolMeta] = useState<SchoolMeta | null>(null);
  const [activeChild, setActiveChild] = useState<ChildMeta | null>(null);
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [summary, setSummary] = useState({
    totalPaid: 0,
    totalPending: 0,
    totalCount: 0,
    pendingCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);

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
      if (feeRes.data?.activeChild) {
        setActiveChild(feeRes.data.activeChild);
        setStudentId(feeRes.data.activeChild._id);
      } else if (profileRes.data?.activeChild) {
        setActiveChild(profileRes.data.activeChild);
        setStudentId(profileRes.data.activeChild._id);
      }

      if (feeRes.data?.school) setSchoolMeta(feeRes.data.school);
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

  const handleDownloadPdfReceipt = (fee: FeeRow) => {
    const addressParts = [
      schoolMeta?.address?.addressline1,
      schoolMeta?.address?.city,
      schoolMeta?.address?.state,
      schoolMeta?.address?.pincode ? String(schoolMeta.address.pincode) : '',
    ].filter(Boolean);

    const parentDisplay =
      activeChild?.parents?.fatherName ||
      activeChild?.parents?.motherName ||
      activeChild?.parents?.guardianName ||
      profileName;

    downloadFeeReceiptPdf({
      schoolName: schoolMeta?.schoolName || 'School Institution',
      schoolCode: schoolMeta?.schoolCode,
      schoolAddress: addressParts.join(', '),
      schoolPhone: schoolMeta?.contact?.phone ? String(schoolMeta.contact.phone) : undefined,
      schoolEmail: schoolMeta?.contact?.email,
      studentName: activeChild?.name || 'Student',
      admissionNumber: activeChild?.admissionNumber,
      rollNumber: activeChild?.rollNumber,
      className: activeChild?.classId
        ? `${activeChild.classId.className} - ${activeChild.classId.section}`
        : undefined,
      parentName: parentDisplay,
      invoiceTitle: fee.title,
      term: fee.term,
      category: fee.category,
      amount: fee.amount,
      dueDate: formatUtcDate(fee.dueDate),
      paidDate: formatUtcDate(fee.paidAt || new Date()),
      paymentMethod: fee.paymentMethod || 'School Accounts',
      receiptNumber: fee.receiptNumber || `RCPT-${fee._id.slice(-6).toUpperCase()}`,
    });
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
        title="Fees & Official Receipts"
        subtitle={
          activeChild?.name
            ? `Fee status & downloadable PDF receipts for ${activeChild.name}`
            : 'Fee Invoices'
        }
      />

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-4 py-3 text-xs text-muted-foreground">
        <Info className="h-4 w-4 shrink-0 text-orange-500" />
        <span>
          Fee statuses are verified and updated exclusively by the School Accounts office. Once an invoice is marked Paid, you can download the official PDF receipt below.
        </span>
      </div>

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

      <DashCard
        title="Invoices & Receipts"
        subtitle="Read-only fee ledger and official PDF receipts"
        icon={Receipt}
      >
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
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadPdfReceipt(fee)}
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Download Receipt (PDF)
                  </Button>
                ) : (
                  <span className="text-xs font-medium text-muted-foreground">
                    Payable at School Accounts Desk
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
