import React, { useEffect, useState } from 'react';
import { CalendarClock, Check, Pencil, Plus } from 'lucide-react';
import { CollapsibleCard } from '../components/ui/UiPrimitives';
import { Course, Task } from '../types';
import { toLocalIso } from '../utils/dateTime';
import { createLocalStore } from './localStore';

export type DeadlineTask = Pick<Task, 'id' | 'courseId' | 'title' | 'deadline' | 'status'>;
export const deadlineStore = createLocalStore<Record<string, DeadlineTask>>('deadlines', {});
const iconBtn = 'focus-ring inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-secondary hover:bg-hover hover:text-ink';

export function useDeadlines(tasks: Task[]) {
  const saved = deadlineStore.useValue();
  const merged: Record<string, DeadlineTask> = {};
  for (const task of tasks) merged[task.id] = task;
  return Object.values({ ...merged, ...saved })
    .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
}

export function deadlineCountdown(value: string, now: number) {
  const difference = Date.parse(value) - now;
  if (!Number.isFinite(difference)) return 'Invalid deadline';
  const minutes = Math.ceil(Math.abs(difference) / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  const duration = days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
  return difference <= 0 ? `Overdue · ${duration}` : `${duration} left`;
}

export function Deadlines({ tasks, courses, onAdd }: { tasks: DeadlineTask[]; courses: Course[]; onAdd: () => void }) {
  const [now, setNow] = useState(Date.now);
  const [editing, setEditing] = useState<string>();
  const [error, setError] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(interval);
  }, []);

  function save(task: DeadlineTask) {
    try {
      deadlineStore.update(previous => ({ ...previous, [task.id]: task }));
      setEditing(undefined);
      setError('');
    } catch {
      setError('Could not save the deadline in this browser.');
    }
  }

  const openCount = tasks.filter(t => t.status !== 'COMPLETED').length;
  const filtered = tasks.filter(task => showCompleted || task.status !== 'COMPLETED');
  const previewLimit = 3;
  const visible = showAll ? filtered : filtered.slice(0, previewLimit);

  return (
    <CollapsibleCard
      title="Deadlines"
      headingId="deadlines-heading"
      icon={<CalendarClock size={16} />}
      badge={openCount}
      help="Theo dõi hạn nộp bài tập. Bấm dấu tích để hoàn thành hoặc icon bút để dời ngày."
      defaultOpen={true}
      storageKey="today-deadlines"
      headerAction={
        <button type="button" className="replan-button" data-size="sm" onClick={onAdd} aria-label="Add task">
          <Plus size={14} aria-hidden="true" />
          <span>Add</span>
        </button>
      }
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-secondary">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={event => setShowCompleted(event.target.checked)}
          />
          Hiện mục đã xong
        </label>
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      {visible.length === 0 && <p className="py-2 text-sm text-secondary">Không có hạn nộp nào.</p>}
      <ul className="divide-y divide-line" id="deadline-list">
        {visible.map(task => {
          const code = courses.find(course => course.id === task.courseId)?.code;
          const isDone = task.status === 'COMPLETED';
          const isOverdue = !isDone && Date.parse(task.deadline) < now;
          return (
            <li key={task.id} className="py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className={`truncate text-sm font-semibold ${isDone ? 'line-through text-secondary' : 'text-ink'}`}>
                    {task.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    {code && <span className="rounded bg-subtle px-1.5 py-0.5 font-medium text-secondary">{code}</span>}
                    <span className={`font-semibold tabular-nums ${isDone ? 'text-success' : isOverdue ? 'text-warning' : 'text-primary'}`}>
                      {isDone ? 'Completed' : deadlineCountdown(task.deadline, now)}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    className={iconBtn}
                    onClick={() => setEditing(editing === task.id ? undefined : task.id)}
                    aria-label={`Edit due date for ${task.title}`}
                    title="Đổi hạn"
                  >
                    <Pencil size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    onClick={() => save({ ...task, status: isDone ? 'PENDING' : 'COMPLETED' })}
                    aria-label={isDone ? `Reopen ${task.title}` : `Complete ${task.title}`}
                    title={isDone ? 'Mở lại' : 'Hoàn thành'}
                  >
                    <Check size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
              {editing === task.id && (
                <form
                  className="mt-2 flex flex-wrap items-center gap-1.5"
                  onSubmit={event => {
                    event.preventDefault();
                    const date = new Date(String(new FormData(event.currentTarget).get('deadline')));
                    if (!Number.isFinite(date.getTime())) return;
                    save({ ...task, deadline: date.toISOString() });
                  }}
                >
                  <input
                    className="replan-field flex-1"
                    style={{ minHeight: '34px', fontSize: '0.8rem' }}
                    required
                    type="datetime-local"
                    name="deadline"
                    aria-label="Due date and time"
                    defaultValue={toLocalIso(new Date(task.deadline)).slice(0, 16)}
                  />
                  <button className="replan-button" data-size="sm" data-variant="primary">Save</button>
                  <button type="button" className="replan-button" data-size="sm" onClick={() => setEditing(undefined)}>Hủy</button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
      {filtered.length > previewLimit && (
        <button
          type="button"
          className="replan-button mt-2 w-full"
          data-size="sm"
          aria-controls="deadline-list"
          aria-expanded={showAll}
          onClick={() => setShowAll(value => !value)}
        >
          {showAll ? 'Thu gọn' : `Xem thêm ${filtered.length - previewLimit} mục`}
        </button>
      )}
    </CollapsibleCard>
  );
}
