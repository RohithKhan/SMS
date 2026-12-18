'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CalendarDays } from 'lucide-react';
import { DashboardFrame, DashHeader } from '@/components/dashboard/frame';
import { DashCard, StatCard } from '@/components/dashboard/primitives';
import {
  HolidayCalendar,
  type CalendarHolidayItem,
} from '@/components/dashboard/holiday-calendar';
import {
  SCHOOL_ADMIN_NAV,
  formatUtcDate,
} from '@/components/dashboard/school-admin/school-admin-shared';
import { Badge } from '@/components/ui/badge';

export default function SchoolHolidaysPage() {
  const router = useRouter();
  const [profileName, setProfileName] = useState('Admin');
  const [profileInitials, setProfileInitials] = useState('AD');
  const [holidays, setHolidays] = useState<CalendarHolidayItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadHolidays = useCallback(async () => {
    const token = localStorage.getItem('schoolToken');
    if (!token) {
      router.push('/login/school-admin');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      setIsLoading(true);
      const [profileRes, holRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/profile`, { headers }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/school/holidays`, { headers }),
      ]);

      if (profileRes.data?.admin) {
        const n = profileRes.data.admin.name || 'Admin';
        setProfileName(n);
        setProfileInitials(n.substring(0, 2).toUpperCase());
      }
      setHolidays(holRes.data?.holidays || []);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        localStorage.removeItem('schoolToken');
        router.push('/login/school-admin');
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  return (
    <DashboardFrame
      brandGradient="from-emerald-500 to-teal-400"
      portalLabel="School Admin"
      navSections={SCHOOL_ADMIN_NAV}
      searchPlaceholder="Search holidays…"
      profileName={profileName}
      profileInitials={profileInitials}
      notifications={[]}
    >
      <DashHeader
        title="School Holiday Calendar"
        subtitle="Showcase of all declared campus holidays and non-working days"
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <StatCard
          index={0}
          label="Declared Holidays"
          value={String(holidays.length)}
          delta="Campus calendar"
          icon={CalendarDays}
          accent="from-emerald-500 to-teal-400"
        />
        <StatCard
          index={1}
          label="Managed By"
          value="Attendance Cell"
          delta="Synced across portals"
          icon={CalendarDays}
          accent="from-teal-500 to-cyan-400"
        />
      </div>

      <div className="mb-5">
        <HolidayCalendar holidays={holidays} />
      </div>

      <DashCard title="All Declared Holidays" icon={CalendarDays}>
        {isLoading ? (
          <div className="py-10 text-center text-sm text-muted-foreground">Loading holidays…</div>
        ) : holidays.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No holidays declared yet by Attendance Cell.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {holidays.map((h) => (
              <div key={h._id} className="rounded-xl border border-border bg-surface-2 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{h.title}</span>
                  <Badge variant="outline">{h.holidayType.replace(/_/g, ' ')}</Badge>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {formatUtcDate(h.startDate)}
                  {h.startDate !== h.endDate ? ` → ${formatUtcDate(h.endDate)}` : ''}
                </p>
                {h.description && <p className="mt-1.5 text-foreground/90">{h.description}</p>}
              </div>
            ))}
          </div>
        )}
      </DashCard>
    </DashboardFrame>
  );
}
