'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, School, CreditCard, Users, BarChart3,
  Activity, Settings, Plus, Search, Filter, UserPlus
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { AddSchoolSheet } from '@/components/dashboard/add-school-sheet';
import { CreateStaffSheet } from '@/components/dashboard/create-staff-sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/super-admin/dashboard' },
      { label: 'Schools', icon: School, href: '/super-admin/dashboard/schools' },
      { label: 'Subscriptions', icon: CreditCard, href: '#' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Platform Users', icon: Users, href: '#' },
      { label: 'Reports', icon: BarChart3, href: '#' },
      { label: 'System Monitoring', icon: Activity, href: '#' },
      { label: 'Settings', icon: Settings, href: '#' },
    ],
  },
];

export default function SchoolsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  const [isAddSchoolOpen, setIsAddSchoolOpen] = useState(false);
  const [schools, setSchools] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<{ id: string, name: string } | null>(null);

  const fetchProfileAndSchools = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/login/super-admin');
      return;
    }
    
    try {
      setIsLoading(true);
      // Fetch Profile
      const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const user = profileRes.data.admin || profileRes.data.user || profileRes.data.existingUser || profileRes.data;
      if (user && user.name) {
        setProfileName(user.name);
        const nameParts = user.name.trim().split(' ');
        const initials = nameParts.length > 1 
          ? nameParts[0][0] + nameParts[1][0] 
          : user.name.substring(0, 2);
        setProfileInitials(initials.toUpperCase());
      } else if (user && user.email) {
        setProfileName(user.email);
        setProfileInitials(user.email.substring(0, 2).toUpperCase());
      }

      // Fetch Schools
      const schoolsRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/all/schools`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (schoolsRes.data.schools) {
        setSchools(schoolsRes.data.schools);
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

  useEffect(() => {
    fetchProfileAndSchools();
  }, [router]);

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={NAV}
      searchPlaceholder="Search schools, subscriptions, users…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Schools"
        subtitle="Manage all onboarded institutions across the network"
        actions={
          <>
            <Button variant="outline" size="sm"><Filter className="mr-1.5 h-4 w-4" /> Filter</Button>
            <Button size="sm" onClick={() => setIsAddSchoolOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add School</Button>
          </>
        }
      />

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by school name or code..." className="pl-9" />
        </div>
      </div>

      <DashCard title="All Schools" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">School Code</th>
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">City</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">Loading schools...</td>
                </tr>
              ) : schools.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">No schools found.</td>
                </tr>
              ) : (
                schools.map((s) => (
                  <tr key={s._id} className="border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 font-mono text-xs text-muted-foreground">{s.schoolCode}</td>
                    <td className="py-3 font-medium">{s.schoolName}</td>
                    <td className="py-3 capitalize text-muted-foreground">{s.schoolType}</td>
                    <td className="py-3 text-muted-foreground">{s.address?.city || '-'}</td>
                    <td className="py-3">
                      <Badge variant={s.status === 'active' ? 'default' : 'secondary'} className={s.status === 'active' ? 'bg-chart-5/15 text-chart-5 hover:bg-chart-5/15' : ''}>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => router.push(`/super-admin/dashboard/schools/${s._id}`)}>View</Button>
                        <Button variant="secondary" size="sm" onClick={() => { setSelectedSchool({ id: s._id, name: s.schoolName }); setIsStaffSheetOpen(true); }}>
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
        onSuccess={() => {
          fetchProfileAndSchools();
        }}
      />

      {selectedSchool && (
        <CreateStaffSheet
          open={isStaffSheetOpen}
          onOpenChange={setIsStaffSheetOpen}
          schoolId={selectedSchool.id}
          schoolName={selectedSchool.name}
        />
      )}
    </DashboardFrame>
  );
}
