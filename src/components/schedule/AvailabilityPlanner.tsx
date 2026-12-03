import React, { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, CalendarClock, Coffee, Loader2, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { AvailabilityPreferences, BusyTimeWindow } from '../../types';

interface AvailabilityPlannerProps {
  value: AvailabilityPreferences;
  isSaving: boolean;
  onSave: (value: AvailabilityPreferences) => Promise<boolean>;
}

const DAYS = [
  { id: 1, short: 'Mon', label: 'Monday' },
  { id: 2, short: 'Tue', label: 'Tuesday' },
  { id: 3, short: 'Wed', label: 'Wednesday' },
  { id: 4, short: 'Thu', label: 'Thursday' },
  { id: 5, short: 'Fri', label: 'Friday' },
  { id: 6, short: 'Sat', label: 'Saturday' },
  { id: 0, short: 'Sun', label: 'Sunday' },
];

export const AvailabilityPlanner: React.FC<AvailabilityPlannerProps> = ({ value, isSaving, onSave }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [busyDay, setBusyDay] = useState(1);
  const [busyStart, setBusyStart] = useState('18:00');
  const [busyEnd, setBusyEnd] = useState('19:00');
  const [busyLabel, setBusyLabel] = useState('Personal commitment');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setDraft(value), [value]);

  const summary = useMemo(() => ({
    study: DAYS.filter((day) => value.studyDays.includes(day.id)).map((day) => day.short).join(', '),
    off: DAYS.filter((day) => value.daysOff.includes(day.id)).map((day) => day.short).join(', ') || 'Not set',
  }), [value]);

  const cycleDay = (day: number) => {
    setDraft((current) => {
      if (current.studyDays.includes(day)) {
        return { ...current, studyDays: current.studyDays.filter((item) => item !== day) };
      }
      if (current.daysOff.includes(day)) {
        return {
          ...current,
          daysOff: current.daysOff.filter((item) => item !== day),
          studyDays: [...current.studyDays, day],
        };
      }
      return { ...current, daysOff: [...current.daysOff, day] };
    });
  };

  const addBusyWindow = () => {
    setError(null);
    if (busyStart >= busyEnd) {
      setError('End time must be after start time.');
      return;
    }
    const next: BusyTimeWindow = {
      id: `busy-${Date.now()}`,
      dayOfWeek: busyDay,
      startTime: busyStart,
      endTime: busyEnd,
      label: busyLabel.trim() || 'Busy',
    };
    setDraft((current) => ({ ...current, busyWindows: [...current.busyWindows, next] }));
  };

  const save = async () => {
    setError(null);
    if (draft.studyDays.length === 0) {
      setError('Choose at least one study day.');
      return;
    }
    const saved = await onSave(draft);
    if (saved) setIsOpen(false);
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-cyan-400/20 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.12),transparent_34%),#0f172a] shadow-xl">
      <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300"><CalendarClock className="h-5 w-5" /></span>
          <div>
            <div className="flex items-center gap-2"><h2 className="font-black text-white">Routine & study availability</h2><span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">Schedule-aware</span></div>
            <p className="mt-1 text-sm text-slate-400">Study: {summary.study} · Rest: {summary.off} · Preferred start {value.preferredStartTime}</p>
          </div>
        </div>
        <button type="button" onClick={() => setIsOpen((current) => !current)} className="focus-ring rounded-2xl border border-cyan-400/25 bg-cyan-400/10 px-4 py-3 text-sm font-black text-cyan-100 hover:bg-cyan-400/15">
          {isOpen ? 'Close settings' : 'Set availability'}
        </button>
      </div>

      {isOpen && (
        <div className="grid gap-6 border-t border-slate-800 p-5 lg:grid-cols-[1.05fr_.95fr]">
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-black text-white">Click to cycle: Study → Flexible → Rest</h3>
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
                {DAYS.map((day) => {
                  const isStudy = draft.studyDays.includes(day.id);
                  const isOff = draft.daysOff.includes(day.id);
                  return <button key={day.id} type="button" onClick={() => cycleDay(day.id)} aria-label={`${day.label}: ${isStudy ? 'Study day' : isOff ? 'Rest day' : 'Flexible'}`} className={`focus-ring rounded-2xl border px-2 py-3 text-center transition ${isStudy ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100' : isOff ? 'border-amber-400/40 bg-amber-400/10 text-amber-200' : 'border-slate-700 bg-slate-950/50 text-slate-400'}`}><span className="block text-sm font-black">{day.short}</span><span className="mt-1 block text-[10px] font-semibold">{isStudy ? 'Study' : isOff ? 'Rest' : 'Flexible'}</span></button>;
                })}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-bold text-slate-300">Preferred study time<input type="time" value={draft.preferredStartTime} onChange={(event) => setDraft((current) => ({ ...current, preferredStartTime: event.target.value }))} className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" /></label>
              <label className="text-sm font-bold text-slate-300">Daily maximum<select value={draft.maxDailyMinutes} onChange={(event) => setDraft((current) => ({ ...current, maxDailyMinutes: Number(event.target.value) }))} className="focus-ring mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>60 minutes</option><option value={75}>75 minutes</option><option value={90}>90 minutes</option></select></label>
            </div>
            <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/10 p-4 text-sm leading-6 text-indigo-100"><Sparkles className="mr-2 inline h-4 w-4" />When saved, RePlan moves generated sessions while preserving sessions you added manually.</div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/45 p-4">
            <div><h3 className="flex items-center gap-2 font-black text-white"><BriefcaseBusiness className="h-4 w-4 text-cyan-300" />Busy time windows</h3><p className="mt-1 text-xs text-slate-500">The scheduler will not place lessons over these times.</p></div>
            <div className="grid grid-cols-2 gap-2">
              <select value={busyDay} onChange={(event) => setBusyDay(Number(event.target.value))} className="focus-ring col-span-2 rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm text-white">{DAYS.map((day) => <option key={day.id} value={day.id}>{day.label}</option>)}</select>
              <input type="time" value={busyStart} onChange={(event) => setBusyStart(event.target.value)} className="focus-ring rounded-xl border border-slate-700 bg-slate-900 p-3 text-white" aria-label="Busy from" />
              <input type="time" value={busyEnd} onChange={(event) => setBusyEnd(event.target.value)} className="focus-ring rounded-xl border border-slate-700 bg-slate-900 p-3 text-white" aria-label="Busy until" />
              <input value={busyLabel} onChange={(event) => setBusyLabel(event.target.value)} className="focus-ring col-span-2 rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm text-white" placeholder="For example: Work or gym" />
              <button type="button" onClick={addBusyWindow} className="focus-ring col-span-2 flex items-center justify-center gap-2 rounded-xl border border-slate-700 py-3 text-sm font-bold text-slate-200 hover:bg-slate-800"><Plus className="h-4 w-4" />Add busy time</button>
            </div>
            <div className="max-h-44 space-y-2 overflow-y-auto">
              {draft.busyWindows.map((window) => <div key={window.id} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3"><Coffee className="h-4 w-4 shrink-0 text-amber-300" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-white">{window.label}</p><p className="text-xs text-slate-400">{DAYS.find((day) => day.id === window.dayOfWeek)?.label} · {window.startTime}–{window.endTime}</p></div><button type="button" onClick={() => setDraft((current) => ({ ...current, busyWindows: current.busyWindows.filter((item) => item.id !== window.id) }))} aria-label={`Remove busy time ${window.label}`} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button></div>)}
              {draft.busyWindows.length === 0 && <p className="py-4 text-center text-sm text-slate-600">No recurring busy times yet.</p>}
            </div>
          </div>
          {error && <div role="alert" className="lg:col-span-2 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</div>}
          <div className="flex justify-end lg:col-span-2"><button type="button" onClick={() => void save()} disabled={isSaving} className="focus-ring flex min-h-12 items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 text-sm font-black text-white shadow-lg shadow-indigo-950 disabled:opacity-50">{isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{isSaving ? 'Optimizing schedule…' : 'Save and optimize schedule'}</button></div>
        </div>
      )}
    </section>
  );
};
