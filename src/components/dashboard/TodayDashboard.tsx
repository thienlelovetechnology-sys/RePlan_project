import { useStudyStreak } from '../../study/streak';
import { StudyStats } from '../../study/StudyStats';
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
  deadlines: React.ReactNode;
  briefing: React.ReactNode;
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
  student, deadlines, briefing, scheduleItems, debtItems, activeRiskCount, isLoading, onStartSession, onOpenSchedule, onOpenDebt, onOpenRecovery, isStartingSession,
}) => {
  const streak = useStudyStreak();
  const today = useTodayDashboard(scheduleItems, debtItems);

  if (isLoading) {
    return <div className="space-y-5" aria-label="Loading today's plan"><div className="h-28 animate-pulse rounded-3xl bg-slate-900" /><div className="h-64 animate-pulse rounded-3xl bg-slate-900" /><div className="grid gap-3 sm:grid-cols-3">{[1,2,3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-900" />)}</div></div>;
  }

  const firstName = student.name?.trim().split(' ')[0] || 'there';
  return (
    <div className="today-workspace" data-testid="today-dashboard">
      <header className="page-heading today-heading">
        <div>
          <p className="text-sm font-semibold text-indigo-300">{new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date())}</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Today, {firstName}</h1>
        </div>
        <button onClick={onOpenSchedule} className="workspace-secondary"><CalendarDays size={18} aria-hidden="true" /> <span>Open schedule</span><ChevronRight size={16} aria-hidden="true" /></button>
      </header>

      <div className="today-layout">
        <div className="today-study">
          <NextBestAction session={today.nextSession} onStart={onStartSession} onCreateSchedule={onOpenSchedule} isStarting={isStartingSession} />
          {today.todayItems.length > 0 && (
            <section className="today-agenda" aria-labelledby="today-list-heading">
              <div className="mb-4 flex items-center justify-between"><h2 id="today-list-heading" className="flex items-center gap-2 text-lg font-black text-white">Study agenda</h2><span className="text-xs font-semibold text-slate-400" aria-label={`${today.todayItems.length} sessions`}>{today.todayItems.length}</span></div>
              <div className="border-t border-line">{today.todayItems.map(({ item, date }) => <button key={item.id} onClick={onOpenSchedule} className="focus-ring flex w-full items-center gap-4 border-b border-line py-3 text-left hover:bg-slate-900"><span className="w-[4.5rem] shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums text-ink">{formatTime(date)}</span><span className="h-9 w-1 rounded-full" style={{ backgroundColor: item.courseColor }} /><span className="min-w-0 flex-1"><span className="block truncate font-bold text-slate-100">{item.nodeTitle}</span><span className="mt-1 block truncate text-sm text-slate-400">{item.courseTitle} · {item.plannedDurationMinutes} min</span></span><ChevronRight className="h-4 w-4 text-slate-500" /></button>)}</div>
            </section>
          )}
          {briefing}
        </div>
        <aside className="today-overview" aria-label="Plan overview">
          {deadlines}
          <section className="replan-panel space-y-3 p-4" aria-labelledby="today-overview-heading">
            <h2 className="text-lg font-semibold" id="today-overview-heading">Plan overview</h2>
            <RiskSummary minutesToday={today.totalMinutesToday} overdueCount={today.overdueCount} activeRiskCount={activeRiskCount} />
            <DebtSummary debtCount={today.debtCount} debtMinutes={today.debtMinutes} overdueCount={today.overdueCount} activeRiskCount={activeRiskCount} onReview={onOpenDebt} onRecover={onOpenRecovery} onOpenSchedule={onOpenSchedule} />
            <p className="text-sm text-slate-300">Study streak <strong className="ml-1 text-white">{streak} day{streak === 1 ? '' : 's'}</strong></p>
            <StudyStats />
          </section>
        </aside>
      </div>
    </div>
  );
};
