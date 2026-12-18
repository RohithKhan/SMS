'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CalendarDays, Edit3, List, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import {
  HolidayCalendar,
  type CalendarHolidayItem,
} from '@/components/dashboard/holiday-calendar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ATTENDANCE_NAV,
  HOLIDAY_TYPES,
  formatUtcDateDisplay,
  getTodayDateInput,
  toUtcDateInput,
  type HolidayType,
  type IHolidayRecord,
} from '@/components/dashboard/attendance/attendance-shared';

export default function AttendanceHolidaysPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Attendance Cell');
  const [profileInitials, setProfileInitials] = useState('AC');

  const [holidays, setHolidays] = useState<IHolidayRecord[]>([]);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [holidayType, setHolidayType] = useState<HolidayType>('PUBLIC');
  const [startDate, setStartDate] = useState(() => getTodayDateInput());
  const [endDate, setEndDate] = useState(() => getTodayDateInput());
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadHolidays = useCallback(async () => {
    const token = localStorage.getItem('attendanceToken');
    if (!token) {
      router.push('/login/attendance');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, holRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/attendance/holidays`, {
          headers,
          params: {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(typeFilter !== 'ALL' ? { holidayType: typeFilter } : {}),
          },
        }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Attendance Cell';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      setHolidays(holRes.data?.holidays || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('attendanceToken');
        router.push('/login/attendance');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router, search, typeFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadHolidays();
    }, 200);
    return () => clearTimeout(t);
  }, [loadHolidays]);

  const openCreateModal = (presetDate?: string) => {
    setEditingId(null);
    setTitle('');
    setHolidayType('PUBLIC');
    const target = presetDate || getTodayDateInput();
    setStartDate(target);
    setEndDate(target);
    setDescription('');
    setModalOpen(true);
  };

  const openEditModal = (item: IHolidayRecord) => {
    setEditingId(item._id);
    setTitle(item.title);
    setHolidayType(item.holidayType);
    setStartDate(toUtcDateInput(item.startDate));
    setEndDate(toUtcDateInput(item.endDate));
    setDescription(item.description || '');
    setModalOpen(true);
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('attendanceToken');
    if (!token) return;

    try {
      setIsSaving(true);
      setFeedback(null);
      const payload = { title, holidayType, startDate, endDate, description };

      if (editingId) {
        await axios.put(`${process.env.NEXT_PUBLIC_URL}/attendance/holidays/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFeedback({ type: 'success', text: 'Holiday updated successfully.' });
      } else {
        await axios.post(`${process.env.NEXT_PUBLIC_URL}/attendance/holidays`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFeedback({ type: 'success', text: 'Holiday declared successfully. Attendance is automatically disabled on these dates.' });
      }
      setModalOpen(false);
      loadHolidays();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save holiday',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    const token = localStorage.getItem('attendanceToken');
    if (!token || !window.confirm('Delete this declared holiday?')) return;

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_URL}/attendance/holidays/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFeedback({ type: 'success', text: 'Holiday removed.' });
      loadHolidays();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete holiday',
      });
    }
  };

  const todayIso = getTodayDateInput();
  const upcomingCount = holidays.filter((h) => toUtcDateInput(h.endDate) >= todayIso).length;

  return (
    <DashboardFrame
      brandGradient="from-sky-500 to-indigo-400"
      portalLabel="Attendance Cell"
      navSections={ATTENDANCE_NAV}
      searchPlaceholder="Search holidays…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="School Holidays & Non-Working Days"
        subtitle="Declare holidays to block roll-call marking and notify staff & parents"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={viewMode === 'calendar' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('calendar')}
            >
              <CalendarDays className="mr-1.5 h-4 w-4" /> Calendar
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="mr-1.5 h-4 w-4" /> List
            </Button>
            <Button size="sm" onClick={() => openCreateModal()}>
              <Plus className="mr-1.5 h-4 w-4" /> Declare Holiday
            </Button>
          </div>
        }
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

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <StatCard
          index={0}
          label="Declared Holidays"
          value={String(holidays.length)}
          delta="Total in calendar"
          icon={CalendarDays}
          accent="from-sky-500 to-indigo-400"
        />
        <StatCard
          index={1}
          label="Upcoming / Active"
          value={String(upcomingCount)}
          delta="Attendance automatically paused"
          icon={CalendarDays}
          accent="from-indigo-500 to-violet-400"
        />
      </div>

      {viewMode === 'calendar' ? (
        <div className="mb-5">
          <HolidayCalendar
            holidays={holidays}
            onCreateForDate={(dateIso) => openCreateModal(dateIso)}
            onSelectHoliday={(item: CalendarHolidayItem) => {
              const found = holidays.find((h) => h._id === item._id);
              if (found) openEditModal(found);
            }}
          />
        </div>
      ) : null}

      <DashCard title="Holiday Calendar List" subtitle="Search and filter declared holidays" icon={CalendarDays}>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search holiday title or note…"
              className="pl-9"
            />
          </div>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Holiday Types</SelectItem>
              {HOLIDAY_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading holidays…</div>
        ) : holidays.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No holidays declared yet. Click &ldquo;Declare Holiday&rdquo; to add one.
          </div>
        ) : (
          <div className="space-y-3">
            {holidays.map((h) => (
              <div
                key={h._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface-2 p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium">{h.title}</h3>
                    <Badge variant="outline">{h.holidayType.replace(/_/g, ' ')}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatUtcDateDisplay(h.startDate)}
                    {toUtcDateInput(h.startDate) !== toUtcDateInput(h.endDate)
                      ? ` → ${formatUtcDateDisplay(h.endDate)}`
                      : ''}
                    {h.createdBy?.name ? ` · Declared by ${h.createdBy.name}` : ''}
                  </p>
                  {h.description && (
                    <p className="mt-1 text-xs text-muted-foreground">{h.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button variant="ghost" size="icon" onClick={() => openEditModal(h)}>
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDeleteHoliday(h._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DashCard>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">
                {editingId ? 'Edit Holiday' : 'Declare Holiday'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHoliday} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Holiday Name</Label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Republic Day / Winter Break"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={holidayType} onValueChange={(v: HolidayType) => setHolidayType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOLIDAY_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Description (Optional)</Label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Optional circular note for staff and parents…"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Declare Holiday'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardFrame>
  );
}
