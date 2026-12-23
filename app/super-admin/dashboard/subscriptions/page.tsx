'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Bot,
  CreditCard,
  DollarSign,
  Loader2,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { SUPER_ADMIN_NAV } from '@/components/dashboard/super-admin/super-admin-shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const MODULE_KEYS = ['attendance', 'fees', 'examination', 'notice', 'parent'] as const;
type ModuleKey = (typeof MODULE_KEYS)[number];
type PlanTier = 'base' | 'pro' | 'premium';

const PLAN_DEFAULT_LIMITS: Record<PlanTier, number> = {
  base: 500,
  pro: 2000,
  premium: 5000,
};

const AI_PORTAL_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'attendance', label: 'Attendance' },
  { key: 'examination', label: 'Examination' },
  { key: 'fees_management', label: 'Fees Management' },
  { key: 'management', label: 'Management' },
  { key: 'notice_management', label: 'Notice' },
  { key: 'school_admin', label: 'School Admin' },
  { key: 'staff', label: 'Staff / Teacher' },
  { key: 'parent', label: 'Parent' },
];

interface SchoolSubRow {
  _id: string;
  schoolName: string;
  schoolCode: string;
  schoolType: string;
  status: string;
  plan?: PlanTier;
  maxStudents?: number;
  aiPortals?: string[];
  studentCount?: number;
  aiRequests?: number;
  aiTokens?: number;
  aiCostUsd?: number;
  modules: Record<ModuleKey, boolean>;
}

interface AiBillingSchoolRow {
  schoolId: string;
  schoolName: string;
  schoolCode: string;
  plan: PlanTier;
  requests: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

export default function SuperAdminSubscriptionsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  const [schools, setSchools] = useState<SchoolSubRow[]>([]);
  const [billingSummary, setBillingSummary] = useState({
    totalRequests: 0,
    totalTokens: 0,
    totalCostUsd: 0,
  });
  const [billingBySchool, setBillingBySchool] = useState<AiBillingSchoolRow[]>([]);
  const [billStartDate, setBillStartDate] = useState('');
  const [billEndDate, setBillEndDate] = useState('');

  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Plan & Limit Editor Modal
  const [editingSchool, setEditingSchool] = useState<SchoolSubRow | null>(null);
  const [editPlan, setEditPlan] = useState<PlanTier>('base');
  const [editMaxStudents, setEditMaxStudents] = useState<string>('500');
  const [editAiPortals, setEditAiPortals] = useState<string[]>([]);
  const [isSavingPlan, setIsSavingPlan] = useState(false);

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/login/super-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const billingParams: Record<string, string> = {};
    if (billStartDate) billingParams.startDate = billStartDate;
    if (billEndDate) billingParams.endDate = billEndDate;

    try {
      setIsLoading(true);
      const [profileRes, analyticsRes, billingRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/dashboard/analytics`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/ai-usage`, {
          headers,
          params: billingParams,
        }),
      ]);

      const user =
        profileRes.data.admin ||
        profileRes.data.user ||
        profileRes.data.existingUser ||
        profileRes.data;
      if (user?.name) {
        setProfileName(user.name);
        setProfileInitials(user.name.substring(0, 2).toUpperCase());
      }
      setSchools(analyticsRes.data?.data?.schoolBreakdown || []);
      setBillingSummary(
        billingRes.data?.data?.summary || { totalRequests: 0, totalTokens: 0, totalCostUsd: 0 }
      );
      setBillingBySchool(billingRes.data?.data?.bySchool || []);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/login/super-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, billStartDate, billEndDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleModule = async (school: SchoolSubRow, moduleKey: ModuleKey, enabled: boolean) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    const updatedModules = {
      ...(school.modules || {}),
      [moduleKey]: enabled,
    };

    try {
      setUpdatingId(`${school._id}-${moduleKey}`);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/admin/update/school/${school._id}`,
        { modules: updatedModules },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSchools((prev) =>
        prev.map((s) => (s._id === school._id ? { ...s, modules: updatedModules } : s))
      );
      setFeedback({
        type: 'success',
        message: `${enabled ? 'Enabled' : 'Disabled'} ${moduleKey} module for ${school.schoolName}.`,
      });
    } catch (error: any) {
      setFeedback({
        type: 'error',
        message: error.response?.data?.message || 'Failed to update module subscription.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const openPlanEditor = (school: SchoolSubRow) => {
    const currentPlan: PlanTier = (school.plan as PlanTier) || 'base';
    setEditingSchool(school);
    setEditPlan(currentPlan);
    setEditMaxStudents(String(school.maxStudents || PLAN_DEFAULT_LIMITS[currentPlan]));
    setEditAiPortals(Array.isArray(school.aiPortals) ? school.aiPortals.slice(0, 3) : []);
  };

  const handlePlanChangeInModal = (nextPlan: PlanTier) => {
    setEditPlan(nextPlan);
    setEditMaxStudents(String(PLAN_DEFAULT_LIMITS[nextPlan]));
    if (nextPlan === 'base') {
      setEditAiPortals([]);
    } else if (nextPlan === 'premium') {
      setEditAiPortals(AI_PORTAL_OPTIONS.map((p) => p.key));
    } else {
      setEditAiPortals((prev) => prev.slice(0, 3));
    }
  };

  const toggleProPortal = (portalKey: string) => {
    setEditAiPortals((prev) => {
      if (prev.includes(portalKey)) {
        return prev.filter((p) => p !== portalKey);
      }
      if (prev.length >= 3) return prev;
      return [...prev, portalKey];
    });
  };

  const handleSavePlan = async () => {
    if (!editingSchool) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    const parsedLimit = Math.max(1, parseInt(editMaxStudents, 10) || PLAN_DEFAULT_LIMITS[editPlan]);

    try {
      setIsSavingPlan(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/admin/update/school/${editingSchool._id}`,
        {
          plan: editPlan,
          maxStudents: parsedLimit,
          aiPortals: editPlan === 'pro' ? editAiPortals.slice(0, 3) : undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({
        type: 'success',
        message: `Updated ${editingSchool.schoolName} to ${editPlan.toUpperCase()} plan (${parsedLimit.toLocaleString()} student limit).`,
      });
      setEditingSchool(null);
      await fetchData();
    } catch (error: any) {
      setFeedback({
        type: 'error',
        message: error.response?.data?.message || 'Failed to update school plan.',
      });
    } finally {
      setIsSavingPlan(false);
    }
  };

  const filtered = schools.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.schoolName?.toLowerCase().includes(q) || s.schoolCode?.toLowerCase().includes(q)
    );
  });

  const aiEnabledCount = schools.filter((s) => s.plan === 'pro' || s.plan === 'premium').length;

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={SUPER_ADMIN_NAV}
      searchPlaceholder="Search school subscriptions…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Plans, AI Access & Usage Billing"
        subtitle="Manage Base (500), Pro (2000 + 3 AI portals), and Premium (5000 + all AI portals) plans and track AI billing"
        actions={
          <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Total Schools"
          value={String(schools.length)}
          delta={`${aiEnabledCount} with AI access`}
          icon={Users}
          accent="from-blue-500 to-cyan-400"
        />
        <StatCard
          index={1}
          label="Total AI Requests"
          value={billingSummary.totalRequests.toLocaleString()}
          delta="Across Pro & Premium schools"
          icon={Bot}
          accent="from-indigo-500 to-violet-400"
        />
        <StatCard
          index={2}
          label="Total AI Tokens"
          value={billingSummary.totalTokens.toLocaleString()}
          delta="Prompt + completion tokens"
          icon={Sparkles}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={3}
          label="Estimated AI Bill"
          value={`$${billingSummary.totalCostUsd.toFixed(4)}`}
          delta="Usage-based billing total"
          icon={DollarSign}
          accent="from-amber-500 to-orange-400"
        />
      </div>

      {feedback && (
        <div
          className={cn(
            'mb-4 rounded-xl border px-4 py-3 text-sm',
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          )}
        >
          {feedback.message}
        </div>
      )}

      <div className="mb-4 max-w-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Filter by school name or code..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <DashCard title="School Plans, Student Limits & Module Matrix" icon={CreditCard} className="mb-5">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">School</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Plan</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Students / Limit</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">AI Portals</th>
                {MODULE_KEYS.map((mod) => (
                  <th key={mod} className="px-2 py-3 text-center font-medium capitalize whitespace-nowrap">
                    {mod}
                  </th>
                ))}
                <th className="py-3 pl-3 text-right font-medium whitespace-nowrap">Configure</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-muted-foreground">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-muted-foreground">
                    No schools found.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const plan = (s.plan || 'base') as PlanTier;
                  const limit = s.maxStudents || PLAN_DEFAULT_LIMITS[plan];
                  return (
                    <tr key={s._id} className="border-b border-border/50 last:border-0">
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => router.push(`/super-admin/dashboard/schools/${s._id}`)}
                          className="text-left hover:underline"
                        >
                          <div className="font-medium">{s.schoolName}</div>
                          <div className="text-xs text-muted-foreground">{s.schoolCode}</div>
                        </button>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Badge
                          variant={plan === 'premium' ? 'default' : 'outline'}
                          className={cn(
                            'uppercase',
                            plan === 'pro' && 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
                            plan === 'premium' && 'bg-emerald-600 text-white'
                          )}
                        >
                          {plan}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-xs">
                        <span className="font-semibold">{s.studentCount ?? 0}</span> /{' '}
                        <span className="text-muted-foreground">{limit.toLocaleString()}</span>
                      </td>
                      <td className="px-3 py-3 text-xs whitespace-nowrap">
                        {plan === 'base' ? (
                          <span className="text-muted-foreground">Disabled</span>
                        ) : plan === 'premium' ? (
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            All Portals
                          </span>
                        ) : (
                          <span>
                            {(s.aiPortals || []).length > 0
                              ? (s.aiPortals || []).slice(0, 3).join(', ')
                              : 'None (0/3)'}
                          </span>
                        )}
                      </td>
                      {MODULE_KEYS.map((mod) => {
                        const isBusy = updatingId === `${s._id}-${mod}`;
                        return (
                          <td key={mod} className="px-2 py-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center justify-center">
                              {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                              ) : (
                                <Switch
                                  checked={Boolean(s.modules?.[mod])}
                                  onCheckedChange={(checked) => handleToggleModule(s, mod, checked)}
                                  aria-label={`Toggle ${mod} for ${s.schoolName}`}
                                />
                              )}
                            </div>
                          </td>
                        );
                      })}
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openPlanEditor(s)}
                        >
                          <Settings2 className="mr-1.5 h-3.5 w-3.5" /> Plan & Limit
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </DashCard>

      <DashCard
        title="AI Assistant Usage & Billing by School"
        subtitle="Track AI requests, token consumption, and estimated billing per school"
        icon={DollarSign}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              value={billStartDate}
              onChange={(e) => setBillStartDate(e.target.value)}
              className="h-8 w-36 text-xs"
              aria-label="Billing start date"
            />
            <Input
              type="date"
              value={billEndDate}
              onChange={(e) => setBillEndDate(e.target.value)}
              className="h-8 w-36 text-xs"
              aria-label="Billing end date"
            />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium">School</th>
                <th className="px-3 py-3 font-medium">Plan</th>
                <th className="px-3 py-3 font-medium">Requests</th>
                <th className="px-3 py-3 font-medium">Prompt Tokens</th>
                <th className="px-3 py-3 font-medium">Completion Tokens</th>
                <th className="px-3 py-3 font-medium">Total Tokens</th>
                <th className="py-3 pl-3 text-right font-medium">Estimated Bill (USD)</th>
              </tr>
            </thead>
            <tbody>
              {billingBySchool.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No AI Assistant usage recorded in this period yet.
                  </td>
                </tr>
              ) : (
                billingBySchool.map((row) => (
                  <tr key={row.schoolId} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-3">
                      <div className="font-medium">{row.schoolName}</div>
                      <div className="text-xs text-muted-foreground">{row.schoolCode}</div>
                    </td>
                    <td className="px-3 py-3 uppercase">
                      <Badge variant="outline">{row.plan}</Badge>
                    </td>
                    <td className="px-3 py-3 font-medium">{row.requests.toLocaleString()}</td>
                    <td className="px-3 py-3 text-muted-foreground">
                      {row.promptTokens.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      {row.completionTokens.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 font-semibold">{row.totalTokens.toLocaleString()}</td>
                    <td className="py-3 pl-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      ${row.estimatedCostUsd.toFixed(4)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DashCard>

      <Dialog open={Boolean(editingSchool)} onOpenChange={(open) => !open && setEditingSchool(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Configure Plan & Student Limit</DialogTitle>
            <DialogDescription>
              {editingSchool?.schoolName} ({editingSchool?.schoolCode})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Subscription Plan</Label>
              <Select value={editPlan} onValueChange={(v) => handlePlanChangeInModal(v as PlanTier)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="base">Base Plan — No AI · 500 Students</SelectItem>
                  <SelectItem value="pro">Pro Plan — 3 AI Portals · 2,000 Students</SelectItem>
                  <SelectItem value="premium">Premium Plan — All AI Portals · 5,000 Students</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="max-students-input">
                Max Students Allowed (Super Admin Override)
              </Label>
              <Input
                id="max-students-input"
                type="number"
                min={1}
                value={editMaxStudents}
                onChange={(e) => setEditMaxStudents(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Default for {editPlan.toUpperCase()} is {PLAN_DEFAULT_LIMITS[editPlan].toLocaleString()}{' '}
                students. You can increase this count anytime upon school request.
              </p>
            </div>

            {editPlan === 'pro' && (
              <div className="space-y-2">
                <Label>Select 3 AI-Enabled Portals ({editAiPortals.length}/3)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {AI_PORTAL_OPTIONS.map((opt) => {
                    const checked = editAiPortals.includes(opt.key);
                    const disabled = !checked && editAiPortals.length >= 3;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleProPortal(opt.key)}
                        className={cn(
                          'flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                          checked
                            ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground',
                          disabled && 'cursor-not-allowed opacity-50'
                        )}
                      >
                        <span>{opt.label}</span>
                        {checked && <span className="text-[10px] font-bold">ON</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSchool(null)} disabled={isSavingPlan}>
              Cancel
            </Button>
            <Button onClick={handleSavePlan} disabled={isSavingPlan}>
              {isSavingPlan && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Save Plan Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardFrame>
  );
}
