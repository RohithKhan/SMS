'use client';

import * as React from 'react';
import { useEffect, useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2 } from 'lucide-react';
import axios from 'axios';

interface EditStudentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: any;
  onSuccess?: () => void;
}

interface IClass {
  _id: string;
  className: string;
  section: string;
}

function toDateInput(val?: string | Date): string {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export function EditStudentSheet({
  open,
  onOpenChange,
  student,
  onSuccess,
}: EditStudentSheetProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [classList, setClassList] = useState<IClass[]>([]);

  const [name, setName] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [admissionDate, setAdmissionDate] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [gender, setGender] = useState('male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [status, setStatus] = useState('active');
  const [photo, setPhoto] = useState('');

  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');

  const [addressline1, setAddressline1] = useState('');
  const [addressline2, setAddressline2] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');

  useEffect(() => {
    if (!open) return;

    const fetchClasses = async () => {
      try {
        const token = localStorage.getItem('managementToken');
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/class`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data?.classes) setClassList(res.data.classes);
      } catch (err) {
        console.error('Failed to fetch classes', err);
      }
    };
    fetchClasses();
  }, [open]);

  useEffect(() => {
    if (!student) return;
    setError('');
    setName(student.name || '');
    setAdmissionNumber(student.admissionNumber || '');
    setRollNumber(student.rollNumber || '');
    setDateOfBirth(toDateInput(student.dateOfBirth));
    setAdmissionDate(toDateInput(student.admissionDate));
    setSelectedClassId(student.classId?._id || student.classId || '');
    setGender((student.gender || 'male').toLowerCase());
    setBloodGroup(student.bloodGroup || 'O+');
    setStatus(student.status || 'active');
    setPhoto(student.photo || '');

    setFatherName(student.parents?.fatherName || '');
    setMotherName(student.parents?.motherName || '');
    setGuardianName(student.parents?.guardianName || '');
    setGuardianRelation(student.parents?.guardianRelation || '');
    setParentEmail(student.parents?.email || '');
    setParentPhone(student.parents?.phone ? String(student.parents.phone) : '');
    setAlternatePhone(student.parents?.alternatePhone ? String(student.parents.alternatePhone) : '');

    setAddressline1(student.address?.addressline1 || '');
    setAddressline2(student.address?.addressline2 || '');
    setCity(student.address?.city || '');
    setDistrict(student.address?.district || '');
    setState(student.address?.state || '');
    setPincode(student.address?.pincode ? String(student.address.pincode) : '');
  }, [student]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student?._id) return;

    setError('');
    try {
      setIsLoading(true);
      const token = localStorage.getItem('managementToken');
      await axios.put(
        `${process.env.NEXT_PUBLIC_URL}/management/update/student/${student._id}`,
        {
          name,
          admissionNumber,
          rollNumber,
          dateOfBirth,
          admissionDate,
          classId: selectedClassId,
          gender,
          bloodGroup,
          status,
          photo,
          parents: {
            fatherName,
            motherName,
            guardianName,
            guardianRelation,
            email: parentEmail,
            phone: parentPhone ? Number(parentPhone) : undefined,
            alternatePhone: alternatePhone ? Number(alternatePhone) : undefined,
          },
          address: {
            addressline1,
            addressline2,
            city,
            district,
            state,
            pincode: pincode ? Number(pincode) : undefined,
          },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update student record.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!student) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Edit Student Record</SheetTitle>
          <SheetDescription>
            Update student profile, class, parent contact email/phone, or address for{' '}
            <strong>{student.name}</strong>.
          </SheetDescription>
        </SheetHeader>

        {error && (
          <div className="mt-3 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 flex flex-1 flex-col overflow-hidden">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6 pb-6">
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Student &amp; Academic Details
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Full Name</Label>
                    <Input required value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Class &amp; Section</Label>
                    <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                      <SelectContent>
                        {classList.map((cls) => (
                          <SelectItem key={cls._id} value={cls._id}>
                            {cls.className} - {cls.section}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Admission No</Label>
                    <Input
                      required
                      value={admissionNumber}
                      onChange={(e) => setAdmissionNumber(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Roll Number</Label>
                    <Input
                      required
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select value={status} onValueChange={setStatus}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label>Date of Birth</Label>
                    <Input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Admission Date</Label>
                    <Input
                      type="date"
                      value={admissionDate}
                      onChange={(e) => setAdmissionDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Gender</Label>
                    <Select value={gender} onValueChange={setGender}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Blood Group</Label>
                    <Input value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-border pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Parent &amp; Guardian Contact
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Parent Email (For Portal Access)</Label>
                    <Input
                      type="email"
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      placeholder="parent@example.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Primary Phone</Label>
                    <Input
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="10-digit phone"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Father Name</Label>
                    <Input value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Mother Name</Label>
                    <Input value={motherName} onChange={(e) => setMotherName(e.target.value)} />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Guardian Name</Label>
                    <Input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Relation</Label>
                    <Input
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Alternate Phone</Label>
                    <Input
                      value={alternatePhone}
                      onChange={(e) => setAlternatePhone(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-border pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Address
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Address Line 1</Label>
                    <Input
                      value={addressline1}
                      onChange={(e) => setAddressline1(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Address Line 2</Label>
                    <Input
                      value={addressline2}
                      onChange={(e) => setAddressline2(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label>City</Label>
                    <Input value={city} onChange={(e) => setCity(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>District</Label>
                    <Input value={district} onChange={(e) => setDistrict(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>State</Label>
                    <Input value={state} onChange={(e) => setState(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Pincode</Label>
                    <Input value={pincode} onChange={(e) => setPincode(e.target.value)} />
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>

          <SheetFooter className="mt-4 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
