import React, { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, CalendarClock, ChevronDown, ChevronUp, Coffee, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { AvailabilityPreferences, BusyTimeWindow } from '../../types';
import { HelpTip } from '../ui/UiPrimitives';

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
    <section className="replan-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-active text-primary"><CalendarClock className="h-4 w-4" aria-hidden="true" /></span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-ink">Routine & study availability</h2>
              <HelpTip
                title="Quỹ thời gian học"
                text="Khi lưu, RePlan tự sắp xếp lại các ca học AI mà vẫn giữ nguyên các ca bạn tự thêm."
              />
            </div>
            <p className="mt-0.5 truncate text-xs text-secondary">Học: {summary.study} · Nghỉ: {summary.off} · {value.preferredStartTime}</p>
          </div>
        </div>
        <button type="button" onClick={() => setIsOpen((current) => !current)} className="replan-button" data-size="sm">
          {isOpen ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
          <span>{isOpen ? 'Ẩn cài đặt' : 'Set availability'}</span>
        </button>
      </div>

      {isOpen && (
        <div className="grid gap-5 border-t border-line p-4 lg:grid-cols-[1.05fr_.95fr]">
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-secondary">Nhấp đổi trạng thái: Học → Linh hoạt → Nghỉ</h3>
              <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                {DAYS.map((day) => {
                  const isStudy = draft.studyDays.includes(day.id);
                  const isOff = draft.daysOff.includes(day.id);
                  return <button key={day.id} type="button" onClick={() => cycleDay(day.id)} aria-label={`${day.label}: ${isStudy ? 'Study day' : isOff ? 'Rest day' : 'Flexible'}`} className={`focus-ring rounded-lg border px-2 py-2 text-center transition ${isStudy ? 'border-primary bg-active text-primary' : isOff ? 'border-line bg-warning-bg text-warning' : 'border-line bg-subtle text-secondary'}`}><span className="block text-xs font-semibold">{day.short}</span><span className="mt-0.5 block text-[10px]">{isStudy ? 'Study' : isOff ? 'Rest' : 'Flex'}</span></button>;
                })}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-secondary">Preferred study time<input type="time" value={draft.preferredStartTime} onChange={(event) => setDraft((current) => ({ ...current, preferredStartTime: event.target.value }))} className="replan-field mt-1" style={{ minHeight: '38px', fontSize: '0.85rem' }} /></label>
              <label className="text-xs font-semibold text-secondary">Daily maximum<select value={draft.maxDailyMinutes} onChange={(event) => setDraft((current) => ({ ...current, maxDailyMinutes: Number(event.target.value) }))} className="replan-field mt-1" style={{ minHeight: '38px', fontSize: '0.85rem' }}><option value={30}>30 min</option><option value={45}>45 min</option><option value={60}>60 min</option><option value={75}>75 min</option><option value={90}>90 min</option></select></label>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-line bg-subtle p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink"><BriefcaseBusiness className="h-4 w-4 text-primary" aria-hidden="true" />Busy time windows</h3>
              <HelpTip title="Khung giờ bận" text="AI sẽ né các khung giờ này khi xếp lịch." />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={busyDay} onChange={(event) => setBusyDay(Number(event.target.value))} className="replan-field col-span-2" style={{ minHeight: '36px', fontSize: '0.82rem' }}>{DAYS.map((day) => <option key={day.id} value={day.id}>{day.label}</option>)}</select>
              <input type="time" value={busyStart} onChange={(event) => setBusyStart(event.target.value)} className="replan-field" style={{ minHeight: '36px', fontSize: '0.82rem' }} aria-label="Busy from" />
              <input type="time" value={busyEnd} onChange={(event) => setBusyEnd(event.target.value)} className="replan-field" style={{ minHeight: '36px', fontSize: '0.82rem' }} aria-label="Busy until" />
              <input value={busyLabel} onChange={(event) => setBusyLabel(event.target.value)} className="replan-field col-span-2" style={{ minHeight: '36px', fontSize: '0.82rem' }} placeholder="VD: Làm thêm / Tập thể dục" />
              <button type="button" onClick={addBusyWindow} className="replan-button col-span-2" data-size="sm"><Plus className="h-4 w-4" aria-hidden="true" />Add busy time</button>
            </div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto">
              {draft.busyWindows.map((window) => <div key={window.id} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-2"><Coffee className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-ink">{window.label}</p><p className="text-[11px] text-secondary">{DAYS.find((day) => day.id === window.dayOfWeek)?.short} · {window.startTime}–{window.endTime}</p></div><button type="button" onClick={() => setDraft((current) => ({ ...current, busyWindows: current.busyWindows.filter((item) => item.id !== window.id) }))} aria-label={`Remove busy time ${window.label}`} className="focus-ring flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-danger-bg hover:text-danger"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button></div>)}
              {draft.busyWindows.length === 0 && <p className="py-2 text-center text-xs text-secondary">Chưa có khung giờ bận.</p>}
            </div>
          </div>
          {error && <div role="alert" className="lg:col-span-2 rounded-lg border border-line bg-danger-bg p-2.5 text-xs text-danger">{error}</div>}
          <div className="flex justify-end lg:col-span-2"><button type="button" onClick={() => void save()} disabled={isSaving} className="replan-button" data-variant="primary" data-size="sm">{isSaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}{isSaving ? 'Saving…' : 'Save and optimize schedule'}</button></div>
        </div>
      )}
    </section>
  );
};
