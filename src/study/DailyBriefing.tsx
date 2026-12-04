import React, { useState } from 'react';
import { apiRequest, jsonRequest } from '../services/apiClient';
import { LearningDebtItem, UnifiedScheduleItem } from '../types';
import { isSameDay, parseScheduleDate } from '../utils/dateTime';
import { DeadlineTask } from './Deadlines';
import { studyButton } from './FocusTimer';
import { createLocalStore } from './localStore';
import { localDay, useStudyDate } from './StudyStats';

interface Briefing { context: string; summary: string; actions: string[] }
const briefings = createLocalStore<Briefing | null>('daily-briefing', null);

export function briefingContext(date: Date, schedule: UnifiedScheduleItem[], deadlines: DeadlineTask[], debt: LearningDebtItem[]) {
  const endOfWeek = new Date(date);
  endOfWeek.setDate(endOfWeek.getDate() + 7);
  const due = deadlines.filter(task => task.status !== 'COMPLETED' && Date.parse(task.deadline) < +endOfWeek);
  const overdue = due.filter(task => Date.parse(task.deadline) < +date);
  const upcoming = due.filter(task => Date.parse(task.deadline) >= +date);
  const openDebt = debt.filter(item => item.status === 'OPEN');

  return {
    day: localDay(date),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    schedule: schedule.flatMap(item => {
      const start = parseScheduleDate(item.plannedStart, date);
      return start && isSameDay(start, date)
        ? [{ title: item.nodeTitle.slice(0, 160), course: item.courseTitle.slice(0, 120), start: start.toISOString(), minutes: item.plannedDurationMinutes, status: item.status }]
        : [];
    }).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 20),
    overdueCount: overdue.length,
    deadlines: [...upcoming.slice(0, 8), ...overdue.slice(-4)].map(task => ({
      title: task.title.slice(0, 160), due: task.deadline,
    })),
    openDebtCount: openDebt.length,
    learningDebt: openDebt.slice(0, 12).map(item => ({
      title: item.nodeTitle.slice(0, 160), course: item.courseTitle.slice(0, 120), minutes: item.minutes, reason: item.reason,
    })),
  };
}

export function DailyBriefing({ schedule, deadlines, debt, available }: {
  schedule: UnifiedScheduleItem[]; deadlines: DeadlineTask[]; debt: LearningDebtItem[]; available: boolean;
}) {
  const day = useStudyDate();
  const saved = briefings.useValue();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fresh, setFresh] = useState<Briefing | null>(null);
  const [storageError, setStorageError] = useState(false);
  const data = briefingContext(day, schedule, deadlines, debt);
  const context = JSON.stringify(data);
  const displayed = fresh?.context === context ? fresh : saved?.context === context ? saved : null;
  const hasContext = data.schedule.length + data.deadlines.length + data.learningDebt.length > 0;

  async function generate() {
    setBusy(true);
    setError('');
    setStorageError(false);
    try {
      const result = await apiRequest<Pick<Briefing, 'summary' | 'actions'>>('/api/v1/study/daily-briefing', jsonRequest({ context }));
      const briefing = { ...result, context };
      setFresh(briefing);
      try {
        briefings.update(() => briefing);
      } catch {
        setStorageError(true);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section aria-labelledby="briefing-heading" className="replan-panel space-y-2 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-bold text-white" id="briefing-heading">AI Daily Briefing</h2>
      <button type="button" className={studyButton} disabled={busy || !available || !hasContext} onClick={() => void generate()}>
        {busy ? 'Generating…' : displayed ? 'Regenerate' : 'Generate with Gemini'}
      </button>
    </div>
    {!available && <p className="text-sm text-slate-300">Connect to RePlan to load your current study plan.</p>}
    {available && !hasContext && <p className="text-sm text-slate-300">No study sessions today, upcoming deadlines, or open Learning Debt to summarize.</p>}
    {available && displayed && <div className="mt-2 space-y-2 break-words text-sm text-slate-200" aria-live="polite">
      <p>{displayed.summary}</p>
      <ol className="list-decimal space-y-1 pl-5">{displayed.actions.map((action, index) => <li key={index}>{action}</li>)}</ol>
    </div>}
    {storageError && <p role="status" className="text-sm text-amber-200">This briefing could not be saved in the browser.</p>}
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
  </section>;
}
