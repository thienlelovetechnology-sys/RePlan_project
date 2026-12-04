import React, { useEffect, useState } from 'react';
import { getWeekDays, startOfDay, toLocalIso } from '../utils/dateTime';
import { FocusInterval, focusStore, studyButton } from './FocusTimer';

export function localDay(date: Date) {
  return toLocalIso(date).slice(0, 10);
}

export function useStudyDate() {
  const [day, setDay] = useState(() => startOfDay(new Date()));
  useEffect(() => {
    const tick = () => {
      const current = startOfDay(new Date());
      setDay(previous => previous.getTime() === current.getTime() ? previous : current);
    };
    const keepCurrent = window.setInterval(tick, 15000);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(keepCurrent);
      window.removeEventListener('focus', tick);
    };
  }, []);
  return day;
}

export function focusByDay(intervals: FocusInterval[]) {
  const totals = new Map<string, number>();
  for (const interval of intervals) {
    let cursor = interval.start;
    while (cursor < interval.end) {
      const date = new Date(cursor);
      const next = startOfDay(date);
      next.setDate(next.getDate() + 1);
      const end = Math.min(next.getTime(), interval.end);
      const key = localDay(date);
      totals.set(key, (totals.get(key) ?? 0) + end - cursor);
      cursor = end;
    }
  }
  return totals;
}

export function useFocusTotals() {
  const { history } = focusStore.useValue();
  return React.useMemo(() => focusByDay(history.flatMap(session => session.intervals)), [history]);
}

function duration(ms: number) {
  const minutes = Math.floor(ms / 60000);
  if (ms > 0 && minutes === 0) return '<1 min';
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes} min`;
}

export function StudyStats() {
  const today = useStudyDate();
  const totals = useFocusTotals();
  const [offset, setOffset] = useState(0);
  const date = new Date(today);
  date.setDate(date.getDate() + 7 * offset);
  const week = getWeekDays(date);
  const weekTotal = week.reduce((sum, day) => sum + (totals.get(localDay(day)) ?? 0), 0);
  const todayTotal = totals.get(localDay(today)) ?? 0;

  return <details className="border-y border-line py-2">
    <summary className="focus-ring flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 text-base font-bold text-white">
      Study time <span className="text-sm font-normal text-slate-300">{duration(todayTotal)} today</span>
    </summary>
    <p className="text-sm text-slate-300">Time recorded by completed Pomodoros.</p>
    <div className="my-2 flex flex-wrap items-center gap-2">
      <button type="button" className={studyButton} onClick={() => setOffset(offset - 1)}>Previous week</button>
      <button type="button" className={studyButton} disabled={offset === 0} onClick={() => setOffset(offset + 1)}>Next week</button>
    </div>
    <p className="font-semibold text-white" aria-live="polite">{week[0].toLocaleDateString()} – {week[6].toLocaleDateString()} · {duration(weekTotal)}</p>
    <dl className="my-2 divide-y divide-line">{week.map(day => <div key={localDay(day)} className="flex justify-between gap-3 py-1 text-sm text-slate-300">
      <dt>{day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</dt>
      <dd className="tabular-nums text-white">{duration(totals.get(localDay(day)) ?? 0)}</dd>
    </div>)}</dl>
  </details>;
}
