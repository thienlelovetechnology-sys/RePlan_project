import React, { useState } from 'react';
import { X, Plus, FileText, Clock, BookOpen, Check, ArrowRight, Info } from 'lucide-react';
import { Course, Task } from '../types';
import { useDialogFocus } from './ui/useDialogFocus';

interface GlobalAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
  onAddTask: (task: Partial<Task>) => Promise<void>;
  onOpenSchedule: () => void;
}

export const GlobalAddModal: React.FC<GlobalAddModalProps> = ({
  isOpen,
  onClose,
  courses,
  onAddTask,
  onOpenSchedule,
}) => {
  const [activeTab, setActiveTab] = useState<'task' | 'material' | 'protected'>('task');

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || '');
  const [estimatedMinutes, setEstimatedMinutes] = useState('60');
  const [deadlineDate, setDeadlineDate] = useState(() => new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10));
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const dialogRef = useDialogFocus<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onAddTask({
        title: taskTitle,
        courseId: selectedCourseId,
        estimatedMinutes: parseInt(estimatedMinutes) || 60,
        deadline: new Date(deadlineDate).toISOString(),
        priority,
        status: 'PENDING',
        riskScore: 0.35,
        riskLevel: 'LOW',
        riskFactors: [],
      });
      setIsSuccess(true);
      setTaskTitle('');
    } catch {
      setSubmitError('Unable to add the task. No data was saved.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="quick-add-title" className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <h2 id="quick-add-title" className="text-lg font-extrabold text-white">Add to RePlan</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="focus-ring p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div role="tablist" aria-label="Content type to add" className="flex border-b border-slate-800 bg-slate-950/30 p-2 gap-2">
          <button
            onClick={() => setActiveTab('task')}
            role="tab"
            aria-selected={activeTab === 'task'}
            className={`focus-ring flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
              activeTab === 'task'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Task</span>
          </button>
          <button
            onClick={() => setActiveTab('material')}
            role="tab"
            aria-selected={activeTab === 'material'}
            className={`focus-ring flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
              activeTab === 'material'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Material</span>
          </button>
          <button
            onClick={() => setActiveTab('protected')}
            role="tab"
            aria-selected={activeTab === 'protected'}
            className={`focus-ring flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
              activeTab === 'protected'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Busy time</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isSuccess ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-white">Added to RePlan.</p>
              <button data-autofocus onClick={onClose} className="focus-ring rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-black text-slate-950">Done</button>
            </div>
          ) : activeTab === 'task' ? (
            <form onSubmit={handleTaskSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-bold text-slate-300">Task name *</label>
                <input
                  type="text"
                  required
                  placeholder="For example: Review AWS Lambda and configure S3"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  data-autofocus
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Course</label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Estimated duration (minutes)</label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Deadline</label>
                  <input
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm shadow-lg transition active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? 'Adding…' : 'Add task'}
              </button>
              {submitError && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{submitError}<button type="submit" className="ml-2 font-bold underline underline-offset-4">Try again</button></div>}
            </form>
          ) : activeTab === 'material' ? (
            <section className="space-y-4 text-center">
              <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-6"><BookOpen className="mx-auto h-9 w-9 text-cyan-300" /><h3 className="mt-3 font-black text-white">Material upload is not available yet</h3><p className="mt-2 text-sm leading-6 text-slate-300">This prototype is not connected to file storage, so RePlan will not simulate an upload or silently save a filename.</p></div>
              <button onClick={onClose} className="focus-ring w-full rounded-xl border border-slate-700 py-3 text-sm font-bold text-slate-200 hover:bg-slate-800">Got it</button>
            </section>
          ) : (
            <section className="space-y-4"><div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/10 p-5"><Info className="h-6 w-6 text-indigo-300" /><h3 className="mt-3 font-black text-white">Set busy time in Schedule</h3><p className="mt-2 text-sm leading-6 text-slate-300">Set rest days, a preferred study time, and recurring busy windows. RePlan will optimize generated sessions around them.</p></div><button onClick={() => { onClose(); onOpenSchedule(); }} className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 py-3 text-sm font-black text-white hover:bg-indigo-400">Open schedule settings <ArrowRight className="h-4 w-4" /></button></section>
          )}
        </div>
      </div>
    </div>
  );
};
