'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Building2,
  GraduationCap,
  Percent,
  Plus,
  RefreshCw,
  School,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { AddSchoolSheet } from '@/components/dashboard/add-school-sheet';
import { CreateStaffSheet } from '@/components/dashboard/create-staff-sheet';
import { getSuperAdminNav } from '@/components/dashboard/super-admin/super-admin-shared';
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
import { cn } from '@/lib/utils';

interface SchoolAnalyticsRow {
  _id: string;
  schoolName: string;
  schoolCode: string;
  schoolType: string;
  status: string;
  city?: string;
  state?: string;
  studentCount: number;
  staffCount: number;
  classCount: number;
  attendanceRate: number;
  modules?: Record<string, boolean>;
}

export default function SchoolsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  const [isAddSchoolOpen, setIsAddSchoolOpen] = useState(false);
  const [schools, setSchools] = useState<SchoolAnalyticsRow[]>([]);
  const [overview, setOverview] = useState({
    totalSchools: 0,
    activeSchools: 0,
    totalStudents: 0,
    totalStaff: 0,
    platformAttendanceRate: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<{ id: string; name: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchProfileAndSchools = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/login/super-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const params: Record<string, string> = {};
    if (typeFilter !== 'all') params.schoolType = typeFilter;
    if (statusFilter !== 'all') params.status = statusFilter;

    try {
      setIsLoading(true);
      const [profileRes, analyticsRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/dashboard/analytics`, {
          headers,
          params,
        }),
      ]);

      const user =
        profileRes.data.admin ||
        profileRes.data.user ||
        profileRes.data.existingUser ||
        profileRes.data;
      if (user && user.name) {
        setProfileName(user.name);
        const nameParts = user.name.trim().split(' ');
        const initials =
          nameParts.length > 1
            ? nameParts[0][0] + nameParts[1][0]
            : user.name.substring(0, 2);
        setProfileInitials(initials.toUpperCase());
      } else if (user && user.email) {
        setProfileName(user.email);
        setProfileInitials(user.email.substring(0, 2).toUpperCase());
      }

      if (analyticsRes.data?.data) {
        setSchools(analyticsRes.data.data.schoolBreakdown || []);
        setOverview(
          analyticsRes.data.data.overview || {
            totalSchools: 0,
            activeSchools: 0,
            totalStudents: 0,
            totalStaff: 0,
            platformAttendanceRate: 0,
          }
        );
      }
    } catch (error) {
      console.error('Failed to fetch schools', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/login/super-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, typeFilter, statusFilter]);

  useEffect(() => {
    fetchProfileAndSchools();
  }, [fetchProfileAndSchools]);

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (s) =>
        s.schoolName?.toLowerCase().includes(q) ||
        s.schoolCode?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q)
    );
  }, [schools, searchQuery]);

  const navSections = useMemo(
    () => getSuperAdminNav(overview.totalSchools),
    [overview.totalSchools]
  );

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={navSections}
      searchPlaceholder="Search schools, subscriptions, users…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Schools & Network Analytics"
        subtitle="Inspect institution metrics, enrollment, staff counts, and attendance across all schools"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={fetchProfileAndSchools} disabled={isLoading}>
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setIsAddSchoolOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add School
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Total Schools"
          value={String(overview.totalSchools)}
          delta={`${overview.activeSchools} active`}
          icon={School}
          accent="from-blue-500 to-cyan-400"
        />
        <StatCard
          index={1}
          label="Enrolled Students"
          value={String(overview.totalStudents)}
          delta="Across filtered schools"
          icon={GraduationCap}
          accent="from-cyan-500 to-blue-400"
        />
        <StatCard
          index={2}
          label="Total Staff"
          value={String(overview.totalStaff)}
          delta="Platform personnel"
          icon={Users}
          accent="from-indigo-500 to-blue-400"
        />
        <StatCard
          index={3}
          label="Avg Attendance"
          value={`${overview.platformAttendanceRate}%`}
          delta="Network rate"
          icon={Percent}
          accent="from-emerald-500 to-teal-400"
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by school name, code, city..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="private">Private</SelectItem>
              <SelectItem value="govt">Government</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <DashCard
        title="All Schools"
        subtitle="Click any school to inspect full details and school-level analytics"
        icon={Building2}
        className="mt-4"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-3 pr-3 font-medium whitespace-nowrap">Code</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">School</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Type</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Classes</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Students</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Staff</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Attendance</th>
                <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-muted-foreground">
                    Loading schools...
                  </td>
                </tr>
              ) : filteredSchools.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-muted-foreground">
                    No schools found.
                  </td>
                </tr>
              ) : (
                filteredSchools.map((s) => (
                  <tr
                    key={s._id}
                    className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                  >
                    <td className="py-3 pr-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {s.schoolCode}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="font-medium">{s.schoolName}</div>
                      <div className="text-xs text-muted-foreground">{s.city || '—'}</div>
                    </td>
                    <td className="px-3 py-3 capitalize text-muted-foreground whitespace-nowrap">
                      {s.schoolType}
                    </td>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">{s.classCount}</td>
                    <td className="px-3 py-3 font-medium whitespace-nowrap">{s.studentCount}</td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">{s.staffCount}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Badge variant="secondary">{s.attendanceRate}%</Badge>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className={cn(
                          'capitalize',
                          String(s.status).toLowerCase() === 'active'
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                        )}
                      >
                        {s.status}
                      </Badge>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/super-admin/dashboard/schools/${s._id}`)}
                        >
                          Analytics
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedSchool({ id: s._id, name: s.schoolName });
                            setIsStaffSheetOpen(true);
                          }}
                        >
                          <UserPlus className="mr-1.5 h-4 w-4" /> Staff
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

      <AddSchoolSheet
        open={isAddSchoolOpen}
        onOpenChange={setIsAddSchoolOpen}
        onSuccess={fetchProfileAndSchools}
      />

      {selectedSchool && (
        <CreateStaffSheet
          open={isStaffSheetOpen}
          onOpenChange={setIsStaffSheetOpen}
          schoolId={selectedSchool.id}
          schoolName={selectedSchool.name}
          onSuccess={fetchProfileAndSchools}
        />
      )}
    </DashboardFrame>
  );
}
