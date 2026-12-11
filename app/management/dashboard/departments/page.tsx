'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  BookOpen,
  Briefcase,
  Building2,
  GraduationCap,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MANAGEMENT_NAV } from '@/components/dashboard/management/management-shared';
import { cn } from '@/lib/utils';

interface StaffMemberPreview {
  _id: string;
  name: string;
  email: string;
  role: string;
  isblocked: boolean;
}

interface StaffDepartment {
  name: string;
  roles: string[];
  totalStaff: number;
  activeStaff: number;
  blockedStaff: number;
  members: StaffMemberPreview[];
}

interface GradeDivision {
  grade: string;
  sectionsCount: number;
  sections: string[];
  totalStudents: number;
  assignedTeachers: number;
}

export default function ManagementDepartmentsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');

  const [staffDepartments, setStaffDepartments] = useState<StaffDepartment[]>([]);
  const [gradeDivisions, setGradeDivisions] = useState<GradeDivision[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem('managementToken');
    if (!token) {
      router.push('/login/management');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      setErrorMsg('');
      const [profileRes, deptRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/management/departments`, {
          headers,
          params: debouncedSearch ? { search: debouncedSearch } : undefined,
        }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Management';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      if (deptRes.data?.data) {
        setStaffDepartments(deptRes.data.data.staffDepartments || []);
        setGradeDivisions(deptRes.data.data.gradeDivisions || []);
      }
    } catch (error: any) {
      console.error('Failed to load departments', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('managementToken');
        router.push('/login/management');
      } else {
        setErrorMsg(error.response?.data?.message || 'Failed to load departments.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totals = useMemo(() => {
    const totalStaff = staffDepartments.reduce((acc, d) => acc + d.totalStaff, 0);
    const activeStaff = staffDepartments.reduce((acc, d) => acc + d.activeStaff, 0);
    const totalStudents = gradeDivisions.reduce((acc, g) => acc + g.totalStudents, 0);
    return {
      deptCount: staffDepartments.length,
      divisionCount: gradeDivisions.length,
      totalStaff,
      activeStaff,
      totalStudents,
    };
  }, [staffDepartments, gradeDivisions]);

  return (
    <DashboardFrame
      brandGradient="from-amber-500 to-orange-400"
      portalLabel="Management"
      navSections={MANAGEMENT_NAV}
      searchPlaceholder="Search departments, grades…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Departments & Divisions"
        subtitle="Staff functional units and academic grade groupings across the school"
        actions={
          <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
            <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          label="Staff Departments"
          value={String(totals.deptCount)}
          delta={`${totals.totalStaff} members`}
          icon={Briefcase}
          accent="from-amber-500 to-orange-400"
        />
        <StatCard
          index={1}
          label="Active Staff"
          value={String(totals.activeStaff)}
          delta="Across departments"
          icon={Users}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Grade Divisions"
          value={String(totals.divisionCount)}
          delta="Academic levels"
          icon={Building2}
          accent="from-orange-500 to-amber-400"
        />
        <StatCard
          index={3}
          label="Enrolled Students"
          value={String(totals.totalStudents)}
          delta="Grouped by grade"
          icon={GraduationCap}
          accent="from-sky-500 to-indigo-400"
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search department, role, grade..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-4 space-y-6">
        <DashCard
          title="Staff Departments"
          subtitle="Grouped by designation or staff role"
          icon={Briefcase}
        >
          {isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Loading departments...
            </p>
          ) : staffDepartments.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No staff departments found.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {staffDepartments.map((dept) => (
                <div
                  key={dept.name}
                  className="flex flex-col justify-between rounded-xl border border-border bg-surface-2 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-medium capitalize">{dept.name.replace(/_/g, ' ')}</h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {dept.activeStaff} active · {dept.blockedStaff} blocked
                        </p>
                      </div>
                      <Badge variant="secondary">{dept.totalStaff} staff</Badge>
                    </div>

                    <div className="mt-3 space-y-1.5 border-t border-border/60 pt-3">
                      {dept.members.map((m) => (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => router.push(`/management/dashboard/staff/${m._id}`)}
                          className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs transition-colors hover:bg-accent"
                        >
                          <span className="truncate font-medium">{m.name}</span>
                          <span className="ml-2 shrink-0 text-[11px] capitalize text-muted-foreground">
                            {m.role.replace(/_/g, ' ')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashCard>

        <DashCard
          title="Academic Grade Divisions"
          subtitle="Classes grouped by grade level"
          icon={BookOpen}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 font-medium">Grade / Class</th>
                  <th className="pb-3 font-medium">Sections</th>
                  <th className="pb-3 font-medium">Assigned Teachers</th>
                  <th className="pb-3 font-medium text-right">Students</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      Loading grade divisions...
                    </td>
                  </tr>
                ) : gradeDivisions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      No grade divisions found.
                    </td>
                  </tr>
                ) : (
                  gradeDivisions.map((div) => (
                    <tr
                      key={div.grade}
                      className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                    >
                      <td className="py-3 font-medium">{div.grade}</td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1">
                          {div.sections.map((sec) => (
                            <Badge key={`${div.grade}-${sec}`} variant="outline">
                              {sec}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {div.assignedTeachers} / {div.sectionsCount} sections
                      </td>
                      <td className="py-3 text-right font-semibold">{div.totalStudents}</td>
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
