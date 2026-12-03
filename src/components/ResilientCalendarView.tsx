import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Zap,
  Edit3,
  X,
  Save,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { StudySession, ProtectedWindow, SessionStatus } from '../types';

interface ResilientCalendarViewProps {
  sessions: StudySession[];
  protectedWindows: ProtectedWindow[];
  onUpdateSessionStatus: (
    sessionId: string,
    status: SessionStatus,
    actualDurationMinutes?: number,
    notes?: string
  ) => Promise<void>;
}

export const ResilientCalendarView: React.FC<ResilientCalendarViewProps> = ({
  sessions,
  protectedWindows,
  onUpdateSessionStatus,
}) => {
  const [selectedSession, setSelectedSession] = useState<StudySession | null>(null);
  const [editStatus, setEditStatus] = useState<SessionStatus>('COMPLETE');
  const [actualMinutes, setActualMinutes] = useState<number>(60);
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [adaptationFeedback, setAdaptationFeedback] = useState<string | null>(null);

  const days = [
    { name: 'Wednesday', date: 'Sep 16' },
    { name: 'Thursday', date: 'Sep 17' },
    { name: 'Friday', date: 'Sep 18' },
    { name: 'Saturday', date: 'Sep 19' },
    { name: 'Sunday', date: 'Sep 20' },
  ];

  const handleOpenLogger = (sess: StudySession) => {
    setSelectedSession(sess);
    setEditStatus(sess.status === 'PLANNED' ? 'COMPLETE' : sess.status);
    setActualMinutes(sess.actualDurationMinutes || sess.plannedDurationMinutes);
    setSessionNotes(sess.notes || '');
    setAdaptationFeedback(null);
  };

  const handleSaveLogger = async () => {
    if (!selectedSession) return;
    setIsSaving(true);
    try {
      await onUpdateSessionStatus(
        selectedSession.id,
        editStatus,
        actualMinutes,
        sessionNotes
      );

      // Check if actual overrun occurred for model feedback notification
      if (actualMinutes > selectedSession.plannedDurationMinutes * 1.15) {
        setAdaptationFeedback(
          `Model Calibrated: Duration bias factor auto-scaled (+${Math.round(
            ((actualMinutes - selectedSession.plannedDurationMinutes) /
              selectedSession.plannedDurationMinutes) *
              100
          )}%) for ${selectedSession.courseCode} tasks based on execution log.`
        );
      } else {
        setSelectedSession(null);
      }
    } catch (err) {
      console.error('Failed to log session', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 border border-emerald-900/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs border border-emerald-500/30 flex items-center space-x-1.5">
                <CalendarIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span>Resilient Calendar Grid</span>
              </span>
              <span className="text-xs text-slate-400">Weekly Execution Tracker</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Weekly Resilient Schedule
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Click any study block to log actual duration and execution status. The AI model auto-calibrates future duration estimates when overruns or friction are recorded.
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-800/80 border border-slate-700/80 px-4 py-2.5 rounded-xl text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Protected Recovery Windows Active</span>
          </div>
        </div>
      </div>

      {/* Calendar Weekly Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl overflow-x-auto">
        <div className="min-w-[800px] grid grid-cols-5 gap-4">
          {days.map((day) => {
            // Find sessions scheduled for this day
            const daySessions = sessions.filter((s) => {
              if (s.plannedStart.includes('16') && day.name === 'Wednesday') return true;
              if (s.plannedStart.includes('17') && day.name === 'Thursday') return true;
              if (s.plannedStart.includes('18') && day.name === 'Friday') return true;
              if (s.plannedStart.includes('19') && day.name === 'Saturday') return true;
              if (s.plannedStart.includes('20') && day.name === 'Sunday') return true;
              return false;
            });

            // Check if protected recovery window applies to this day
            const isFriday = day.name === 'Friday';
            const isSunday = day.name === 'Sunday';

            return (
              <div
                key={day.name}
                className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-3 space-y-3 min-h-[420px] flex flex-col justify-between"
              >
                {/* Column Header */}
                <div className="border-b border-slate-700/60 pb-2 flex items-center justify-between">
                  <span className="font-bold text-white text-sm">{day.name}</span>
                  <span className="text-xs text-slate-400 font-mono">{day.date}</span>
                </div>

                {/* Sessions List for the Day */}
                <div className="space-y-3 flex-1">
                  {daySessions.map((sess) => (
                    <div
                      key={sess.id}
                      onClick={() => handleOpenLogger(sess)}
                      className={`cursor-pointer rounded-xl p-3 border transition-all hover:scale-[1.02] shadow-md relative overflow-hidden ${
                        sess.isPrerequisiteBridge
                          ? 'bg-purple-950/60 border-purple-500/50 ring-1 ring-purple-500/30'
                          : 'bg-slate-800/90 border-slate-700'
                      }`}
                    >
                      {/* Left color bar */}
                      <div
                        className="absolute left-0 top-0 bottom-0 w-1.5"
                        style={{ backgroundColor: sess.courseColor || '#3B82F6' }}
                      />

                      <div className="pl-2 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span
                            className="text-[9px] font-extrabold px-1.5 py-0.2 rounded text-white"
                            style={{ backgroundColor: sess.courseColor || '#3B82F6' }}
                          >
                            {sess.courseCode}
                          </span>

                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                              sess.status === 'COMPLETE'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : sess.status === 'PARTIAL'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                : sess.status === 'MISSED'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                : 'bg-slate-700/60 text-slate-300 border-slate-600'
                            }`}
                          >
                            {sess.status}
                          </span>
                        </div>

                        {sess.isPrerequisiteBridge && (
                          <span className="text-[10px] font-extrabold text-purple-300 flex items-center space-x-1">
                            <Zap className="w-3 h-3 text-purple-400" />
                            <span>PREREQ BRIDGE SESSION</span>
                          </span>
                        )}

                        <h4 className="text-xs font-bold text-white line-clamp-2">
                          {sess.taskTitle}
                        </h4>

                        <div className="flex items-center justify-between text-[11px] text-slate-300 font-mono pt-1">
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{sess.plannedDurationMinutes}m</span>
                          </span>
                          <span className="text-slate-400">
                            {sess.plannedStart.slice(11, 16)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {daySessions.length === 0 && (
                    <div className="text-xs text-slate-500 text-center py-8 italic">
                      No study sessions scheduled
                    </div>
                  )}
                </div>

                {/* Protected Recovery Window Indicator */}
                {isFriday && (
                  <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-2.5 text-center text-xs text-emerald-300 space-y-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 mx-auto" />
                    <span className="font-bold block text-[11px]">Fri Rest (18:00 - 22:00)</span>
                    <span className="text-[10px] text-emerald-400/80 block">Mental Reset Window</span>
                  </div>
                )}

                {isSunday && (
                  <div className="bg-purple-950/30 border border-purple-500/30 rounded-xl p-2.5 text-center text-xs text-purple-300 space-y-1">
                    <ShieldCheck className="w-4 h-4 text-purple-400 mx-auto" />
                    <span className="font-bold block text-[11px]">Sun Family (08:00 - 12:00)</span>
                    <span className="text-[10px] text-purple-400/80 block">Physical Recovery</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Session Logger Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedSession(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded text-white"
                  style={{ backgroundColor: selectedSession.courseColor || '#3B82F6' }}
                >
                  {selectedSession.courseCode}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Planned: {selectedSession.plannedDurationMinutes}m
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">{selectedSession.taskTitle}</h3>
            </div>

            {/* Execution Logger Inputs */}
            <div className="space-y-4 border-t border-slate-800 pt-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Log Execution Status
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['COMPLETE', 'PARTIAL', 'MISSED', 'SKIPPED'] as SessionStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditStatus(st)}
                      className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                        editStatus === st
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-800'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actual Duration Input */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Actual Duration Spent (Minutes)
                </label>
                <input
                  type="number"
                  value={actualMinutes}
                  onChange={(e) => setActualMinutes(Number(e.target.value))}
                  min={5}
                  max={300}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Session Execution Notes */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Execution Reflection / Notes
                </label>
                <textarea
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  rows={2}
                  placeholder="E.g., Took 15m longer due to AWS sandbox console login delays."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
            </div>

            {/* Model Adaptation Feedback Notification */}
            {adaptationFeedback && (
              <div className="bg-indigo-950/60 border border-indigo-500/40 rounded-xl p-3 text-xs text-indigo-200 space-y-2">
                <div className="flex items-center space-x-2 font-bold text-indigo-300">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Student Model Auto-Calibrated</span>
                </div>
                <p className="text-slate-300">{adaptationFeedback}</p>
                <button
                  onClick={() => setSelectedSession(null)}
                  className="w-full mt-2 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs"
                >
                  Close & Refresh Schedule
                </button>
              </div>
            )}

            {!adaptationFeedback && (
              <div className="flex items-center justify-end space-x-3 border-t border-slate-800 pt-4">
                <button
                  onClick={() => setSelectedSession(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveLogger}
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center space-x-2 shadow-md shadow-indigo-600/20"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Session Log</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
