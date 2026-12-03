import React, { useState } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, HelpCircle, ArrowRight, RotateCcw } from 'lucide-react';
import { NeuronNode, QuizQuestion } from '../types';
import { useDialogFocus } from './ui/useDialogFocus';

interface GamifiedQuizModalProps {
  node: NeuronNode;
  isOpen: boolean;
  onClose: () => void;
  onQuizCompleted: (nodeId: string, passed: boolean, scorePercent: number) => void;
}

export const GamifiedQuizModal: React.FC<GamifiedQuizModalProps> = ({
  node,
  isOpen,
  onClose,
  onQuizCompleted,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<number, string>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const dialogRef = useDialogFocus<HTMLDivElement>(isOpen, onClose);

  if (!isOpen || !node) return null;

  // Fallback quiz questions if node has none
  const defaultQuestions: QuizQuestion[] = [
    {
      id: 'q1',
      conceptId: node.id,
      conceptName: node.title,
      type: 'multiple_choice',
      question: `How can you prove that you understand ${node.title} rather than only memorizing its definition?`,
      options: [
        'Explain it in your own words and apply it to a new situation',
        'Read the lesson title repeatedly',
        'Memorize every sentence without practicing',
        'Skip the self-check step',
      ],
      correctAnswer: 'Explain it in your own words and apply it to a new situation',
      explanation:
        'Explaining and transferring knowledge to a new context is stronger evidence of understanding than memorization.',
      sourceReference: 'Neuron completion criteria',
    },
    {
      id: 'q2',
      conceptId: node.id,
      conceptName: node.title,
      type: 'multiple_choice',
      question: 'What should you do before marking this neuron complete?',
      options: [
        'Compare the practice result with the completion criteria',
        'Move immediately to the next lesson',
        'Ignore errors when the result is close',
        'Only check how long you studied',
      ],
      correctAnswer: 'Compare the practice result with the completion criteria',
      explanation: 'A neuron should be collected only when its learning result can be verified against clear criteria.',
      sourceReference: 'Lesson self-check rubric',
    },
  ];

  const questions =
    node.quizQuestions && node.quizQuestions.length > 0
      ? node.quizQuestions
      : defaultQuestions;

  const currentQ = questions[currentIdx];

  const handleSelectOption = (opt: string) => {
    if (showExplanation) return;
    setSelectedOption(opt);
  };

  const handleCheckAnswer = () => {
    if (!selectedOption) return;
    setAnswersMap((prev) => ({ ...prev, [currentIdx]: selectedOption }));
    setShowExplanation(true);
  };

  const handleNextQuestion = () => {
    setShowExplanation(false);
    setSelectedOption(null);

    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      setIsFinished(true);
    }
  };

  // Calculate final score
  let correctCount = 0;
  questions.forEach((q, idx) => {
    if (answersMap[idx] === q.correctAnswer) correctCount++;
  });
  const scorePercent = Math.round((correctCount / questions.length) * 100);
  const passed = scorePercent >= 70;

  const handleFinishQuiz = () => {
    onQuizCompleted(node.id, passed, scorePercent);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-fade-in">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="quiz-title" className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              CHECKPOINT · {node.title}
            </span>
            <h2 id="quiz-title" className="text-lg font-extrabold text-white">
              {isFinished ? 'Quiz results' : `Question ${currentIdx + 1} / ${questions.length}`}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close quiz"
            className="focus-ring p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        {!isFinished && (
          <div className="w-full bg-slate-950 h-1.5 overflow-hidden">
            <div
              className="bg-amber-400 h-full transition-all duration-300"
              style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
            />
          </div>
        )}

        {/* Quiz Body */}
        <div className="p-6 space-y-6">
          {!isFinished ? (
            <div className="space-y-5">
              {/* Question Text */}
              <h3 className="text-sm sm:text-base font-extrabold text-white leading-relaxed">
                {currentQ.question}
              </h3>

              {/* Options */}
              <div role="radiogroup" aria-label="Answer choices" className="space-y-2.5">
                {currentQ.options?.map((opt, i) => {
                  const isSelected = selectedOption === opt;
                  const isCorrectAnswer = opt === currentQ.correctAnswer;

                  let btnStyle = 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-700';
                  if (showExplanation) {
                    if (isCorrectAnswer) {
                      btnStyle = 'bg-emerald-950/80 border-emerald-500 text-emerald-200';
                    } else if (isSelected) {
                      btnStyle = 'bg-rose-950/80 border-rose-500 text-rose-200';
                    }
                  } else if (isSelected) {
                    btnStyle = 'bg-amber-950 border-amber-400 text-amber-200 shadow-md';
                  }

                  return (
                    <button
                      key={i}
                      onClick={() => handleSelectOption(opt)}
                      disabled={showExplanation}
                      role="radio"
                      aria-checked={isSelected}
                      className={`focus-ring w-full p-3.5 rounded-xl text-xs font-bold text-left border transition-all flex items-center justify-between ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {showExplanation && isCorrectAnswer && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Immediate Feedback Banner */}
              {showExplanation && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-2 animate-fade-in ${
                    selectedOption === currentQ.correctAnswer
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                      : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                  }`}
                >
                  <div className="font-extrabold flex items-center gap-1.5">
                    {selectedOption === currentQ.correctAnswer
                      ? '🎉 Correct (+25 XP)'
                      : '💡 Answer explanation:'}
                  </div>
                  <p>{currentQ.explanation}</p>
                  <div className="text-[10px] font-mono text-slate-400">
                    Source: {currentQ.sourceReference}
                  </div>
                </div>
              )}

              {/* Action */}
              <div className="pt-2 flex justify-end">
                {!showExplanation ? (
                  <button
                    onClick={handleCheckAnswer}
                    disabled={!selectedOption}
                    className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg transition active:scale-95 disabled:opacity-50"
                  >
                    Check answer
                  </button>
                ) : (
                  <button
                    onClick={handleNextQuestion}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider shadow-lg transition active:scale-95 flex items-center space-x-2"
                  >
                    <span>{currentIdx + 1 < questions.length ? 'Next question →' : 'View results →'}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Finished Summary Screen */
            <div className="py-6 text-center space-y-5 animate-fade-in">
              <div
                className={`w-16 h-16 rounded-full border flex items-center justify-center mx-auto text-3xl ${
                  passed
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                }`}
              >
                {passed ? '🏆' : '⚠️'}
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-white">
                  {passed ? 'Congratulations! You passed' : 'Review needed before retrying'}
                </h3>
                <p className="text-xs text-slate-400">
                  Score: <strong className={passed ? 'text-emerald-400' : 'text-rose-400'}>{scorePercent}%</strong> (70% required)
                </p>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl max-w-md mx-auto text-xs text-slate-300 text-left space-y-1">
                <div className="font-bold text-white">Neuron status:</div>
                <p>
                  {passed
                    ? 'Completed. The next learning neurons are now unlocked.'
                    : 'Needs review. Revisit the lesson before trying again.'}
                </p>
              </div>

              <div className="flex justify-center space-x-3 pt-2">
                <button
                  onClick={handleFinishQuiz}
                  className="px-8 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider shadow-lg transition active:scale-95"
                >
                  Confirm and update neuron map
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
