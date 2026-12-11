'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, School, CreditCard, Users, BarChart3,
  Activity, Settings, ArrowLeft, Search, ShieldAlert, User
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CreateStaffSheet } from '@/components/dashboard/create-staff-sheet';

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/super-admin/dashboard' },
      { label: 'Schools', icon: School, href: '/super-admin/dashboard/schools' },
      { label: 'Subscriptions', icon: CreditCard, href: '/super-admin/dashboard/subscriptions' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Platform Users', icon: Users, href: '/super-admin/dashboard/users' },
      { label: 'Analytics', icon: BarChart3, href: '/super-admin/dashboard/analytics' },
      { label: 'System Monitoring', icon: Activity, href: '/super-admin/dashboard/monitoring' },
      { label: 'Settings', icon: Settings, href: '/super-admin/dashboard/settings' },
    ],
  },
];

interface IStaff {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  designation?: string;
  isblocked: boolean;
  createdAt: string;
}

export default function SchoolStaffPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.id as string;
  
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  
  const [staffList, setStaffList] = useState<IStaff[]>([]);
  const [schoolName, setSchoolName] = useState('Loading...');
  const [isLoading, setIsLoading] = useState(true);
  
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const fetchStaffAndProfile = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login/super-admin');
        return;
      }

      if (!schoolId) return;

      try {
        setIsLoading(true);
        // Fetch Profile
        const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Super Admin';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }

        // Fetch School info (just to get the name)
        const schoolRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/get/school/${schoolId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (schoolRes.data?.school) {
          setSchoolName(schoolRes.data.school.schoolName);
        }

        // Fetch Staff List
        const staffRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/get/all/staff/${schoolId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (staffRes.data?.staff) {
          setStaffList(staffRes.data.staff);
        }
      } catch (error) {
        console.error('Failed to fetch data', error);
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('adminToken');
          router.push('/login/super-admin');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchStaffAndProfile();
  }, [router, schoolId, refresh]);

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={NAV}
      searchPlaceholder="Search staff members…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title={`${schoolName} - Staff`}
        subtitle="Manage administrative and teaching staff for this school"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push(`/super-admin/dashboard/schools/${schoolId}`)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to School
            </Button>
            <Button size="sm" onClick={() => setIsStaffSheetOpen(true)}>
              <User className="mr-1.5 h-4 w-4" /> Add Staff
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

      <DashCard title="Staff Directory" className="mt-4">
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
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">No staff found for this school.</td>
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
                      <Button variant="outline" size="sm" onClick={() => router.push(`/super-admin/dashboard/schools/${schoolId}/staff/${s._id}`)}>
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

      <CreateStaffSheet
        open={isStaffSheetOpen}
        onOpenChange={setIsStaffSheetOpen}
        schoolId={schoolId}
        schoolName={schoolName}
        onSuccess={() => setRefresh(prev => prev + 1)}
      />
    </DashboardFrame>
  );
}
