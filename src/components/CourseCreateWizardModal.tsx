import React, { useEffect, useRef, useState } from 'react';
import { X, Sparkles, Brain, ArrowRight, Cpu, ShieldCheck, GitBranch, CalendarCheck2 } from 'lucide-react';
import { CourseItem } from '../types';
import { useDialogFocus } from './ui/useDialogFocus';

interface CourseCreateWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCourseCreated: (newCourse: CourseItem) => void;
}

export const CourseCreateWizardModal: React.FC<CourseCreateWizardModalProps> = ({
  isOpen,
  onClose,
  onCourseCreated,
}) => {
  const [step, setStep] = useState<number>(1);

  // Form State
  const [goalTopic, setGoalTopic] = useState('');
  const [availableMinutesPerDay, setAvailableMinutesPerDay] = useState(45);
  const [targetDurationWeeks, setTargetDurationWeeks] = useState(4);
  const [studyDays, setStudyDays] = useState<number[]>([1, 2, 3, 4, 6]);
  const [preferredStartTime, setPreferredStartTime] = useState('19:00');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [learningPreferences, setLearningPreferences] = useState('');
  const [sourceName, setSourceName] = useState('');
  const selectedAiModel = 'rules-v1';
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const dialogRef = useDialogFocus<HTMLDivElement>(isOpen, onClose);
  const stepContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      const target = stepContentRef.current?.querySelector<HTMLElement>('[data-step-focus], input, select, button');
      target?.focus();
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen, step]);

  if (!isOpen) return null;

  const handleGenerateCourse = async () => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch('/api/v1/courses/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalTopic,
          availableMinutesPerDay,
          targetDurationWeeks,
          desiredOutcome,
          learningPreferences,
          aiModel: selectedAiModel,
          sources: sourceName ? [sourceName] : [],
          studyDays,
          preferredStartTime,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        onCourseCreated(data.course);
        onClose();
      } else {
        throw new Error('Failed to generate course');
      }
    } catch (err) {
      console.error(err);
      setGenerateError('Unable to create the course right now. Your information was not saved; please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="course-wizard-title" className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl max-h-[92vh] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-cyan-400 font-mono">STEP {step} / 5</span>
              <h2 id="course-wizard-title" className="text-lg font-extrabold text-white">Create a course & neuron map</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close course creator"
            className="focus-ring p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Content */}
        <div ref={stepContentRef} className="overflow-y-auto p-6">
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200">1. What goal or skill do you want to learn?</label>
                <input
                  type="text"
                  placeholder="For example: AWS Solutions Architect, React full-stack, machine learning..."
                  value={goalTopic}
                  onChange={(e) => setGoalTopic(e.target.value)}
                  data-autofocus
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setStep(2)}
                  disabled={!goalTopic.trim()}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center space-x-2 transition disabled:opacity-50"
                >
                  <span>Continue (planning approach)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-3">
                <p className="flex items-center gap-2 text-sm font-black text-white"><Cpu className="h-5 w-5 text-indigo-300" />2. Active planning approach</p>
                <div data-step-focus tabIndex={-1} className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-5">
                  <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-300" /><div><h3 className="font-black text-white">Constraint-aware planning engine</h3><p className="mt-2 text-sm leading-6 text-slate-300">RePlan creates a chapter-based sample curriculum and schedules it with deterministic rules. This step does not call an external model or simulate AI output.</p></div></div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300"><GitBranch className="mb-2 h-4 w-4 text-indigo-300" /><strong className="text-white">Ordered curriculum</strong><br />Prerequisite → lesson → practice.</div><div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300"><CalendarCheck2 className="mb-2 h-4 w-4 text-cyan-300" /><strong className="text-white">Verifiable schedule</strong><br />Respects study days and preferred time.</div></div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
                >
                  ← Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center space-x-2 transition disabled:opacity-50"
                >
                  <span>Continue (time budget)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200">3. Daily learning time budget:</label>
                <select
                  value={availableMinutesPerDay}
                  onChange={(e) => setAvailableMinutesPerDay(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value={30}>30 minutes / day (gentle)</option>
                  <option value={45}>45 minutes / day (balanced)</option>
                  <option value={60}>60 minutes / day (focused)</option>
                  <option value={90}>90 minutes / day (intensive)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200">Target completion time (weeks):</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={targetDurationWeeks}
                  onChange={(e) => setTargetDurationWeeks(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-200">Days you can study:</label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {[{ id: 1, label: 'Mon' }, { id: 2, label: 'Tue' }, { id: 3, label: 'Wed' }, { id: 4, label: 'Thu' }, { id: 5, label: 'Fri' }, { id: 6, label: 'Sat' }, { id: 0, label: 'Sun' }].map((day) => <button type="button" key={day.id} onClick={() => setStudyDays((current) => current.includes(day.id) ? current.filter((item) => item !== day.id) : [...current, day.id])} aria-pressed={studyDays.includes(day.id)} className={`focus-ring rounded-xl border py-2.5 text-xs font-black ${studyDays.includes(day.id) ? 'border-indigo-400 bg-indigo-500/20 text-white' : 'border-slate-700 text-slate-500'}`}>{day.label}</button>)}
                </div>
              </div>

              <label className="block text-xs font-bold text-slate-200">Preferred study time<input type="time" value={preferredStartTime} onChange={(event) => setPreferredStartTime(event.target.value)} className="focus-ring mt-2 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white" /></label>

              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3 text-xs leading-5 text-cyan-100">After creation, every neuron lesson will appear in your schedule in chapter order and avoid your specified busy times.</div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
                >
                  ← Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  disabled={studyDays.length === 0}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center space-x-2 transition"
                >
                  <span>Continue (learning brief)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200">4. What outcome should prove success?</label>
                <input
                  type="text"
                  placeholder="For example: Pass AWS SAA or build and present a full-stack application"
                  value={desiredOutcome}
                  onChange={(e) => setDesiredOutcome(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200">Describe your ideal course</label>
                <textarea rows={4} value={learningPreferences} onChange={(event) => setLearningPreferences(event.target.value)} placeholder="Tell RePlan the depth, pace, learning style, projects, tools, constraints, and topics to emphasize or avoid." className="w-full resize-none rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none" />
                <p className="text-[11px] leading-5 text-slate-500">This brief shapes lesson names, practice tasks, preparation, and pacing.</p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200">Reference material (optional)</label>
                <input
                  type="text"
                  placeholder="For example: AWS Architecture Guide or a course URL"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(3)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
                >
                  ← Back
                </button>
                <button
                  onClick={() => setStep(5)}
                  disabled={!desiredOutcome.trim()}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center space-x-2 transition disabled:opacity-50"
                >
                  <span>Review and generate</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6 text-center animate-fade-in py-4">
              <div className="w-16 h-16 rounded-3xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/40 flex items-center justify-center mx-auto">
                <Sparkles className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold text-white">Ready to build a deep neuron map</h3>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  RePlan will break the goal into supporting concepts, learning neurons, cluster quizzes, and a comprehensive final test, then schedule each required lesson around your availability.
                </p>
              </div>

              <button
                onClick={handleGenerateCourse}
                disabled={isGenerating}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-black text-xs uppercase tracking-wider shadow-xl transition active:scale-95 disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isGenerating ? 'Building the curriculum and schedule…' : 'Generate course and schedule'}</span>
              </button>
              {generateError && (
                <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-left text-sm leading-6 text-rose-200">
                  {generateError}
                  <button onClick={handleGenerateCourse} disabled={isGenerating} className="focus-ring ml-2 font-bold underline underline-offset-4">Try again</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
