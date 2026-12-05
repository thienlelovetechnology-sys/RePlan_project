import { focusStore, startFocus, studyButton } from '../study/FocusTimer';
import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, List, Plus, Sparkles, XCircle } from 'lucide-react';
import { AvailabilityPreferences, DebtReasonType, UnifiedScheduleItem } from '../types';
import { formatDay, formatTime, formatWeekRange, getWeekDays, isSameDay, parseScheduleDate, toLocalIso } from '../utils/dateTime';
import { DEBT_REASON_LABELS, SCHEDULE_STATUS_LABELS } from '../utils/workflowLabels';
import { AvailabilityPlanner } from './schedule/AvailabilityPlanner';
import { useDialogFocus } from './ui/useDialogFocus';
import { HelpTip } from './ui/UiPrimitives';

interface UnifiedScheduleViewProps {
  scheduleItems: UnifiedScheduleItem[];
  isLoading: boolean;
  pendingAction: string | null;
  onMarkLearned: (itemId: string) => Promise<boolean>;
  onMarkNotLearned: (itemId: string, reason: DebtReasonType, note?: string) => Promise<boolean>;
  onOpenLearningDebtModal: () => void;
  onOpenRecovery: () => void;
  onAddCustomSchedule: (newItem: { courseTitle: string; nodeTitle: string; plannedStart: string; plannedDurationMinutes: number; courseColor: string }) => Promise<boolean>;
  debtCount: number;
  availability: AvailabilityPreferences;
  onUpdateAvailability: (value: AvailabilityPreferences) => Promise<boolean>;
}

type ViewMode = 'WEEK' | 'DAY' | 'AGENDA';
const reasonOptions = Object.entries(DEBT_REASON_LABELS) as Array<[DebtReasonType, string]>;

export const UnifiedScheduleView: React.FC<UnifiedScheduleViewProps> = ({ scheduleItems, isLoading, pendingAction, onMarkLearned, onMarkNotLearned, onOpenLearningDebtModal, onOpenRecovery, onAddCustomSchedule, debtCount, availability, onUpdateAvailability }) => {
  const { timer } = focusStore.useValue();
  const [focusError, setFocusError] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('WEEK');
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [checkInItem, setCheckInItem] = useState<UnifiedScheduleItem | null>(null);
  const [reason, setReason] = useState<DebtReasonType>('NO_TIME');
  const [note, setNote] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [courseTitle, setCourseTitle] = useState('Independent study');
  const [date, setDate] = useState(() => toLocalIso(new Date()).slice(0, 10));
  const [time, setTime] = useState('19:00');
  const [duration, setDuration] = useState(45);
  const checkInDialogRef = useDialogFocus<HTMLElement>(Boolean(checkInItem), () => setCheckInItem(null));
  const addDialogRef = useDialogFocus<HTMLFormElement>(isAddOpen, () => setIsAddOpen(false));

  const weekDays = useMemo(() => getWeekDays(selectedDay), [selectedDay]);
  const parsedItems = useMemo(() => scheduleItems.map((item) => ({ item, date: parseScheduleDate(item.plannedStart) })).filter((entry): entry is { item: UnifiedScheduleItem; date: Date } => Boolean(entry.date)).sort((a, b) => a.date.getTime() - b.date.getTime()), [scheduleItems]);
  const visibleItems = viewMode === 'AGENDA' ? parsedItems : parsedItems.filter(({ date }) => viewMode === 'DAY' ? isSameDay(date, selectedDay) : weekDays.some((day) => isSameDay(day, date)));
  const busy = Boolean(pendingAction);
  const dateUnit = viewMode === 'DAY' ? 'day' : 'week';

  function moveDate(direction: number) {
    setSelectedDay(current => {
      const next = new Date(current);
      next.setDate(next.getDate() + direction * (viewMode === 'DAY' ? 1 : 7));
      return next;
    });
  }

  const submitCheckIn = async () => {
    if (!checkInItem) return;
    const saved = await onMarkNotLearned(checkInItem.id, reason, note);
    if (saved) { setCheckInItem(null); setNote(''); }
  };

  const submitNewSession = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setFormError(null);
    try {
      const start = new Date(`${date}T${time}:00`);
      const saved = await onAddCustomSchedule({ courseTitle, nodeTitle: title, plannedStart: toLocalIso(start), plannedDurationMinutes: duration, courseColor: '#6366F1' });
      if (saved) { setTitle(''); setIsAddOpen(false); }
    } catch {
      setFormError('Unable to add the study session. Check the details and try again.');
    }
  };

  const SessionTimelineEntry = ({ entry }: { entry: { item: UnifiedScheduleItem; date: Date } }) => {
    const { item, date: start } = entry;
    return <article className="schedule-timeline-entry" data-testid="schedule-session"><div className="flex items-start gap-3"><span className="mt-1 h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: item.courseColor }} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-black text-white">{viewMode === 'AGENDA' ? `${formatDay(start)} · ` : ''}{formatTime(start)}</span><span className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300">{item.plannedDurationMinutes} min</span><span className="replan-badge" data-tone={item.status === 'LEARNED' ? 'success' : item.status === 'NOT_LEARNED' ? 'warning' : undefined}>{SCHEDULE_STATUS_LABELS[item.status]}</span>{item.chapterLabel && <span className="rounded-lg bg-cyan-500/10 px-2 py-1 text-xs font-semibold text-cyan-300">{item.chapterLabel}</span>}</div><h3 className="mt-2 font-bold leading-6 text-slate-100">{item.nodeTitle}</h3><p className="mt-1 text-sm text-slate-400">{item.courseTitle}</p>{item.lessonGoal && <p className="mt-2 text-xs leading-5 text-slate-500">Goal: {item.lessonGoal}</p>}{item.adaptationNote && <p className="mt-3 flex items-start gap-2 rounded-xl border border-indigo-400/15 bg-indigo-500/10 p-2.5 text-xs leading-5 text-indigo-200"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />{item.adaptationNote}</p>}{item.status === 'PLANNED' && <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={studyButton} disabled={Boolean(timer)} onClick={() => {
      try { startFocus(item); setFocusError(''); }
      catch { setFocusError('Could not start a focus timer in this browser.'); }
    }}>Focus · 25 min</button><button onClick={() => void onMarkLearned(item.id)} disabled={busy} className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-500 px-3 text-sm font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"><CheckCircle2 className="h-4 w-4" />Completed</button><button onClick={() => setCheckInItem(item)} disabled={busy} className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-bold text-slate-300 hover:bg-slate-800 disabled:opacity-50"><XCircle className="h-4 w-4" />Not completed</button></div>}</div></div></article>;
  };

  if (isLoading) return <div className="space-y-4" aria-label="Loading schedule"><div className="h-24 animate-pulse rounded-3xl bg-slate-900" /><div className="h-96 animate-pulse rounded-3xl bg-slate-900" /></div>;

  return <div className="mx-auto max-w-7xl space-y-4 animate-fade-in" data-testid="schedule-view">
    <header className="page-heading schedule-toolbar">
      <div className="flex items-center gap-2.5">
        <h1>Schedule</h1>
        <HelpTip
          title="Lịch học linh hoạt"
          text="Nhấp vào 1 ngày để xem chi tiết ca học, chấm Completed hoặc báo Not completed để RePlan xếp bù."
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="rp-segmented" role="group" aria-label="Schedule view">
          {([{ id: 'WEEK', label: 'Week', icon: CalendarDays }, { id: 'DAY', label: 'Day', icon: Clock3 }, { id: 'AGENDA', label: 'Agenda', icon: List }] as const).map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setViewMode(id)} aria-label={label + ' view'} aria-pressed={viewMode === id} className="rp-segmented-btn focus-ring">
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        <button onClick={() => setIsAddOpen(true)} className="replan-button" data-variant="primary" data-size="sm">
          <Plus size={16} aria-hidden="true" /> Add session
        </button>
      </div>
    </header>

    {debtCount > 0 && <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-warning-bg px-4 py-2.5"><button onClick={onOpenLearningDebtModal} className="focus-ring flex items-center gap-2.5 rounded-lg text-left"><AlertTriangle className="h-4 w-4 text-warning" /><span className="text-sm font-semibold text-ink">{debtCount} {debtCount === 1 ? 'item needs' : 'items need'} adjustment</span></button><button onClick={onOpenRecovery} className="replan-button" data-size="sm" data-variant="primary">Recover plan</button></section>}

    {viewMode !== 'AGENDA' && <div className="schedule-date-controls">
      <div className="flex items-center gap-1">
        <button onClick={() => moveDate(-1)} aria-label={`Previous ${dateUnit}`} className="replan-button workspace-icon-button" data-size="sm"><ChevronLeft size={16} aria-hidden="true" /></button>
        <button onClick={() => setSelectedDay(new Date())} className="replan-button" data-size="sm">Today</button>
        <button onClick={() => moveDate(1)} aria-label={`Next ${dateUnit}`} className="replan-button workspace-icon-button" data-size="sm"><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      <p className="text-sm font-semibold text-ink" aria-live="polite">{viewMode === 'DAY' ? formatDay(selectedDay) : formatWeekRange(weekDays)}</p>
    </div>}

    {focusError && <p role="alert" className="text-sm text-rose-300">{focusError}</p>}
    {viewMode === 'WEEK' ? (
      <div className="schedule-calendar" aria-label="Weekly study calendar">
        <div className="schedule-week">
          {weekDays.map(day => {
            const dayItems = visibleItems.filter(({ date }) => isSameDay(day, date));
            const isToday = isSameDay(day, new Date());
            const openDay = () => { setSelectedDay(day); setViewMode('DAY'); };
            return <section key={day.toISOString()} className="schedule-day">
              <button type="button" aria-current={isToday ? 'date' : undefined} onClick={openDay} className="schedule-day-heading" aria-label={formatDay(day)}>
                <span>{new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day)}</span>
                <strong>{day.getDate()}</strong>
              </button>
              <div className="schedule-day-items">
                {dayItems.map(({ date, item }) => <button key={item.id} type="button" onClick={openDay} className="schedule-event" style={{ borderInlineStartColor: item.courseColor }}>
                  <time dateTime={date.toISOString()}>{formatTime(date)}</time>
                  <strong>{item.nodeTitle}</strong>
                  <span>{item.courseTitle}</span>
                  {item.status !== 'PLANNED' && <span>{SCHEDULE_STATUS_LABELS[item.status]}</span>}
                </button>)}
              </div>
            </section>;
          })}
        </div>
      </div>
    ) : (
      <section className="schedule-timeline replan-panel" aria-label="Study session timeline">
        {visibleItems.length > 0 ? visibleItems.map(entry => <React.Fragment key={entry.item.id}><SessionTimelineEntry entry={entry} /></React.Fragment>) : (
          <div className="p-8 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold">No study sessions {viewMode === 'DAY' ? 'on this day' : 'yet'}</h2>
            <button onClick={() => setIsAddOpen(true)} className="replan-button mt-4">Add study session</button>
          </div>
        )}
      </section>
    )}

    <AvailabilityPlanner value={availability} isSaving={pendingAction === 'availability'} onSave={onUpdateAvailability} />

    {checkInItem && <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/55 p-4"><section ref={checkInDialogRef} role="dialog" aria-modal="true" aria-labelledby="checkin-title" className="w-full max-w-lg rounded-3xl border border-line bg-slate-900 p-6 shadow-2xl"><h2 id="checkin-title" className="text-xl font-black text-white">What prevented you from completing this session?</h2><p className="mt-2 text-sm leading-6 text-slate-400">Your answer helps RePlan adapt the plan. It is not used to judge you.</p><div role="radiogroup" aria-label="Reason the session was not completed" className="mt-5 grid gap-2 sm:grid-cols-2">{reasonOptions.map(([id, label], index) => <button key={id} type="button" role="radio" aria-checked={reason === id} data-autofocus={index === 0 ? '' : undefined} onClick={() => setReason(id)} className={`focus-ring rounded-xl border p-3 text-left text-sm font-semibold ${reason === id ? 'border-indigo-400 bg-indigo-500/15 text-white' : 'border-line text-slate-300 hover:border-slate-600'}`}>{label}</button>)}</div><label className="mt-5 block text-sm font-bold text-slate-300">Add a note <span className="font-normal text-slate-500">(optional)</span><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} className="focus-ring mt-2 w-full rounded-xl border border-line bg-slate-950 p-3 text-sm text-white" /></label><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button onClick={() => setCheckInItem(null)} disabled={busy} className="focus-ring rounded-xl px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-800">Back</button><button onClick={() => void submitCheckIn()} disabled={busy} className="focus-ring rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 disabled:opacity-50">{busy ? 'Saving…' : 'Save and continue'}</button></div></section></div>}

    {isAddOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/55 p-4"><form ref={addDialogRef} role="dialog" aria-modal="true" aria-labelledby="add-session-title" onSubmit={submitNewSession} className="w-full max-w-lg space-y-4 rounded-3xl border border-line bg-slate-900 p-6 shadow-2xl"><div><p className="text-sm font-semibold text-indigo-300">Study schedule</p><h2 id="add-session-title" className="mt-1 text-xl font-black text-white">Add a study session</h2></div><label className="block text-sm font-bold text-slate-300">Topic<input data-autofocus value={title} onChange={(event) => setTitle(event.target.value)} required className="focus-ring mt-2 w-full rounded-xl border border-line bg-slate-950 px-4 py-3 text-white" placeholder="For example: Review subnetting" /></label><label className="block text-sm font-bold text-slate-300">Course<input value={courseTitle} onChange={(event) => setCourseTitle(event.target.value)} className="focus-ring mt-2 w-full rounded-xl border border-line bg-slate-950 px-4 py-3 text-white" /></label><div className="grid gap-3 sm:grid-cols-3"><label className="text-sm font-bold text-slate-300">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="focus-ring mt-2 w-full rounded-xl border border-line bg-slate-950 p-3 text-white" /></label><label className="text-sm font-bold text-slate-300">Time<input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="focus-ring mt-2 w-full rounded-xl border border-line bg-slate-950 p-3 text-white" /></label><label className="text-sm font-bold text-slate-300">Minutes<input type="number" min={15} step={5} value={duration} onChange={(event) => setDuration(Number(event.target.value))} className="focus-ring mt-2 w-full rounded-xl border border-line bg-slate-950 p-3 text-white" /></label></div>{formError && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{formError}</div>}<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setIsAddOpen(false)} disabled={busy} className="focus-ring rounded-xl px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-800">Cancel</button><button type="submit" disabled={busy} className="focus-ring rounded-xl bg-indigo-500 px-4 py-3 text-sm font-black text-white hover:bg-indigo-400 disabled:opacity-50">{busy ? 'Adding…' : 'Add to schedule'}</button></div></form></div>}
  </div>;
};
