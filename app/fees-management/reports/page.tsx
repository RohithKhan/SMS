'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  BarChart3,
  CheckCircle2,
  DollarSign,
  Download,
  Percent,
  PieChart as PieChartIcon,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { BarTrend, DonutChart, LineTrend } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { FEES_NAV } from '@/components/dashboard/fees/fees-shared';

type ClassFeeReport = {
  _id: string;
  label: string;
  billed: number;
  paid: number;
  balance: number;
  invoices: number;
};

type CategoryFeeReport = {
  category: string;
  billed: number;
  paid: number;
  balance: number;
};

type TermTrendReport = {
  term: string;
  billed: number;
  paid: number;
  balance: number;
};

interface OverviewReport {
  totalBilled: number;
  totalPaid: number;
  totalBalance: number;
  collectionRate: number;
  totalInvoices: number;
  paidInvoices: number;
  partialInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
}

const EMPTY_OVERVIEW: OverviewReport = {
  totalBilled: 0,
  totalPaid: 0,
  totalBalance: 0,
  collectionRate: 0,
  totalInvoices: 0,
  paidInvoices: 0,
  partialInvoices: 0,
  pendingInvoices: 0,
  overdueInvoices: 0,
};

const STATUS_COLORS: Record<string, string> = {
  PAID: 'hsl(152 69% 42%)',
  PARTIAL: 'hsl(210 80% 52%)',
  PENDING: 'hsl(38 92% 50%)',
  OVERDUE: 'hsl(347 77% 58%)',
};

export default function FeesReportsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Fees Management');
  const [profileInitials, setProfileInitials] = useState('FM');
  const [overview, setOverview] = useState<OverviewReport>(EMPTY_OVERVIEW);
  const [classRows, setClassRows] = useState<ClassFeeReport[]>([]);
  const [categoryRows, setCategoryRows] = useState<CategoryFeeReport[]>([]);
  const [termTrend, setTermTrend] = useState<TermTrendReport[]>([]);
  const [statusDistribution, setStatusDistribution] = useState<Array<{ name: string; value: number }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = useCallback(async () => {
    const token = localStorage.getItem('feesToken');
    if (!token) {
      router.push('/login/fees-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/dashboard/analytics`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Fees Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      setOverview(analyticsRes.data?.overview || EMPTY_OVERVIEW);
      setClassRows(analyticsRes.data?.classBreakdown || []);
      setCategoryRows(analyticsRes.data?.categoryBreakdown || []);
      setTermTrend(analyticsRes.data?.termTrend || []);
      setStatusDistribution(analyticsRes.data?.statusDistribution || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('feesToken');
        router.push('/login/fees-management');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const donutData = useMemo(
    () =>
      statusDistribution
        .filter((s) => s.value > 0)
        .map((s) => ({
          name: s.name,
          value: s.value,
          fill: STATUS_COLORS[s.name] || 'hsl(217 76% 45%)',
        })),
    [statusDistribution],
  );

  const exportCsv = () => {
    const rows = [
      ['Class', 'Invoices', 'Total Allocated ($)', 'Paid Amount ($)', 'Balance Amount ($)', 'Collection %'],
      ...classRows.map((c) => [
        c.label,
        String(c.invoices),
        String(c.billed),
        String(c.paid),
        String(c.balance),
        c.billed > 0 ? `${((c.paid / c.billed) * 100).toFixed(1)}%` : '0%',
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fees_collection_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-lime-400"
      portalLabel="Fees Management"
      navSections={FEES_NAV}
      searchPlaceholder="Search reports…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Fee Collection Reports"
        subtitle="Class-wise and category-wise allocated, paid, and remaining balance breakdown"
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={classRows.length === 0}>
            <Download className="mr-1.5 h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Total Allocated"
          value={`$${overview.totalBilled.toLocaleString()}`}
          delta={`${overview.totalInvoices} invoices`}
          icon={DollarSign}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Paid Amount"
          value={`$${overview.totalPaid.toLocaleString()}`}
          delta={`${overview.paidInvoices} fully paid`}
          icon={CheckCircle2}
          accent="from-lime-500 to-emerald-400"
        />
        <StatCard
          index={2}
          label="Balance Amount"
          value={`$${overview.totalBalance.toLocaleString()}`}
          delta={`${overview.partialInvoices} partial · ${overview.pendingInvoices} pending`}
          trend={overview.totalBalance > 0 ? 'down' : 'up'}
          icon={Wallet}
          accent="from-amber-500 to-orange-400"
        />
        <StatCard
          index={3}
          label="Collection Rate"
          value={`${overview.collectionRate}%`}
          delta={`${overview.overdueInvoices} overdue`}
          icon={Percent}
          accent="from-teal-500 to-cyan-400"
        />
      </div>

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Class-Wise Paid vs Balance"
          subtitle="Visual comparison of collected vs remaining balance ($)"
          icon={BarChart3}
          className="lg:col-span-2"
        >
          {isLoading ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              Loading analytics…
            </div>
          ) : classRows.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No fee allocations recorded yet.
            </div>
          ) : (
            <BarTrend
              data={classRows}
              xKey="label"
              series={[
                { key: 'paid', color: 'hsl(152 69% 42%)', name: 'Paid ($)' },
                { key: 'balance', color: 'hsl(27 87% 62%)', name: 'Balance ($)' },
              ]}
              height={220}
            />
          )}
        </DashCard>

        <DashCard title="Invoice Status Mix" subtitle="Paid, partial, pending, overdue" icon={PieChartIcon}>
          {isLoading ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          ) : donutData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No invoices available.
            </div>
          ) : (
            <DonutChart data={donutData} height={220} />
          )}
        </DashCard>
      </div>

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <DashCard
          title="Category-Wise Collection Analytics"
          subtitle="Allocated, paid, and balance by fee category ($)"
          icon={Wallet}
        >
          {isLoading ? (
            <div className="flex h-[210px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          ) : categoryRows.length === 0 ? (
            <div className="flex h-[210px] items-center justify-center text-sm text-muted-foreground">
              No category data yet.
            </div>
          ) : (
            <BarTrend
              data={categoryRows}
              xKey="category"
              series={[
                { key: 'billed', color: 'hsl(217 76% 45%)', name: 'Allocated ($)' },
                { key: 'paid', color: 'hsl(152 69% 42%)', name: 'Paid ($)' },
                { key: 'balance', color: 'hsl(27 87% 62%)', name: 'Balance ($)' },
              ]}
              height={210}
            />
          )}
        </DashCard>

        <DashCard
          title="Term Collection Trend"
          subtitle="Paid vs remaining balance across academic terms ($)"
          icon={TrendingUp}
        >
          {isLoading ? (
            <div className="flex h-[210px] items-center justify-center text-sm text-muted-foreground">
              Loading…
            </div>
          ) : termTrend.length === 0 ? (
            <div className="flex h-[210px] items-center justify-center text-sm text-muted-foreground">
              No term trend data yet.
            </div>
          ) : (
            <LineTrend
              data={termTrend}
              xKey="term"
              series={[
                { key: 'billed', color: 'hsl(217 76% 45%)', name: 'Allocated ($)' },
                { key: 'paid', color: 'hsl(152 69% 42%)', name: 'Paid ($)' },
                { key: 'balance', color: 'hsl(27 87% 62%)', name: 'Balance ($)' },
              ]}
              height={210}
            />
          )}
        </DashCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <DashCard title="Class-Wise Collection" icon={BarChart3} className="lg:col-span-2">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading reports…</div>
          ) : classRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No fee allocations recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="py-3 pr-4">Class</th>
                    <th className="py-3 pr-4">Invoices</th>
                    <th className="py-3 pr-4">Allocated</th>
                    <th className="py-3 pr-4">Paid</th>
                    <th className="py-3 pr-4">Balance</th>
                    <th className="py-3">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {classRows.map((row) => {
                    const rate = row.billed > 0 ? ((row.paid / row.billed) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={row._id}>
                        <td className="py-3 pr-4 font-medium">{row.label}</td>
                        <td className="py-3 pr-4">{row.invoices}</td>
                        <td className="py-3 pr-4">${row.billed.toLocaleString()}</td>
                        <td className="py-3 pr-4 font-semibold text-emerald-600 dark:text-emerald-400">
                          ${row.paid.toLocaleString()}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-amber-600 dark:text-amber-400">
                          ${row.balance.toLocaleString()}
                        </td>
                        <td className="py-3">{rate}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </DashCard>

        <DashCard title="By Fee Category" icon={Wallet}>
          {isLoading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading…</div>
          ) : categoryRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">No categories yet.</div>
          ) : (
            <div className="space-y-3">
              {categoryRows.map((c) => (
                <div key={c.category} className="rounded-xl border border-border bg-surface-2 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{c.category}</span>
                    <span className="font-medium">${c.billed.toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Paid: <strong className="text-emerald-600">${c.paid.toLocaleString()}</strong> ·
                    Balance: <strong className="text-amber-600">${c.balance.toLocaleString()}</strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
