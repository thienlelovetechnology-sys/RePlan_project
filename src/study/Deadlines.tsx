import React, { useEffect, useState } from 'react';
import { Course, Task } from '../types';
import { toLocalIso } from '../utils/dateTime';
import { createLocalStore } from './localStore';

export type DeadlineTask = Pick<Task, 'id' | 'courseId' | 'title' | 'deadline' | 'status'>;
export const deadlineStore = createLocalStore<Record<string, DeadlineTask>>('deadlines', {});
const control = 'focus-ring min-h-11 rounded-lg border border-line px-3 text-sm text-slate-100 hover:bg-slate-800';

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
  const filtered = tasks.filter(task => showCompleted || task.status !== 'COMPLETED');
  const previewLimit = 3;
  const visible = showAll ? filtered : filtered.slice(0, previewLimit);

  return <section aria-labelledby="deadlines-heading" className="replan-panel p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="deadlines-heading" className="text-lg font-bold text-white">Deadlines</h2>
      <button type="button" className={control} onClick={onAdd}>Add task</button>
    </div>
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    <label className="flex min-h-11 items-center gap-2 text-sm text-slate-300">
      <input type="checkbox" checked={showCompleted} onChange={event => setShowCompleted(event.target.checked)} /> Show completed
    </label>
    {visible.length === 0 && <p className="text-sm text-slate-300">No deadlines to show.</p>}
    <ul className="divide-y divide-line" id="deadline-list">{visible.map(task => <li key={task.id} className="py-3">
      <h3 className="break-words font-semibold text-white">{task.title}</h3>
      <p className="mt-1 text-sm text-slate-300">{courses.find(course => course.id === task.courseId)?.code} · {new Date(task.deadline).toLocaleString()}</p>
      <p className={`mt-1 text-sm font-semibold ${task.status === 'COMPLETED' ? 'text-success' : Date.parse(task.deadline) < now ? 'text-warning' : 'text-primary'}`}>{task.status === 'COMPLETED' ? 'Completed' : deadlineCountdown(task.deadline, now)}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={control} onClick={() => setEditing(task.id)}>Edit due date</button>
        <button type="button" className={control} onClick={() => save({ ...task, status: task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED' })}>{task.status === 'COMPLETED' ? 'Reopen' : 'Mark complete'}</button>
      </div>
      {editing === task.id && <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault();
        const date = new Date(String(new FormData(event.currentTarget).get('deadline')));
        if (!Number.isFinite(date.getTime())) return;
        save({ ...task, deadline: date.toISOString() });
      }}>
        <label className="grid gap-1 text-sm text-slate-300">Due date and time
          <input className={control} required type="datetime-local" name="deadline" defaultValue={toLocalIso(new Date(task.deadline)).slice(0, 16)} />
        </label>
        <button className={control}>Save</button>
        <button type="button" className={control} onClick={() => setEditing(undefined)}>Cancel</button>
      </form>}
    </li>)}</ul>
    {filtered.length > previewLimit && <button type="button" className="replan-button mt-2" aria-controls="deadline-list" aria-expanded={showAll} onClick={() => setShowAll(value => !value)}>
      {showAll ? 'Show fewer deadlines' : `Show ${filtered.length - previewLimit} more deadlines`}
    </button>}
  </section>;
}
