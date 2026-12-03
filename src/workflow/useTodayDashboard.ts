import { useMemo } from 'react';
import { LearningDebtItem, UnifiedScheduleItem } from '../types';
import { isSameDay, parseScheduleDate, startOfDay } from '../utils/dateTime';

export function useTodayDashboard(scheduleItems: UnifiedScheduleItem[], debtItems: LearningDebtItem[]) {
  return useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const parsed = scheduleItems
      .map((item) => ({ item, date: parseScheduleDate(item.plannedStart, now) }))
      .filter((entry): entry is { item: UnifiedScheduleItem; date: Date } => Boolean(entry.date));

    const todayItems = parsed
      .filter(({ date }) => isSameDay(date, now))
      .sort((left, right) => left.date.getTime() - right.date.getTime());
    const nextSession = todayItems.find(({ item, date }) => item.status === 'PLANNED' && date.getTime() >= now.getTime())
      ?? todayItems.find(({ item }) => item.status === 'PLANNED')
      ?? null;
    const overdueCount = parsed.filter(({ item, date }) => item.status === 'PLANNED' && date < todayStart).length;
    const totalMinutesToday = todayItems
      .filter(({ item }) => item.status === 'PLANNED')
      .reduce((total, { item }) => total + item.plannedDurationMinutes, 0);

    return {
      nextSession,
      todayItems,
      totalMinutesToday,
      overdueCount,
      debtCount: debtItems.length,
      debtMinutes: debtItems.reduce((total, item) => total + item.minutes, 0),
    };
  }, [debtItems, scheduleItems]);
}
