'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Activity,
  Clock,
  Cpu,
  Database,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { SUPER_ADMIN_NAV } from '@/components/dashboard/super-admin/super-admin-shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface CollectionMetric {
  name: string;
  count: number;
}

interface RecentLoginRow {
  _id: string;
  name: string;
  email: string;
  role: string;
  lastlogin: string;
  isblocked: boolean;
  schoolId?: {
    _id: string;
    schoolName: string;
    schoolCode: string;
  } | null;
}

export default function SuperAdminMonitoringPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');

  const [system, setSystem] = useState({
    dbStatus: 'connected',
    uptimeSeconds: 0,
    memoryUsageMb: 0,
    nodeVersion: '',
  });
  const [collections, setCollections] = useState<CollectionMetric[]>([]);
  const [recentLogins, setRecentLogins] = useState<RecentLoginRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMonitoring = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/login/super-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    try {
      setIsLoading(true);
      const [profileRes, monRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/monitoring`, { headers }),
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

      if (monRes.data?.data) {
        setSystem(monRes.data.data.system || system);
        setCollections(monRes.data.data.collections || []);
        setRecentLogins(monRes.data.data.recentLogins || []);
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/login/super-admin');
      }
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    fetchMonitoring();
  }, [fetchMonitoring]);

  const formatUptime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs}h ${mins}m ${secs}s`;
  };

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={SUPER_ADMIN_NAV}
      searchPlaceholder="Search monitoring logs…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="System Monitoring"
        subtitle="Live backend runtime health, MongoDB collection counts, and recent staff logins"
        actions={
          <Button variant="outline" size="sm" onClick={fetchMonitoring} disabled={isLoading}>
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Database Status"
          value={system.dbStatus.toUpperCase()}
          delta="MongoDB connection"
          icon={Database}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Backend Uptime"
          value={formatUptime(system.uptimeSeconds)}
          delta="Current process"
          icon={Clock}
          accent="from-blue-500 to-cyan-400"
        />
        <StatCard
          index={2}
          label="Memory Usage (RSS)"
          value={`${system.memoryUsageMb} MB`}
          delta={system.nodeVersion || 'Runtime'}
          icon={Cpu}
          accent="from-indigo-500 to-blue-400"
        />
        <StatCard
          index={3}
          label="Collections Tracked"
          value={String(collections.length)}
          delta={`${collections.reduce((acc, c) => acc + c.count, 0)} total docs`}
          icon={Server}
          accent="from-cyan-500 to-blue-400"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DashCard title="Database Collection Counts" subtitle="Live document inventory" icon={Database}>
          <div className="space-y-3">
            {isLoading ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Loading metrics...</p>
            ) : (
              collections.map((col) => (
                <div
                  key={col.name}
                  className="flex items-center justify-between border-b border-border/50 pb-2.5 last:border-0 last:pb-0"
                >
                  <span className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="h-4 w-4 text-blue-500" />
                    {col.name}
                  </span>
                  <Badge variant="secondary" className="tabular-nums">
                    {col.count}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </DashCard>

        <DashCard
          title="Recent Staff Logins"
          subtitle="Latest authenticated sessions across all schools"
          icon={Activity}
          className="lg:col-span-2"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 pr-3 font-medium whitespace-nowrap">User</th>
                  <th className="px-3 py-3 font-medium whitespace-nowrap">School</th>
                  <th className="px-3 py-3 font-medium whitespace-nowrap">Role</th>
                  <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Last Login</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      Loading recent logins...
                    </td>
                  </tr>
                ) : recentLogins.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      No staff logins recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentLogins.map((row) => (
                    <tr key={row._id} className="border-b border-border/50 last:border-0">
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <div className="font-medium">{row.name}</div>
                        <div className="text-xs text-muted-foreground">{row.email}</div>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                        {row.schoolId?.schoolName || '—'}
                      </td>
                      <td className="px-3 py-3 capitalize text-muted-foreground whitespace-nowrap">
                        {String(row.role || '').replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 pl-3 text-right text-xs text-muted-foreground whitespace-nowrap">
                        {row.lastlogin ? new Date(row.lastlogin).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
