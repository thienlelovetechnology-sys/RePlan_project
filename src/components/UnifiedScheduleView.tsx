import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, List, Plus, Sparkles, XCircle } from 'lucide-react';
import { AvailabilityPreferences, DebtReasonType, UnifiedScheduleItem } from '../types';
import { formatDay, formatTime, formatWeekRange, getWeekDays, isSameDay, parseScheduleDate, toLocalIso } from '../utils/dateTime';
import { DEBT_REASON_LABELS, SCHEDULE_STATUS_LABELS } from '../utils/workflowLabels';
import { AvailabilityPlanner } from './schedule/AvailabilityPlanner';
import { useDialogFocus } from './ui/useDialogFocus';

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
  const [viewMode, setViewMode] = useState<ViewMode>('WEEK');
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [checkInItem, setCheckInItem] = useState<UnifiedScheduleItem | null>(null);
  const [reason, setReason] = useState<DebtReasonType>('NO_TIME');
  const [note, setNote] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [courseTitle, setCourseTitle] = useState('Independent study');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('19:00');
  const [duration, setDuration] = useState(45);
  const checkInDialogRef = useDialogFocus<HTMLElement>(Boolean(checkInItem), () => setCheckInItem(null));
  const addDialogRef = useDialogFocus<HTMLFormElement>(isAddOpen, () => setIsAddOpen(false));

  const reference = useMemo(() => { const value = new Date(); value.setDate(value.getDate() + weekOffset * 7); return value; }, [weekOffset]);
  const weekDays = useMemo(() => getWeekDays(reference), [reference]);
  const parsedItems = useMemo(() => scheduleItems.map((item) => ({ item, date: parseScheduleDate(item.plannedStart) })).filter((entry): entry is { item: UnifiedScheduleItem; date: Date } => Boolean(entry.date)).sort((a, b) => a.date.getTime() - b.date.getTime()), [scheduleItems]);
  const visibleItems = viewMode === 'AGENDA' ? parsedItems : parsedItems.filter(({ date }) => viewMode === 'DAY' ? isSameDay(date, selectedDay) : weekDays.some((day) => isSameDay(day, date)));
  const busy = Boolean(pendingAction);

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
    return <article className="schedule-timeline-entry" data-testid="schedule-session"><div className="flex items-start gap-3"><span className="mt-1 h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: item.courseColor }} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-black text-white">{viewMode === 'AGENDA' ? `${formatDay(start)} ? ` : ''}{formatTime(start)}</span><span className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300">{item.plannedDurationMinutes} min</span><span className={`rounded-lg px-2 py-1 text-xs font-semibold ${item.status === 'LEARNED' ? 'bg-emerald-500/10 text-emerald-300' : item.status === 'NOT_LEARNED' ? 'bg-amber-500/10 text-amber-300' : 'bg-indigo-500/10 text-indigo-300'}`}>{SCHEDULE_STATUS_LABELS[item.status]}</span>{item.chapterLabel && <span className="rounded-lg bg-cyan-500/10 px-2 py-1 text-xs font-semibold text-cyan-300">{item.chapterLabel}</span>}</div><h3 className="mt-2 font-bold leading-6 text-slate-100">{item.nodeTitle}</h3><p className="mt-1 text-sm text-slate-400">{item.courseTitle}</p>{item.lessonGoal && <p className="mt-2 text-xs leading-5 text-slate-500">Goal: {item.lessonGoal}</p>}{item.adaptationNote && <p className="mt-3 flex items-start gap-2 rounded-xl border border-indigo-400/15 bg-indigo-500/10 p-2.5 text-xs leading-5 text-indigo-200"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />{item.adaptationNote}</p>}{item.status === 'PLANNED' && <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => void onMarkLearned(item.id)} disabled={busy} className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-500 px-3 text-sm font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"><CheckCircle2 className="h-4 w-4" />Completed</button><button onClick={() => setCheckInItem(item)} disabled={busy} className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-sm font-bold text-slate-300 hover:bg-slate-800 disabled:opacity-50"><XCircle className="h-4 w-4" />Not completed</button></div>}</div></div></article>;
  };

  if (isLoading) return <div className="space-y-4" aria-label="Loading schedule"><div className="h-24 animate-pulse rounded-3xl bg-slate-900" /><div className="h-96 animate-pulse rounded-3xl bg-slate-900" /></div>;

  return <div className="mx-auto max-w-7xl space-y-5 animate-fade-in" data-testid="schedule-view">
    <header className="schedule-toolbar"><h1 className="flex items-center gap-3 text-2xl font-black text-white sm:text-3xl">Schedule</h1><div className="flex items-center gap-2"><div className="schedule-mode-switch">{([{ id: 'WEEK', label: 'Week view', icon: CalendarDays }, { id: 'DAY', label: 'Day view', icon: Clock3 }, { id: 'AGENDA', label: 'Agenda view', icon: List }] as const).map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setViewMode(id)} title={label} aria-label={label} aria-pressed={viewMode === id} className={`focus-ring flex min-h-10 min-w-10 items-center justify-center rounded-lg text-sm font-bold ${viewMode === id ? 'bg-white/18 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}><Icon className="h-4 w-4" /></button>)}</div><button onClick={() => setIsAddOpen(true)} title="Add study session" aria-label="Add study session" className="liquid-primary focus-ring inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm text-white"><Plus className="h-4 w-4" /><span>Add session</span></button></div></header>



    {debtCount > 0 && <section className="flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"><button onClick={onOpenLearningDebtModal} className="focus-ring flex items-center gap-3 rounded-xl text-left"><AlertTriangle className="h-5 w-5 text-amber-300" /><span><span className="block font-bold text-white">{debtCount} items need adjustment</span><span className="mt-1 block text-sm text-slate-400">Review the reasons and their effect on the plan</span></span></button><button onClick={onOpenRecovery} className="focus-ring rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-300">Recover plan</button></section>}

    {viewMode !== 'AGENDA' && <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><button onClick={() => { setWeekOffset((value) => value - 1); }} aria-label="Previous week" className="focus-ring rounded-xl border border-slate-800 p-2.5 text-slate-300 hover:bg-slate-900"><ChevronLeft className="h-4 w-4" /></button><button onClick={() => { setWeekOffset(0); setSelectedDay(new Date()); }} className="focus-ring rounded-xl border border-slate-800 px-4 py-2 text-sm font-bold text-slate-200 hover:bg-slate-900">Today</button><button onClick={() => { setWeekOffset((value) => value + 1); }} aria-label="Next week" className="focus-ring rounded-xl border border-slate-800 p-2.5 text-slate-300 hover:bg-slate-900"><ChevronRight className="h-4 w-4" /></button></div><p className="text-sm font-bold text-slate-300">{viewMode === 'DAY' ? formatDay(selectedDay) : `Week of ${formatWeekRange(weekDays)}`}</p></div>}

    {viewMode === 'WEEK' ? <div className="schedule-calendar"><div className="overflow-x-auto"><div className="schedule-week">{weekDays.map((day) => { const dayItems = visibleItems.filter(({ date }) => isSameDay(day, date)); const isToday = isSameDay(day, new Date()); return <section key={day.toISOString()} className="schedule-day"><button onClick={() => { setSelectedDay(day); setViewMode('DAY'); }} className={`focus-ring w-full border-b border-white/10 px-3 py-3 text-center ${isToday ? 'bg-indigo-500/15' : 'hover:bg-white/5'}`}><span className="block text-xs font-semibold uppercase tracking-widest text-slate-400">{new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(day)}</span><span className={`mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${isToday ? 'bg-indigo-500 text-white' : 'text-slate-200'}`}>{day.getDate()}</span></button><div className="space-y-1.5 p-2">{dayItems.map((entry) => <button key={entry.item.id} onClick={() => { setSelectedDay(day); setViewMode('DAY'); }} title={`${formatTime(entry.date)} · ${entry.item.nodeTitle}`} className={`focus-ring block w-full rounded-lg border-l-[3px] bg-white/[0.06] px-2 py-2 text-left hover:bg-white/10 ${entry.item.status === 'LEARNED' ? 'opacity-55' : ''}`} style={{ borderLeftColor: entry.item.courseColor }}><span className="text-[10px] font-black text-slate-200">{formatTime(entry.date)}</span><span className={`mt-0.5 block line-clamp-2 text-xs font-semibold leading-4 ${entry.item.status === 'LEARNED' ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{entry.item.nodeTitle}</span><span className="mt-1 block truncate text-xs text-slate-400">{entry.item.courseTitle}</span></button>)}</div></section>; })}</div></div></div> : <section className="schedule-timeline" aria-label="Study session timeline">{visibleItems.length > 0 ? visibleItems.map((entry) => <React.Fragment key={entry.item.id}><SessionTimelineEntry entry={entry} /></React.Fragment>) : <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center"><CalendarDays className="mx-auto h-9 w-9 text-slate-500" /><h2 className="mt-4 text-lg font-black text-white">No study sessions yet</h2><p className="mt-2 text-sm text-slate-400">Create a manageable session to start building your rhythm.</p><button onClick={() => setIsAddOpen(true)} className="focus-ring mt-5 rounded-xl bg-indigo-500 px-4 py-3 text-sm font-black text-white">Add study session</button></div>}</section>}

    <AvailabilityPlanner value={availability} isSaving={pendingAction === 'availability'} onSave={onUpdateAvailability} />

    {checkInItem && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"><section ref={checkInDialogRef} role="dialog" aria-modal="true" aria-labelledby="checkin-title" className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"><h2 id="checkin-title" className="text-xl font-black text-white">What prevented you from completing this session?</h2><p className="mt-2 text-sm leading-6 text-slate-400">Your answer helps RePlan adapt the plan. It is not used to judge you.</p><div role="radiogroup" aria-label="Reason the session was not completed" className="mt-5 grid gap-2 sm:grid-cols-2">{reasonOptions.map(([id, label], index) => <button key={id} type="button" role="radio" aria-checked={reason === id} data-autofocus={index === 0 ? '' : undefined} onClick={() => setReason(id)} className={`focus-ring rounded-xl border p-3 text-left text-sm font-semibold ${reason === id ? 'border-indigo-400 bg-indigo-500/15 text-white' : 'border-slate-700 text-slate-300 hover:border-slate-600'}`}>{label}</button>)}</div><label className="mt-5 block text-sm font-bold text-slate-300">Add a note <span className="font-normal text-slate-500">(optional)</span><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white" /></label><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button onClick={() => setCheckInItem(null)} disabled={busy} className="focus-ring rounded-xl px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-800">Back</button><button onClick={() => void submitCheckIn()} disabled={busy} className="focus-ring rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 disabled:opacity-50">{busy ? 'Saving…' : 'Save and continue'}</button></div></section></div>}

    {isAddOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"><form ref={addDialogRef} role="dialog" aria-modal="true" aria-labelledby="add-session-title" onSubmit={submitNewSession} className="w-full max-w-lg space-y-4 rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"><div><p className="text-sm font-semibold text-indigo-300">Study schedule</p><h2 id="add-session-title" className="mt-1 text-xl font-black text-white">Add a study session</h2></div><label className="block text-sm font-bold text-slate-300">Topic<input data-autofocus value={title} onChange={(event) => setTitle(event.target.value)} required className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white" placeholder="For example: Review subnetting" /></label><label className="block text-sm font-bold text-slate-300">Course<input value={courseTitle} onChange={(event) => setCourseTitle(event.target.value)} className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white" /></label><div className="grid gap-3 sm:grid-cols-3"><label className="text-sm font-bold text-slate-300">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" /></label><label className="text-sm font-bold text-slate-300">Time<input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" /></label><label className="text-sm font-bold text-slate-300">Minutes<input type="number" min={15} step={5} value={duration} onChange={(event) => setDuration(Number(event.target.value))} className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" /></label></div>{formError && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{formError}</div>}<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setIsAddOpen(false)} disabled={busy} className="focus-ring rounded-xl px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-800">Cancel</button><button type="submit" disabled={busy} className="focus-ring rounded-xl bg-indigo-500 px-4 py-3 text-sm font-black text-white hover:bg-indigo-400 disabled:opacity-50">{busy ? 'Adding…' : 'Add to schedule'}</button></div></form></div>}
  </div>;
};
