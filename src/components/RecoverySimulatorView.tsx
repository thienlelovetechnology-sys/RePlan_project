import React, { useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  CheckSquare,
  Square,
  Clock,
  BookOpen,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Layers,
  Zap,
} from 'lucide-react';
import { RecoverySimulation, PlanChange, RecoveryStrategy } from '../types';

interface RecoverySimulatorViewProps {
  simulations: RecoverySimulation[];
  onApplyPlan: (approvedChangeIds: string[]) => Promise<void>;
  onNavigateToCalendar: () => void;
}

export const RecoverySimulatorView: React.FC<RecoverySimulatorViewProps> = ({
  simulations,
  onApplyPlan,
  onNavigateToCalendar,
}) => {
  const [selectedStrategy, setSelectedStrategy] = useState<RecoveryStrategy>('BALANCED');
  const activeSimulation =
    simulations.find((s) => s.strategy === selectedStrategy) || simulations[0];

  const [approvedIds, setApprovedIds] = useState<string[]>(
    activeSimulation.changes.map((c) => c.id)
  );

  const [isApplying, setIsApplying] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  // Update approved IDs when strategy switches
  const handleSelectStrategy = (strat: RecoveryStrategy) => {
    setSelectedStrategy(strat);
    const newSim = simulations.find((s) => s.strategy === strat) || simulations[0];
    setApprovedIds(newSim.changes.map((c) => c.id));
    setAppliedSuccess(false);
  };

  const toggleApproval = (id: string) => {
    setApprovedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApplyPlan(approvedIds);
      setAppliedSuccess(true);
    } catch (err) {
      console.error('Failed to apply recovery plan', err);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/50 to-slate-900 border border-indigo-900/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-xs border border-indigo-500/30 flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Multi-Strategy Simulator</span>
              </span>
              <span className="text-xs text-slate-400">Pace & Buffer Resilience</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Study Recovery Simulator
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Compare 3 distinct algorithmic recovery strategies to resolve Alex's broken week. Choose a strategy, customize individual plan diffs, and sync the regenerated schedule with your calendar.
            </p>
          </div>

          {appliedSuccess && (
            <div className="flex items-center space-x-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-4 py-2 rounded-xl text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Plan Applied to Calendar!</span>
            </div>
          )}
        </div>
      </div>

      {/* Strategy Selector Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {simulations.map((sim) => {
          const isSelected = sim.strategy === selectedStrategy;
          return (
            <div
              key={sim.strategy}
              onClick={() => handleSelectStrategy(sim.strategy)}
              className={`cursor-pointer rounded-2xl p-5 border transition-all relative flex flex-col justify-between ${
                isSelected
                  ? 'bg-slate-900 border-indigo-500 ring-2 ring-indigo-500/40 shadow-xl'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              {sim.isRecommended && (
                <span className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow-md">
                  ★ RECOMMENDED
                </span>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {sim.strategy.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {sim.changes.length} changes
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white">{sim.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{sim.description}</p>
              </div>

              {/* Metrics Grid */}
              <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-800/60 p-2 rounded-lg">
                  <span className="text-[10px] text-slate-400 block font-semibold">Deadline Risk</span>
                  <span
                    className={`font-bold ${
                      sim.metrics.deadlineRiskPercent < 10
                        ? 'text-emerald-400'
                        : sim.metrics.deadlineRiskPercent < 15
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {sim.metrics.deadlineRiskPercent}%
                  </span>
                </div>

                <div className="bg-slate-800/60 p-2 rounded-lg">
                  <span className="text-[10px] text-slate-400 block font-semibold">Learning Coverage</span>
                  <span className="font-bold text-indigo-300">
                    {sim.metrics.learningCoveragePercent}%
                  </span>
                </div>

                <div className="bg-slate-800/60 p-2 rounded-lg">
                  <span className="text-[10px] text-slate-400 block font-semibold">Protected Buffer</span>
                  <span className="font-bold text-emerald-400">
                    {sim.metrics.protectedBufferMinutes}m
                  </span>
                </div>

                <div className="bg-slate-800/60 p-2 rounded-lg">
                  <span className="text-[10px] text-slate-400 block font-semibold">Plan Churn</span>
                  <span className="font-bold text-slate-200">
                    {sim.metrics.planChurnCount} diffs
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Plan Diff Selective Approval Checklist */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">
                Plan Diff & Selective Approval Checklist
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Review AI-generated natural language explanations for each change. Uncheck items if you prefer not to apply them.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-xs font-bold text-slate-400">
              {approvedIds.length} of {activeSimulation.changes.length} Selected
            </span>

            <button
              onClick={handleApply}
              disabled={isApplying || approvedIds.length === 0}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold flex items-center space-x-2 shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50"
            >
              {isApplying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Applying to Calendar...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-white" />
                  <span>Apply Approved Plan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Change Items List */}
        <div className="space-y-4">
          {activeSimulation.changes.map((change) => {
            const isApproved = approvedIds.includes(change.id);
            return (
              <div
                key={change.id}
                onClick={() => toggleApproval(change.id)}
                className={`cursor-pointer rounded-xl p-4 border transition-all flex items-start space-x-4 ${
                  isApproved
                    ? 'bg-slate-800/90 border-slate-700 shadow-md'
                    : 'bg-slate-800/30 border-slate-800 opacity-60'
                }`}
              >
                {/* Checkbox Icon */}
                <button
                  type="button"
                  className="mt-0.5 text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  {isApproved ? (
                    <CheckSquare className="w-5 h-5 text-indigo-400" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-500" />
                  )}
                </button>

                {/* Content */}
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded uppercase border ${
                          change.action === 'SPLIT'
                            ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                            : change.action === 'PREREQ_BRIDGE'
                            ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                            : change.action === 'MOVE'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {change.action}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">{change.courseCode}</span>
                      <h3 className="text-sm font-bold text-white">{change.taskTitle}</h3>
                    </div>

                    <div className="text-xs text-slate-400 font-mono">
                      {change.durationMinutes}m duration
                    </div>
                  </div>

                  <p className="text-xs text-slate-200">{change.description}</p>

                  {/* Original vs New Time Slot */}
                  {(change.originalTime || change.newTime) && (
                    <div className="flex flex-wrap items-center space-x-2 text-xs bg-slate-900/60 p-2 rounded-lg border border-slate-700/60 text-slate-300">
                      {change.originalTime && (
                        <span className="line-through text-slate-500">
                          Was: {change.originalTime}
                        </span>
                      )}
                      {change.originalTime && change.newTime && (
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                      {change.newTime && (
                        <span className="font-bold text-emerald-400">
                          New Slot: {change.newTime}
                        </span>
                      )}
                    </div>
                  )}

                  {/* AI Compassionate Narrative Explanation */}
                  <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-lg p-3 text-xs text-indigo-200 flex items-start space-x-2">
                    <Sparkles className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-indigo-300 block mb-0.5">
                        Coach Explanation:
                      </span>
                      <span>{change.explanationText}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA to View Calendar */}
        {appliedSuccess && (
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Your study schedule is now updated with resilient timeblocks.</span>
            </div>

            <button
              onClick={onNavigateToCalendar}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center space-x-2"
            >
              <span>View Resilient Calendar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
