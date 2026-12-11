'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { KeyRound, Loader2, Save, User } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { STAFF_NAV } from '@/components/dashboard/staff/staff-shared';

export default function StaffProfilePage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Educator');
  const [profileInitials, setProfileInitials] = useState('ED');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [schoolName, setSchoolName] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem('staffToken');
    if (!token) {
      router.push('/login/staff');
      return;
    }

    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/staff/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const st = res.data?.staff;
      if (st) {
        const name = st.name || 'Educator';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
        setEmail(st.email || '');
        setRole(st.role || '');
        setPhone(st.phone || '');
        setDesignation(st.designation || '');
      }
      setSchoolName(res.data?.school?.schoolName || '');
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('staffToken');
        router.push('/login/staff');
      }
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('staffToken');
    if (!token) return;

    try {
      setIsSavingProfile(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/staff/profile`,
        { name: profileName, phone, designation },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback({ type: 'success', text: 'Profile updated successfully' });
      loadProfile();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update profile',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('staffToken');
    if (!token) return;

    try {
      setIsSavingPassword(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/staff/password`,
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'success', text: 'Password updated successfully' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to change password',
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={STAFF_NAV}
      searchPlaceholder="Search…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Staff Profile & Security"
        subtitle={`${schoolName || 'School'} · Manage your contact details and account credentials`}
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
        <DashCard title="Personal Information" subtitle="Shown on classes & assignments" icon={User}>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={email} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Input value={role} disabled />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Designation / Subject</Label>
                <Input value={designation} onChange={(e) => setDesignation(e.target.value)} />
              </div>
            </div>

            <Button type="submit" disabled={isSavingProfile}>
              {isSavingProfile ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Save Profile
            </Button>
          </form>
        </DashCard>

        <DashCard title="Security" subtitle="Change your sign-in password" icon={KeyRound}>
          <form onSubmit={handleChangePassword} className="space-y-4">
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
    </DashboardFrame>
  );
}
