'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Users, GraduationCap, Briefcase, BarChart3,
  Settings, TrendingUp, Award, DollarSign, Building2,
  Plus, Download, FileText, PieChart as PieIcon, BookOpen,
  Search, ShieldCheck, Mail, ArrowRight
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CreateManagementStaffSheet } from '@/components/dashboard/management/create-management-staff-sheet';

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/management/dashboard' },
      { label: 'Classes', icon: BookOpen, href: '/management/dashboard/class' },
      { label: 'Students', icon: GraduationCap, href: '/management/dashboard/student' },
      { label: 'Staff', icon: Users, href: '/management/dashboard/staff' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Departments', icon: Briefcase, href: '/management/dashboard/departments' },
      { label: 'Reports', icon: FileText, href: '/management/dashboard/reports' },
      { label: 'Settings', icon: Settings, href: '/management/dashboard/settings' },
    ],
  },
];

interface IStaff {
  _id: string;
  name: string;
  email: string;
  role: string;
  designation?: string;
  isblocked: boolean;
}

export default function ManagementStaffPage() {
  const router = useRouter();
  
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  
  const [staffList, setStaffList] = useState<IStaff[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const fetchStaffData = useCallback(async () => {
    const token = localStorage.getItem('managementToken');
    if (!token) return;

    try {
      setIsLoading(true);
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/staff`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { search: searchQuery }
      });
      if (res.data?.staff) {
        setStaffList(res.data.staff);
      }
    } catch (error) {
      console.error('Failed to fetch staff data', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('managementToken');
        router.push('/login/management');
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, router]);

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('managementToken');
      if (!token) {
        router.push('/login/management');
        return;
      }
      try {
        const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Management';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }
      } catch (error) {
        console.error('Failed to fetch profile', error);
      }
    };
    fetchProfile();
    fetchStaffData();
  }, [router, fetchStaffData]);

  // Handle Search on Enter
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStaffData();
  };

  return (
    <DashboardFrame
      brandGradient="from-amber-500 to-orange-400"
      portalLabel="Management"
      navSections={NAV}
      searchPlaceholder="Search classes, staff…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Staff Directory"
        subtitle="Manage institution-wide staff members and roles"
        actions={
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setIsStaffSheetOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Staff
            </Button>
          </div>
        }
      />

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search staff members..." 
            className="pl-9" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="hidden" />
        </form>
      </div>

      <DashCard title="All Staff" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted-foreground">Loading staff...</td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted-foreground">No staff members found.</td>
                </tr>
              ) : (
                staffList.map((s) => (
                  <tr key={s._id} className="border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium shrink-0">
                          {s.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium">{s.name}</div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Mail className="h-3 w-3" /> {s.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <span className="capitalize">{s.role.replace('_', ' ')}</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${!s.isblocked ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'}`}>
                        {!s.isblocked ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => router.push(`/management/dashboard/staff/${s._id}`)}>
                        <ArrowRight className="h-4 w-4" />
                        <span className="sr-only">View Details</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DashCard>

      <CreateManagementStaffSheet
        open={isStaffSheetOpen}
        onOpenChange={setIsStaffSheetOpen}
        onSuccess={() => fetchStaffData()}
      />
    </DashboardFrame>
  );
}
