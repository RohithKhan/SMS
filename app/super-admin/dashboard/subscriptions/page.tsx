'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CreditCard, Loader2, RefreshCw, Search } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { SUPER_ADMIN_NAV } from '@/components/dashboard/super-admin/super-admin-shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

const MODULE_KEYS = ['attendance', 'fees', 'examination', 'notice', 'parent'] as const;
type ModuleKey = (typeof MODULE_KEYS)[number];

interface SchoolSubRow {
  _id: string;
  schoolName: string;
  schoolCode: string;
  schoolType: string;
  status: string;
  modules: Record<ModuleKey, boolean>;
}

export default function SuperAdminSubscriptionsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  const [schools, setSchools] = useState<SchoolSubRow[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/login/super-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    try {
      setIsLoading(true);
      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/dashboard/analytics`, { headers }),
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
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/login/super-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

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

  const filtered = schools.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.schoolName?.toLowerCase().includes(q) || s.schoolCode?.toLowerCase().includes(q)
    );
  });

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
        title="Module Subscriptions & Access"
        subtitle="Enable or revoke portal modules per school in real time"
        actions={
          <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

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

      <DashCard title="School Module Matrix" icon={CreditCard}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">School</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                {MODULE_KEYS.map((mod) => (
                  <th key={mod} className="px-3 py-3 text-center font-medium capitalize whitespace-nowrap">
                    {mod}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    No schools found.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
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
                      <Badge variant="outline" className="capitalize">
                        {s.status}
                      </Badge>
                    </td>
                    {MODULE_KEYS.map((mod) => {
                      const isBusy = updatingId === `${s._id}-${mod}`;
                      return (
                        <td key={mod} className="px-3 py-3 text-center whitespace-nowrap">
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
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DashCard>
    </DashboardFrame>
  );
}
