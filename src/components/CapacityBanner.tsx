import React from 'react';
import {
  Clock,
  Battery,
  ShieldCheck,
  AlertTriangle,
  User,
  Zap,
} from 'lucide-react';
import { StudentProfile, StudentStateSnapshot } from '../types';

interface CapacityBannerProps {
  student: StudentProfile;
  snapshot: StudentStateSnapshot;
}

export const CapacityBanner: React.FC<CapacityBannerProps> = ({ student, snapshot }) => {
  const formatHoursMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m > 0 ? `${m}m` : ''}` : `${m}m`;
  };

  const isBufferLow = snapshot.recoveryBufferMinutes < 30;

  return (
    <div className="bg-slate-900 border-b border-slate-800 text-slate-200 py-3.5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* Student Profile Info */}
        <div className="flex items-center space-x-3 border-b md:border-b-0 md:border-r border-slate-800 pb-3 md:pb-0 pr-4">
          <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 font-bold text-sm">
            <User className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-white text-sm">{student.name}</span>
              <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700">
                CS Senior
              </span>
            </div>
            <p className="text-xs text-slate-400">Broken Week Scenario</p>
          </div>
        </div>

        {/* Workload vs Feasible Capacity */}
        <div className="flex items-center space-x-3 border-b md:border-b-0 md:border-r border-slate-800 pb-3 md:pb-0 pr-4">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Workload vs Capacity
            </p>
            <div className="flex items-baseline space-x-2 mt-0.5">
              <span className="text-sm font-extrabold text-white">
                {formatHoursMinutes(snapshot.committedMinutes)}
              </span>
              <span className="text-xs text-slate-400">
                / {formatHoursMinutes(student.availableHoursPerWeekMinutes)} available
              </span>
            </div>
            <p className="text-[11px] text-amber-400 font-medium">
              Feasible Capacity: {formatHoursMinutes(student.feasibleCapacityMinutes)}
            </p>
          </div>
        </div>

        {/* Protected Recovery Windows */}
        <div className="flex items-center space-x-3 border-b md:border-b-0 md:border-r border-slate-800 pb-3 md:pb-0 pr-4">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Protected Recovery
            </p>
            <p className="text-xs font-semibold text-emerald-300 mt-0.5">
              Fri Rest (18:00-22:00) & Sun Family
            </p>
            <p className="text-[11px] text-slate-400">
              Guaranteed mental reset windows
            </p>
          </div>
        </div>

        {/* Safety Buffer & Risk Badge */}
        <div className="flex items-center justify-between md:justify-end space-x-4">
          <div className="flex items-center space-x-2">
            <div
              className={`p-2 rounded-lg border ${
                isBufferLow
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 animate-pulse'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              }`}
            >
              {isBufferLow ? <AlertTriangle className="w-5 h-5" /> : <Battery className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Recovery Buffer
              </p>
              <span
                className={`text-sm font-extrabold ${
                  isBufferLow ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatHoursMinutes(snapshot.recoveryBufferMinutes)}
              </span>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 flex flex-col items-end">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Risk</span>
            <span
              className={`text-xs font-bold px-1.5 py-0.5 rounded mt-0.5 ${
                snapshot.activeRiskCount >= 2
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {snapshot.activeRiskCount >= 2 ? '0.88 HIGH RISK' : '0.15 LOW RISK'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
