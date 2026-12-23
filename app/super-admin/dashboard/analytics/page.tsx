'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Code2,
  Copy,
  Check,
  DollarSign,
  Download,
  Eye,
  FileSpreadsheet,
  FilterX,
  GraduationCap,
  Layers,
  PieChart as PieChartIcon,
  RefreshCw,
  School,
  Search,
  Users,
} from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import { BarTrend, DonutChart } from '@/components/dashboard/charts';
import { SUPER_ADMIN_NAV } from '@/components/dashboard/super-admin/super-admin-shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

type CollectionKey =
  | 'schools'
  | 'students'
  | 'staffs'
  | 'classes'
  | 'attendances'
  | 'leaves'
  | 'exams'
  | 'fees'
  | 'ai_usage';

interface SchoolOption {
  _id: string;
  schoolName: string;
  schoolCode: string;
}

const CHART_PALETTE = [
  'hsl(217 76% 45%)',
  'hsl(152 69% 42%)',
  'hsl(38 92% 50%)',
  'hsl(347 77% 58%)',
  'hsl(262 70% 55%)',
  'hsl(190 80% 42%)',
];

export default function SuperAdminAnalyticsDocumentsPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Super Admin');
  const [profileInitials, setProfileInitials] = useState('SA');
  const [schools, setSchools] = useState<SchoolOption[]>([]);

  const [collection, setCollection] = useState<CollectionKey>('schools');
  const [documents, setDocuments] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [schoolIdFilter, setSchoolIdFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [portalFilter, setPortalFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Document Inspector Modal
  const [inspectedDoc, setInspectedDoc] = useState<any | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/login/super-admin');
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [profileRes, schoolsRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/profile`, { headers }),
          axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/all/schools`, { headers }),
        ]);

        const user =
          profileRes.data.admin ||
          profileRes.data.user ||
          profileRes.data.existingUser ||
          profileRes.data;
        if (user?.name) {
          setProfileName(user.name);
          setProfileInitials(user.name.substring(0, 2).toUpperCase());
        }
        setSchools(schoolsRes.data?.schools || []);
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('adminToken');
          router.push('/login/super-admin');
        }
      }
    };

    init();
  }, [router]);

  const fetchDocuments = useCallback(
    async (pageToFetch = 1) => {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const params: Record<string, string | number> = {
        collection,
        page: pageToFetch,
        limit: 20,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (schoolIdFilter !== 'all') params.schoolId = schoolIdFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (collection === 'students' && genderFilter !== 'all') params.gender = genderFilter;
      if (collection === 'staffs' && roleFilter !== 'all') params.role = roleFilter;
      if (collection === 'exams' && subjectFilter.trim()) params.subject = subjectFilter.trim();
      if (collection === 'fees' && categoryFilter.trim()) params.category = categoryFilter.trim();
      if (collection === 'ai_usage' && portalFilter !== 'all') params.portal = portalFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      try {
        setIsLoading(true);
        setErrorMsg('');
        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/analytics/documents`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (res.data?.data) {
          setDocuments(res.data.data.documents || []);
          setPagination(
            res.data.data.pagination || { page: 1, limit: 20, totalPages: 1, total: 0 }
          );
        }
      } catch (error: any) {
        console.error('Failed to fetch documents', error);
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          localStorage.removeItem('adminToken');
          router.push('/login/super-admin');
        } else {
          setErrorMsg(error.response?.data?.message || 'Failed to fetch detailed documents.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [
      collection,
      debouncedSearch,
      schoolIdFilter,
      statusFilter,
      genderFilter,
      roleFilter,
      subjectFilter,
      categoryFilter,
      portalFilter,
      startDate,
      endDate,
      router,
    ]
  );

  useEffect(() => {
    fetchDocuments(1);
  }, [fetchDocuments]);

  const handleCollectionChange = (val: string) => {
    setCollection(val as CollectionKey);
    setStatusFilter('all');
    setGenderFilter('all');
    setRoleFilter('all');
    setSubjectFilter('');
    setCategoryFilter('');
    setPortalFilter('all');
  };

  const resetAllFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setSchoolIdFilter('all');
    setStatusFilter('all');
    setGenderFilter('all');
    setRoleFilter('all');
    setSubjectFilter('');
    setCategoryFilter('');
    setPortalFilter('all');
    setStartDate('');
    setEndDate('');
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    schoolIdFilter !== 'all' ||
    statusFilter !== 'all' ||
    genderFilter !== 'all' ||
    roleFilter !== 'all' ||
    Boolean(subjectFilter.trim()) ||
    Boolean(categoryFilter.trim()) ||
    portalFilter !== 'all' ||
    Boolean(startDate) ||
    Boolean(endDate);

  const { tabKpis, statusDonutData, groupBarData, barTitle } = useMemo(() => {
    const statusMap = new Map<string, number>();
    const groupMap = new Map<string, { label: string; count: number; secondary: number }>();

    for (const doc of documents) {
      let statusKey = 'OTHER';
      let groupKey = doc.schoolDoc?.schoolName || doc.schoolName || 'School';
      let secVal = 0;

      if (collection === 'students') {
        statusKey = String(doc.status || 'active').toUpperCase();
        groupKey = doc.classDoc ? `${doc.classDoc.className}-${doc.classDoc.section}` : groupKey;
      } else if (collection === 'staffs') {
        statusKey = doc.isblocked ? 'BLOCKED' : 'ACTIVE';
        groupKey = String(doc.role || 'staff').replace(/_/g, ' ');
      } else if (collection === 'exams') {
        statusKey = String(doc.status || 'SCHEDULED').toUpperCase();
        groupKey = String(doc.subject || 'Subject');
      } else if (collection === 'attendances') {
        statusKey = String(doc.session?.morning?.status || doc.session?.afternoon?.status || 'PENDING').toUpperCase();
        groupKey = doc.classDoc ? `${doc.classDoc.className}-${doc.classDoc.section}` : groupKey;
      } else if (collection === 'fees') {
        statusKey = String(doc.status || 'PENDING').toUpperCase();
        groupKey = String(doc.category || 'Tuition');
        secVal = Number(doc.paidAmount || 0);
      } else if (collection === 'ai_usage') {
        statusKey = String(doc.portal || 'portal');
        groupKey = doc.schoolDoc?.schoolName || 'School';
        secVal = Number(doc.totalTokens || 0);
      } else if (collection === 'schools') {
        statusKey = String(doc.status || 'active').toUpperCase();
        groupKey = String(doc.schoolName || 'School');
        secVal = Number(doc.studentCount || 0);
      } else if (collection === 'classes') {
        statusKey = doc.teacherDoc ? 'ASSIGNED' : 'UNASSIGNED';
        groupKey = doc.schoolDoc?.schoolName || 'School';
        secVal = Number(doc.studentCount || 0);
      } else {
        statusKey = String(doc.status || 'PENDING').toUpperCase();
        groupKey = String(doc.leaveType || 'Leave');
      }

      statusMap.set(statusKey, (statusMap.get(statusKey) || 0) + 1);
      const prev = groupMap.get(groupKey) || { label: groupKey, count: 0, secondary: 0 };
      prev.count += collection === 'fees' ? Number(doc.amount || 0) : 1;
      prev.secondary += secVal;
      groupMap.set(groupKey, prev);
    }

    const donut = Array.from(statusMap.entries()).map(([name, value], idx) => ({
      name,
      value,
      fill: CHART_PALETTE[idx % CHART_PALETTE.length],
    }));

    const bars = Array.from(groupMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const activeCount = statusMap.get('ACTIVE') || statusMap.get('PUBLISHED') || statusMap.get('PRESENT') || statusMap.get('PAID') || statusMap.get('APPROVED') || statusMap.get('ASSIGNED') || 0;
    const secondaryTotal = documents.reduce(
      (sum, d) => sum + (collection === 'fees' ? Number(d.amount || 0) : collection === 'ai_usage' ? Number(d.totalTokens || 0) : 0),
      0
    );

    const kpis = [
      {
        label: `Total Matching ${collection.replace('_', ' ')}`,
        value: pagination.total.toLocaleString(),
        delta: `${documents.length} on page`,
        icon: Layers,
        accent: 'from-blue-500 to-cyan-400',
      },
      {
        label:
          collection === 'fees'
            ? 'Page Billed Total'
            : collection === 'ai_usage'
            ? 'Page Tokens Used'
            : 'Primary Active / Completed',
        value:
          collection === 'fees'
            ? `$${secondaryTotal.toLocaleString()}`
            : collection === 'ai_usage'
            ? secondaryTotal.toLocaleString()
            : activeCount.toLocaleString(),
        delta: `${donut.length} categories`,
        icon: CheckCircle2,
        accent: 'from-emerald-500 to-teal-400',
      },
      {
        label: 'Distinct Groups (Page)',
        value: String(groupMap.size),
        delta: schoolIdFilter === 'all' ? 'All schools' : 'Filtered school',
        icon: Activity,
        accent: 'from-indigo-500 to-violet-400',
      },
      {
        label: 'Current Page',
        value: `${pagination.page} / ${Math.max(pagination.totalPages, 1)}`,
        delta: hasActiveFilters ? 'Filters active' : 'Unfiltered',
        icon: BarChart3,
        accent: 'from-amber-500 to-orange-400',
      },
    ];

    const dynamicBarTitle =
      collection === 'fees'
        ? 'Fee Billed vs Paid by Category ($)'
        : collection === 'ai_usage'
        ? 'AI Requests by School'
        : collection === 'exams'
        ? 'Exams by Subject'
        : collection === 'staffs'
        ? 'Staff by Role'
        : 'Distribution by Group';

    return { tabKpis: kpis, statusDonutData: donut, groupBarData: bars, barTitle: dynamicBarTitle };
  }, [documents, pagination, collection, schoolIdFilter, hasActiveFilters]);

  const handleExportJson = async () => {
    if (documents.length === 0 || isExporting) return;
    let rowsToExport = documents;
    const token = localStorage.getItem('adminToken');
    if (token && pagination.total > documents.length) {
      try {
        setIsExporting(true);
        const params: Record<string, string | number> = {
          collection,
          exportAll: 'true',
        };
        if (debouncedSearch) params.search = debouncedSearch;
        if (schoolIdFilter !== 'all') params.schoolId = schoolIdFilter;
        if (statusFilter !== 'all') params.status = statusFilter;
        if (collection === 'students' && genderFilter !== 'all') params.gender = genderFilter;
        if (collection === 'staffs' && roleFilter !== 'all') params.role = roleFilter;
        if (collection === 'exams' && subjectFilter.trim()) params.subject = subjectFilter.trim();
        if (collection === 'fees' && categoryFilter.trim()) params.category = categoryFilter.trim();
        if (collection === 'ai_usage' && portalFilter !== 'all') params.portal = portalFilter;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const res = await axios.get(`${process.env.NEXT_PUBLIC_URL}/admin/analytics/documents`, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });
        if (Array.isArray(res.data?.data?.documents)) {
          rowsToExport = res.data.data.documents;
        }
      } catch (err) {
        console.error('Failed to fetch all documents for export', err);
      } finally {
        setIsExporting(false);
      }
    }

    const blob = new Blob([JSON.stringify(rowsToExport, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${collection}-documents-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyDocJson = async () => {
    if (!inspectedDoc) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(inspectedDoc, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <DashboardFrame
      brandGradient="from-blue-500 to-cyan-400"
      portalLabel="Super Admin"
      navSections={SUPER_ADMIN_NAV}
      searchPlaceholder="Search platform documents…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="Detailed Document Analytics"
        subtitle="Inspect raw and aggregated MongoDB documents across every collection in the network"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchDocuments(pagination.page)}
              disabled={isLoading}
            >
              <RefreshCw className={cn('mr-1.5 h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={handleExportJson} disabled={documents.length === 0 || isExporting}>
              <Download className="mr-1.5 h-4 w-4" /> {isExporting ? 'Exporting...' : 'Export JSON'}
            </Button>
          </div>
        }
      />

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <Tabs value={collection} onValueChange={handleCollectionChange} className="space-y-4">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="schools">
            <School className="mr-1.5 h-4 w-4" /> Schools
          </TabsTrigger>
          <TabsTrigger value="students">
            <GraduationCap className="mr-1.5 h-4 w-4" /> Students
          </TabsTrigger>
          <TabsTrigger value="staffs">
            <Users className="mr-1.5 h-4 w-4" /> Staff
          </TabsTrigger>
          <TabsTrigger value="classes">
            <BookOpen className="mr-1.5 h-4 w-4" /> Classes
          </TabsTrigger>
          <TabsTrigger value="attendances">
            <CalendarCheck className="mr-1.5 h-4 w-4" /> Attendance
          </TabsTrigger>
          <TabsTrigger value="leaves">
            <ClipboardList className="mr-1.5 h-4 w-4" /> Leaves
          </TabsTrigger>
          <TabsTrigger value="exams">
            <FileSpreadsheet className="mr-1.5 h-4 w-4" /> Exams
          </TabsTrigger>
          <TabsTrigger value="fees">
            <DollarSign className="mr-1.5 h-4 w-4" /> Fees
          </TabsTrigger>
          <TabsTrigger value="ai_usage">
            <Bot className="mr-1.5 h-4 w-4" /> AI Usage
          </TabsTrigger>
        </TabsList>

        <DashCard
          title={`${collection.charAt(0).toUpperCase() + collection.slice(1).replace('_', ' ')} Analytics & Documents (${pagination.total})`}
          subtitle="Visual breakdown, entity-specific filters, date filters, and document inspector"
          icon={BarChart3}
          action={
            hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={resetAllFilters}>
                <FilterX className="mr-1.5 h-3.5 w-3.5" /> Reset Filters
              </Button>
            ) : undefined
          }
        >
          <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tabKpis.map((kpi, idx) => (
              <StatCard
                key={kpi.label}
                index={idx}
                label={kpi.label}
                value={kpi.value}
                delta={kpi.delta}
                icon={kpi.icon}
                accent={kpi.accent}
              />
            ))}
          </div>

          <div className="mb-5 grid gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-border bg-surface-2/50 p-4 lg:col-span-2">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <BarChart3 className="h-3.5 w-3.5 text-primary" /> {barTitle}
              </div>
              {groupBarData.length === 0 ? (
                <div className="flex h-[180px] items-center justify-center text-xs text-muted-foreground">
                  No data for current filters.
                </div>
              ) : (
                <BarTrend
                  data={groupBarData}
                  xKey="label"
                  series={
                    collection === 'fees'
                      ? [
                          { key: 'count', color: 'hsl(217 76% 45%)', name: 'Billed ($)' },
                          { key: 'secondary', color: 'hsl(152 69% 42%)', name: 'Paid ($)' },
                        ]
                      : [{ key: 'count', color: 'hsl(217 76% 45%)', name: 'Count' }]
                  }
                  height={180}
                />
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface-2/50 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <PieChartIcon className="h-3.5 w-3.5 text-primary" /> Status / Segment Mix
              </div>
              {statusDonutData.length === 0 ? (
                <div className="flex h-[180px] items-center justify-center text-xs text-muted-foreground">
                  No breakdown available.
                </div>
              ) : (
                <DonutChart data={statusDonutData} height={180} />
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor="doc-search">Search Database</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="doc-search"
                  placeholder="Name, code, email..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>School</Label>
              <Select value={schoolIdFilter} onValueChange={setSchoolIdFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Schools" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Schools</SelectItem>
                  {schools.map((sch) => (
                    <SelectItem key={sch._id} value={sch._id}>
                      {sch.schoolName} ({sch.schoolCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {collection !== 'classes' && collection !== 'ai_usage' && (
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {collection === 'staffs' ? (
                      <>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="blocked">Blocked</SelectItem>
                      </>
                    ) : collection === 'attendances' ? (
                      <>
                        <SelectItem value="PRESENT">PRESENT</SelectItem>
                        <SelectItem value="ABSENT">ABSENT</SelectItem>
                        <SelectItem value="LATE">LATE</SelectItem>
                      </>
                    ) : collection === 'leaves' ? (
                      <>
                        <SelectItem value="PENDING">PENDING</SelectItem>
                        <SelectItem value="APPROVED">APPROVED</SelectItem>
                        <SelectItem value="REJECTED">REJECTED</SelectItem>
                      </>
                    ) : collection === 'exams' ? (
                      <>
                        <SelectItem value="SCHEDULED">SCHEDULED</SelectItem>
                        <SelectItem value="ONGOING">ONGOING</SelectItem>
                        <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                        <SelectItem value="PUBLISHED">PUBLISHED</SelectItem>
                      </>
                    ) : collection === 'fees' ? (
                      <>
                        <SelectItem value="PAID">PAID</SelectItem>
                        <SelectItem value="PARTIAL">PARTIAL</SelectItem>
                        <SelectItem value="PENDING">PENDING</SelectItem>
                        <SelectItem value="OVERDUE">OVERDUE</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            {collection === 'students' && (
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select value={genderFilter} onValueChange={setGenderFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {collection === 'staffs' && (
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="teacher">Teacher</SelectItem>
                    <SelectItem value="attendance_cell">Attendance Cell</SelectItem>
                    <SelectItem value="examination_cell">Examination Cell</SelectItem>
                    <SelectItem value="fees_management">Fees Management</SelectItem>
                    <SelectItem value="notice_management">Notice Management</SelectItem>
                    <SelectItem value="management">Management</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {collection === 'exams' && (
              <div className="space-y-1.5">
                <Label htmlFor="doc-subject">Subject</Label>
                <Input
                  id="doc-subject"
                  placeholder="Filter subject..."
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                />
              </div>
            )}

            {collection === 'fees' && (
              <div className="space-y-1.5">
                <Label htmlFor="doc-category">Fee Category</Label>
                <Input
                  id="doc-category"
                  placeholder="Tuition, Transport..."
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                />
              </div>
            )}

            {collection === 'ai_usage' && (
              <div className="space-y-1.5">
                <Label>Portal</Label>
                <Select value={portalFilter} onValueChange={setPortalFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Portals" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Portals</SelectItem>
                    <SelectItem value="attendance">Attendance</SelectItem>
                    <SelectItem value="examination">Examination</SelectItem>
                    <SelectItem value="fees_management">Fees Management</SelectItem>
                    <SelectItem value="management">Management</SelectItem>
                    <SelectItem value="notice_management">Notice</SelectItem>
                    <SelectItem value="school_admin">School Admin</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="parent">Parent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {collection !== 'schools' && collection !== 'classes' && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-start">From Date</Label>
                  <Input
                    id="doc-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-end">To Date</Label>
                  <Input
                    id="doc-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {collection === 'schools' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Document ID</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Type / City</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Counts (Stu/Stf/Cls)</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'students' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Document ID</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Student</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Adm / Roll</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School / Class</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'staffs' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Document ID</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Staff</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Role</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'classes' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Document ID</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Class</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Teacher</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Students</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'attendances' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Date</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Student</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School / Class</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Morning</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Afternoon</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'leaves' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Student</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School / Class</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Type</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Reason</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'exams' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Exam Title</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Subject</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School / Class</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Exam Date</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'fees' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">Student / Title</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Category / Term</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">School</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Amount / Paid</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
                {collection === 'ai_usage' && (
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-3 font-medium whitespace-nowrap">School</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Portal</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Model</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Tokens</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">Est. Bill</th>
                    <th className="py-3 pl-3 font-medium text-right whitespace-nowrap">Inspect</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-muted-foreground">
                      Loading collection documents...
                    </td>
                  </tr>
                ) : documents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-muted-foreground">
                      No documents match the current filters.
                    </td>
                  </tr>
                ) : (
                  documents.map((doc) => (
                    <tr
                      key={doc._id}
                      className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors"
                    >
                      {collection === 'schools' && (
                        <>
                          <td className="py-3 pr-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {String(doc._id).slice(-8)}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <div className="font-medium">{doc.schoolName}</div>
                            <div className="text-xs text-muted-foreground">{doc.schoolCode}</div>
                          </td>
                          <td className="px-3 py-3 capitalize text-muted-foreground whitespace-nowrap">
                            {doc.schoolType} · {doc.address?.city || '—'}
                          </td>
                          <td className="px-3 py-3 font-medium whitespace-nowrap">
                            {doc.studentCount || 0} / {doc.staffCount || 0} / {doc.classCount || 0}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="outline" className="capitalize">
                              {doc.status}
                            </Badge>
                          </td>
                        </>
                      )}

                      {collection === 'students' && (
                        <>
                          <td className="py-3 pr-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {String(doc._id).slice(-8)}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <div className="font-medium">{doc.name}</div>
                            <div className="text-xs capitalize text-muted-foreground">
                              {doc.gender || '—'} · {doc.bloodGroup || '—'}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.admissionNumber} · #{doc.rollNumber}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'} ·{' '}
                            {doc.classDoc ? `${doc.classDoc.className}-${doc.classDoc.section}` : '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="outline" className="capitalize">
                              {doc.status}
                            </Badge>
                          </td>
                        </>
                      )}

                      {collection === 'staffs' && (
                        <>
                          <td className="py-3 pr-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {String(doc._id).slice(-8)}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <div className="font-medium">{doc.name}</div>
                            <div className="text-xs text-muted-foreground">{doc.email}</div>
                          </td>
                          <td className="px-3 py-3 capitalize text-muted-foreground whitespace-nowrap">
                            {String(doc.role || '').replace(/_/g, ' ')}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant={doc.isblocked ? 'destructive' : 'outline'}>
                              {doc.isblocked ? 'Blocked' : 'Active'}
                            </Badge>
                          </td>
                        </>
                      )}

                      {collection === 'classes' && (
                        <>
                          <td className="py-3 pr-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {String(doc._id).slice(-8)}
                          </td>
                          <td className="px-3 py-3 font-medium whitespace-nowrap">
                            {doc.className} - {doc.section}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.staffDoc?.name || 'Unassigned'}
                          </td>
                          <td className="px-3 py-3 font-medium whitespace-nowrap">
                            {doc.studentCount || 0}
                          </td>
                        </>
                      )}

                      {collection === 'attendances' && (
                        <>
                          <td className="py-3 pr-3 font-medium whitespace-nowrap">
                            {doc.date ? new Date(doc.date).toISOString().slice(0, 10) : '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <div className="font-medium">{doc.studentDoc?.name || '—'}</div>
                            <div className="text-xs text-muted-foreground">
                              #{doc.studentDoc?.rollNumber || '—'}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'} ·{' '}
                            {doc.classDoc ? `${doc.classDoc.className}-${doc.classDoc.section}` : '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="outline">{doc.session?.morning?.status || '—'}</Badge>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="outline">{doc.session?.afternoon?.status || '—'}</Badge>
                          </td>
                        </>
                      )}

                      {collection === 'leaves' && (
                        <>
                          <td className="py-3 pr-3 font-medium whitespace-nowrap">
                            {doc.studentDoc?.name || '—'}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'} ·{' '}
                            {doc.classDoc ? `${doc.classDoc.className}-${doc.classDoc.section}` : '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="secondary">{doc.leaveType}</Badge>
                          </td>
                          <td className="max-w-xs px-3 py-3">
                            <p className="truncate">{doc.reason}</p>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="outline">{doc.status}</Badge>
                          </td>
                        </>
                      )}

                      {collection === 'exams' && (
                        <>
                          <td className="py-3 pr-3 font-medium whitespace-nowrap">{doc.title}</td>
                          <td className="px-3 py-3 whitespace-nowrap">{doc.subject}</td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'} ·{' '}
                            {doc.classDoc ? `${doc.classDoc.className}-${doc.classDoc.section}` : '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {doc.examDate ? new Date(doc.examDate).toISOString().slice(0, 10) : '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="outline">{doc.status}</Badge>
                          </td>
                        </>
                      )}

                      {collection === 'fees' && (
                        <>
                          <td className="py-3 pr-3 font-medium whitespace-nowrap">
                            {doc.studentDoc?.name || doc.title || '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {doc.category} · {doc.term}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            ${Number(doc.amount || 0).toLocaleString()} (Paid $
                            {Number(doc.paidAmount || 0).toLocaleString()})
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="outline">{doc.status}</Badge>
                          </td>
                        </>
                      )}

                      {collection === 'ai_usage' && (
                        <>
                          <td className="py-3 pr-3 font-medium whitespace-nowrap">
                            {doc.schoolDoc?.schoolName || '—'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <Badge variant="secondary">{doc.portal}</Badge>
                          </td>
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                            {doc.aiModel}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {Number(doc.totalTokens || 0).toLocaleString()} tokens
                          </td>
                          <td className="px-3 py-3 font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            ${Number(doc.estimatedCostUsd || 0).toFixed(4)}
                          </td>
                        </>
                      )}

                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setInspectedDoc(doc)}
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" /> View Doc
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!isLoading && documents.length > 0 && (
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
              <div className="text-sm text-muted-foreground">
                Page <span className="font-medium text-foreground">{pagination.page}</span> of{' '}
                <span className="font-medium text-foreground">
                  {Math.max(pagination.totalPages, 1)}
                </span>{' '}
                ({pagination.total} documents)
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fetchDocuments(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fetchDocuments(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                >
                  Next <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </DashCard>
      </Tabs>

      {/* Raw Document Inspector Modal */}
      <Dialog open={!!inspectedDoc} onOpenChange={(open) => !open && setInspectedDoc(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-blue-500" />
              Document Inspector ({collection})
            </DialogTitle>
            <DialogDescription>
              ID: {inspectedDoc?._id}
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={handleCopyDocJson}>
              {copiedJson ? (
                <>
                  <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" /> Copied
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy JSON
                </>
              )}
            </Button>
          </div>

          <ScrollArea className="max-h-[60vh] rounded-xl border border-border bg-surface-2 p-4">
            <pre className="text-xs leading-relaxed text-foreground">
              {inspectedDoc ? JSON.stringify(inspectedDoc, null, 2) : ''}
            </pre>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </DashboardFrame>
  );
}
