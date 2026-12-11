'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Users, GraduationCap, Briefcase, BarChart3,
  Settings, TrendingUp, Award, DollarSign, Building2,
  FileText, PieChart as PieIcon, BookOpen, ArrowLeft, Mail,
  ShieldCheck, Phone, MapPin, Calendar, Clock, Lock, Droplet, Edit3
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { EditStudentSheet } from '@/components/dashboard/management/edit-student-sheet';
import { format } from 'date-fns';

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/management/dashboard' },
      { label: 'Classes', icon: BookOpen, href: '/management/dashboard/class' },
      { label: 'Students', icon: GraduationCap, href: '/management/dashboard/student' },
      { label: 'Staff', icon: Users, href: '/management/dashboard/staff' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Departments', icon: Briefcase, href: '/management/dashboard/departments' },
      { label: 'Reports', icon: FileText, href: '/management/dashboard/reports' },
      { label: 'Settings', icon: Settings, href: '/management/dashboard/settings' },
    ],
  },
];

export default function ManagementStudentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  
  const [studentDetails, setStudentDetails] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchStudentAndProfile = useCallback(async () => {
    const token = localStorage.getItem('managementToken');
    if (!token) {
      router.push('/login/management');
      return;
    }

    if (!studentId) return;

    try {
      setIsLoading(true);
      const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (profileRes.data?.admin) {
        const name = profileRes.data.admin.name || 'Management';
        setProfileName(name);
        setProfileInitials(name.substring(0, 2).toUpperCase());
      }

      const studentRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (studentRes.data?.student) {
        setStudentDetails(studentRes.data.student);
      }
    } catch (error) {
      console.error('Failed to fetch data', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('managementToken');
        router.push('/login/management');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, studentId]);

  useEffect(() => {
    fetchStudentAndProfile();
  }, [fetchStudentAndProfile]);

  return (
    <DashboardFrame
      brandGradient="from-amber-500 to-orange-400"
      portalLabel="Management"
      navSections={NAV}
      searchPlaceholder="Search students, staff…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title={studentDetails ? `Student Profile: ${studentDetails.name}` : "Student Details"}
        subtitle={studentDetails ? "View complete student records and enrollment information" : "Loading..."}
        actions={
          <div className="flex items-center gap-2">
            {studentDetails && (
              <Button size="sm" onClick={() => setIsEditOpen(true)}>
                <Edit3 className="mr-1.5 h-4 w-4" /> Edit Student
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => router.push(`/management/dashboard/student`)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Students
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          Loading student details...
        </div>
      ) : !studentDetails ? (
        <div className="flex h-64 items-center justify-center text-destructive">
          Student member not found.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {/* General Info Card */}
          <DashCard title="General Information" className="xl:col-span-2">
            <div className="flex flex-col sm:flex-row gap-6 mb-6">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-400 text-4xl font-semibold text-white shadow-inner shrink-0 overflow-hidden">
                {studentDetails.photo && studentDetails.photo.startsWith('http') ? (
                  <img src={studentDetails.photo} alt={studentDetails.name} className="h-full w-full object-cover" />
                ) : (
                  studentDetails.name.substring(0, 2).toUpperCase()
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-bold tracking-tight text-foreground">{studentDetails.name}</h3>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${studentDetails.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'}`}>
                    {studentDetails.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground mt-1 text-sm">
                  <GraduationCap className="h-4 w-4 text-primary" />
                  <span className="font-medium text-foreground">
                    Class: {studentDetails.classId?.className || 'Unknown'} - {studentDetails.classId?.section || ''}
                  </span>
                </div>
                
                <div className="grid gap-4 sm:grid-cols-3 mt-6 pt-6 border-t border-border">
                  <div className="space-y-1">
                    <span className="text-xs font-medium uppercase text-muted-foreground flex items-center gap-1"><FileText className="h-3 w-3" /> Admission No</span>
                    <div className="font-medium">{studentDetails.admissionNumber}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-medium uppercase text-muted-foreground flex items-center gap-1"><Award className="h-3 w-3" /> Roll No</span>
                    <div className="font-medium">{studentDetails.rollNumber}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-medium uppercase text-muted-foreground flex items-center gap-1"><Droplet className="h-3 w-3" /> Blood Group</span>
                    <div className="font-medium">{studentDetails.bloodGroup || 'N/A'}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-medium uppercase text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3" /> Gender</span>
                    <div className="font-medium capitalize">{studentDetails.gender}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-medium uppercase text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" /> Date of Birth</span>
                    <div className="font-medium">{studentDetails.dateOfBirth ? format(new Date(studentDetails.dateOfBirth), 'PPP') : 'N/A'}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-medium uppercase text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Admitted On</span>
                    <div className="font-medium">{studentDetails.admissionDate ? format(new Date(studentDetails.admissionDate), 'PPP') : 'N/A'}</div>
                  </div>
                </div>
              </div>
            </div>
          </DashCard>

          {/* Parent/Guardian Info */}
          <DashCard title="Parent / Guardian Details">
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 text-primary" />
                <div className="flex-1 space-y-3">
                  <div>
                    <div className="text-xs font-medium uppercase text-muted-foreground">Father</div>
                    <div className="font-medium">{studentDetails.parents?.fatherName || 'N/A'}</div>
                    {studentDetails.parents?.fatherOccupation && <div className="text-xs text-muted-foreground">{studentDetails.parents.fatherOccupation}</div>}
                  </div>
                  <div>
                    <div className="text-xs font-medium uppercase text-muted-foreground">Mother</div>
                    <div className="font-medium">{studentDetails.parents?.motherName || 'N/A'}</div>
                    {studentDetails.parents?.motherOccupation && <div className="text-xs text-muted-foreground">{studentDetails.parents.motherOccupation}</div>}
                  </div>
                  {studentDetails.parents?.guardianName && (
                    <div>
                      <div className="text-xs font-medium uppercase text-muted-foreground">Guardian ({studentDetails.parents.guardianRelation})</div>
                      <div className="font-medium">{studentDetails.parents.guardianName}</div>
                    </div>
                  )}
                </div>
              </div>
              <div className="pt-4 border-t border-border space-y-4">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="text-sm font-medium">{studentDetails.parents?.phone || 'N/A'}</div>
                    {studentDetails.parents?.alternatePhone && <div className="text-xs text-muted-foreground">Alt: {studentDetails.parents.alternatePhone}</div>}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="text-sm font-medium">{studentDetails.parents?.email || 'N/A'}</div>
                  </div>
                </div>
              </div>
            </div>
          </DashCard>

          {/* Address Card */}
          <DashCard title="Address & Location" className="xl:col-span-3">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-primary shrink-0" />
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
                <div className="sm:col-span-2">
                  <div className="text-xs font-medium uppercase text-muted-foreground">Street Address</div>
                  <div className="font-medium">{studentDetails.address?.addressline1 || 'N/A'}</div>
                  {studentDetails.address?.addressline2 && <div className="text-sm text-muted-foreground">{studentDetails.address.addressline2}</div>}
                </div>
                <div>
                  <div className="text-xs font-medium uppercase text-muted-foreground">City & District</div>
                  <div className="font-medium">{studentDetails.address?.city || 'N/A'}</div>
                  <div className="text-sm text-muted-foreground">{studentDetails.address?.district || ''}</div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase text-muted-foreground">State & Pincode</div>
                  <div className="font-medium">{studentDetails.address?.state || 'N/A'}</div>
                  <div className="text-sm text-muted-foreground">{studentDetails.address?.pincode || ''}</div>
                </div>
              </div>
            </div>
          </DashCard>
        </div>
      )}

      <EditStudentSheet
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        student={studentDetails}
        onSuccess={fetchStudentAndProfile}
      />
    </DashboardFrame>
  );
}
