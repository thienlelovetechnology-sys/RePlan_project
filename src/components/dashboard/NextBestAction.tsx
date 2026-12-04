import React from 'react';
import { ArrowRight, BookOpen, CalendarPlus, Clock3, Loader2 } from 'lucide-react';
import { UnifiedScheduleItem } from '../../types';
import { formatTime } from '../../utils/dateTime';

interface NextBestActionProps {
  session: { item: UnifiedScheduleItem; date: Date } | null;
  onStart: (session: UnifiedScheduleItem) => void;
  onCreateSchedule: () => void;
  isStarting?: boolean;
}

export const NextBestAction: React.FC<NextBestActionProps> = ({ session, onStart, onCreateSchedule, isStarting = false }) => {
  if (!session) {
    return (
      <section className="study-focus" aria-labelledby="next-action-title">
        <p className="study-focus-label"><CalendarPlus size={17} aria-hidden="true" /> Up next</p>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="next-action-title" className="text-lg font-black text-white">No focus block yet</h2>
            <p className="mt-1 text-sm text-slate-400">Add one session that fits today.</p>
          </div>
          <button onClick={onCreateSchedule} title="Plan a study session" aria-label="Plan a study session" className="liquid-primary focus-ring inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-xl px-4 text-sm text-white transition">
            <CalendarPlus className="h-5 w-5" /> Plan a study session
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="study-focus" aria-labelledby="next-action-title">
      <p className="study-focus-label"><BookOpen size={17} aria-hidden="true" /> Up next</p>
      <div className="study-focus-content">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-indigo-200">
            <span className="inline-flex items-center gap-1.5 text-slate-300"><Clock3 className="h-4 w-4" />{formatTime(session.date)} · {session.item.plannedDurationMinutes} min</span>
          </div>
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-200"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: session.item.courseColor }} />{session.item.courseTitle}</p>
            <h2 id="next-action-title" className="mt-1 max-w-3xl text-2xl font-black leading-tight text-white sm:text-3xl">{session.item.nodeTitle}</h2>
          </div>
        </div>
        <button onClick={() => onStart(session.item)} disabled={isStarting} className="liquid-primary focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-white transition active:scale-[0.98] disabled:cursor-wait disabled:opacity-70">
          {isStarting ? <Loader2 className="h-5 w-5 animate-spin" /> : <BookOpen className="h-5 w-5" />}
          <span>{isStarting ? 'Opening lesson…' : 'Start study session'}</span>
          {!isStarting && <ArrowRight className="h-5 w-5" />}
        </button>
      </div>
    </section>
  );
};
