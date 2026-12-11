'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Users, GraduationCap, Briefcase, BarChart3,
  Settings, TrendingUp, Award, DollarSign, Building2,
  Plus, Download, FileText, PieChart as PieIcon, BookOpen,
  Search
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CreateClassSheet } from '@/components/dashboard/management/create-class-sheet';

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

interface IClass {
  _id: string;
  className: string;
  section: string;
  staffId: {
    _id: string;
    name: string;
    email: string;
  };
}

export default function ManagementClassPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  
  const [classList, setClassList] = useState<IClass[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isClassSheetOpen, setIsClassSheetOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('managementToken');
      if (!token) {
        router.push('/login/management');
        return;
      }

      try {
        setIsLoading(true);
        // Fetch Profile
        const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Management';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }

        // Fetch Classes List
        const classRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/class`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (classRes.data?.classes) {
          setClassList(classRes.data.classes);
        }
      } catch (error) {
        console.error('Failed to fetch data', error);
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('managementToken');
          router.push('/login/management');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [router, refresh]);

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
        title="Class Directory"
        subtitle="Manage all classes and their assigned teachers"
        actions={
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setIsClassSheetOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Class
            </Button>
          </div>
        }
      />

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search classes..." className="pl-9" />
        </div>
      </div>

      <DashCard title="All Classes" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">Class Name</th>
                <th className="pb-3 font-medium">Section</th>
                <th className="pb-3 font-medium">Class Teacher</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-muted-foreground">Loading classes...</td>
                </tr>
              ) : classList.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-muted-foreground">No classes found.</td>
                </tr>
              ) : (
                classList.map((c) => (
                  <tr key={c._id} className="border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 font-medium">{c.className}</td>
                    <td className="py-3 text-muted-foreground">{c.section}</td>
                    <td className="py-3 text-muted-foreground">{c.staffId?.name || 'Unassigned'}</td>
                    <td className="py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => router.push(`/management/dashboard/class/${c._id}`)}>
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

      <CreateClassSheet
        open={isClassSheetOpen}
        onOpenChange={setIsClassSheetOpen}
        onSuccess={() => setRefresh(prev => prev + 1)}
      />
    </DashboardFrame>
  );
}
