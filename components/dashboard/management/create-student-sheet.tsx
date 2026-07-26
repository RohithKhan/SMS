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
import { ScrollArea } from '@/components/ui/scroll-area';

interface CreateStudentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface IClass {
  _id: string;
  className: string;
  section: string;
}

export function CreateStudentSheet({ open, onOpenChange, onSuccess }: CreateStudentSheetProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingClasses, setIsFetchingClasses] = useState(false);
  const [error, setError] = useState('');
  
  const [classList, setClassList] = useState<IClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [gender, setGender] = useState<string>('');
  const [bloodGroup, setBloodGroup] = useState<string>('');
  const [status, setStatus] = useState<string>('active');

  // Fetch class list for the dropdown when the sheet is opened
  useEffect(() => {
    if (open) {
      const fetchClasses = async () => {
        try {
          setIsFetchingClasses(true);
          const token = localStorage.getItem('managementToken');
          const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/class`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data?.classes) {
            setClassList(res.data.classes);
          }
        } catch (err: any) {
          console.error('Failed to fetch class list', err);
          setError('Failed to load class list. Please try again.');
        } finally {
          setIsFetchingClasses(false);
        }
      };
      fetchClasses();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    
    if (!selectedClassId || !gender || !bloodGroup) {
      setError('Please select Class, Gender, and Blood Group.');
      return;
    }

    const formData = new FormData(e.currentTarget);
    const payload = {
      name: formData.get('name'),
      admissionNumber: formData.get('admissionNumber'),
      rollNumber: formData.get('rollNumber'),
      dateOfBirth: formData.get('dateOfBirth'),
      gender: gender,
      bloodGroup: bloodGroup,
      photo: formData.get('photo') || 'https://via.placeholder.com/150', // placeholder if empty
      admissionDate: formData.get('admissionDate'),
      classId: selectedClassId,
      status: status,
      address: {
        addressline1: formData.get('addressline1'),
        addressline2: formData.get('addressline2'),
        city: formData.get('city'),
        district: formData.get('district'),
        state: formData.get('state'),
        pincode: formData.get('pincode'),
      },
      parents: {
        fatherName: formData.get('fatherName'),
        motherName: formData.get('motherName'),
        guardianName: formData.get('guardianName'),
        guardianRelation: formData.get('guardianRelation'),
        fatherOccupation: formData.get('fatherOccupation'),
        motherOccupation: formData.get('motherOccupation'),
        fatherIncome: formData.get('fatherIncome'),
        motherIncome: formData.get('motherIncome'),
        phone: formData.get('phone'),
        alternatePhone: formData.get('alternatePhone'),
        email: formData.get('parentEmail'),
      }
    };

    try {
      setIsLoading(true);
      const token = localStorage.getItem('managementToken');
      await axios.post(`${process.env.NEXT_PUBLIC_URL}/management/create/student`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error('Failed to create student', err);
      setError(err.response?.data?.message || `Error: ${err.message}.`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Register New Student</SheetTitle>
          <SheetDescription>
            Fill out the details below to enroll a new student.
          </SheetDescription>
        </SheetHeader>

        {error && (
          <div className="mt-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col h-[calc(100vh-180px)]">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-8">
              {/* Personal Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-tight uppercase text-primary">Personal Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" name="name" required disabled={isLoading} placeholder="e.g. John Doe" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admissionNumber">Admission Number</Label>
                    <Input id="admissionNumber" name="admissionNumber" required disabled={isLoading} placeholder="e.g. ADM-2023-001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rollNumber">Roll Number</Label>
                    <Input id="rollNumber" name="rollNumber" required disabled={isLoading} placeholder="e.g. 101" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of Birth</Label>
                    <Input id="dateOfBirth" name="dateOfBirth" type="date" required disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label>Gender</Label>
                    <Select value={gender} onValueChange={setGender} disabled={isLoading}>
                      <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Blood Group</Label>
                    <Select value={bloodGroup} onValueChange={setBloodGroup} disabled={isLoading}>
                      <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A+">A+</SelectItem>
                        <SelectItem value="A-">A-</SelectItem>
                        <SelectItem value="B+">B+</SelectItem>
                        <SelectItem value="B-">B-</SelectItem>
                        <SelectItem value="O+">O+</SelectItem>
                        <SelectItem value="O-">O-</SelectItem>
                        <SelectItem value="AB+">AB+</SelectItem>
                        <SelectItem value="AB-">AB-</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="photo">Photo URL (Optional)</Label>
                    <Input id="photo" name="photo" disabled={isLoading} placeholder="https://..." />
                  </div>
                </div>
              </div>

              {/* Enrollment Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-tight uppercase text-primary">Enrollment Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="admissionDate">Admission Date</Label>
                    <Input id="admissionDate" name="admissionDate" type="date" required disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label>Class & Section</Label>
                    <Select value={selectedClassId} onValueChange={setSelectedClassId} disabled={isLoading || isFetchingClasses}>
                      <SelectTrigger><SelectValue placeholder={isFetchingClasses ? "Loading classes..." : "Select class"} /></SelectTrigger>
                      <SelectContent>
                        {classList.map(c => (
                          <SelectItem key={c._id} value={c._id}>{c.className} - {c.section}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={status} onValueChange={setStatus} disabled={isLoading}>
                      <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="graduated">Graduated</SelectItem>
                        <SelectItem value="transferred">Transferred</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Address Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-tight uppercase text-primary">Address Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="addressline1">Address Line 1</Label>
                    <Input id="addressline1" name="addressline1" required disabled={isLoading} />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="addressline2">Address Line 2 (Optional)</Label>
                    <Input id="addressline2" name="addressline2" disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" name="city" required disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="district">District</Label>
                    <Input id="district" name="district" required disabled={isLoading} />
                  </div>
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

              {/* Parents Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-tight uppercase text-primary">Parent / Guardian Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fatherName">Father's Name</Label>
                    <Input id="fatherName" name="fatherName" required disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="motherName">Mother's Name</Label>
                    <Input id="motherName" name="motherName" required disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fatherOccupation">Father's Occupation</Label>
                    <Input id="fatherOccupation" name="fatherOccupation" disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="motherOccupation">Mother's Occupation</Label>
                    <Input id="motherOccupation" name="motherOccupation" disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fatherIncome">Father's Income (Optional)</Label>
                    <Input id="fatherIncome" name="fatherIncome" disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="motherIncome">Mother's Income (Optional)</Label>
                    <Input id="motherIncome" name="motherIncome" disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="guardianName">Guardian's Name (Optional)</Label>
                    <Input id="guardianName" name="guardianName" disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="guardianRelation">Guardian Relation (Optional)</Label>
                    <Input id="guardianRelation" name="guardianRelation" disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Primary Phone</Label>
                    <Input id="phone" name="phone" type="tel" required disabled={isLoading} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="alternatePhone">Alternate Phone (Optional)</Label>
                    <Input id="alternatePhone" name="alternatePhone" type="tel" disabled={isLoading} />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="parentEmail">Email Address (Optional)</Label>
                    <Input id="parentEmail" name="parentEmail" type="email" disabled={isLoading} />
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>

          <SheetFooter className="mt-6 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Register Student
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
