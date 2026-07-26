'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, Wallet,
  BarChart3, Settings, CalendarCheck, Megaphone, CalendarDays,
  Plus, Search, UserPlus
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CreateSchoolStaffSheet } from '@/components/dashboard/school-admin/create-school-staff-sheet';

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/school-admin/dashboard' },
      { label: 'Students', icon: GraduationCap, href: '#' },
      { label: 'Staff', icon: Users, href: '/school-admin/dashboard/staff' },
    ],
  },
  {
    label: 'Manage',
    items: [
      { label: 'Academics', icon: BookOpen, href: '#' },
      { label: 'Finances', icon: Wallet, href: '#' },
      { label: 'Attendance', icon: CalendarCheck, href: '#' },
      { label: 'Timetable', icon: CalendarDays, href: '#' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Announcements', icon: Megaphone, href: '#' },
      { label: 'Reports', icon: BarChart3, href: '#' },
      { label: 'Settings', icon: Settings, href: '#' },
    ],
  },
];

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
  const [isLoading, setIsLoading] = useState(true);
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const fetchStaffAndProfile = async () => {
      const token = localStorage.getItem('schoolToken');
      if (!token) {
        router.push('/login/school-admin');
        return;
      }

      try {
        setIsLoading(true);
        // Fetch Profile
        const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Admin';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }

        // Fetch Staff List
        const staffRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/school/get/all/staff`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (staffRes.data?.staff) {
          setStaffList(staffRes.data.staff);
        }
      } catch (error) {
        console.error('Failed to fetch data', error);
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('schoolToken');
          router.push('/login/school-admin');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchStaffAndProfile();
  }, [router, refresh]);

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={NAV}
      searchPlaceholder="Search staff, students…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Staff Directory"
        subtitle="Manage all teachers and administrative staff"
        actions={
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setIsStaffSheetOpen(true)}>
              <UserPlus className="mr-1.5 h-4 w-4" /> Add Staff
            </Button>
          </div>
        }
      />

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search staff by name or email..." className="pl-9" />
        </div>
      </div>

      <DashCard title="All Staff" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Designation</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">Loading staff members...</td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">No staff found.</td>
                </tr>
              ) : (
                staffList.map((s) => (
                  <tr key={s._id} className="border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 font-medium">{s.name}</td>
                    <td className="py-3 text-muted-foreground">{s.email}</td>
                    <td className="py-3 capitalize text-muted-foreground">{s.role}</td>
                    <td className="py-3 text-muted-foreground">{s.designation || '-'}</td>
                    <td className="py-3">
                      {s.isblocked ? (
                        <Badge variant="destructive" className="bg-destructive/15 text-destructive hover:bg-destructive/15">
                          Blocked
                        </Badge>
                      ) : (
                        <Badge variant="default" className="bg-chart-5/15 text-chart-5 hover:bg-chart-5/15">
                          Active
                        </Badge>
                      )}
                    </td>
                    <td className="py-3">
                      <Button variant="outline" size="sm" onClick={() => router.push(`/school-admin/dashboard/staff/${s._id}`)}>
                        View
                      </Button>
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
        onSuccess={() => setRefresh(prev => prev + 1)}
      />
    </DashboardFrame>
  );
}
