'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Users, GraduationCap, Briefcase, BarChart3,
  Settings, TrendingUp, Award, DollarSign, Building2,
  FileText, PieChart as PieIcon, BookOpen, ArrowLeft, User
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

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
}

interface IClass {
  _id: string;
  className: string;
  section: string;
  staffId: IStaff; // Populated by backend
  createdAt: string;
}

export default function ManagementClassDetailPage() {
  const router = useRouter();
  const params = useParams();
  const classId = params.id as string;
  
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  
  const [classDetails, setClassDetails] = useState<IClass | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchClassAndProfile = async () => {
      const token = localStorage.getItem('managementToken');
      if (!token) {
        router.push('/login/management');
        return;
      }

      if (!classId) return;

      try {
        // Fetch Profile
        const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Management';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }

        // Fetch Class Details
        const classRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/class/${classId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (classRes.data?.classes) {
          setClassDetails(classRes.data.classes);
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

    fetchClassAndProfile();
  }, [router, classId]);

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
        title={classDetails ? `Class ${classDetails.className} - ${classDetails.section}` : "Class Details"}
        subtitle={classDetails ? "Manage class information and assignments" : "Loading..."}
        actions={
          <Button variant="outline" size="sm" onClick={() => router.push(`/management/dashboard/class`)}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Classes
          </Button>
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Loading class details...
        </div>
      ) : !classDetails ? (
        <div className="flex h-64 items-center justify-center text-destructive">
          Class not found.
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <DashCard title="Class Information">
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><BookOpen className="h-4 w-4" /> Class / Grade</span>
                <span className="font-medium">{classDetails.className}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><Building2 className="h-4 w-4" /> Section</span>
                <span className="font-medium">{classDetails.section}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">Date Created</span>
                <span className="font-medium">
                  {classDetails.createdAt ? format(new Date(classDetails.createdAt), 'PP') : '-'}
                </span>
              </div>
            </div>
          </DashCard>

          <DashCard title="Class Teacher">
            <div className="space-y-4">
              <div className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Teacher Name</div>
                  <div className="font-medium">{classDetails.staffId?.name || '-'}</div>
                </div>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{classDetails.staffId?.email || '-'}</span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">Designation</span>
                <span className="font-medium">{classDetails.staffId?.designation || '-'}</span>
              </div>
            </div>
          </DashCard>
        </div>
      )}
    </DashboardFrame>
  );
}
