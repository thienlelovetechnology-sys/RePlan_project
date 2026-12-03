import React from 'react';
import {
  User,
  ShieldCheck,
  TrendingUp,
  Activity,
  Zap,
  Clock,
  Sparkles,
  Award,
} from 'lucide-react';
import { StudentProfile, ModelAdaptationLog } from '../types';

interface StudentProfileViewProps {
  student: StudentProfile;
  adaptationLogs: ModelAdaptationLog[];
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  student,
  adaptationLogs,
}) => {
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-500/20">
            AV
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-extrabold text-white">{student.name}</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                Resilience Model Active
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">{student.email}</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 bg-slate-800/80 border border-slate-700/80 px-4 py-2.5 rounded-xl text-xs text-slate-300">
          <Award className="w-4 h-4 text-amber-400" />
          <span>Student Profile ID: {student.id}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Protected Recovery Windows Settings */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Protected Recovery Windows</h2>
          </div>

          <div className="space-y-3">
            {student.protectedRecoveryWindows.map((pw) => (
              <div
                key={pw.id}
                className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block">
                    {pw.day} ({pw.startTime} - {pw.endTime})
                  </span>
                  <span className="text-sm font-semibold text-white mt-0.5 block">{pw.label}</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  GUARANTEED REST
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Historical Duration Bias Factors */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <TrendingUp className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-bold text-white">Duration Delay Bias Multipliers</h2>
          </div>

          <div className="space-y-3">
            {student.durationBiasFactors.map((db, i) => (
              <div
                key={i}
                className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    {db.category}
                  </span>
                  <span className="text-sm font-semibold text-white mt-0.5 block">
                    +{Math.round((db.biasMultiplier - 1.0) * 100)}% Execution Delay Overhead
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-purple-300 bg-purple-500/10 px-2 py-1 rounded border border-purple-500/20">
                  {db.biasMultiplier}x
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Model Adaptation Logs Audit Trail */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">
              Student Model Auto-Calibration Log
            </h2>
          </div>
          <span className="text-xs text-indigo-400 font-mono">
            {adaptationLogs.length} Events Logged
          </span>
        </div>

        <div className="space-y-3">
          {adaptationLogs.map((log) => (
            <div
              key={log.id}
              className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex items-start space-x-3"
            >
              <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mt-0.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
              </div>

              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300">{log.triggerEvent}</span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-xs font-bold text-white">{log.adjustment}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{log.impactDescription}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
