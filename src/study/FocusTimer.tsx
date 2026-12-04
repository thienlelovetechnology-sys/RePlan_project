import React, { useEffect, useState } from 'react';
import { UnifiedScheduleItem } from '../types';
import { createLocalStore } from './localStore';

export interface FocusInterval { start: number; end: number }
interface Timer {
  id: string;
  title: string;
  scheduleId: string;
  courseId: string;
  phase: 'focus' | 'break';
  remaining: number;
  startedAt: number | null;
  intervals: FocusInterval[];
}
interface FocusSession { id: string; scheduleId: string; courseId: string; intervals: FocusInterval[] }
interface FocusState { timer: Timer | null; history: FocusSession[] }

const focusLength = 25 * 60000;
const breakLength = 5 * 60000;
export const focusStore = createLocalStore<FocusState>('focus', { timer: null, history: [] });
export const studyButton = 'replan-button';
export const studyField = 'replan-field';

export function timeLeft(timer: Timer, now: number) {
  return Math.max(0, timer.remaining - (timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt)));
}

function intervalsAt(timer: Timer, now: number) {
  if (timer.phase !== 'focus' || timer.startedAt === null || now <= timer.startedAt) return timer.intervals;
  return [...timer.intervals, { start: timer.startedAt, end: Math.min(now, timer.startedAt + timer.remaining) }];
}

export function completeTimer(state: FocusState, now: number): FocusState {
  const timer = state.timer;
  if (!timer || timer.startedAt === null || timeLeft(timer, now) > 0) return state;
  if (timer.phase === 'break') return { ...state, timer: null };
  const { id, scheduleId, courseId } = timer;
  return {
    history: [...state.history, { id, scheduleId, courseId, intervals: intervalsAt(timer, now) }],
    timer: { ...timer, phase: 'break', remaining: breakLength, startedAt: null, intervals: [] },
  };
}

export function startFocus(item: UnifiedScheduleItem) {
  focusStore.update(state => state.timer ? state : {
    ...state,
    timer: {
      id: crypto.randomUUID(), title: item.nodeTitle, scheduleId: item.id, courseId: item.courseId,
      phase: 'focus', remaining: focusLength, startedAt: Date.now(), intervals: [],
    },
  });
}

export function FocusTimer() {
  const { timer } = focusStore.useValue();
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState('');

  function update(transform: (state: FocusState) => FocusState) {
    try {
      focusStore.update(transform);
      setError('');
      return true;
    } catch {
      setError('Could not save your timer in this browser.');
      return false;
    }
  }

  useEffect(() => {
    if (!timer || timer.startedAt === null) return;
    function tick() {
      const time = Date.now();
      setNow(time);
      const current = focusStore.read();
      if (!current.timer || current.timer.startedAt === null || timeLeft(current.timer, time) > 0) return;
      if (update(state => completeTimer(state, time))) {
        setNotice(current.timer.phase === 'focus' ? 'Focus time saved. Your break is ready.' : 'Break complete.');
      }
    }
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [timer]);

  if (!timer && !notice && !error) return null;
  const seconds = timer ? Math.ceil(timeLeft(timer, now) / 1000) : 0;
  return <section aria-label="Focus timer" className="mb-4 border-y border-line py-3">
    {timer && <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-bold text-white">{timer.phase === 'focus' ? 'Pomodoro focus' : 'Pomodoro break'}</h2>
        <p className="break-words text-sm text-slate-300">{timer.title}</p>
      </div>
      <span role="timer" className="text-2xl font-bold tabular-nums text-white">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={studyButton} onClick={() => {
          const time = Date.now();
          setNow(time);
          setNotice('');
          update(state => {
            const active = state.timer;
            if (!active) return state;
            if (active.startedAt === null) return { ...state, timer: { ...active, startedAt: time } };
            if (timeLeft(active, time) === 0) return completeTimer(state, time);
            return { ...state, timer: { ...active, remaining: timeLeft(active, time), startedAt: null, intervals: intervalsAt(active, time) } };
          });
        }}>{timer.startedAt !== null ? 'Pause' : timer.phase === 'break' && timer.remaining === breakLength ? 'Start break' : 'Resume'}</button>
        <button type="button" className={studyButton} onClick={() => {
          if (timer.phase === 'focus') setConfirmReset(true);
          else if (update(state => ({ ...state, timer: null }))) setNotice('');
        }}>{timer.phase === 'focus' ? 'End focus' : 'Skip break'}</button>
      </div>
    </div>}
    {timer?.phase === 'focus' && confirmReset && <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
      End this Pomodoro and discard the unfinished focus time?
      <button type="button" className={studyButton} onClick={() => {
        if (update(state => {
          const completed = completeTimer(state, Date.now());
          return { ...completed, timer: null };
        })) {
          setConfirmReset(false);
          setNotice('');
        }
      }}>Discard</button>
      <button type="button" className={studyButton} onClick={() => setConfirmReset(false)}>Keep timer</button>
    </div>}
    {notice && <p role="status" className="text-sm text-emerald-200">{notice}</p>}
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
  </section>;
}
