'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { ArrowLeft, Building, Calendar, Mail, Phone, Shield, User } from 'lucide-react';
import { format } from 'date-fns';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SCHOOL_ADMIN_NAV } from '@/components/dashboard/school-admin/school-admin-shared';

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

export default function SchoolStaffDetailPage() {
  const router = useRouter();
  const params = useParams();
  const staffId = params.id as string;

  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');
  const [staff, setStaff] = useState<IStaff | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStaffAndProfile = useCallback(async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    if (!staffId) return;

    try {
      const [profileRes, staffRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/get/staff/${staffId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Admin';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      if (staffRes.data?.staff) {
        setStaff(staffRes.data.staff);
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, staffId]);

  useEffect(() => {
    fetchStaffAndProfile();
  }, [fetchStaffAndProfile]);

  const handleToggleBlock = async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token || !staff) return;

    try {
      const res = await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/school/staff/${staff._id}/block`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.staff) setStaff(res.data.staff);
    } catch (err) {
      console.error('Failed to toggle block', err);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search staff…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title={staff ? staff.name : 'Staff Details'}
        subtitle={staff ? `Role: ${staff.role.replace(/_/g, ' ')}` : 'Loading…'}
        actions={
          <div className="flex items-center gap-2">
            {staff && (
              <Button variant="outline" size="sm" onClick={handleToggleBlock}>
                {staff.isblocked ? 'Unblock Account' : 'Block Account'}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/school-admin/dashboard/staff')}
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Staff List
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Loading staff details…
        </div>
      ) : !staff ? (
        <div className="flex h-64 items-center justify-center text-destructive">
          Staff not found.
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <DashCard title="General Information">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <User className="h-4 w-4" /> Full Name
                </span>
                <span className="font-medium">{staff.name}</span>
              </div>
              <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Building className="h-4 w-4" /> Designation
                </span>
                <span className="font-medium">{staff.designation || '—'}</span>
              </div>
              <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Shield className="h-4 w-4" /> Role
                </span>
                <span className="font-medium capitalize">{staff.role.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                <span className="text-muted-foreground">Status</span>
                {staff.isblocked ? (
                  <Badge variant="destructive" className="bg-destructive/15 text-destructive">
                    Blocked
                  </Badge>
                ) : (
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    Active
                  </Badge>
                )}
              </div>
            </div>
          </DashCard>

          <DashCard title="Contact Information">
            <div className="space-y-4">
              <div className="flex items-center gap-3 border-b border-border/50 py-2 last:border-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Email Address</div>
                  <div className="font-medium">{staff.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 border-b border-border/50 py-2 last:border-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Phone Number</div>
                  <div className="font-medium">{staff.phone || '—'}</div>
                </div>
              </div>
            </div>
          </DashCard>

          <DashCard title="Account Activity">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" /> Date Added
                </span>
                <span className="font-medium">
                  {staff.createdAt ? format(new Date(staff.createdAt), 'PP') : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" /> Last Login
                </span>
                <span className="font-medium">
                  {staff.lastlogin ? format(new Date(staff.lastlogin), 'PPp') : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border/50 py-2 last:border-0">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <User className="h-4 w-4" /> Created By
                </span>
                <span className="font-medium">{staff.createdBy || '—'}</span>
              </div>
            </div>
          </DashCard>
        </div>
      )}
    </DashboardFrame>
  );
}
