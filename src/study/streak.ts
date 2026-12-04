import { createLocalStore } from './localStore';
import { localDay, useFocusTotals, useStudyDate } from './StudyStats';

const checkIns = createLocalStore<Record<string, string>>('check-ins', {});

export function recordStudyCheckIn(itemId: string, date = new Date()) {
  try {
    checkIns.update(previous => ({ ...previous, [itemId]: previous[itemId] ?? localDay(date) }));
  } catch (error) {
    console.warn('Could not save study activity in this browser', error);
  }
}

export function currentStreak(days: Set<string>, today: Date) {
  const date = new Date(today);
  if (!days.has(localDay(date))) date.setDate(date.getDate() - 1);
  let streak = 0;
  while (days.has(localDay(date))) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}

export function useStudyStreak() {
  const totals = useFocusTotals();
  const checkInDays = checkIns.useValue();
  const today = useStudyDate();
  return currentStreak(new Set([...totals.keys(), ...Object.values(checkInDays)]), today);
}
