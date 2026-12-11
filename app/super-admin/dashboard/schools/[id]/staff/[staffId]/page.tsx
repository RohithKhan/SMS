'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, School, CreditCard, Users, BarChart3,
  Activity, Settings, ArrowLeft, Mail, Phone, User, Calendar, Shield, MapPin, Building
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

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
  lastlogin?: string;
  createdBy?: string;
}

export default function StaffDetailPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.id as string;
  const staffId = params.staffId as string;
  
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  
  const [staff, setStaff] = useState<IStaff | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStaffAndProfile = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login/super-admin');
        return;
      }

      if (!staffId) return;

      try {
        // Fetch Profile
        const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Super Admin';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }

        // Fetch Staff Details
        const staffRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/get/staff/${staffId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (staffRes.data?.staff) {
          setStaff(staffRes.data.staff);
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
  }, [router, staffId]);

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
        title={staff ? staff.name : "Staff Details"}
        subtitle={staff ? `Role: ${staff.role}` : "Loading..."}
        actions={
          <Button variant="outline" size="sm" onClick={() => router.push(`/super-admin/dashboard/schools/${schoolId}/staff`)}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Staff List
          </Button>
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Loading staff details...
        </div>
      ) : !staff ? (
        <div className="flex h-64 items-center justify-center text-destructive">
          Staff not found.
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <DashCard title="General Information">
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><User className="h-4 w-4" /> Full Name</span>
                <span className="font-medium">{staff.name}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><Building className="h-4 w-4" /> Designation</span>
                <span className="font-medium">{staff.designation || '-'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><Shield className="h-4 w-4" /> Role</span>
                <span className="font-medium capitalize">{staff.role}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">Status</span>
                {staff.isblocked ? (
                  <Badge variant="destructive" className="bg-destructive/15 text-destructive hover:bg-destructive/15">
                    Blocked
                  </Badge>
                ) : (
                  <Badge variant="default" className="bg-chart-5/15 text-chart-5 hover:bg-chart-5/15">
                    Active
                  </Badge>
                )}
              </div>
            </div>
          </DashCard>

          <DashCard title="Contact Information">
            <div className="space-y-4">
              <div className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Email Address</div>
                  <div className="font-medium">{staff.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Phone Number</div>
                  <div className="font-medium">{staff.phone || '-'}</div>
                </div>
              </div>
            </div>
          </DashCard>

          <DashCard title="Account Activity">
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><Calendar className="h-4 w-4" /> Date Added</span>
                <span className="font-medium">
                  {staff.createdAt ? format(new Date(staff.createdAt), 'PP') : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><Activity className="h-4 w-4" /> Last Login</span>
                <span className="font-medium">
                  {staff.lastlogin ? format(new Date(staff.lastlogin), 'PPp') : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground flex items-center gap-2"><User className="h-4 w-4" /> Created By</span>
                <span className="font-medium">{staff.createdBy || '-'}</span>
              </div>
            </div>
          </DashCard>
        </div>
      )}
    </DashboardFrame>
  );
}
