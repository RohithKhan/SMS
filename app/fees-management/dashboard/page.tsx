'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  DollarSign,
  Percent,
  PlusCircle,
  Receipt,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { useAiAccess } from '@/components/dashboard/use-ai-access';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { AreaTrend, BarTrend, DonutChart } from '@/components/dashboard/charts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FeesAiChatbot,
  type DashboardFilterPayload,
  type FeesOverviewMetrics,
} from '@/components/dashboard/fees/fees-ai-chatbot';
import {
  formatUtcDate,
  getFeeBadgeClasses,
  getFeesNav,
  type IFeeClassOption,
  type IFeeLedgerItem,
} from '@/components/dashboard/fees/fees-shared';

const EMPTY_OVERVIEW: FeesOverviewMetrics = {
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

export default function FeesDashboardPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Fees Management');
  const [profileInitials, setProfileInitials] = useState('FM');
  const [schoolName, setSchoolName] = useState('Your School');

  const [classes, setClasses] = useState<IFeeClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedTerm, setSelectedTerm] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [overview, setOverview] = useState<FeesOverviewMetrics>(EMPTY_OVERVIEW);
  const [statusDistribution, setStatusDistribution] = useState<
    Array<{ name: string; value: number }>
  >([]);
  const [termTrend, setTermTrend] = useState<
    Array<{ term: string; billed: number; paid: number; balance: number }>
  >([]);
  const [classBreakdown, setClassBreakdown] = useState<
    Array<{ _id: string; label: string; billed: number; paid: number; balance: number; invoices: number }>
  >([]);
  const [recentPayments, setRecentPayments] = useState<IFeeLedgerItem[]>([]);

  const [aiTrigger, setAiTrigger] = useState<{ id: number; prompt: string } | null>(null);
  const { aiEnabled } = useAiAccess('feesToken');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    const token = localStorage.getItem('feesToken');
    if (!token) {
      router.push('/login/fees-management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (selectedClassId !== 'all') params.classId = selectedClassId;
    if (selectedStatus !== 'all') params.status = selectedStatus;
    if (selectedTerm !== 'all') params.term = selectedTerm;
    if (selectedCategory !== 'all') params.category = selectedCategory;

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, classesRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/classes`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/fees/dashboard/analytics`, {
          headers,
          params,
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Fees Management';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }

      const data = analyticsRes.data || {};
      if (data.school?.schoolName) setSchoolName(data.school.schoolName);

      setClasses(classesRes.data?.classes || []);
      setOverview(data.overview || EMPTY_OVERVIEW);
      setStatusDistribution(data.statusDistribution || []);
      setTermTrend(data.termTrend || []);
      setClassBreakdown(data.classBreakdown || []);
      setRecentPayments(data.recentPayments || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('feesToken');
        router.push('/login/fees-management');
        return;
      }
      setErrorMsg(err.response?.data?.message || 'Failed to load Fees Dashboard');
    } finally {
      setIsLoading(false);
    }
  }, [router, selectedClassId, selectedStatus, selectedTerm, selectedCategory]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleApplyAiFilter = useCallback((filter: DashboardFilterPayload) => {
    if (filter.reset) {
      setSelectedClassId('all');
      setSelectedStatus('all');
      setSelectedTerm('all');
      setSelectedCategory('all');
      return;
    }
    setSelectedClassId(filter.classId || 'all');
    setSelectedStatus(filter.status || 'all');
    setSelectedTerm(filter.term || 'all');
    setSelectedCategory(filter.category || 'all');
  }, []);

  const hasActiveFilters =
    selectedClassId !== 'all' ||
    selectedStatus !== 'all' ||
    selectedTerm !== 'all' ||
    selectedCategory !== 'all';

  const selectedClassLabel = useMemo(() => {
    const found = classes.find((c) => c._id === selectedClassId);
    return found ? `${found.className} - ${found.section}` : selectedClassId;
  }, [classes, selectedClassId]);

  const navSections = useMemo(
    () =>
      getFeesNav({
        pendingCount: overview.pendingInvoices + overview.partialInvoices + overview.overdueInvoices,
      }),
    [overview.pendingInvoices, overview.partialInvoices, overview.overdueInvoices]
  );

  const donutData = useMemo(
    () =>
      statusDistribution.map((s) => ({
        name: s.name,
        value: s.value,
        fill: STATUS_COLORS[s.name] || 'hsl(215 16% 56%)',
      })),
    [statusDistribution]
  );

  const summarySentence = useMemo(() => {
    if (isLoading) return 'Calculating total billed amounts, paid collections, and pending balances…';
    return `${schoolName} has allocated $${overview.totalBilled.toLocaleString()} across ${overview.totalInvoices} fee invoice(s). Paid amount is $${overview.totalPaid.toLocaleString()} (${overview.collectionRate}% collected), leaving $${overview.totalBalance.toLocaleString()} in balance (${overview.partialInvoices} partial, ${overview.pendingInvoices} pending, ${overview.overdueInvoices} overdue).`;
  }, [isLoading, schoolName, overview]);

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-lime-400"
      portalLabel="Fees Management"
      navSections={navSections}
      searchPlaceholder="Search invoices, students…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[
        ...(overview.totalBalance > 0
          ? [{ title: `$${overview.totalBalance.toLocaleString()} balance remaining`, sub: `${overview.pendingInvoices + overview.partialInvoices} open invoices` }]
          : []),
        ...(overview.overdueInvoices > 0
          ? [{ title: `${overview.overdueInvoices} overdue invoice(s)`, sub: 'Follow-up required' }]
          : []),
      ]}
      rightPanelLabel="Accounts AI"
      rightPanel={
        aiEnabled ? (
          <FeesAiChatbot
            profileName={profileName}
            overview={overview}
            isLoadingDashboard={isLoading}
            externalTrigger={aiTrigger}
            onRefreshDashboard={fetchDashboard}
            onApplyFilter={handleApplyAiFilter}
          />
        ) : undefined
      }
    >
      <DashHeader
        title="Fees & Accounts Analytics"
        subtitle={`${schoolName} · Allocate fees, record payments, and monitor paid vs balance`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger className="h-9 w-44">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.className} - {c.section}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={fetchDashboard} disabled={isLoading}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button size="sm" onClick={() => router.push('/fees-management/allocate')}>
              <PlusCircle className="mr-1.5 h-3.5 w-3.5" /> Allocate Fees
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      {hasActiveFilters && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-2 text-xs">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">Active Filters:</span>
          {selectedClassId !== 'all' && (
            <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-card">
              Class: {selectedClassLabel}
              <button type="button" onClick={() => setSelectedClassId('all')} aria-label="Remove class filter">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {selectedStatus !== 'all' && (
            <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-card">
              Status: {selectedStatus}
              <button type="button" onClick={() => setSelectedStatus('all')} aria-label="Remove status filter">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {selectedTerm !== 'all' && (
            <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-card">
              Term: {selectedTerm}
              <button type="button" onClick={() => setSelectedTerm('all')} aria-label="Remove term filter">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {selectedCategory !== 'all' && (
            <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-card">
              Category: {selectedCategory}
              <button type="button" onClick={() => setSelectedCategory('all')} aria-label="Remove category filter">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          <button
            type="button"
            onClick={() => handleApplyAiFilter({ reset: true })}
            className="ml-auto font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Accounts Intelligence Brief
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{summarySentence}</p>
          </div>
          {aiEnabled && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-emerald-500/30 bg-emerald-500/5 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
              onClick={() =>
                setAiTrigger({
                  id: Date.now(),
                  prompt: 'Give me a full overview of total billed, paid amount, and balance.',
                })
              }
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Dive deeper with AI
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Paid vs Balance by Class"
          subtitle="Collected vs remaining balance ($)"
          icon={BarChart3}
          className="lg:col-span-2"
        >
          {classBreakdown.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No fee allocations recorded yet.
            </div>
          ) : (
            <BarTrend
              data={classBreakdown}
              xKey="label"
              series={[
                { key: 'paid', color: 'hsl(152 69% 42%)', name: 'Paid ($)' },
                { key: 'balance', color: 'hsl(27 87% 62%)', name: 'Balance ($)' },
              ]}
              height={220}
            />
          )}
        </DashCard>

        <DashCard title="Invoice Status Mix" subtitle="Paid, partial, pending, overdue" icon={Receipt}>
          {donutData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No invoices available.
            </div>
          ) : (
            <DonutChart data={donutData} height={220} />
          )}
        </DashCard>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <DashCard
          title="Term Collection Trend"
          subtitle="Paid vs balance by academic term"
          icon={TrendingUp}
        >
          {termTrend.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
              No term data yet.
            </div>
          ) : (
            <AreaTrend
              data={termTrend}
              xKey="term"
              series={[
                { key: 'paid', color: 'hsl(152 69% 42%)', name: 'Paid' },
                { key: 'balance', color: 'hsl(27 87% 62%)', name: 'Balance' },
              ]}
              height={200}
            />
          )}
        </DashCard>

        <DashCard
          title="Recent Payments"
          subtitle="Latest recorded full & partial settlements"
          icon={CheckCircle2}
          className="lg:col-span-2"
          action={
            <Button variant="ghost" size="sm" onClick={() => router.push('/fees-management/ledger')}>
              Open ledger <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          }
        >
          {recentPayments.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No payments recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {recentPayments.map((p) => (
                <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">
                      {p.studentId?.name || 'Student'} · {p.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {p.classId ? `${p.classId.className}-${p.classId.section}` : 'Class'} ·{' '}
                      Paid: ${(p.paidAmount || p.amount).toLocaleString()} · Balance: $
                      {(p.balanceAmount || 0).toLocaleString()} · {formatUtcDate(p.paidAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.receiptNumber && <Badge variant="outline">{p.receiptNumber}</Badge>}
                    <Badge className={getFeeBadgeClasses(p.status)}>{p.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
