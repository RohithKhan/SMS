'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { BookOpen, CalendarCheck, ClipboardList, GraduationCap, Search, Users } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { STAFF_NAV, type IStaffClassItem } from '@/components/dashboard/staff/staff-shared';

export default function StaffClassesPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Educator');
  const [profileInitials, setProfileInitials] = useState('ED');
  const [classes, setClasses] = useState<IStaffClassItem[]>([]);
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchClasses = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) {
      router.push('/login/staff');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      setErrorMsg('');

      const [profileRes, classesRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/classes`, {
          headers,
          params: {
            scope,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
      ]);

      if (profileRes.data?.staff) {
        const name = profileRes.data.staff.name || 'Educator';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      setClasses(classesRes.data?.classes || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('staffToken');
        router.push('/login/staff');
        return;
      }
      setErrorMsg(err.response?.data?.message || 'Failed to load classes');
    } finally {
      setIsLoading(false);
    }
  }, [router, scope, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClasses();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchClasses]);

  const assignedCount = classes.filter((c) => c.isAssignedToMe).length;
  const totalStudents = classes.reduce((s, c) => s + (c.studentCount || 0), 0);
  const totalAssignments = classes.reduce((s, c) => s + (c.activeAssignmentsCount || 0), 0);

  return (
    <DashboardFrame
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={STAFF_NAV}
      searchPlaceholder="Search classes…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Classes & Sections"
        subtitle="Manage assigned homerooms and view all school sections"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={scope === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setScope('all')}
            >
              All School
            </Button>
            <Button
              variant={scope === 'mine' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setScope('mine')}
            >
              Assigned to Me
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label="Listed Classes"
          value={String(classes.length)}
          delta={`${assignedCount} assigned to you`}
          icon={BookOpen}
          accent="from-teal-500 to-cyan-400"
        />
        <StatCard
          index={1}
          label="Total Students"
          value={String(totalStudents)}
          delta="Across listed classes"
          icon={Users}
          accent="from-cyan-500 to-teal-400"
        />
        <StatCard
          index={2}
          label="Active Assignments"
          value={String(totalAssignments)}
          delta="Open coursework"
          icon={ClipboardList}
          accent="from-emerald-500 to-teal-400"
        />
      </div>

      <DashCard title="Class Directory" subtitle="Database-backed class & roll-call overview" icon={BookOpen}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by class name, section, or teacher…"
              className="pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading classes…</div>
        ) : classes.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No classes matched your filter.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {classes.map((cls) => (
              <div
                key={cls._id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface-2 p-4 transition-colors hover:border-teal-500/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold">
                        {cls.className} — Section {cls.section}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Teacher: {cls.teacher?.name || 'Unassigned'}
                      </p>
                    </div>
                    {cls.isAssignedToMe && (
                      <Badge className="bg-teal-500/15 text-teal-600 dark:text-teal-400">
                        My Class
                      </Badge>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-border/70 bg-card p-3 text-center text-xs">
                    <div>
                      <p className="font-semibold text-foreground">{cls.studentCount}</p>
                      <p className="text-[11px] text-muted-foreground">Students</p>
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">
                        {cls.todayPresentCount}/{cls.todayMarkedCount}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Present Today</p>
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{cls.activeAssignmentsCount}</p>
                      <p className="text-[11px] text-muted-foreground">Assignments</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => router.push(`/staff/attendance?classId=${cls._id}`)}
                  >
                    <CalendarCheck className="mr-1 h-3.5 w-3.5" /> Attendance
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => router.push(`/staff/students?classId=${cls._id}`)}
                  >
                    <GraduationCap className="mr-1 h-3.5 w-3.5" /> Students
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
