'use client';

import * as React from 'react';
import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import axios from 'axios';
import { cn } from '@/lib/utils';

type PlanTier = 'base' | 'pro' | 'premium';

const PLAN_DEFAULT_LIMITS: Record<PlanTier, number> = {
  base: 500,
  pro: 2000,
  premium: 5000,
};

const AI_PORTAL_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'attendance', label: 'Attendance' },
  { key: 'examination', label: 'Examination' },
  { key: 'fees_management', label: 'Fees Management' },
  { key: 'management', label: 'Management' },
  { key: 'notice_management', label: 'Notice' },
  { key: 'school_admin', label: 'School Admin' },
  { key: 'staff', label: 'Staff / Teacher' },
  { key: 'parent', label: 'Parent' },
];

interface AddSchoolSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function AddSchoolSheet({ open, onOpenChange, onSuccess }: AddSchoolSheetProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<PlanTier>('base');
  const [maxStudents, setMaxStudents] = useState<string>('500');
  const [aiPortals, setAiPortals] = useState<string[]>(['attendance', 'examination', 'fees_management']);

  const handlePlanChange = (nextPlan: PlanTier) => {
    setPlan(nextPlan);
    setMaxStudents(String(PLAN_DEFAULT_LIMITS[nextPlan]));
    if (nextPlan === 'pro' && aiPortals.length === 0) {
      setAiPortals(['attendance', 'examination', 'fees_management']);
    }
  };

  const toggleProPortal = (key: string) => {
    setAiPortals((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 3) return prev;
      return [...prev, key];
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const formData = new FormData(e.currentTarget);
    
    const payload = {
      schoolName: formData.get('schoolName'),
      schoolCode: formData.get('schoolCode'),
      schoolType: formData.get('schoolType'),
      address: {
        addressline1: formData.get('addressline1'),
        addressline2: formData.get('addressline2'),
        city: formData.get('city'),
        district: formData.get('district'),
        state: formData.get('state'),
        pincode: Number(formData.get('pincode')),
      },
      contact: {
        name: formData.get('contactName'),
        phone: Number(formData.get('contactPhone')),
        email: formData.get('contactEmail'),
      },
      modules: {
        attendance: formData.get('modAttendance') === 'on',
        fees: formData.get('modFees') === 'on',
        examination: formData.get('modExamination') === 'on',
        notice: formData.get('modNotice') === 'on',
        parent: formData.get('modParent') === 'on',
      },
      plan,
      maxStudents: Number(maxStudents) > 0 ? Number(maxStudents) : PLAN_DEFAULT_LIMITS[plan],
      aiPortals: plan === 'pro' ? aiPortals.slice(0, 3) : plan === 'premium' ? AI_PORTAL_OPTIONS.map((o) => o.key) : [],
      status: formData.get('status'),
    };

    try {
      setIsLoading(true);
      const token = localStorage.getItem('adminToken');
      // Sends a POST request to the backend.
      await axios.post(`${process.env.NEXT_PUBLIC_URL}/admin/create/school`, payload, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error('Failed to add school', err);
      setError(err.response?.data?.message || `Error: ${err.message}.`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Add New School</SheetTitle>
          <SheetDescription>
            Enter the details of the new institution to onboard them to the platform.
          </SheetDescription>
        </SheetHeader>

        {error && (
          <div className="mt-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Basic Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="schoolName">School Name</Label>
                <Input id="schoolName" name="schoolName" required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="schoolCode">School Code</Label>
                <Input id="schoolCode" name="schoolCode" required disabled={isLoading} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="schoolType">School Type</Label>
              <Select name="schoolType" required disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="govt">Government</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Address</h3>
            <div className="space-y-2">
              <Label htmlFor="addressline1">Address Line 1</Label>
              <Input id="addressline1" name="addressline1" required disabled={isLoading} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addressline2">Address Line 2 (Optional)</Label>
              <Input id="addressline2" name="addressline2" disabled={isLoading} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="district">District</Label>
                <Input id="district" name="district" required disabled={isLoading} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input id="state" name="state" required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pincode">Pincode</Label>
                <Input id="pincode" name="pincode" type="number" required disabled={isLoading} />
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Contact Person</h3>
            <div className="space-y-2">
              <Label htmlFor="contactName">Name</Label>
              <Input id="contactName" name="contactName" required disabled={isLoading} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactPhone">Phone</Label>
                <Input id="contactPhone" name="contactPhone" type="number" required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactEmail">Email</Label>
                <Input id="contactEmail" name="contactEmail" type="email" required disabled={isLoading} />
              </div>
            </div>
          </div>

          {/* Modules */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Modules</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <Checkbox id="modAttendance" name="modAttendance" />
                <Label htmlFor="modAttendance">Attendance</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modFees" name="modFees" />
                <Label htmlFor="modFees">Fees</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modExamination" name="modExamination" />
                <Label htmlFor="modExamination">Examination</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modNotice" name="modNotice" />
                <Label htmlFor="modNotice">Notice</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modParent" name="modParent" />
                <Label htmlFor="modParent">Parent Portal</Label>
              </div>
            </div>
          </div>

          {/* Subscription Plan */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Subscription Plan</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="plan">Plan Tier</Label>
                <Select
                  value={plan}
                  onValueChange={(v) => handlePlanChange(v as PlanTier)}
                  disabled={isLoading}
                >
                  <SelectTrigger id="plan">
                    <SelectValue placeholder="Select plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="base">Base Plan — No AI · 500 Students</SelectItem>
                    <SelectItem value="pro">Pro Plan — 3 AI Portals · 2,000 Students</SelectItem>
                    <SelectItem value="premium">Premium Plan — All AI Portals · 5,000 Students</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxStudents">Max Students Allowed</Label>
                <Input
                  id="maxStudents"
                  type="number"
                  min={1}
                  value={maxStudents}
                  onChange={(e) => setMaxStudents(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            {plan === 'pro' && (
              <div className="space-y-2">
                <Label>Select up to 3 AI-Enabled Portals ({aiPortals.length}/3)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {AI_PORTAL_OPTIONS.map((opt) => {
                    const checked = aiPortals.includes(opt.key);
                    const disabled = isLoading || (!checked && aiPortals.length >= 3);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleProPortal(opt.key)}
                        className={cn(
                          'flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                          checked
                            ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground',
                          disabled && 'cursor-not-allowed opacity-50'
                        )}
                      >
                        <span>{opt.label}</span>
                        {checked && <span className="text-[10px] font-bold">ON</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Status */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Status</h3>
            <div className="space-y-2">
              <Label htmlFor="status">Account Status</Label>
              <Select name="status" defaultValue="active" required disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <SheetFooter className="mt-8">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Add School
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
