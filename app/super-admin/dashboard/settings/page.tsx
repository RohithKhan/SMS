'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { KeyRound, Loader2, Save, User, X } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { SUPER_ADMIN_NAV } from '@/components/dashboard/super-admin/super-admin-shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

type Feedback = { type: 'success' | 'error'; message: string } | null;

export default function SuperAdminSettingsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleUnauthorized = useCallback(
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/login/super-admin');
        return true;
      }
      return false;
    },
    [router]
  );

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login/super-admin');
        return;
      }
      try {
        setIsLoading(true);
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const user = res.data.admin || res.data.user || res.data.existingUser || res.data;
        if (user) {
          const display = user.name || 'Super Admin';
          setProfileName(display);
          setProfileInitials(display.substring(0, 2).toUpperCase());
          setName(user.name || '');
          setEmail(user.email || '');
          setPhone(user.phone ? String(user.phone) : '');
        }
      } catch (error) {
        handleUnauthorized(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, [router, handleUnauthorized]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    try {
      setIsSavingProfile(true);
      setFeedback(null);
      const res = await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/admin/settings/profile`,
        { name, phone },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.admin?.name) {
        setProfileName(res.data.admin.name);
        setProfileInitials(res.data.admin.name.substring(0, 2).toUpperCase());
      }
      setFeedback({ type: 'success', message: 'Super Admin profile updated successfully.' });
    } catch (error: any) {
      if (!handleUnauthorized(error)) {
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Failed to update profile.',
        });
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    try {
      setIsSavingPassword(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/admin/settings/password`,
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
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={SUPER_ADMIN_NAV}
      searchPlaceholder="Search settings…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Platform Settings"
        subtitle="Manage your Super Admin account profile and security credentials"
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
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
          Loading settings...
        </div>
      ) : (
        <Tabs defaultValue="profile" className="space-y-4">
          <TabsList>
            <TabsTrigger value="profile">
              <User className="mr-1.5 h-4 w-4" /> Profile
            </TabsTrigger>
            <TabsTrigger value="security">
              <KeyRound className="mr-1.5 h-4 w-4" /> Security
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <DashCard title="Super Admin Profile" icon={User}>
              <form onSubmit={handleSaveProfile} className="grid max-w-xl gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sa-name">Full Name</Label>
                  <Input
                    id="sa-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sa-email">Email</Label>
                  <Input id="sa-email" value={email} disabled />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="sa-phone">Phone</Label>
                  <Input
                    id="sa-phone"
                    type="number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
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

          <TabsContent value="security">
            <DashCard title="Change Password" icon={KeyRound}>
              <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sa-curr-pass">Current Password</Label>
                  <Input
                    id="sa-curr-pass"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sa-new-pass">New Password</Label>
                  <Input
                    id="sa-new-pass"
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sa-conf-pass">Confirm New Password</Label>
                  <Input
                    id="sa-conf-pass"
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
