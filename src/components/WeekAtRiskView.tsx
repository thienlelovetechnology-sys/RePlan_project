import React from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Clock,
  BookOpen,
  TrendingUp,
  Brain,
  Sparkles,
  ArrowRight,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { Task, Course, LearningNode } from '../types';

interface WeekAtRiskViewProps {
  tasks: Task[];
  courses: Course[];
  learningNodes: LearningNode[];
  onTriggerDiagnosis: (taskTitle: string) => void;
  onLaunchRecovery: () => void;
}

export const WeekAtRiskView: React.FC<WeekAtRiskViewProps> = ({
  tasks,
  courses,
  learningNodes,
  onTriggerDiagnosis,
  onLaunchRecovery,
}) => {
  const highRiskTask = tasks.find((t) => t.id === 'task-vpc-lab') || tasks[0];
  const otherTasks = tasks.filter((t) => t.id !== highRiskTask.id);

  const getCourse = (courseId: string) => courses.find((c) => c.id === courseId);

  return (
    <div className="space-y-6">
      {/* Top Section Header */}
      <div className="bg-gradient-to-r from-slate-900 via-rose-950/40 to-slate-900 border border-rose-900/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-bold text-xs border border-rose-500/30 flex items-center space-x-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                <span>Sigmoid Risk Radar</span>
              </span>
              <span className="text-xs text-slate-400">P(Failure) Prediction Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Week-at-Risk Analysis
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Your current study schedule contains <strong className="text-rose-400">1 high-risk bottleneck</strong> with 
              an 88% probability of initiation delay or incomplete submission due to fatigue and unresolved learning debt.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onTriggerDiagnosis(highRiskTask.title)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center space-x-2 transition-all shadow-md"
            >
              <Brain className="w-4 h-4 text-purple-400" />
              <span>Diagnose Friction</span>
            </button>
            <button
              onClick={onLaunchRecovery}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-extrabold flex items-center space-x-2 shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02]"
            >
              <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
              <span>Launch 3-Policy Recovery</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Primary High-Risk Bottleneck Card */}
      {highRiskTask && (
        <div className="bg-slate-900 border-2 border-rose-500/40 rounded-2xl p-6 shadow-2xl relative">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <AlertTriangle className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded text-white"
                    style={{ backgroundColor: getCourse(highRiskTask.courseId)?.color || '#3B82F6' }}
                  >
                    {getCourse(highRiskTask.courseId)?.code}
                  </span>
                  <span className="text-xs text-rose-400 font-extrabold uppercase tracking-wider">
                    CRITICAL BOTTLENECK
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white mt-1">{highRiskTask.title}</h2>
              </div>
            </div>

            <div className="text-right">
              <div className="text-2xl font-black text-rose-400">
                {Math.round(highRiskTask.riskScore * 100)}%
              </div>
              <div className="text-[11px] font-semibold uppercase text-rose-300">Failure Risk Score</div>
            </div>
          </div>

          {/* Explainable Risk Factors Matrix */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <span>Explainable Risk Factors Breakdown</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {highRiskTask.riskFactors.map((rf, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex items-start space-x-3"
                >
                  <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 mt-0.5">
                    {idx === 0 && <Clock className="w-4 h-4" />}
                    {idx === 1 && <BookOpen className="w-4 h-4" />}
                    {idx === 2 && <TrendingUp className="w-4 h-4" />}
                    {idx >= 3 && <HelpCircle className="w-4 h-4" />}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{rf.factor}</span>
                      <span className="text-xs text-rose-300 font-mono font-bold">
                        +{(rf.weight * 100).toFixed(0)}% risk
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{rf.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Learning Debt Node Highlight */}
          <div className="mt-6 bg-slate-800/40 border border-indigo-500/30 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                  Associated Learning Debt
                </span>
                <h4 className="text-sm font-bold text-white">NET-102: Subnetting & CIDR Notation (32% Mastery)</h4>
                <p className="text-xs text-slate-400">
                  Prerequisite concept bottleneck blocking AWS VPC CIDR mask calculations.
                </p>
              </div>
            </div>

            <button
              onClick={() => onTriggerDiagnosis(highRiskTask.title)}
              className="px-3.5 py-2 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 text-xs font-semibold whitespace-nowrap"
            >
              Analyze Knowledge Gap
            </button>
          </div>
        </div>
      )}

      {/* Secondary Workload Risk List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
          <span>Other Weekly Tasks & Risk Indicators</span>
          <span className="text-xs font-normal text-slate-400">({otherTasks.length} tasks)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {otherTasks.map((task) => {
            const course = getCourse(task.courseId);
            return (
              <div
                key={task.id}
                className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex flex-col justify-between hover:border-slate-600 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: course?.color || '#3B82F6' }}
                    >
                      {course?.code}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        task.riskLevel === 'HIGH'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                          : task.riskLevel === 'MEDIUM'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      {Math.round(task.riskScore * 100)}% RISK
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white line-clamp-1">{task.title}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">{task.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-700/60 flex items-center justify-between text-xs text-slate-300">
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{task.estimatedMinutes}m</span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Due: {new Date(task.deadline).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
