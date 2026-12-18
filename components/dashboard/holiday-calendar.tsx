'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface CalendarHolidayItem {
  _id: string;
  title: string;
  startDate: string;
  endDate: string;
  holidayType: string;
  description?: string;
  createdBy?: { _id?: string; name: string } | null;
}

interface HolidayCalendarProps {
  holidays: CalendarHolidayItem[];
  onCreateForDate?: (dateIso: string) => void;
  onSelectHoliday?: (holiday: CalendarHolidayItem) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TYPE_STYLES: Record<string, string> = {
  PUBLIC: 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  SCHOOL: 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300',
  VACATION: 'border-violet-500/30 bg-violet-500/15 text-violet-700 dark:text-violet-300',
  EXAM_BREAK: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  OTHER: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
};

function toUtcIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function toYmdLocal(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function HolidayCalendar({
  holidays,
  onCreateForDate,
  onSelectHoliday,
}: HolidayCalendarProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDayIso, setSelectedDayIso] = useState(() =>
    toYmdLocal(now.getFullYear(), now.getMonth(), now.getDate())
  );

  const todayIso = toYmdLocal(now.getFullYear(), now.getMonth(), now.getDate());

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const normalizedHolidays = useMemo(
    () =>
      holidays.map((h) => ({
        ...h,
        startIso: h.startDate ? toUtcIso(new Date(h.startDate)) : '',
        endIso: h.endDate ? toUtcIso(new Date(h.endDate)) : '',
      })),
    [holidays]
  );

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toYmdLocal(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, iso: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const holidaysByDay = useMemo(() => {
    const map = new Map<string, CalendarHolidayItem[]>();
    for (const cell of calendarDays) {
      if (!cell.iso) continue;
      const matches = normalizedHolidays.filter(
        (h) => h.startIso && h.endIso && cell.iso! >= h.startIso && cell.iso! <= h.endIso
      );
      if (matches.length > 0) {
        map.set(cell.iso, matches);
      }
    }
    return map;
  }, [calendarDays, normalizedHolidays]);

  const selectedDayHolidays = useMemo(
    () =>
      normalizedHolidays.filter(
        (h) =>
          h.startIso && h.endIso && selectedDayIso >= h.startIso && selectedDayIso <= h.endIso
      ),
    [normalizedHolidays, selectedDayIso]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDayIso(todayIso);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-2xl border border-border bg-card p-4 lg:col-span-2">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" />
            <h3 className="font-display text-base font-semibold">{monthLabel}</h3>
          </div>

          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs" onClick={goToday}>
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={goPrevMonth}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={goNextMonth}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-2 text-[11px]">
          {Object.entries(TYPE_STYLES).map(([type, cls]) => (
            <span
              key={type}
              className={cn('rounded-full border px-2 py-0.5 font-medium', cls)}
            >
              {type.replace(/_/g, ' ')}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1.5">
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((cell, idx) => {
            if (!cell.day || !cell.iso) {
              return <div key={`empty-${idx}`} className="min-h-[76px] rounded-xl bg-muted/20" />;
            }

            const dayItems = holidaysByDay.get(cell.iso) || [];
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === selectedDayIso;
            const hasHoliday = dayItems.length > 0;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDayIso(cell.iso!)}
                className={cn(
                  'flex min-h-[76px] flex-col items-start justify-start rounded-xl border p-1.5 text-left transition-all hover:border-primary/50',
                  hasHoliday ? 'border-primary/30 bg-primary/5' : 'border-border bg-surface-2',
                  isSelected && 'ring-2 ring-primary/50',
                  isToday && 'border-primary'
                )}
              >
                <span
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold',
                    isToday ? 'bg-primary text-primary-foreground' : 'text-foreground'
                  )}
                >
                  {cell.day}
                </span>

                <div className="mt-1 w-full space-y-1">
                  {dayItems.slice(0, 2).map((item) => (
                    <div
                      key={`${cell.iso}-${item._id}`}
                      onClick={(e) => {
                        if (onSelectHoliday) {
                          e.stopPropagation();
                          onSelectHoliday(item);
                        }
                      }}
                      className={cn(
                        'truncate rounded border px-1 py-0.5 text-[10px] font-medium leading-tight',
                        TYPE_STYLES[item.holidayType] || TYPE_STYLES.OTHER
                      )}
                      title={item.title}
                    >
                      {item.title}
                    </div>
                  ))}
                  {dayItems.length > 2 && (
                    <div className="text-[10px] font-medium text-muted-foreground">
                      +{dayItems.length - 2} more
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4">
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Selected Date</p>
              <p className="font-display text-base font-semibold">{selectedDayIso}</p>
            </div>
            {onCreateForDate && (
              <Button size="sm" onClick={() => onCreateForDate(selectedDayIso)}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add
              </Button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {selectedDayHolidays.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                No holidays declared on {selectedDayIso}.
              </div>
            ) : (
              selectedDayHolidays.map((h) => (
                <div
                  key={h._id}
                  className="rounded-xl border border-border bg-surface-2 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{h.title}</span>
                    <Badge
                      variant="outline"
                      className={TYPE_STYLES[h.holidayType] || TYPE_STYLES.OTHER}
                    >
                      {h.holidayType.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {toUtcIso(new Date(h.startDate))}
                    {toUtcIso(new Date(h.startDate)) !== toUtcIso(new Date(h.endDate))
                      ? ` → ${toUtcIso(new Date(h.endDate))}`
                      : ''}
                  </p>
                  {h.description && <p className="mt-1.5 text-foreground/90">{h.description}</p>}
                  {onSelectHoliday && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2.5 h-7 w-full text-xs"
                      onClick={() => onSelectHoliday(h)}
                    >
                      Edit Holiday
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
