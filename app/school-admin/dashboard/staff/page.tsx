'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Search, ShieldBan, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CreateSchoolStaffSheet } from '@/components/dashboard/school-admin/create-school-staff-sheet';
import { SCHOOL_ADMIN_NAV } from '@/components/dashboard/school-admin/school-admin-shared';

interface IStaff {
  _id: string;
  name: string;
  email: string;
  role: string;
  designation?: string;
  isblocked?: boolean;
}

export default function SchoolStaffPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');

  const [staffList, setStaffList] = useState<IStaff[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const fetchStaffAndProfile = useCallback(async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, staffRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/get/all/staff`, {
          headers,
          params: {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(roleFilter !== 'ALL' ? { role: roleFilter } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          },
        }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Admin';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }
      setStaffList(staffRes.data?.staff || []);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, search, roleFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchStaffAndProfile();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchStaffAndProfile, refresh]);

  const handleToggleBlock = async (id: string) => {
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/school/staff/${id}/block`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRefresh((r) => r + 1);
    } catch (err) {
      console.error('Failed to update staff status', err);
    }
  };

  const activeCount = staffList.filter((s) => !s.isblocked).length;
  const blockedCount = staffList.filter((s) => s.isblocked).length;

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search staff…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Staff Directory"
        subtitle="Manage all teachers, coordinators, and administrative staff"
        actions={
          <Button size="sm" onClick={() => setIsStaffSheetOpen(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Add Staff
          </Button>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label="Listed Staff"
          value={String(staffList.length)}
          delta="Matching filters"
          icon={Users}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Active Accounts"
          value={String(activeCount)}
          delta="Enabled access"
          icon={ShieldCheck}
          accent="from-teal-500 to-cyan-400"
        />
        <StatCard
          index={2}
          label="Blocked Accounts"
          value={String(blockedCount)}
          delta="Suspended access"
          trend={blockedCount > 0 ? 'down' : 'up'}
          icon={ShieldBan}
          accent="from-rose-500 to-orange-400"
        />
      </div>

      <DashCard title="All Staff" subtitle="Database search by name, email, role, or designation">
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, role…"
              className="pl-9"
            />
          </div>

          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              <SelectItem value="teacher">Teacher</SelectItem>
              <SelectItem value="staff">Staff</SelectItem>
              <SelectItem value="attendance_cell">Attendance Cell</SelectItem>
              <SelectItem value="examination_cell">Examination Cell</SelectItem>
              <SelectItem value="management">Management</SelectItem>
              <SelectItem value="admin">School Admin</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="BLOCKED">Blocked</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Designation</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Loading staff members…
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    No staff found matching your filter.
                  </td>
                </tr>
              ) : (
                staffList.map((s) => (
                  <tr
                    key={s._id}
                    className="border-b border-border/50 transition-colors last:border-0 hover:bg-muted/50"
                  >
                    <td className="py-3 font-medium">{s.name}</td>
                    <td className="py-3 text-muted-foreground">{s.email}</td>
                    <td className="py-3 capitalize text-muted-foreground">
                      {s.role.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 text-muted-foreground">{s.designation || '—'}</td>
                    <td className="py-3">
                      {s.isblocked ? (
                        <Badge variant="destructive" className="bg-destructive/15 text-destructive">
                          Blocked
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          Active
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleBlock(s._id)}
                        >
                          {s.isblocked ? 'Unblock' : 'Block'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/school-admin/dashboard/staff/${s._id}`)}
                        >
                          View
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DashCard>

      <CreateSchoolStaffSheet
        open={isStaffSheetOpen}
        onOpenChange={setIsStaffSheetOpen}
        onSuccess={() => setRefresh((prev) => prev + 1)}
      />
    </DashboardFrame>
  );
}
