import React from 'react';
import { ArrowRight, BookOpen, CalendarPlus, Clock3, Loader2 } from 'lucide-react';
import { UnifiedScheduleItem } from '../../types';
import { formatTime } from '../../utils/dateTime';
import { HelpTip } from '../ui/UiPrimitives';

interface NextBestActionProps {
  session: { item: UnifiedScheduleItem; date: Date } | null;
  onStart: (session: UnifiedScheduleItem) => void;
  onCreateSchedule: () => void;
  isStarting?: boolean;
}

export const NextBestAction: React.FC<NextBestActionProps> = ({
  session,
  onStart,
  onCreateSchedule,
  isStarting = false,
}) => {
  if (!session) {
    return (
      <section className="study-focus" aria-labelledby="next-action-title">
        <div className="flex items-center justify-between gap-2">
          <p className="study-focus-label">
            <CalendarPlus size={16} aria-hidden="true" /> Up next
          </p>
          <HelpTip
            title="Phiên học tiếp theo"
            text="Chọn 1 khung giờ học trong Schedule để RePlan gợi ý bài tiếp theo ở đây."
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="next-action-title" className="text-lg font-semibold">
            Chưa có ca học hôm nay
          </h2>
          <button
            type="button"
            onClick={onCreateSchedule}
            className="replan-button"
            data-variant="primary"
          >
            <CalendarPlus size={16} aria-hidden="true" />
            <span>Plan a study session</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="study-focus" aria-labelledby="next-action-title">
      <div className="flex items-center justify-between gap-2">
        <p className="study-focus-label">
          <BookOpen size={16} aria-hidden="true" /> Up next
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2.5 py-1 text-xs font-semibold tabular-nums text-secondary">
          <Clock3 size={13} aria-hidden="true" />
          {formatTime(session.date)} · {session.item.plannedDurationMinutes} min
        </span>
      </div>
      <div className="study-focus-content">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold text-secondary">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: session.item.courseColor }}
            />
            <span className="truncate">{session.item.courseTitle}</span>
          </p>
          <h2 id="next-action-title" className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
            {session.item.nodeTitle}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onStart(session.item)}
          disabled={isStarting}
          data-variant="primary"
          className="replan-button shrink-0"
        >
          {isStarting ? (
            <Loader2 size={17} className="animate-spin" aria-hidden="true" />
          ) : (
            <BookOpen size={17} aria-hidden="true" />
          )}
          <span>{isStarting ? 'Opening…' : 'Start study session'}</span>
          {!isStarting && <ArrowRight size={16} aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
};
