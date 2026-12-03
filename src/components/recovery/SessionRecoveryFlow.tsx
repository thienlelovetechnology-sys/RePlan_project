import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, BrainCircuit, CalendarCheck2, Check, CheckCircle2, Clock3, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { DebtReasonType, RecoveryDiagnosis, RecoveryPreview, UnifiedScheduleItem } from '../../types';
import { formatDay, formatTime, parseScheduleDate } from '../../utils/dateTime';
import { DEBT_REASON_LABELS } from '../../utils/workflowLabels';
import { useDialogFocus } from '../ui/useDialogFocus';

interface SessionRecoveryFlowProps {
  session: UnifiedScheduleItem;
  onClose: () => void;
  onDiagnose: (scheduleItemId: string, reflectionText: string) => Promise<RecoveryDiagnosis>;
  onPreview: (scheduleItemId: string, confirmedReasons: DebtReasonType[]) => Promise<RecoveryPreview>;
  onApply: (plan: RecoveryPreview, approvedChangeIds: string[]) => Promise<unknown>;
  onApplied: () => void;
}

const REASONS: DebtReasonType[] = ['TOO_TIRED', 'TOO_DIFFICULT', 'MISSING_KNOWLEDGE', 'NO_TIME', 'SCHEDULE_CHANGED', 'FORGOT', 'OTHER'];

export const SessionRecoveryFlow: React.FC<SessionRecoveryFlowProps> = ({
  session, onClose, onDiagnose, onPreview, onApply, onApplied,
}) => {
  const [step, setStep] = useState<'REFLECTION' | 'DIAGNOSIS' | 'PREVIEW' | 'SUCCESS'>('REFLECTION');
  const [reflection, setReflection] = useState('');
  const [diagnosis, setDiagnosis] = useState<RecoveryDiagnosis | null>(null);
  const [confirmedReasons, setConfirmedReasons] = useState<DebtReasonType[]>([]);
  const [plan, setPlan] = useState<RecoveryPreview | null>(null);
  const [approvedChangeIds, setApprovedChangeIds] = useState<string[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const dialogRef = useDialogFocus<HTMLDivElement>(true, onClose);
  const originalDate = useMemo(() => parseScheduleDate(session.plannedStart), [session.plannedStart]);

  const run = async (action: () => Promise<void>, fallback: string) => {
    if (isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      await action();
      setRetry(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : fallback);
      setRetry(() => () => { void run(action, fallback); });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDiagnose = () => run(async () => {
    const value = await onDiagnose(session.id, reflection);
    setDiagnosis(value);
    setConfirmedReasons(Array.from(new Set([value.primaryReason, ...value.secondaryReasons])));
    setStep('DIAGNOSIS');
  }, 'Unable to analyze this check-in right now.');

  const handlePreview = () => run(async () => {
    const value = await onPreview(session.id, confirmedReasons);
    setPlan(value);
    setApprovedChangeIds(value.changes.map((change) => change.id));
    setStep('PREVIEW');
  }, 'Unable to create a recovery preview.');

  const handleApply = () => {
    if (!plan) return;
    void run(async () => {
      await onApply(plan, approvedChangeIds);
      setStep('SUCCESS');
    }, 'Unable to update the schedule. Your preview is still available to retry.');
  };

  const toggleReason = (reason: DebtReasonType) => {
    setConfirmedReasons((current) => current.includes(reason) ? current.filter((item) => item !== reason) : [...current, reason]);
  };

  const toggleChange = (changeId: string) => {
    setApprovedChangeIds((current) => current.includes(changeId) ? current.filter((id) => id !== changeId) : [...current, changeId]);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-3-md sm:p-6">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="recovery-flow-title" className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-indigo-400/25 bg-slate-900 shadow-2xl shadow-indigo-950/60">
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 bg-slate-950/70 p-5 sm:p-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold text-indigo-300">
              <span>Session check-in</span>
              <span aria-hidden="true">·</span>
              <span>{step === 'REFLECTION' ? '1/3' : step === 'DIAGNOSIS' ? '2/3' : '3/3'}</span>
            </div>
            <h2 id="recovery-flow-title" className="text-xl font-black text-white sm:text-2xl">
              {step === 'REFLECTION' && 'What got in the way?'}
              {step === 'DIAGNOSIS' && 'Confirm the cause'}
              {step === 'PREVIEW' && 'Review before updating'}
              {step === 'SUCCESS' && 'Your plan is back on track'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">{session.nodeTitle}</p>
          </div>
          <button onClick={onClose} disabled={isBusy} aria-label="Close recovery flow" className="focus-ring rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"><X className="h-5 w-5" /></button>
        </header>

        <div className="overflow-y-auto p-5 sm:p-7">
          {error && <div role="alert" className="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 text-sm text-rose-100 sm:flex-row sm:items-center sm:justify-between"><span className="flex gap-2"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</span>{retry && <button onClick={retry} className="focus-ring rounded-xl bg-rose-400/15 px-3 py-2 font-bold">Try again</button>}</div>}

          {step === 'REFLECTION' && <section className="mx-auto max-w-2xl space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300"><p className="font-bold text-white">Missed session</p><p className="mt-1">{session.courseTitle} · {session.plannedDurationMinutes} min</p></div>
            <div><label htmlFor="recovery-reflection" className="text-sm font-bold text-white">Describe it briefly</label><p id="reflection-help" className="mt-1 text-sm text-slate-400">For example: “I was tired and the lesson felt too difficult.”</p><textarea id="recovery-reflection" data-autofocus aria-describedby="reflection-help reflection-privacy" value={reflection} onChange={(event) => setReflection(event.target.value)} rows={5} maxLength={1200} placeholder="I did not complete it because..." className="focus-ring mt-3 w-full resize-none rounded-2xl border border-slate-700 bg-slate-950 p-4 text-base text-white placeholder:text-slate-600" /></div>
            <p id="reflection-privacy" className="flex gap-2 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />Your raw reflection is used only for this analysis and is not saved. Only the causes you confirm are kept.</p>
            <button onClick={() => void handleDiagnose()} disabled={isBusy || reflection.trim().length < 3} className="focus-ring inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 font-black text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50">{isBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : <BrainCircuit className="h-5 w-5" />}{isBusy ? 'Analyzing...' : 'Analyze causes'}</button>
          </section>}

          {step === 'DIAGNOSIS' && diagnosis && <section className="mx-auto max-w-3xl space-y-5">
            <div className="rounded-2xl border border-indigo-400/25 bg-indigo-500/10 p-5"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-black ${diagnosis.analysisMode === 'LIVE_MODEL' ? 'bg-fuchsia-400/15 text-fuchsia-200' : 'bg-cyan-400/15 text-cyan-200'}`}>{diagnosis.analysisMode === 'LIVE_MODEL' ? 'Live AI' : 'Rule engine'}</span>{diagnosis.analysisMode === 'LIVE_MODEL' && typeof diagnosis.confidence === 'number' && <span className="text-xs text-slate-400">Confidence {Math.round(diagnosis.confidence * 100)}%</span>}</div><p className="mt-3 text-sm leading-6 text-slate-300">{diagnosis.explanation}</p></div>
            <fieldset><legend className="text-sm font-black text-white">Select every cause that fits</legend><p className="mt-1 text-sm text-slate-400">Suggestions are a starting point. You can change them before planning.</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{REASONS.map((reason) => { const checked = confirmedReasons.includes(reason); return <label key={reason} className={`focus-within:ring-2 focus-within:ring-indigo-400 flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${checked ? 'border-indigo-400/50 bg-indigo-500/15 text-white' : 'border-slate-800 bg-slate-950/50 text-slate-300'}`}><input type="checkbox" checked={checked} onChange={() => toggleReason(reason)} className="h-4 w-4 accent-indigo-500" /><span className="font-semibold">{DEBT_REASON_LABELS[reason]}</span>{checked && <Check className="ml-auto h-4 w-4 text-indigo-300" />}</label>; })}</div></fieldset>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><button onClick={() => setStep('REFLECTION')} disabled={isBusy} className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold text-slate-300 hover:bg-slate-800"><ArrowLeft className="h-4 w-4" />Edit reflection</button><button onClick={() => void handlePreview()} disabled={isBusy || confirmedReasons.length === 0} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 font-black text-white hover:bg-indigo-400 disabled:opacity-50">{isBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}{isBusy ? 'Planning...' : 'Preview recovery plan'}</button></div>
          </section>}

          {step === 'PREVIEW' && plan && <section className="space-y-6">
            <div className="grid gap-3 md:grid-cols-2"><div className="rounded-2xl border border-rose-400/20 bg-rose-500/5 p-4"><p className="text-xs font-black text-rose-300">BEFORE</p><h3 className="mt-2 font-bold text-white">{plan.before.title}</h3><p className="mt-1 text-sm text-slate-400">{originalDate ? `${formatDay(originalDate)} · ${formatTime(originalDate)}` : 'Original schedule'} · {plan.before.durationMinutes} min</p></div><div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-4"><p className="text-xs font-black text-emerald-300">AFTER APPROVAL</p><h3 className="mt-2 font-bold text-white">{approvedChangeIds.length} changes selected</h3><p className="mt-1 text-sm text-slate-400">Your schedule remains unchanged in this preview.</p></div></div>
            <div><h3 className="font-black text-white">Suggested changes</h3><p className="mt-1 text-sm text-slate-400">Deselect anything you do not want to apply.</p><div className="mt-3 space-y-3">{plan.changes.map((change) => { const checked = approvedChangeIds.includes(change.id); const date = change.plannedStart ? parseScheduleDate(change.plannedStart) : null; return <label key={change.id} className={`focus-within:ring-2 focus-within:ring-indigo-400 flex cursor-pointer gap-4 rounded-2xl border p-4 ${checked ? 'border-indigo-400/40 bg-indigo-500/10' : 'border-slate-800 bg-slate-950/40 opacity-65'}`}><input type="checkbox" checked={checked} onChange={() => toggleChange(change.id)} className="mt-1 h-4 w-4 accent-indigo-500" /><span className="min-w-0 flex-1"><span className="block font-bold text-white">{change.title}</span><span className="mt-1 block text-sm leading-6 text-slate-400">{change.explanation}</span>{date && <span className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-cyan-300"><Clock3 className="h-4 w-4" />{formatDay(date)} · {formatTime(date)} · {change.durationMinutes} min</span>}</span></label>; })}</div></div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4"><p className="flex items-center gap-2 font-bold text-white"><ShieldCheck className="h-5 w-5 text-emerald-400" />Protected constraints</p><ul className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">{plan.protectedConstraints.map((constraint) => <li key={constraint} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{constraint}</li>)}</ul></div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><button onClick={() => setStep('DIAGNOSIS')} disabled={isBusy} className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold text-slate-300 hover:bg-slate-800"><ArrowLeft className="h-4 w-4" />Edit causes</button><button onClick={handleApply} disabled={isBusy || approvedChangeIds.length === 0} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 py-3 font-black text-slate-950 hover:bg-emerald-300 disabled:opacity-50">{isBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : <CalendarCheck2 className="h-5 w-5" />}{isBusy ? 'Updating...' : 'Apply schedule changes'}</button></div>
          </section>}

          {step === 'SUCCESS' && <section className="mx-auto max-w-xl py-8 text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"><CheckCircle2 className="h-8 w-8" /></span><h3 className="mt-5 text-2xl font-black text-white">Schedule updated</h3><p className="mt-3 leading-7 text-slate-300">RePlan applied only the changes you selected. The lesson neuron remains uncollected until you complete a study check-in.</p><button data-autofocus onClick={onApplied} className="focus-ring mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-6 py-3 font-black text-white hover:bg-indigo-400"><CalendarCheck2 className="h-5 w-5" />View updated schedule</button></section>}
        </div>
      </div>
    </div>
  );
};
