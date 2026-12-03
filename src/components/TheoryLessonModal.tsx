import React, { useEffect, useState } from 'react';
import { X, BookOpen, CalendarClock, CheckCircle2, MessageSquare, Sparkles, FileText, ListChecks, Target, CircleX, MapPin, Backpack, Clock3 } from 'lucide-react';
import { NeuronNode } from '../types';
import { useDialogFocus } from './ui/useDialogFocus';

interface TheoryLessonModalProps {
  node: NeuronNode;
  isOpen: boolean;
  onClose: () => void;
  onCompleteLesson: (nodeId: string) => Promise<boolean> | boolean | void;
  onOpenChatWithTopic?: (topic: string) => void;
  isScheduledSession?: boolean;
  onCheckInComplete?: () => Promise<boolean> | boolean | void;
  onCheckInMissed?: () => void;
}

export const TheoryLessonModal: React.FC<TheoryLessonModalProps> = ({
  node,
  isOpen,
  onClose,
  onCompleteLesson,
  onOpenChatWithTopic,
  isScheduledSession = false,
  onCheckInComplete,
  onCheckInMissed,
}) => {
  const [isCompleting, setIsCompleting] = useState(false);
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const dialogRef = useDialogFocus<HTMLDivElement>(isOpen, onClose);

  useEffect(() => { setCheckedItems([]); }, [node.id, isOpen]);

  if (!isOpen || !node) return null;

  const handleComplete = async () => {
    setIsCompleting(true);
    try {
      const saved = await Promise.resolve(isScheduledSession && onCheckInComplete ? onCheckInComplete() : onCompleteLesson(node.id));
      if (saved !== false) onClose();
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="lesson-title" className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {node.chapterNumber ? `CHAPTER ${node.chapterNumber} · LESSON ${node.lessonNumber}` : 'LESSON'} · {node.estimatedMinutes} MIN
            </span>
            <h2 id="lesson-title" className="text-xl font-extrabold text-white">{node.title}</h2>
          </div>

          <section className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><Clock3 className="h-4 w-4 text-cyan-300" /><p className="mt-2 text-[10px] font-black uppercase tracking-wider text-slate-500">Time required</p><p className="mt-1 font-bold text-white">{node.estimatedMinutes} minutes</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><MapPin className="h-4 w-4 text-indigo-300" /><p className="mt-2 text-[10px] font-black uppercase tracking-wider text-slate-500">Where to learn</p><p className="mt-1 font-bold text-white">{node.studyLocation || node.sources?.[0] || 'Course workspace'}</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><Backpack className="h-4 w-4 text-amber-300" /><p className="mt-2 text-[10px] font-black uppercase tracking-wider text-slate-500">Prepare</p><p className="mt-1 font-bold text-white">{node.preparationChecklist?.join(' · ') || 'Notes and a distraction-free workspace'}</p></div>
          </section>
          <button
            onClick={onClose}
            aria-label="Close lesson"
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Lesson Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-300 text-xs sm:text-sm leading-relaxed">
          {/* Summary Banner */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2">
            <h3 className="font-extrabold text-indigo-300 text-xs uppercase tracking-wider">
              Core theory summary
            </h3>
            <p>{node.summaryText || 'This lesson follows a sequence of knowledge, practice, and self-checking.'}</p>
            {node.scheduledStart && <p className="flex items-center gap-2 pt-2 text-cyan-300"><CalendarClock className="h-4 w-4" />Scheduled: {new Intl.DateTimeFormat('en-US', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(node.scheduledStart))}</p>}
          </div>

          {node.learningObjectives && node.learningObjectives.length > 0 && (
            <section className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4">
              <h3 className="flex items-center gap-2 font-extrabold text-indigo-200"><Target className="h-4 w-4" />What will you be able to do?</h3>
              <ul className="mt-3 space-y-2">{node.learningObjectives.map((objective) => <li key={objective} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{objective}</li>)}</ul>
            </section>
          )}

          {node.lessonOutline && node.lessonOutline.length > 0 && (
            <section>
              <h3 className="flex items-center gap-2 text-base font-bold text-white"><BookOpen className="h-4 w-4 text-cyan-300" />Lesson path</h3>
              <ol className="mt-3 space-y-3">{node.lessonOutline.map((item, index) => <li key={item.title} className="flex gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-400/10 font-black text-cyan-300">{index + 1}</span><div><h4 className="font-bold text-white">{item.title}</h4><p className="mt-1 text-slate-400">{item.detail}</p></div></li>)}</ol>
            </section>
          )}

          {/* Main Lesson Content */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white border-b border-slate-800 pb-2">
              Detailed learning content
            </h3>
            {node.contentHtml ? (
              <div
                className="prose prose-invert max-w-none text-xs sm:text-sm space-y-3"
                dangerouslySetInnerHTML={{ __html: node.contentHtml }}
              />
            ) : (
              <div className="space-y-3 text-slate-300">
                <p>
                  This lesson introduces <strong>{node.title}</strong>, including its structure, operating principles, and real-world applications.
                </p>
                <div className="p-4 bg-indigo-950/30 border border-indigo-800/40 rounded-xl space-y-2">
                  <div className="font-bold text-indigo-200">Example:</div>
                  <p className="text-slate-300">
                    Describe a situation where you could use <strong>{node.title}</strong>, including the inputs, key decisions, and result to validate. Keep the example tied to the lesson goal rather than memorizing a definition.
                  </p>
                </div>
              </div>
            )}
          </div>

          {node.practicePrompt && (
            <section className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4">
              <h3 className="flex items-center gap-2 font-extrabold text-amber-200"><Sparkles className="h-4 w-4" />Practice activity</h3>
              <p className="mt-2 text-slate-200">{node.practicePrompt}</p>
              {node.successCriteria && <div className="mt-4 border-t border-amber-300/15 pt-3"><h4 className="flex items-center gap-2 text-xs font-bold text-amber-200"><ListChecks className="h-4 w-4" />Completion criteria</h4><ul className="mt-2 space-y-1.5">{node.successCriteria.map((criterion) => <li key={criterion} className="flex gap-2 text-sm text-slate-300"><span className="text-amber-300">•</span>{criterion}</li>)}</ul></div>}
            </section>
          )}

          {(node.completionChecklist?.length || node.successCriteria?.length) ? <section className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-4">
            <h3 className="flex items-center gap-2 font-extrabold text-emerald-200"><ListChecks className="h-4 w-4" />Ready-to-pass checklist</h3>
            <div className="mt-3 space-y-2">{(node.completionChecklist || node.successCriteria || []).map((item) => <label key={item} className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-slate-950/35 p-3"><input type="checkbox" checked={checkedItems.includes(item)} onChange={() => setCheckedItems((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item])} className="mt-0.5 h-4 w-4 accent-emerald-400" /><span>{item}</span></label>)}</div>
          </section> : null}

          {/* Source Citations */}
          {node.sources && node.sources.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <h4 className="font-bold text-slate-400 text-xs">Source references:</h4>
              <div className="flex flex-wrap gap-2">
                {node.sources.map((src, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-cyan-400 font-mono flex items-center gap-1"
                  >
                    <FileText className="w-3 h-3" />
                    <span>{src}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-800 bg-slate-950/60 p-5">
          {isScheduledSession ? <div className="space-y-3"><p className="text-center text-xs font-bold text-slate-400">End this session with a quick check-in</p><div className="grid gap-3 sm:grid-cols-2"><button onClick={() => { onClose(); onCheckInMissed?.(); }} disabled={isCompleting} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-5 font-black text-amber-200 hover:bg-amber-400/15 disabled:opacity-50"><CircleX className="h-5 w-5" />Not completed</button><button onClick={() => void handleComplete()} disabled={isCompleting || node.status === 'COMPLETED' || checkedItems.length < (node.completionChecklist || node.successCriteria || []).length} className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 font-black text-slate-950 hover:bg-emerald-300 disabled:opacity-40"><CheckCircle2 className="h-5 w-5" />{isCompleting ? 'Saving…' : checkedItems.length < (node.completionChecklist || node.successCriteria || []).length ? 'Check every item to complete' : 'Complete and unlock next'}</button></div></div> : <div className="flex flex-col items-center justify-between gap-3 sm:flex-row"><button onClick={() => { if (onOpenChatWithTopic) onOpenChatWithTopic(node.title); onClose(); }} className="focus-ring flex w-full items-center justify-center space-x-2 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-indigo-300 transition hover:bg-slate-700 sm:w-auto"><MessageSquare className="h-4 w-4 text-indigo-400" /><span>Ask about this lesson</span></button><button onClick={() => void handleComplete()} disabled={isCompleting || node.status === 'COMPLETED' || checkedItems.length < (node.completionChecklist || node.successCriteria || []).length} className="focus-ring flex w-full items-center justify-center space-x-2 rounded-xl bg-emerald-500 px-6 py-3 text-xs font-black text-slate-950 shadow-lg transition hover:bg-emerald-400 active:scale-95 disabled:opacity-40 sm:w-auto"><CheckCircle2 className="h-4 w-4" /><span>{node.status === 'COMPLETED' ? 'Lesson completed' : isCompleting ? 'Saving...' : checkedItems.length < (node.completionChecklist || node.successCriteria || []).length ? 'Check every item to complete' : 'Complete and unlock next'}</span></button></div>}
        </div>
      </div>
    </div>
  );
};
