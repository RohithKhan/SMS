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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import axios from 'axios';

interface CreateClassSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface IStaff {
  _id: string;
  name: string;
  email: string;
  role: string;
  designation?: string;
}

export function CreateClassSheet({ open, onOpenChange, onSuccess }: CreateClassSheetProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingStaff, setIsFetchingStaff] = useState(false);
  const [error, setError] = useState('');
  
  const [staffList, setStaffList] = useState<IStaff[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');

  // Fetch staff list for the dropdown when the sheet is opened
  useEffect(() => {
    if (open) {
      const fetchStaff = async () => {
        try {
          setIsFetchingStaff(true);
          const token = localStorage.getItem('managementToken');
          const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/staff`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data?.staff) {
            setStaffList(res.data.staff);
          }
        } catch (err: any) {
          console.error('Failed to fetch staff list', err);
          setError('Failed to load staff list. Please try again.');
        } finally {
          setIsFetchingStaff(false);
        }
      };
      fetchStaff();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    
    if (!selectedClass || !selectedSection || !selectedStaffId) {
      setError('Please select a Class, Section, and Class Teacher.');
      return;
    }

    const payload = {
      className: selectedClass,
      section: selectedSection,
      staffId: selectedStaffId,
    };

    try {
      setIsLoading(true);
      const token = localStorage.getItem('managementToken');
      await axios.post(`${process.env.NEXT_PUBLIC_URL}/management/create/class`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error('Failed to create class', err);
      setError(err.response?.data?.message || `Error: ${err.message}.`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Create New Class</SheetTitle>
          <SheetDescription>
            Add a new class and assign a class teacher.
          </SheetDescription>
        </SheetHeader>

        {error && (
          <div className="mt-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="className">Class Name (Standard / Grade)</Label>
              <Select value={selectedClass} onValueChange={setSelectedClass} required disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {['LKG', 'UKG', '1st STD', '2nd STD', '3rd STD', '4th STD', '5th STD', '6th STD', '7th STD', '8th STD', '9th STD', '10th STD', '11th STD', '12th STD'].map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="section">Section</Label>
              <Select value={selectedSection} onValueChange={setSelectedSection} required disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select section" />
                </SelectTrigger>
                <SelectContent>
                  {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="staffId">Class Teacher</Label>
              <Select value={selectedStaffId} onValueChange={setSelectedStaffId} required disabled={isLoading || isFetchingStaff}>
                <SelectTrigger>
                  <SelectValue placeholder={isFetchingStaff ? "Loading staff..." : "Select a staff member"} />
                </SelectTrigger>
                <SelectContent>
                  {staffList.map((staff) => (
                    <SelectItem key={staff._id} value={staff._id}>
                      {staff.name} {staff.designation ? `(${staff.designation})` : ''}
                    </SelectItem>
                  ))}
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
              Create Class
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
