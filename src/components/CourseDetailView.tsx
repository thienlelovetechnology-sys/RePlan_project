import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  Layers,
  MessageSquare,
  StickyNote,
} from 'lucide-react';
import { Flashcards } from '../study/Flashcards';
import { QuickNotes } from '../study/QuickNotes';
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
  const [activeTab, setActiveTab] = useState<'MAP' | 'CHAT' | 'NOTES' | 'CARDS'>('MAP');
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
    void onUpdateNodeStatus(nodeId, passed ? 'COMPLETED' : 'FAILED');
  };

  const mapModel = buildNeuronMapModel(course, nodes);
  const courseProgress =
    mapModel.totalCollectible > 0
      ? Math.round((mapModel.collectedCount / mapModel.totalCollectible) * 100)
      : 0;

  return (
    <div className="course-detail-workspace mx-auto max-w-6xl space-y-4 animate-fade-in">
      <div className="replan-panel flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBackToLibrary}
            className="replan-button shrink-0"
            data-size="sm"
            title="Back to course library"
            aria-label="Back to course list"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold sm:text-xl">{course.title}</h1>
          </div>

          <span className="replan-badge shrink-0 font-semibold tabular-nums" data-tone={courseProgress === 100 ? 'success' : undefined}>
            {courseProgress}%
          </span>
        </div>

        <div className="rp-segmented" role="tablist" aria-label="Không gian học tập">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'MAP'}
            onClick={() => setActiveTab('MAP')}
            className="rp-segmented-btn focus-ring"
          >
            <Brain size={15} aria-hidden="true" />
            <span>Neuron map</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'CHAT'}
            onClick={() => setActiveTab('CHAT')}
            className="rp-segmented-btn focus-ring"
          >
            <MessageSquare size={15} aria-hidden="true" />
            <span>Ask AI</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'NOTES'}
            onClick={() => setActiveTab('NOTES')}
            className="rp-segmented-btn focus-ring"
          >
            <StickyNote size={15} aria-hidden="true" />
            <span>Notes</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'CARDS'}
            onClick={() => setActiveTab('CARDS')}
            className="rp-segmented-btn focus-ring"
          >
            <Layers size={15} aria-hidden="true" />
            <span>Flashcards</span>
          </button>
        </div>
      </div>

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

      {activeTab === 'NOTES' && (
        <div key={`${course.id}-notes`} className="replan-panel p-4">
          <QuickNotes courseId={course.id} />
        </div>
      )}

      {activeTab === 'CARDS' && (
        <div key={`${course.id}-cards`} className="replan-panel p-4">
          <Flashcards courseId={course.id} />
        </div>
      )}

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
