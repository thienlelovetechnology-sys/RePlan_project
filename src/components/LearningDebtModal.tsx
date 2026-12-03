import React from 'react';
import { ArrowRight, CheckCircle2, Clock3, X } from 'lucide-react';
import { LearningDebtItem } from '../types';
import { DEBT_REASON_LABELS } from '../utils/workflowLabels';
import { useDialogFocus } from './ui/useDialogFocus';

interface LearningDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  debtItems: LearningDebtItem[];
  onOpenRecovery: () => void;
}

export const LearningDebtModal: React.FC<LearningDebtModalProps> = ({ isOpen, onClose, debtItems, onOpenRecovery }) => {
  const dialogRef = useDialogFocus<HTMLElement>(isOpen, onClose);
  if (!isOpen) return null;
  const totalMinutes = debtItems.reduce((sum, item) => sum + item.minutes, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4" role="presentation">
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="debt-title" className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden replan-panel">
        <header className="flex items-start justify-between border-b border-slate-800 p-5">
          <div>
            <p className="text-sm font-semibold text-amber-300">Plan status</p>
            <h2 id="debt-title" className="mt-1 text-xl font-black text-white">Learning debt to address</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">These unfinished items are not a failure. RePlan uses your check-in reason to suggest a schedule that fits better.</p>
          </div>
          <button data-autofocus onClick={onClose} aria-label="Close" className="focus-ring rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X className="h-5 w-5" /></button>
        </header>
        <div className="overflow-y-auto p-5">
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
            <div><p className="text-sm text-amber-200">Total to reschedule</p><p className="mt-1 text-2xl font-black text-white">{debtItems.length} items · {totalMinutes} min</p></div>
            <Clock3 className="h-6 w-6 text-amber-300" />
          </div>
          {debtItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" /><p className="mt-3 font-bold text-white">No learning debt</p><p className="mt-1 text-sm text-slate-400">Your current plan is on track.</p></div>
          ) : (
            <div className="space-y-3">{debtItems.map((item) => <article key={item.id} className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4"><div className="flex items-start justify-between gap-4"><div><h3 className="font-bold text-white">{item.nodeTitle}</h3><p className="mt-1 text-sm text-slate-400">{item.courseTitle}</p></div><span className="shrink-0 rounded-lg bg-slate-800 px-2 py-1 text-sm font-bold text-slate-200">{item.minutes} min</span></div><p className="mt-3 text-sm text-slate-300"><span className="font-semibold text-slate-100">Reason:</span> {DEBT_REASON_LABELS[item.reason]}</p></article>)}</div>
          )}
        </div>
        <footer className="flex flex-col-reverse gap-2 border-t border-slate-800 bg-slate-950/50 p-5 sm:flex-row sm:justify-end">
          <button onClick={onClose} className="focus-ring rounded-xl px-4 py-3 text-sm font-bold text-slate-300 hover:bg-slate-800">Later</button>
          {debtItems.length > 0 && <button onClick={() => { onClose(); onOpenRecovery(); }} className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-slate-950 hover:bg-amber-300">Recover plan <ArrowRight className="h-4 w-4" /></button>}
        </footer>
      </section>
    </div>
  );
};
