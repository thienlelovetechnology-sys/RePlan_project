import { Flashcards } from '../study/Flashcards';
import { QuickNotes } from '../study/QuickNotes';
import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  MessageSquare,
  ArrowLeft,
} from 'lucide-react';
import { CourseItem, NeuronNode, NeuronEdge, UnifiedScheduleItem } from '../types';
import { NeuronGraphView } from './NeuronGraphView';
import { CourseStudyChatView } from './CourseStudyChatView';
import { TheoryLessonModal } from './TheoryLessonModal';
import { GamifiedQuizModal } from './GamifiedQuizModal';
import { buildNeuronMapModel } from './neuron/neuronMapModel';

interface CourseDetailViewProps {
  course: CourseItem;
  nodes: NeuronNode[];
  edges: NeuronEdge[];
  onBackToLibrary: () => void;
  onUpdateNodeStatus: (nodeId: string, newStatus: NeuronNode['status']) => Promise<boolean>;
  initialNodeId?: string | null;
  scheduledSession?: UnifiedScheduleItem | null;
  onScheduledSessionComplete?: () => Promise<boolean> | boolean | void;
  onScheduledSessionMissed?: () => void;
}

export const CourseDetailView: React.FC<CourseDetailViewProps> = ({
  course,
  nodes,
  edges,
  onBackToLibrary,
  onUpdateNodeStatus,
  initialNodeId,
  scheduledSession,
  onScheduledSessionComplete,
  onScheduledSessionMissed,
}) => {
  const [activeTab, setActiveTab] = useState<'MAP' | 'CHAT' | 'SCHEDULE'>('MAP');
  const [activeTheoryNode, setActiveTheoryNode] = useState<NeuronNode | null>(null);
  const [activeQuizNode, setActiveQuizNode] = useState<NeuronNode | null>(null);
  const openedInitialNodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (!initialNodeId || openedInitialNodeRef.current === initialNodeId) return;
    const node = nodes.find((candidate) => candidate.id === initialNodeId);
    if (!node) return;
    openedInitialNodeRef.current = initialNodeId;
    setActiveTab('MAP');
    if (node.type === 'QUIZ' || node.type === 'ASSESSMENT') setActiveQuizNode(node);
    else setActiveTheoryNode(node);
  }, [initialNodeId, nodes]);

  const handleLessonCompleted = (nodeId: string) => onUpdateNodeStatus(nodeId, 'COMPLETED');

  const handleQuizCompleted = (nodeId: string, passed: boolean) => {
    if (passed) {
      void onUpdateNodeStatus(nodeId, 'COMPLETED');
    } else {
      void onUpdateNodeStatus(nodeId, 'FAILED');
    }
  };

  const mapModel = buildNeuronMapModel(course, nodes);
  const courseProgress = mapModel.totalCollectible > 0
    ? Math.round((mapModel.collectedCount / mapModel.totalCollectible) * 100)
    : 0;

  return (
    <div className="course-detail-workspace space-y-6 animate-fade-in max-w-6xl mx-auto">
      {/* Header & Navigation Bar */}
      <div className="replan-panel p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center space-x-3">
            <button
              onClick={onBackToLibrary}
              className="focus-ring p-2.5 rounded-2xl bg-slate-950 border border-line text-slate-400 hover:text-white transition"
              title="Back to course library"
              aria-label="Back to course list"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[11px] font-bold text-indigo-300">Learning space</span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">{course.title}</h1>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 bg-slate-950 border border-line px-3.5 py-2 rounded-2xl">
            <span>Course progress:</span>
            <span className="text-emerald-400 font-mono font-black">
              {courseProgress}%
            </span>
          </div>
        </div>

        {/* Course Header Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('MAP')}
            aria-pressed={activeTab === 'MAP'}
            className={`focus-ring px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'MAP'
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white hover:bg-slate-950'
            }`}
          >
            <Brain className="w-4 h-4" />
            <span>Neuron map</span>
          </button>

          <button
            onClick={() => setActiveTab('CHAT')}
            aria-pressed={activeTab === 'CHAT'}
            className={`focus-ring px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'CHAT'
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white hover:bg-slate-950'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ask learning assistant</span>
          </button>
        </div>
      </div>

      <div key={course.id}><QuickNotes courseId={course.id} /><Flashcards courseId={course.id} /></div>

      {/* TAB CONTENTS */}
      {activeTab === 'MAP' && (
        <NeuronGraphView
          course={course}
          nodes={nodes}
          edges={edges}
          onSelectNode={() => {}}
          onStartLesson={(n) => setActiveTheoryNode(n)}
          onStartQuiz={(n) => setActiveQuizNode(n)}
        />
      )}

      {activeTab === 'CHAT' && (
        <CourseStudyChatView
          course={course}
          nodes={nodes}
          edges={edges}
          onStartQuiz={(n) => setActiveQuizNode(n)}
          onStartLesson={(n) => setActiveTheoryNode(n)}
        />
      )}

      {/* Theory Lesson Modal */}
      {activeTheoryNode && (
        <TheoryLessonModal
          node={activeTheoryNode}
          isOpen={!!activeTheoryNode}
          onClose={() => setActiveTheoryNode(null)}
          onCompleteLesson={handleLessonCompleted}
          onOpenChatWithTopic={() => setActiveTab('CHAT')}
          isScheduledSession={scheduledSession?.nodeId === activeTheoryNode.id}
          onCheckInComplete={onScheduledSessionComplete}
          onCheckInMissed={onScheduledSessionMissed}
        />
      )}

      {/* Gamified Quiz Modal */}
      {activeQuizNode && (
        <GamifiedQuizModal
          node={activeQuizNode}
          isOpen={!!activeQuizNode}
          onClose={() => setActiveQuizNode(null)}
          onQuizCompleted={handleQuizCompleted}
        />
      )}
    </div>
  );
};
