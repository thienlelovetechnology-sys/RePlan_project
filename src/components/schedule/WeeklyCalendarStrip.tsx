import React, { useMemo } from 'react';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { UnifiedScheduleItem } from '../../types';
import { formatTime, getWeekDays, isSameDay, parseScheduleDate } from '../../utils/dateTime';

interface WeeklyCalendarStripProps {
  items: UnifiedScheduleItem[];
  onOpenSchedule?: () => void;
  compact?: boolean;
}

const statusClass: Record<UnifiedScheduleItem['status'], string> = {
  PLANNED: 'text-slate-100',
  LEARNED: 'text-slate-500 line-through opacity-60',
  NOT_LEARNED: 'text-amber-200',
  SKIPPED: 'text-slate-500 line-through',
  RESCHEDULED: 'text-cyan-200',
};

export const WeeklyCalendarStrip: React.FC<WeeklyCalendarStripProps> = ({ items, onOpenSchedule, compact = false }) => {
  const weekDays = useMemo(() => getWeekDays(new Date()), []);
  const parsed = useMemo(() => items.map((item) => ({ item, date: parseScheduleDate(item.plannedStart) }))
    .filter((entry): entry is { item: UnifiedScheduleItem; date: Date } => Boolean(entry.date))
    .sort((a, b) => a.date.getTime() - b.date.getTime()), [items]);

  return <section className="replan-panel overflow-hidden" aria-label="This week's learning calendar">
    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
      <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-cyan-300" /><h2 className="text-sm font-black text-white">This week</h2></div>
      {onOpenSchedule && <button onClick={onOpenSchedule} className="focus-ring flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-cyan-200 hover:bg-white/10">Full calendar <ChevronRight className="h-3.5 w-3.5" /></button>}
    </div>
    <div className="overflow-x-auto">
      <div className="grid grid-cols-2 divide-y divide-white/10 sm:grid-cols-4 xl:grid-cols-7 xl:divide-x xl:divide-y-0">
        {weekDays.map((day) => {
          const dayItems = parsed.filter(({ date }) => isSameDay(day, date));
          const today = isSameDay(day, new Date());
          return <div key={day.toISOString()} className={`${compact ? 'min-h-28' : 'min-h-44'} bg-slate-950/20`}>
            <div className={`border-b border-white/10 px-2 py-2 text-center ${today ? 'bg-indigo-500/12' : ''}`}>
              <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">{new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(day)}</span>
              <span className={`mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ${today ? 'bg-indigo-500 text-white' : 'text-slate-200'}`}>{day.getDate()}</span>
            </div>
            <div className="space-y-1.5 p-1.5">
              {dayItems.slice(0, compact ? 3 : 6).map(({ item, date }) => <button key={item.id} onClick={onOpenSchedule} title={`${formatTime(date)} · ${item.nodeTitle}`} className={`focus-ring block w-full overflow-hidden rounded-md border-l-[3px] bg-white/[0.06] px-1.5 py-1.5 text-left text-[10px] leading-4 hover:bg-white/10 ${statusClass[item.status]}`} style={{ borderLeftColor: item.courseColor }}>
                <span className="font-black">{formatTime(date)}</span> <span className="line-clamp-2 font-semibold">{item.nodeTitle}</span>
              </button>)}
              {dayItems.length === 0 && <div className="h-10" aria-label="No sessions" />}
              {dayItems.length > (compact ? 3 : 6) && <button onClick={onOpenSchedule} className="w-full text-center text-[10px] font-bold text-slate-400">+{dayItems.length - (compact ? 3 : 6)} more</button>}
            </div>
          </div>;
        })}
      </div>
    </div>
  </section>;
};
