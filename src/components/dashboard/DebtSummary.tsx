import React from 'react';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';

interface DebtSummaryProps {
  debtCount: number;
  debtMinutes: number;
  overdueCount: number;
  activeRiskCount: number;
  onReview: () => void;
  onRecover: () => void;
  onOpenSchedule: () => void;
}

export const DebtSummary: React.FC<DebtSummaryProps> = ({ debtCount, debtMinutes, overdueCount, activeRiskCount, onReview, onRecover, onOpenSchedule }) => {
  if (debtCount === 0) {
    if (overdueCount > 0) {
      return (
        <section className="today-attention">
          <div className="flex flex-col gap-4 ">
            <div className="flex items-start gap-3">
              <RotateCcw className="mt-0.5 h-5 w-5 text-amber-300" />
              <div><h2 className="font-bold text-white">{overdueCount} sessions need a check-in</h2><p className="mt-1 text-sm leading-6 text-slate-300">Confirm whether you studied so RePlan can update your plan accurately.</p></div>
            </div>
            <button onClick={onOpenSchedule} className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-black text-slate-100">Review schedule <ArrowRight className="h-4 w-4" /></button>
          </div>
        </section>
      );
    }

    return (
      <section className="today-attention">
        <div className="flex items-start gap-3">
          <CheckCircle2 className={`mt-0.5 h-5 w-5 ${activeRiskCount > 0 ? 'text-cyan-300' : 'text-emerald-400'}`} />
          <div><h2 className="font-bold text-white">{activeRiskCount > 0 ? `No learning debt · monitoring ${activeRiskCount} signals` : 'Your plan is on track'}</h2><p className="mt-1 text-sm leading-6 text-slate-400">{activeRiskCount > 0 ? 'Nothing needs your attention yet. RePlan will alert you if the plan needs adjusting.' : 'There is no learning debt to address. Focus on your next session.'}</p></div>
        </div>
      </section>
    );
  }

  return (
    <section className="today-attention" aria-labelledby="debt-heading">
      <div className="flex flex-col gap-4 ">
        <div className="flex items-start gap-3">
          <div className="shrink-0 text-amber-300"><RotateCcw className="h-5 w-5" /></div>
          <div>
            <p className="text-sm font-semibold text-amber-300">Plan needs attention</p>
            <h2 id="debt-heading" className="mt-1 text-lg font-black text-white">{debtCount} items · {debtMinutes} min unfinished</h2>
            <button onClick={onReview} className="focus-ring mt-2 text-sm font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4 hover:text-white">Review reasons</button>
          </div>
        </div>
        <button onClick={onRecover} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 px-5 py-3 text-sm font-black text-slate-100 transition hover:bg-slate-800">
          Recover plan <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
