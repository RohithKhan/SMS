'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, School, CreditCard, Users, BarChart3,
  Activity, Settings, ArrowLeft, MapPin, Phone, Mail, User, CheckCircle2, XCircle, Edit, UserPlus
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UpdateSchoolSheet } from '@/components/dashboard/update-school-sheet';
import { CreateStaffSheet } from '@/components/dashboard/create-staff-sheet';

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

interface ISchool {
  _id: string;
  schoolName: string;
  schoolCode: string;
  schoolType: string;
  address: {
    addressline1: string;
    addressline2: string;
    city: string;
    district: string;
    state: string;
    pincode: number;
  };
  contact: {
    name: string;
    phone: number;
    email: string;
  };
  modules: {
    attendance: boolean;
    fees: boolean;
    examination: boolean;
    notice: boolean;
    parent: boolean;
  };
  status: string;
  admin: {
    id: string;
    name: string;
  };
}

export default function SchoolDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  
  const [school, setSchool] = useState<ISchool | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [isStaffSheetOpen, setIsStaffSheetOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const fetchSchoolAndProfile = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login/super-admin');
        return;
      }

      if (!id) return;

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

        // Fetch School Details
        const schoolRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/get/school/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (schoolRes.data?.school) {
          setSchool(schoolRes.data.school);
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

    fetchSchoolAndProfile();
  }, [router, id, refresh]);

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
        title={school ? school.schoolName : "School Details"}
        subtitle={school ? `Code: ${school.schoolCode}` : "Loading..."}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/super-admin/dashboard/schools')}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Schools
            </Button>
            <Button variant="secondary" size="sm" onClick={() => router.push(`/super-admin/dashboard/schools/${id}/staff`)}>
              <Users className="mr-1.5 h-4 w-4" /> Staff Directory
            </Button>
            <Button size="sm" onClick={() => setIsUpdateOpen(true)}>
              <Edit className="mr-1.5 h-4 w-4" /> Update
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Loading school details...
        </div>
      ) : !school ? (
        <div className="flex h-64 items-center justify-center text-destructive">
          School not found.
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <DashCard title="General Information">
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={school.status === 'active' ? 'default' : 'secondary'} className={school.status === 'active' ? 'bg-chart-5/15 text-chart-5 hover:bg-chart-5/15' : ''}>
                  {school.status}
                </Badge>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">Type</span>
                <span className="font-medium capitalize">{school.schoolType}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">Admin Name</span>
                <span className="font-medium">{school.admin?.name || '-'}</span>
              </div>
            </div>
          </DashCard>

          <DashCard title="Contact Details">
            <div className="space-y-4">
              <div className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Contact Person</div>
                  <div className="font-medium">{school.contact?.name || '-'}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Phone</div>
                  <div className="font-medium">{school.contact?.phone || '-'}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Email</div>
                  <div className="font-medium">{school.contact?.email || '-'}</div>
                </div>
              </div>
            </div>
          </DashCard>

          <DashCard title="Address">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 mt-1 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="space-y-1">
                <div className="font-medium">{school.address?.addressline1}</div>
                {school.address?.addressline2 && <div className="text-sm text-muted-foreground">{school.address.addressline2}</div>}
                <div className="text-sm text-muted-foreground">
                  {school.address?.city}, {school.address?.district}
                </div>
                <div className="text-sm text-muted-foreground">
                  {school.address?.state} - {school.address?.pincode}
                </div>
              </div>
            </div>
          </DashCard>

          <DashCard title="Enabled Modules">
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(school.modules || {}).map(([key, value]) => (
                <div key={key} className="flex items-center gap-2">
                  {value ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground/30" />
                  )}
                  <span className={`capitalize ${value ? 'font-medium' : 'text-muted-foreground line-through'}`}>{key}</span>
                </div>
              ))}
            </div>
          </DashCard>
        </div>
      )}
      
      {school && (
        <UpdateSchoolSheet 
          open={isUpdateOpen} 
          onOpenChange={setIsUpdateOpen}
          school={school}
          onSuccess={() => {
            setRefresh(prev => prev + 1);
          }}
        />
      )}

      {school && (
        <CreateStaffSheet
          open={isStaffSheetOpen}
          onOpenChange={setIsStaffSheetOpen}
          schoolId={school._id}
          schoolName={school.schoolName}
        />
      )}
    </DashboardFrame>
  );
}
