'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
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

interface UpdateSchoolSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  school: any;
}

export function UpdateSchoolSheet({ open, onOpenChange, onSuccess, school }: UpdateSchoolSheetProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Local state for select fields to handle default values safely
  const [schoolType, setSchoolType] = useState<string>('private');
  const [status, setStatus] = useState<string>('active');

  useEffect(() => {
    if (school) {
      setSchoolType(school.schoolType || 'private');
      setStatus(school.status || 'active');
    }
  }, [school]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const formData = new FormData(e.currentTarget);
    
    const payload = {
      schoolName: formData.get('schoolName'),
      schoolCode: formData.get('schoolCode'),
      schoolType: schoolType,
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
      status: status,
    };

    try {
      setIsLoading(true);
      const token = localStorage.getItem('adminToken');
      await axios.put(`${process.env.NEXT_PUBLIC_URL}/admin/update/school/${school._id}`, payload, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error('Failed to update school', err);
      setError(err.response?.data?.message || `Error: ${err.message}.`);
    } finally {
      setIsLoading(false);
    }
  };

  if (!school) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Update School</SheetTitle>
          <SheetDescription>
            Modify the details of {school.schoolName}.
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
                <Input id="schoolName" name="schoolName" defaultValue={school.schoolName} required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="schoolCode">School Code</Label>
                <Input id="schoolCode" name="schoolCode" defaultValue={school.schoolCode} required disabled={isLoading} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="schoolType">School Type</Label>
              <Select value={schoolType} onValueChange={setSchoolType} required disabled={isLoading}>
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
              <Input id="addressline1" name="addressline1" defaultValue={school.address?.addressline1} required disabled={isLoading} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addressline2">Address Line 2 (Optional)</Label>
              <Input id="addressline2" name="addressline2" defaultValue={school.address?.addressline2} disabled={isLoading} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" defaultValue={school.address?.city} required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="district">District</Label>
                <Input id="district" name="district" defaultValue={school.address?.district} required disabled={isLoading} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input id="state" name="state" defaultValue={school.address?.state} required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pincode">Pincode</Label>
                <Input id="pincode" name="pincode" type="number" defaultValue={school.address?.pincode} required disabled={isLoading} />
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Contact Person</h3>
            <div className="space-y-2">
              <Label htmlFor="contactName">Name</Label>
              <Input id="contactName" name="contactName" defaultValue={school.contact?.name} required disabled={isLoading} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactPhone">Phone</Label>
                <Input id="contactPhone" name="contactPhone" type="number" defaultValue={school.contact?.phone} required disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactEmail">Email</Label>
                <Input id="contactEmail" name="contactEmail" type="email" defaultValue={school.contact?.email} required disabled={isLoading} />
              </div>
            </div>
          </div>

          {/* Modules */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Modules</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <Checkbox id="modAttendance" name="modAttendance" defaultChecked={school.modules?.attendance} />
                <Label htmlFor="modAttendance">Attendance</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modFees" name="modFees" defaultChecked={school.modules?.fees} />
                <Label htmlFor="modFees">Fees</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modExamination" name="modExamination" defaultChecked={school.modules?.examination} />
                <Label htmlFor="modExamination">Examination</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modNotice" name="modNotice" defaultChecked={school.modules?.notice} />
                <Label htmlFor="modNotice">Notice</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="modParent" name="modParent" defaultChecked={school.modules?.parent} />
                <Label htmlFor="modParent">Parent Portal</Label>
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Status</h3>
            <div className="space-y-2">
              <Label htmlFor="status">Account Status</Label>
              <Select value={status} onValueChange={setStatus} required disabled={isLoading}>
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
              Update School
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
