import React from 'react';
import { ArrowLeft, CalendarCheck, CheckCircle2, Clock3, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { LearningDebtItem } from '../../types';
import { DEBT_REASON_LABELS } from '../../utils/workflowLabels';

interface RecoveryPlanReviewProps {
  debtItems: LearningDebtItem[];
  isApplying: boolean;
  onBack: () => void;
  onApply: (intensity: 'LIGHT' | 'BALANCED' | 'INTENSIVE') => Promise<boolean>;
}

export const RecoveryPlanReview: React.FC<RecoveryPlanReviewProps> = ({ debtItems, isApplying, onBack, onApply }) => {
  const totalMinutes = debtItems.reduce((sum, item) => sum + item.minutes, 0);
  const recommendationFor = (reason: LearningDebtItem['reason']) => {
    if (reason === 'TOO_DIFFICULT' || reason === 'MISSING_KNOWLEDGE') return 'Split the lesson into prerequisite knowledge and guided practice.';
    if (reason === 'TOO_TIRED') return 'Shorten the session and move it to a better energy window without overloading the week.';
    if (reason === 'FORGOT') return 'Add a 10-minute recall step, then return to the core lesson.';
    if (reason === 'NO_TIME' || reason === 'SCHEDULE_CHANGED') return 'Move the session to the nearest available time without conflicting with your routine.';
    return 'Reschedule a manageable version, or skip it when the content is optional.';
  };

  return (
    <div className="recovery-workspace" data-testid="recovery-plan-review">
      <button onClick={onBack} className="focus-ring inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-900 hover:text-white"><ArrowLeft className="h-4 w-4" />Back to today</button>
      <header className="recovery-heading">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl"><h1 className="mt-2 text-3xl font-black text-white">Recovery plan</h1><p className="mt-3 text-base leading-7 text-slate-300">RePlan can reschedule {debtItems.length} items ({totalMinutes} min), protect rest time, and wait for your approval before changing anything.</p></div>
          <div className="text-sm text-slate-300"><ShieldCheck className="mr-2 inline h-4 w-4 text-emerald-400" />You control every change</div>
        </div>
      </header>

      <section className="recovery-layout">
        <div className="space-y-3">
          <h2 className="text-lg font-black text-white">1. Review unfinished sessions</h2>
          {debtItems.map((item) => (
            <article key={item.id} className="recovery-item">
              <div className="flex gap-4"><div className="mt-1 shrink-0 text-amber-300"><Clock3 className="h-5 w-5" /></div><div className="min-w-0"><h3 className="font-bold text-white">{item.nodeTitle}</h3><p className="mt-1 text-sm text-slate-400">{item.courseTitle} · {item.minutes} min</p><p className="mt-3 text-sm leading-6 text-slate-300"><span className="font-semibold text-slate-100">Cause:</span> {DEBT_REASON_LABELS[item.reason]}</p><p className="mt-1 text-sm leading-6 text-slate-400"><span className="font-semibold text-indigo-300">RePlan suggests:</span> {recommendationFor(item.reason)}</p></div></div>
            </article>
          ))}
        </div>

        <aside className="recovery-approval">
          <div className="flex items-center gap-3"><div><h2 className="font-black text-white">2. Approve schedule changes</h2><p className="text-xs text-slate-400">Transparent rules based on confirmed causes</p></div></div>
          <details className="my-4 border-y border-slate-800 py-3 text-sm text-slate-300">
            <summary className="font-semibold">How sessions are adjusted</summary>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Missing foundations or difficult lessons are split.</li>
              <li>Tired students receive a shorter session.</li>
              <li>Forgotten lessons receive a recall step.</li>
              <li>Schedule conflicts move to an available time.</li>
            </ul>
          </details>
          <ul className="space-y-3 text-sm text-slate-300"><li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />Reschedule missed sessions</li><li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />Protect rest windows</li><li className="flex gap-2"><CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />Update the schedule after approval</li></ul>
          <button onClick={() => onApply('BALANCED')} disabled={isApplying || debtItems.length === 0} className="focus-ring mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-4 py-3 text-sm font-black text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50">{isApplying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{isApplying ? 'Updating schedule...' : 'Apply recovery plan'}</button>
          <button onClick={onBack} disabled={isApplying} className="focus-ring mt-2 w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white">Not now</button>
        </aside>
      </section>
    </div>
  );
};
