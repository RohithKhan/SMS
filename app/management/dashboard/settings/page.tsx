'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Building2,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MANAGEMENT_NAV } from '@/components/dashboard/management/management-shared';
import { cn } from '@/lib/utils';

type Feedback = { type: 'success' | 'error'; message: string } | null;

export default function ManagementSettingsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  // Staff Profile form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [role, setRole] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // School form
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolType, setSchoolType] = useState('');
  const [schoolStatus, setSchoolStatus] = useState('');
  const [modules, setModules] = useState<Record<string, boolean>>({});
  const [addressline1, setAddressline1] = useState('');
  const [addressline2, setAddressline2] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [isSavingSchool, setIsSavingSchool] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleUnauthorized = useCallback(
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('managementToken');
        router.push('/login/management');
        return true;
      }
      return false;
    },
    [router]
  );

  useEffect(() => {
    const fetchSettings = async () => {
      const token = localStorage.getItem('managementToken');
      if (!token) {
        router.push('/login/management');
        return;
      }

      try {
        setIsLoading(true);
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/settings`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const staff = res.data?.data?.staff;
        const school = res.data?.data?.school;

        if (staff) {
          const displayName = staff.name || 'Management';
          setProfileName(displayName);
          setProfileInitials(displayName.substring(0, 2).toUpperCase());
          setName(staff.name || '');
          setEmail(staff.email || '');
          setPhone(staff.phone || '');
          setDesignation(staff.designation || '');
          setRole(staff.role || '');
        }

        if (school) {
          setSchoolName(school.schoolName || '');
          setSchoolCode(school.schoolCode || '');
          setSchoolType(String(school.schoolType || ''));
          setSchoolStatus(String(school.status || ''));
          setModules(school.modules || {});
          setAddressline1(school.address?.addressline1 || '');
          setAddressline2(school.address?.addressline2 || '');
          setCity(school.address?.city || '');
          setDistrict(school.address?.district || '');
          setStateName(school.address?.state || '');
          setPincode(school.address?.pincode ? String(school.address.pincode) : '');
          setContactName(school.contact?.name || '');
          setContactPhone(school.contact?.phone ? String(school.contact.phone) : '');
          setContactEmail(school.contact?.email || '');
        }
      } catch (error: any) {
        console.error('Failed to fetch settings', error);
        if (!handleUnauthorized(error)) {
          setFeedback({ type: 'error', message: 'Failed to load settings.' });
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, [router, handleUnauthorized]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('managementToken');
    if (!token) return;

    try {
      setIsSavingProfile(true);
      setFeedback(null);
      const res = await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/management/settings/profile`,
        { name, phone, designation },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.staff?.name) {
        setProfileName(res.data.staff.name);
        setProfileInitials(res.data.staff.name.substring(0, 2).toUpperCase());
      }
      setFeedback({ type: 'success', message: 'Profile settings saved successfully.' });
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to save profile.',
        });
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('managementToken');
    if (!token) return;

    try {
      setIsSavingSchool(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/management/settings/school`,
        {
          schoolName,
          address: {
            addressline1,
            addressline2,
            city,
            district,
            state: stateName,
            pincode: pincode ? Number(pincode) : undefined,
          },
          contact: {
            name: contactName,
            phone: contactPhone ? Number(contactPhone) : undefined,
            email: contactEmail,
          },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', message: 'School information updated successfully.' });
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to update school information.',
        });
      }
    } finally {
      setIsSavingSchool(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('managementToken');
    if (!token) return;

    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    try {
      setIsSavingPassword(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/management/settings/password`,
        { currentPassword, newPassword, confirmPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', message: 'Password updated successfully.' });
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to update password.',
        });
      }
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-amber-500 to-orange-400"
      portalLabel="Management"
      navSections={MANAGEMENT_NAV}
      searchPlaceholder="Search settings…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Management Settings"
        subtitle="Manage your profile, institutional contact details, enabled modules, and password"
      />

      {feedback && (
        <div
          className={cn(
            'mb-4 flex items-center justify-between rounded-xl border px-4 py-3 text-sm',
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          )}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
          Loading settings...
        </div>
      ) : (
        <Tabs defaultValue="profile" className="space-y-4">
          <TabsList>
            <TabsTrigger value="profile">
              <User className="mr-1.5 h-4 w-4" /> Profile
            </TabsTrigger>
            <TabsTrigger value="school">
              <Building2 className="mr-1.5 h-4 w-4" /> School &amp; Modules
            </TabsTrigger>
            <TabsTrigger value="security">
              <KeyRound className="mr-1.5 h-4 w-4" /> Security
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <DashCard title="Account Profile" subtitle="Update your management profile details" icon={User}>
              <form onSubmit={handleSaveProfile} className="grid max-w-2xl gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name">Full Name</Label>
                  <Input
                    id="prof-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-email">Email</Label>
                  <Input id="prof-email" value={email} disabled />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-phone">Phone</Label>
                  <Input
                    id="prof-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-designation">Designation</Label>
                  <Input
                    id="prof-designation"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Role</Label>
                  <div>
                    <Badge variant="secondary" className="capitalize">
                      {role.replace(/_/g, ' ') || 'management'}
                    </Badge>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={isSavingProfile}>
                    {isSavingProfile ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Save Profile
                  </Button>
                </div>
              </form>
            </DashCard>
          </TabsContent>

          <TabsContent value="school" className="space-y-4">
            <DashCard title="Enabled Modules & Status" subtitle="Active platform capabilities" icon={ShieldCheck}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">Code: {schoolCode || '—'}</Badge>
                <Badge variant="outline" className="capitalize">
                  Type: {schoolType || '—'}
                </Badge>
                <Badge
                  variant="outline"
                  className={
                    schoolStatus === 'active'
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                  }
                >
                  Status: {schoolStatus || '—'}
                </Badge>
                {Object.entries(modules).map(([mod, enabled]) => (
                  <Badge
                    key={mod}
                    variant={enabled ? 'default' : 'secondary'}
                    className="capitalize"
                  >
                    {mod}: {enabled ? 'On' : 'Off'}
                  </Badge>
                ))}
              </div>
            </DashCard>

            <DashCard
              title="School Address & Contact"
              subtitle="Update campus location and primary contact"
              icon={Building2}
            >
              <form onSubmit={handleSaveSchool} className="grid max-w-3xl gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sch-name">School Name</Label>
                  <Input
                    id="sch-name"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sch-addr1">Address Line 1</Label>
                  <Input
                    id="sch-addr1"
                    value={addressline1}
                    onChange={(e) => setAddressline1(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sch-addr2">Address Line 2</Label>
                  <Input
                    id="sch-addr2"
                    value={addressline2}
                    onChange={(e) => setAddressline2(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-city">City</Label>
                  <Input id="sch-city" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-district">District</Label>
                  <Input
                    id="sch-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-state">State</Label>
                  <Input
                    id="sch-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-pin">Pincode</Label>
                  <Input
                    id="sch-pin"
                    type="number"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-cname">Contact Name</Label>
                  <Input
                    id="sch-cname"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-cphone">Contact Phone</Label>
                  <Input
                    id="sch-cphone"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sch-cemail">Contact Email</Label>
                  <Input
                    id="sch-cemail"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={isSavingSchool}>
                    {isSavingSchool ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Save School Details
                  </Button>
                </div>
              </form>
            </DashCard>
          </TabsContent>

          <TabsContent value="security">
            <DashCard title="Change Password" subtitle="Keep your management account secure" icon={KeyRound}>
              <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="curr-pass">Current Password</Label>
                  <Input
                    id="curr-pass"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-pass">New Password</Label>
                  <Input
                    id="new-pass"
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conf-pass">Confirm New Password</Label>
                  <Input
                    id="conf-pass"
                    type="password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={isSavingPassword}>
                  {isSavingPassword ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="mr-2 h-4 w-4" />
                  )}
                  Update Password
                </Button>
              </form>
            </DashCard>
          </TabsContent>
        </Tabs>
      )}
    </DashboardFrame>
  );
}
