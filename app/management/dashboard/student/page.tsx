'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  LayoutDashboard, Users, GraduationCap, Briefcase, BarChart3,
  Settings, TrendingUp, Award, DollarSign, Building2,
  Plus, Download, FileText, PieChart as PieIcon, BookOpen,
  Search, ShieldCheck, Mail, ArrowRight, ChevronLeft, ChevronRight, Edit3
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CreateStudentSheet } from '@/components/dashboard/management/create-student-sheet';
import { EditStudentSheet } from '@/components/dashboard/management/edit-student-sheet';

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

interface IStudent {
  _id: string;
  name: string;
  admissionNumber: string;
  rollNumber: string;
  className: string;
  section: string;
  status: string;
  gender: string;
}

export default function ManagementStudentPage() {
  const router = useRouter();
  
  const [profileName, setProfileName] = useState('Management');
  const [profileInitials, setProfileInitials] = useState('MA');
  
  const [studentList, setStudentList] = useState<IStudent[]>([]);
  const [stats, setStats] = useState({ total: 0, male: 0, female: 0, active: 0, inactive: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const fetchStudentData = useCallback(async (pageToFetch = 1) => {
    const token = localStorage.getItem('managementToken');
    if (!token) return;

    try {
      setIsLoading(true);
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/all/student`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { search: searchQuery, page: pageToFetch }
      });
      if (res.data?.data) {
        setStudentList(res.data.data.students || []);
        setStats(res.data.data.stats || { total: 0, male: 0, female: 0, active: 0, inactive: 0 });
        setPagination(res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 });
      }
    } catch (error) {
      console.error('Failed to fetch student data', error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem('managementToken');
        router.push('/login/management');
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, router]);

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('managementToken');
      if (!token) {
        router.push('/login/management');
        return;
      }
      try {
        const profileRes = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.data?.admin) {
          const name = profileRes.data.admin.name || 'Management';
          setProfileName(name);
          setProfileInitials(name.substring(0, 2).toUpperCase());
        }
      } catch (error) {
        console.error('Failed to fetch profile', error);
      }
    };
    fetchProfile();
    fetchStudentData(1);
  }, [router, fetchStudentData]);

  // Handle Search on Enter
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStudentData(1);
  };
  
  const handleNextPage = () => {
    if (pagination.page < pagination.totalPages) {
      fetchStudentData(pagination.page + 1);
    }
  };

  const handlePrevPage = () => {
    if (pagination.page > 1) {
      fetchStudentData(pagination.page - 1);
    }
  };

  const handleOpenEdit = async (studentId: string) => {
    const token = localStorage.getItem('managementToken');
    if (!token) return;
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/management/get/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.student) {
        setEditingStudent(res.data.student);
        setIsEditOpen(true);
      }
    } catch (err) {
      console.error('Failed to load student for edit', err);
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-amber-500 to-orange-400"
      portalLabel="Management"
      navSections={NAV}
      searchPlaceholder="Search students…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Student Directory"
        subtitle="Manage enrolled students and admission details"
        actions={
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setIsSheetOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Student
            </Button>
          </div>
        }
      />
      
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 mt-6">
        <StatCard label="Total Students" value={stats.total.toString()} icon={GraduationCap} delta="+12 this month" />
        <StatCard label="Active Students" value={stats.active.toString()} icon={Users} delta="Current enrollments" />
        <StatCard label="Male Students" value={stats.male.toString()} icon={Award} delta="Total count" />
        <StatCard label="Female Students" value={stats.female.toString()} icon={TrendingUp} delta="Total count" />
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search by name, adm no..." 
            className="pl-9" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="hidden" />
        </form>
      </div>

      <DashCard title="All Students" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">Student Name</th>
                <th className="pb-3 font-medium">Admission No</th>
                <th className="pb-3 font-medium">Class & Section</th>
                <th className="pb-3 font-medium">Gender</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">Loading students...</td>
                </tr>
              ) : studentList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">No students found.</td>
                </tr>
              ) : (
                studentList.map((s) => (
                  <tr key={s._id} className="border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium shrink-0">
                          {s.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="font-medium">{s.name}</div>
                      </div>
                    </td>
                    <td className="py-3 text-muted-foreground">{s.admissionNumber}</td>
                    <td className="py-3 font-medium">
                      {s.className} - {s.section}
                    </td>
                    <td className="py-3 text-muted-foreground capitalize">{s.gender}</td>
                    <td className="py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${s.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(s._id)}
                          title="Edit student"
                        >
                          <Edit3 className="h-4 w-4" />
                          <span className="sr-only">Edit Student</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => router.push(`/management/dashboard/student/${s._id}`)}>
                          <ArrowRight className="h-4 w-4" />
                          <span className="sr-only">View Details</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {!isLoading && studentList.length > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <div className="text-sm text-muted-foreground">
              Showing page <span className="font-medium text-foreground">{pagination.page}</span> of <span className="font-medium text-foreground">{pagination.totalPages}</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePrevPage} disabled={pagination.page <= 1}>
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <Button variant="outline" size="sm" onClick={handleNextPage} disabled={pagination.page >= pagination.totalPages}>
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DashCard>

      <CreateStudentSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        onSuccess={() => fetchStudentData(1)}
      />

      <EditStudentSheet
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        student={editingStudent}
        onSuccess={() => fetchStudentData(pagination.page)}
      />
    </DashboardFrame>
  );
}
