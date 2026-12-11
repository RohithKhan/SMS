'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { SUPER_ADMIN_NAV } from '@/components/dashboard/super-admin/super-admin-shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface PlatformUserRow {
  _id: string;
  name: string;
  email: string;
  role: string;
  designation?: string;
  isblocked: boolean;
  schoolId: string;
  schoolDoc?: {
    _id: string;
    schoolName: string;
    schoolCode: string;
  } | null;
}

export default function SuperAdminPlatformUsersPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');

  const [schools, setSchools] = useState<Array<{ _id: string; schoolName: string }>>([]);
  const [users, setUsers] = useState<PlatformUserRow[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, blocked: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login/super-admin');
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [profileRes, schoolsRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/all/schools`, { headers }),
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
        setSchools(schoolsRes.data?.schools || []);
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('adminToken');
          router.push('/login/super-admin');
        }
      }
    };
    init();
  }, [router]);

  const fetchUsers = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const params: Record<string, string | number> = {
        page: pageToFetch,
        limit: 20,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (schoolFilter !== 'all') params.schoolId = schoolFilter;
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      try {
        setIsLoading(true);
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (res.data?.data) {
          setUsers(res.data.data.users || []);
          setStats(res.data.data.stats || { total: 0, active: 0, blocked: 0 });
          setPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('adminToken');
          router.push('/login/super-admin');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedSearch, schoolFilter, roleFilter, statusFilter, router]
  );

  useEffect(() => {
    fetchUsers(1);
  }, [fetchUsers]);

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={SUPER_ADMIN_NAV}
      searchPlaceholder="Search platform users…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Platform Users"
        subtitle="Directory of all staff and portal administrators across every institution"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchUsers(pagination.page)}
            disabled={isLoading}
          >
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label="Total Users"
          value={String(stats.total)}
          delta="Filtered network users"
          icon={Users}
          accent="from-blue-500 to-cyan-400"
        />
        <StatCard
          index={1}
          label="Active Accounts"
          value={String(stats.active)}
          delta="Enabled access"
          icon={UserCheck}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Blocked Accounts"
          value={String(stats.blocked)}
          trend="down"
          delta="Restricted access"
          icon={ShieldAlert}
          accent="from-rose-500 to-orange-400"
        />
      </div>

      <DashCard title="All Staff Accounts" icon={Users} className="mt-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="user-search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="user-search"
                placeholder="Name, email, school..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>School</Label>
            <Select value={schoolFilter} onValueChange={setSchoolFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Schools" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Schools</SelectItem>
                {schools.map((sch) => (
                  <SelectItem key={sch._id} value={sch._id}>
                    {sch.schoolName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">School Admin</SelectItem>
                <SelectItem value="management">Management</SelectItem>
                <SelectItem value="attendance_cell">Attendance Cell</SelectItem>
                <SelectItem value="teacher">Teacher / Staff</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">User</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">School</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Role</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-muted-foreground">
                    Loading platform users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-muted-foreground">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-medium">{u.name}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                      {u.schoolDoc?.schoolName || '—'}
                    </td>
                    <td className="px-3 py-3 capitalize text-muted-foreground whitespace-nowrap">
                      {String(u.role || '').replace(/_/g, ' ')}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Badge variant={u.isblocked ? 'destructive' : 'outline'}>
                        {u.isblocked ? 'Blocked' : 'Active'}
                      </Badge>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {u.schoolDoc?._id && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            router.push(
                              `/super-admin/dashboard/schools/${u.schoolDoc!._id}/staff/${u._id}`
                            )
                          }
                        >
                          View
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && users.length > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <div className="text-sm text-muted-foreground">
              Page <span className="font-medium text-foreground">{pagination.page}</span> of{' '}
              <span className="font-medium text-foreground">
                {Math.max(pagination.totalPages, 1)}
              </span>{' '}
              ({pagination.total} users)
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchUsers(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchUsers(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
