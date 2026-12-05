import React from 'react';
import {
  Activity,
  CalendarDays,
  ChevronRight,
  Clock3,
  Flame,
  ListChecks,
  ShieldCheck,
} from 'lucide-react';
import { useStudyStreak } from '../../study/streak';
import { StudyStats } from '../../study/StudyStats';
import { LearningDebtItem, StudentProfile, UnifiedScheduleItem } from '../../types';
import { formatTime } from '../../utils/dateTime';
import { useTodayDashboard } from '../../workflow/useTodayDashboard';
import { CollapsibleCard } from '../ui/UiPrimitives';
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
  student,
  deadlines,
  briefing,
  scheduleItems,
  debtItems,
  activeRiskCount,
  isLoading,
  onStartSession,
  onOpenSchedule,
  onOpenDebt,
  onOpenRecovery,
  isStartingSession,
}) => {
  const streak = useStudyStreak();
  const today = useTodayDashboard(scheduleItems, debtItems);

  if (isLoading) {
    return (
      <div className="space-y-4" aria-label="Loading today's plan">
        <div className="h-20 animate-pulse rounded-xl bg-subtle" />
        <div className="h-44 animate-pulse rounded-xl bg-subtle" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-subtle" />
          ))}
        </div>
      </div>
    );
  }

  const firstName = student.name?.trim().split(' ')[0] || 'there';
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  return (
    <div className="today-workspace space-y-4" data-testid="today-dashboard">
      <header className="page-heading today-heading">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1>Today, {firstName}</h1>
          <span className="replan-badge font-medium">{dateLabel}</span>
        </div>
        <button
          type="button"
          onClick={onOpenSchedule}
          className="replan-button"
          data-size="sm"
        >
          <CalendarDays size={16} aria-hidden="true" />
          <span>Schedule</span>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </header>

      <div className="rp-kpi-grid" aria-label="Tổng quan nhanh hôm nay">
        <div className="rp-kpi-card">
          <div className="rp-kpi-icon">
            <Clock3 size={17} aria-hidden="true" />
          </div>
          <div>
            <p className="rp-kpi-label">Hôm nay</p>
            <p className="rp-kpi-value">{today.totalMinutesToday} min</p>
          </div>
        </div>
        <div className="rp-kpi-card">
          <div className="rp-kpi-icon">
            <Flame size={17} aria-hidden="true" />
          </div>
          <div>
            <p className="rp-kpi-label">Chuỗi ngày</p>
            <p className="rp-kpi-value">{streak} ngày</p>
          </div>
        </div>
        <div className="rp-kpi-card">
          <div className="rp-kpi-icon">
            <ListChecks size={17} aria-hidden="true" />
          </div>
          <div>
            <p className="rp-kpi-label">Ca học còn</p>
            <p className="rp-kpi-value">{today.todayItems.length} ca</p>
          </div>
        </div>
        <div className="rp-kpi-card">
          <div className="rp-kpi-icon">
            <ShieldCheck size={17} aria-hidden="true" />
          </div>
          <div>
            <p className="rp-kpi-label">Bài tồn đọng</p>
            <p className="rp-kpi-value">
              {today.debtCount > 0 ? `${today.debtCount} mục` : 'Ổn định'}
            </p>
          </div>
        </div>
      </div>

      <div className="today-layout" style={{ marginTop: '0.75rem' }}>
        <div className="today-study">
          <NextBestAction
            session={today.nextSession}
            onStart={onStartSession}
            onCreateSchedule={onOpenSchedule}
            isStarting={isStartingSession}
          />
          {today.todayItems.length > 0 && (
            <CollapsibleCard
              title="Study agenda"
              headingId="today-list-heading"
              icon={<ListChecks size={16} />}
              badge={today.todayItems.length}
              help="Danh sách các ca học dự kiến trong ngày. Nhấp vào 1 ca để mở lịch chi tiết."
              defaultOpen={true}
              storageKey="today-agenda"
            >
              <div className="divide-y divide-line">
                {today.todayItems.map(({ item, date }) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={onOpenSchedule}
                    className="focus-ring flex w-full items-center gap-3 py-2.5 text-left transition hover:bg-hover rounded-md px-1.5"
                  >
                    <span className="w-[4.2rem] shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums text-secondary">
                      {formatTime(date)}
                    </span>
                    <span
                      className="h-7 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: item.courseColor }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {item.nodeTitle}
                      </span>
                      <span className="block truncate text-xs text-secondary">
                        {item.courseTitle} · {item.plannedDurationMinutes}m
                      </span>
                    </span>
                    <ChevronRight size={15} className="shrink-0 text-secondary" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </CollapsibleCard>
          )}
          {briefing}
        </div>

        <aside className="today-overview" aria-label="Plan overview">
          {deadlines}
          <CollapsibleCard
            title="Plan overview"
            headingId="today-overview-heading"
            icon={<Activity size={16} />}
            help="Theo dõi tải học, bài tồn đọng và thời gian Pomodoro đã ghi nhận."
            defaultOpen={true}
            storageKey="today-overview"
          >
            <div className="space-y-3">
              <RiskSummary
                minutesToday={today.totalMinutesToday}
                overdueCount={today.overdueCount}
                activeRiskCount={activeRiskCount}
              />
              <DebtSummary
                debtCount={today.debtCount}
                debtMinutes={today.debtMinutes}
                overdueCount={today.overdueCount}
                activeRiskCount={activeRiskCount}
                onReview={onOpenDebt}
                onRecover={onOpenRecovery}
                onOpenSchedule={onOpenSchedule}
              />
              <StudyStats />
            </div>
          </CollapsibleCard>
        </aside>
      </div>
    </div>
  );
};
