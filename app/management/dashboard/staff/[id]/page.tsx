'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Users, GraduationCap, Briefcase, BarChart3,
  Settings, TrendingUp, Award, DollarSign, Building2,
  FileText, PieChart as PieIcon, BookOpen, ArrowLeft, Mail,
  ShieldCheck, Phone, MapPin, Calendar, Clock, Lock
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';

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

export default function ManagementStaffDetailPage() {
  const router = useRouter();
  const params = useParams();
  const staffId = params.id as string;
  
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  
  const [staffDetails, setStaffDetails] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStaffAndProfile = async () => {
      const token = localStorage.getItem('managementToken');
      if (!token) {
        router.push('/login/management');
        return;
      }

      if (!staffId) return;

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

        // Fetch Staff Details
        const staffRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/staff/${staffId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (staffRes.data?.staff) {
          setStaffDetails(staffRes.data.staff);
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

    fetchStaffAndProfile();
  }, [router, staffId]);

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
        title={staffDetails ? `Staff Profile: ${staffDetails.name}` : "Staff Details"}
        subtitle={staffDetails ? "View and manage staff member information" : "Loading..."}
        actions={
          <Button variant="outline" size="sm" onClick={() => router.push(`/management/dashboard/staff`)}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Staff
          </Button>
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Loading staff details...
        </div>
      ) : !staffDetails ? (
        <div className="flex h-64 items-center justify-center text-destructive">
          Staff member not found.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* General Info Card */}
          <DashCard title="General Information" className="lg:col-span-2">
            <div className="flex items-center gap-6 mb-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-orange-400 text-3xl font-semibold text-white shadow-inner">
                {staffDetails.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-2xl font-bold tracking-tight text-foreground">{staffDetails.name}</h3>
                <div className="flex items-center gap-2 text-muted-foreground mt-1">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span className="capitalize font-medium text-foreground">{staffDetails.role.replace('_', ' ')}</span>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 mt-8">
              <div className="space-y-1">
                <span className="text-xs font-medium uppercase text-muted-foreground">Status</span>
                <div className="flex items-center gap-2">
                  <div className={`h-2.5 w-2.5 rounded-full ${!staffDetails.isblocked ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className="font-medium capitalize">{!staffDetails.isblocked ? 'Active' : 'Blocked'}</span>
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-medium uppercase text-muted-foreground">Designation</span>
                <div className="font-medium">{staffDetails.designation || 'Not specified'}</div>
              </div>
            </div>
          </DashCard>

          {/* Contact & Security Card */}
          <DashCard title="Contact & Security">
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm font-medium">Email Address</div>
                  <div className="text-sm text-muted-foreground">{staffDetails.email}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm font-medium">Account Access</div>
                  <div className="text-sm text-muted-foreground">
                    {staffDetails.isblocked ? 'Blocked' : 'Active'}
                  </div>
                </div>
              </div>
            </div>
          </DashCard>
        </div>
      )}
    </DashboardFrame>
  );
}
