'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { KeyRound, Loader2, User, Users } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  PARENT_NAV,
  getStoredChildId,
  setStoredChildId,
  type IParentChildItem,
} from '@/components/dashboard/parent/parent-shared';

export default function ParentProfilePage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Parent');
  const [profileInitials, setProfileInitials] = useState('PA');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [hasCustomPassword, setHasCustomPassword] = useState(false);
  const [children, setChildren] = useState<IParentChildItem[]>([]);
  const [activeChildId, setActiveChildId] = useState(() => getStoredChildId());

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem('parentToken');
    if (!token) {
      router.push('/login/parent');
      return;
    }

    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/parent/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const prof = res.data?.profile;
      if (prof) {
        const n = prof.name || 'Parent';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
        setEmail(prof.email || '');
        setPhone(prof.phone || '');
        setHasCustomPassword(Boolean(prof.hasCustomPassword));
      }
      setSchoolName(res.data?.school?.schoolName || '');
      const kids: IParentChildItem[] = res.data?.children || [];
      setChildren(kids);
      if (!activeChildId && kids[0]?._id) {
        setActiveChildId(kids[0]._id);
        setStoredChildId(kids[0]._id);
      }
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('parentToken');
        router.push('/login/parent');
      }
    }
  }, [router, activeChildId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('parentToken');
    if (!token) return;

    try {
      setIsSavingPassword(true);
      setFeedback(null);
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/parent/password`,
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'success', text: 'Parent Portal password updated successfully.' });
      loadProfile();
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
      brandGradient="from-orange-500 to-amber-400"
      portalLabel="Parent Portal"
      navSections={PARENT_NAV}
      searchPlaceholder="Search…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Family Profile & Settings"
        subtitle={`${schoolName || 'School'} · Linked students, contact info & security`}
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
        <DashCard title="Guardian Information" subtitle="Registered school contact" icon={User}>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={profileName} disabled />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={email} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={phone || '—'} disabled />
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-3 flex items-center gap-1.5 text-sm font-medium">
                <Users className="h-4 w-4 text-orange-500" /> Linked Children
              </p>
              <div className="space-y-2.5">
                {children.map((kid) => (
                  <div
                    key={kid._id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-2 p-3 text-xs"
                  >
                    <div>
                      <p className="text-sm font-medium">{kid.name}</p>
                      <p className="text-muted-foreground">
                        {kid.classId ? `${kid.classId.className} - ${kid.classId.section}` : 'Class'} · Roll{' '}
                        {kid.rollNumber} · Adm {kid.admissionNumber}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={activeChildId === kid._id ? 'default' : 'outline'}
                      onClick={() => {
                        setActiveChildId(kid._id);
                        setStoredChildId(kid._id);
                      }}
                    >
                      {activeChildId === kid._id ? 'Active' : 'Select'}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DashCard>

        <DashCard
          title="Portal Password"
          subtitle={
            hasCustomPassword
              ? 'Update your custom sign-in password'
              : 'Set a custom password (verify with child admission number or phone)'
          }
          icon={KeyRound}
        >
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-1.5">
              <Label>
                {hasCustomPassword
                  ? 'Current Password'
                  : 'Child Admission Number or Registered Phone'}
              </Label>
              <Input
                type={hasCustomPassword ? 'password' : 'text'}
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

            <div className="flex items-center justify-between pt-2">
              <Badge variant="outline">
                {hasCustomPassword ? 'Custom password active' : 'Initial credential mode'}
              </Badge>
              <Button type="submit" disabled={isSavingPassword}>
                {isSavingPassword ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="mr-1.5 h-4 w-4" />
                )}
                Update Password
              </Button>
            </div>
          </form>
        </DashCard>
      </div>
    </DashboardFrame>
  );
}
