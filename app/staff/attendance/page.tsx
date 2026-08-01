'use client';

import { useState, useMemo } from 'react';
import {
  LayoutDashboard, BookOpen, CalendarCheck, ClipboardList,
  GraduationCap, User, Plus, Download, Clock,
  Search, Users, Save, AlertCircle, FileText, BarChart3
} from 'lucide-react';
import { DashboardFrame, DashHeader, type NavSection } from '@/components/dashboard/frame';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/staff/dashboard' },
      { label: 'My Classes', icon: BookOpen, href: '#', badge: '6' },
      { label: 'Attendance', icon: CalendarCheck, href: '/staff/attendance' },
    ],
  },
  {
    label: 'Teaching',
    items: [
      { label: 'Assignments', icon: ClipboardList, href: '#', badge: '24' },
      { label: 'Students', icon: GraduationCap, href: '#' },
      { label: 'Profile', icon: User, href: '#' },
    ],
  },
];

type AttendanceStatus = 'Present' | 'Absent' | 'OD' | 'Leave';

interface Student {
  id: string;
  rollNumber: string;
  name: string;
  status: AttendanceStatus;
  remarks: string;
}

const MOCK_NAMES = [
  'Aria Sharma', 'Ethan Park', 'Mia Chen', 'Liam Costa', 'Sophia Ali',
  'Noah Kim', 'Olivia Patel', 'Lucas Garcia', 'Emma Smith', 'Oliver Jones',
  'Ava Taylor', 'Elijah Brown', 'Isabella Williams', 'William Davis', 'Sophia Miller',
  'James Wilson', 'Charlotte Moore', 'Benjamin Taylor', 'Amelia Anderson', 'Lucas Thomas',
  'Harper Jackson', 'Mason White', 'Evelyn Harris', 'Logan Martin', 'Abigail Thompson',
  'Alexander Garcia', 'Emily Martinez', 'Jacob Robinson', 'Elizabeth Clark', 'Michael Rodriguez',
  'Mila Lewis', 'Daniel Lee', 'Ella Walker', 'Henry Hall', 'Avery Allen',
  'Jackson Young', 'Sofia Hernandez', 'Sebastian King', 'Camila Wright', 'Jack Lopez',
  'Chloe Hill', 'Owen Scott'
];

export default function StaffAttendancePage() {
  // Pre-select for logged in Class Teacher
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [className, setClassName] = useState('10');
  const [section, setSection] = useState('B');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [isLoaded, setIsLoaded] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyExceptions, setShowOnlyExceptions] = useState(false);
  
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showEditPrompt, setShowEditPrompt] = useState(false);

  const handleLoadClass = () => {
    if (!academicYear || !className || !section || !date) {
      toast.error('Please select all fields to load the class.');
      return;
    }

    // Simulate checking for existing attendance
    if (className === '10' && section === 'A') {
      setShowEditPrompt(true);
      return;
    }

    loadStudents(false);
  };

  const loadStudents = (isEditing: boolean) => {
    const loadedStudents = MOCK_NAMES.map((name, i) => ({
      id: `std-${i + 1}`,
      rollNumber: `${101 + i}`,
      name,
      status: 'Present' as AttendanceStatus,
      remarks: '',
    }));

    if (isEditing) {
      // Mock some existing exceptions
      loadedStudents[2].status = 'Absent';
      loadedStudents[5].status = 'OD';
    }

    setStudents(loadedStudents);
    setIsLoaded(true);
    setShowEditPrompt(false);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setStudents(prev => 
      prev.map(s => s.id === studentId ? { ...s, status } : s)
    );
  };

  const handleSave = () => {
    setShowConfirmDialog(true);
  };

  const confirmSave = () => {
    setShowConfirmDialog(false);
    toast.success('Attendance submitted successfully.');
    // Optional: reset state or keep it loaded
  };

  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let od = 0;
    let leave = 0;
    students.forEach(s => {
      if (s.status === 'Present') present++;
      if (s.status === 'Absent') absent++;
      if (s.status === 'OD') od++;
      if (s.status === 'Leave') leave++;
    });
    return { total: students.length, present, absent, od, leave };
  }, [students]);

  const filteredStudents = useMemo(() => {
    let result = students;
    if (showOnlyExceptions) {
      result = result.filter(s => s.status !== 'Present');
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s => 
        s.name.toLowerCase().includes(q) || s.rollNumber.includes(q)
      );
    }
    return result;
  }, [students, showOnlyExceptions, searchQuery]);

  return (
    <DashboardFrame 
      brandGradient="from-teal-500 to-cyan-400"
      portalLabel="Staff / Teacher"
      navSections={NAV}
      searchPlaceholder="Search classes, students, assignments…"
      profileName="Ms. Tan"
      profileInitials="MT"
      notifications={[
        { title: '24 grades due Friday', sub: 'Reminder · 1h ago' },
        { title: 'Parent messaged about project', sub: 'Aria’s parent · 3h ago' },
        { title: 'Resource request approved', sub: 'Library · 5h ago' },
      ]}
    >
      <DashHeader
        title="Attendance"
        subtitle="Upload today's attendance for your assigned class."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => window.history.back()}>
              Cancel
            </Button>
            <Button size="sm" disabled={!isLoaded} onClick={handleSave}>
              <Save className="mr-1.5 h-4 w-4" /> Submit Attendance
            </Button>
          </>
        }
      />

      {/* Class Selection */}
      <Card className="mt-6">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Academic Year</label>
                <Select value={academicYear} onValueChange={setAcademicYear}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2026-2027">2026-2027</SelectItem>
                    <SelectItem value="2025-2026">2025-2026</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Class</label>
                <Select value={className} onValueChange={setClassName}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Class" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="9">Grade 9</SelectItem>
                    <SelectItem value="10">Grade 10</SelectItem>
                    <SelectItem value="11">Grade 11</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Section</label>
                <Select value={section} onValueChange={setSection}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Section" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">A</SelectItem>
                    <SelectItem value="B">B</SelectItem>
                    <SelectItem value="C">C</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Date</label>
                <Input type="date" value={date} onChange={(e: any) => setDate(e.target.value)} />
              </div>
            </div>
            <Button onClick={handleLoadClass} className="w-full sm:w-auto">
              Load Class
            </Button>
          </div>
        </CardContent>
      </Card>

      {!isLoaded ? (
        <div className="mt-12 flex flex-col items-center justify-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 mb-4">
            <Users className="h-10 w-10 text-primary" />
          </div>
          <h3 className="text-lg font-semibold">No Class Loaded</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Select Academic Year, Class, Section and Date, then click Load Class to begin uploading attendance.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="mt-6 grid gap-4 grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <span className="text-sm font-medium text-muted-foreground">Total Students</span>
                <span className="text-3xl font-bold mt-1">{stats.total}</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <span className="text-sm font-medium text-muted-foreground">Present</span>
                <span className="text-3xl font-bold mt-1 text-green-600 dark:text-green-500">{stats.present}</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <span className="text-sm font-medium text-muted-foreground">Absent</span>
                <span className="text-3xl font-bold mt-1 text-red-600 dark:text-red-500">{stats.absent}</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <span className="text-sm font-medium text-muted-foreground">OD / Leave</span>
                <span className="text-3xl font-bold mt-1 text-blue-600 dark:text-blue-500">{stats.od + stats.leave}</span>
              </CardContent>
            </Card>
          </div>

          {/* Controls */}
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by Roll Number or Name..." 
                className="pl-9"
                value={searchQuery}
                onChange={(e: any) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch 
                id="exceptions" 
                checked={showOnlyExceptions}
                onCheckedChange={setShowOnlyExceptions}
              />
              <label
                htmlFor="exceptions"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Show Only Exceptions
              </label>
            </div>
          </div>

          {/* Table */}
          <Card className="mt-4 overflow-hidden mb-24">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[120px]">Roll Number</TableHead>
                    <TableHead>Student Name</TableHead>
                    <TableHead className="w-[300px]">Attendance Status</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                        No students found matching your criteria.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredStudents.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">{student.rollNumber}</TableCell>
                        <TableCell>{student.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleStatusChange(student.id, 'Present')}
                              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                                student.status === 'Present' 
                                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-800' 
                                  : 'bg-transparent text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              onClick={() => handleStatusChange(student.id, 'Absent')}
                              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                                student.status === 'Absent' 
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800' 
                                  : 'bg-transparent text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              Absent
                            </button>
                            <button
                              onClick={() => handleStatusChange(student.id, 'OD')}
                              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                                student.status === 'OD' 
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200 dark:border-blue-800' 
                                  : 'bg-transparent text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              OD
                            </button>
                            <button
                              onClick={() => handleStatusChange(student.id, 'Leave')}
                              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                                student.status === 'Leave' 
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800' 
                                  : 'bg-transparent text-muted-foreground hover:bg-muted'
                              }`}
                            >
                              Leave
                            </button>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Input 
                            className="h-8 w-full max-w-[200px]" 
                            placeholder="Optional remark" 
                            value={student.remarks}
                            onChange={(e: any) => {
                              setStudents(prev => prev.map(s => s.id === student.id ? { ...s, remarks: e.target.value } : s));
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </>
      )}

      {/* Sticky Bottom Bar */}
      {isLoaded && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t bg-background/80 backdrop-blur-md p-4 shadow-[0_-4px_14px_rgba(0,0,0,0.05)] md:pl-64">
          <div className="container mx-auto flex items-center justify-between">
            <p className="text-sm text-muted-foreground hidden sm:block">
              <strong className="text-foreground">{stats.present}</strong> Present · <strong className="text-foreground">{stats.total - stats.present}</strong> Exceptions
            </p>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => window.history.back()}>
                Cancel
              </Button>
              <Button className="flex-1 sm:flex-none" onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" /> Submit Attendance
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Prompt Dialog */}
      <Dialog open={showEditPrompt} onOpenChange={setShowEditPrompt}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Attendance Already Exists
            </DialogTitle>
            <DialogDescription>
              Attendance records for Grade {className}-{section} on {date} already exist. Would you like to edit the existing records or cancel?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditPrompt(false)}>Cancel</Button>
            <Button onClick={() => loadStudents(true)}>Edit Records</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Save Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Attendance?</DialogTitle>
            <DialogDescription>
              You are about to submit attendance for <strong>Class : {className} {section}</strong> on <strong>{date === new Date().toISOString().split('T')[0] ? 'Today' : date}</strong>.
              <br /><br />
              Present : {stats.present}<br/>
              Absent : {stats.absent}<br/>
              OD : {stats.od}<br/>
              Leave : {stats.leave}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>Cancel</Button>
            <Button onClick={confirmSave}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </DashboardFrame>
  );
}
