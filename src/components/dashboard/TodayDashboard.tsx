import React from 'react';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { LearningDebtItem, StudentProfile, UnifiedScheduleItem } from '../../types';
import { formatTime } from '../../utils/dateTime';
import { useTodayDashboard } from '../../workflow/useTodayDashboard';
import { DebtSummary } from './DebtSummary';
import { NextBestAction } from './NextBestAction';
import { RiskSummary } from './RiskSummary';

interface TodayDashboardProps {
  student: StudentProfile;
  scheduleItems: UnifiedScheduleItem[];
  debtItems: LearningDebtItem[];
  activeRiskCount: number;
  isLoading: boolean;
  onStartSession: (session: UnifiedScheduleItem) => void;
  onOpenSchedule: () => void;
  onOpenDebt: () => void;
  onOpenRecovery: () => void;
  isStartingSession?: boolean;
}

export const TodayDashboard: React.FC<TodayDashboardProps> = ({
  student, scheduleItems, debtItems, activeRiskCount, isLoading, onStartSession, onOpenSchedule, onOpenDebt, onOpenRecovery, isStartingSession,
}) => {
  const today = useTodayDashboard(scheduleItems, debtItems);

  if (isLoading) {
    return <div className="space-y-5" aria-label="Loading today's plan"><div className="h-28 animate-pulse rounded-3xl bg-slate-900" /><div className="h-64 animate-pulse rounded-3xl bg-slate-900" /><div className="grid gap-3 sm:grid-cols-3">{[1,2,3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-900" />)}</div></div>;
  }

  const firstName = student.name?.trim().split(' ')[0] || 'there';
  return (
    <div className="today-workspace" data-testid="today-dashboard">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-indigo-300">{new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date())}</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Today, {firstName}</h1>
        </div>
        <button onClick={onOpenSchedule} title="Open schedule" aria-label="Open schedule" className="focus-ring inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-900 hover:text-white"><CalendarDays className="h-5 w-5" /><ChevronRight className="h-4 w-4" /></button>
      </header>

      <div className="today-layout">
        <div className="today-study">
          <h2 className="workspace-label">Up next</h2>
          <NextBestAction session={today.nextSession} onStart={onStartSession} onCreateSchedule={onOpenSchedule} isStarting={isStartingSession} />
          {today.todayItems.length > 0 && (
            <section className="today-agenda" aria-labelledby="today-list-heading">
              <div className="mb-4 flex items-center justify-between"><h2 id="today-list-heading" className="flex items-center gap-2 text-lg font-black text-white">Study agenda</h2><span className="text-xs font-semibold text-slate-400" aria-label={`${today.todayItems.length} sessions`}>{today.todayItems.length}</span></div>
              <div className="border-t border-slate-800">{today.todayItems.map(({ item, date }) => <button key={item.id} onClick={onOpenSchedule} className="focus-ring flex w-full items-center gap-4 border-b border-slate-800 py-3 text-left hover:bg-slate-900"><span className="w-14 shrink-0 text-sm font-black text-white">{formatTime(date)}</span><span className="h-9 w-1 rounded-full" style={{ backgroundColor: item.courseColor }} /><span className="min-w-0 flex-1"><span className="block truncate font-bold text-slate-100">{item.nodeTitle}</span><span className="mt-1 block truncate text-sm text-slate-400">{item.courseTitle} · {item.plannedDurationMinutes} min</span></span><ChevronRight className="h-4 w-4 text-slate-500" /></button>)}</div>
            </section>
          )}
        </div>
        <aside className="today-overview" aria-label="Plan overview">
          <h2 className="workspace-label">Plan overview</h2>
          <RiskSummary minutesToday={today.totalMinutesToday} overdueCount={today.overdueCount} activeRiskCount={activeRiskCount} />
          <DebtSummary debtCount={today.debtCount} debtMinutes={today.debtMinutes} overdueCount={today.overdueCount} activeRiskCount={activeRiskCount} onReview={onOpenDebt} onRecover={onOpenRecovery} onOpenSchedule={onOpenSchedule} />
        </aside>
      </div>
    </div>
  );
};
