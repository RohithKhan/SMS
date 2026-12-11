'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Building2, KeyRound, Loader2, Save, ShieldCheck } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SCHOOL_ADMIN_NAV } from '@/components/dashboard/school-admin/school-admin-shared';

export default function SchoolSettingsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');

  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [modules, setModules] = useState<Record<string, boolean>>({});

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadSettings = useCallback(async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const adm = res.data?.admin;
      const sch = res.data?.school;
      if (adm) {
        const n = adm.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
        setAdminName(n);
        setAdminPhone(adm.phone || '');
      }
      if (sch) {
        setSchoolName(sch.schoolName || '');
        setSchoolCode(sch.schoolCode || '');
        setContactEmail(sch.contact?.email || '');
        setModules(sch.modules || {});
      }
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    }
  }, [router]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      setIsSavingSettings(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/school/settings/school`,
        {
          adminName,
          phone: adminPhone,
          schoolName,
          contact: { email: contactEmail },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: 'School & admin settings saved.' });
      loadSettings();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update settings',
      });
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('schoolToken');
    if (!token) return;

    try {
      setIsSavingPassword(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/school/settings/password`,
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'success', text: 'Admin password updated successfully.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update password',
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search settings…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="School Settings & Modules"
        subtitle="Manage institutional details, active portal modules, and account security"
      />

      {feedback && (
        <div
          className={`mb-4 rounded-xl border p-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <DashCard title="Institution & Admin Profile" icon={Building2}>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>School Name</Label>
                <Input required value={schoolName} onChange={(e) => setSchoolName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>School Code</Label>
                <Input value={schoolCode} disabled />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Admin Name</Label>
                <Input required value={adminName} onChange={(e) => setAdminName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Admin Phone</Label>
                <Input value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>School Contact Email</Label>
              <Input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={isSavingSettings}>
              {isSavingSettings ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Save Changes
            </Button>
          </form>
        </DashCard>

        <div className="space-y-4">
          <DashCard title="Enabled Portal Modules" subtitle="Managed by platform Super Admin" icon={ShieldCheck}>
            <div className="flex flex-wrap gap-2">
              {Object.entries(modules).length === 0 ? (
                <p className="text-sm text-muted-foreground">No module flags loaded.</p>
              ) : (
                Object.entries(modules).map(([key, enabled]) => (
                  <Badge
                    key={key}
                    className={
                      enabled
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground'
                    }
                  >
                    {key}: {enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                ))
              )}
            </div>
          </DashCard>

          <DashCard title="Change Admin Password" icon={KeyRound}>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <Input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input
                  type="password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <Button type="submit" variant="outline" disabled={isSavingPassword}>
                {isSavingPassword ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="mr-1.5 h-4 w-4" />
                )}
                Update Password
              </Button>
            </form>
          </DashCard>
        </div>
      </div>
    </DashboardFrame>
  );
}
