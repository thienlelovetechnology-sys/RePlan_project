import React, { useState } from 'react';
import {
  Brain,
  Send,
  FileText,
  Plus,
  Sparkles,
  Map,
  X,
} from 'lucide-react';
import { CourseItem, NeuronNode, NeuronEdge } from '../types';
import { NeuronGraphView } from './NeuronGraphView';

interface CourseStudyChatViewProps {
  course: CourseItem;
  nodes: NeuronNode[];
  edges: NeuronEdge[];
  onStartQuiz: (node: NeuronNode) => void;
  onStartLesson: (node: NeuronNode) => void;
}

export const CourseStudyChatView: React.FC<CourseStudyChatViewProps> = ({
  course,
  nodes,
  edges,
  onStartQuiz,
  onStartLesson,
}) => {
  const [messages, setMessages] = useState<{ id: string; sender: 'user' | 'ai'; text: string }[]>([
    {
      id: 'm1',
      sender: 'ai',
      text: `Hello! I am the AI Learning Assistant for ${course.title}. Ask me anything about the lessons in this course.`,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [sources, setSources] = useState<string[]>([
    'AWS_Architecture_Guide.pdf',
    'Lecture_Subnetting_Notes.docx',
  ]);

  const handleSendMessage = async () => {
    const question = inputText.trim();
    if (!question || isLoading) return;

    setMessages((prev) => [...prev, {
      id: `m-${Date.now()}`,
      sender: 'user',
      text: question,
    }]);
    setInputText('');
    setIsLoading(true);

    try {
      console.log('[CourseChat request]', { question, courseId: course.id });
      const response = await fetch('/api/v1/course/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, courseId: course.id }),
      });

      const data = await response.json();
      console.log('[CourseChat response]', response.status, data);
      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      if (typeof data.answer !== 'string' || !data.answer.trim()) {
        throw new Error('AI returned an empty response');
      }

      const answer = data.answer;
      console.log('[CourseChat render]', answer);
      setMessages((prev) => [...prev, {
        id: `m-ai-${Date.now()}`,
        sender: 'ai',
        text: answer,
      }]);
    } catch (error) {
      console.error('Course Chat Error:', error);
      setMessages((prev) => [...prev, {
        id: `m-error-${Date.now()}`,
        sender: 'ai',
        text: `Cannot connect to AI: ${error instanceof Error ? error.message : String(error)}`,
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="replan-panel grid min-w-0 overflow-hidden xl:grid-cols-[minmax(0,1fr)_minmax(10rem,13rem)_minmax(10rem,12rem)]">
      {/* Course conversation */}
      <div translate="no" className="notranslate min-h-[25rem] min-w-0 flex flex-col bg-slate-900 justify-between">
        {/* Messages Scroll Area */}
        <div role="log" aria-label="Course chat messages" className="max-h-[55dvh] min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m) => (
            <div
              key={m.id}
              translate="no"
              className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none shadow-md'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-300 text-sm w-fit" role="status">
              Gemini is thinking...
            </div>
          )}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 border-t border-slate-800 bg-slate-950 flex items-center gap-2">
          <input
            type="text"
            aria-label="Ask about this course"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder={isLoading ? "Waiting for AI response..." : "Ask AI about this course..."}
            disabled={isLoading}
            className="focus-ring min-h-11 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-base text-white"
          />
          <button
            onClick={handleSendMessage}
            disabled={isLoading || !inputText.trim()}
            aria-label="Send message"
            className="replan-primary focus-ring grid min-h-11 min-w-11 place-items-center rounded-xl disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sources and course scope */}
      <div className="min-w-0 border-t xl:border-t-0 xl:border-l border-slate-800 bg-slate-950/80 p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-4">
          <div className="space-y-1 border-b border-slate-800 pb-3">
            <span className="text-[10px] font-bold text-indigo-400 font-mono uppercase">
              COURSE KNOWLEDGE SCOPE
            </span>
            <h3 className="text-xs font-extrabold text-white truncate">{course.title}</h3>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold text-slate-400">Demo materials (not read by chat):</div>
            <div className="space-y-1.5">
              {sources.map((src, i) => (
                <div
                  key={i}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300 font-mono flex items-center gap-2 truncate"
                >
                  <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{src}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => setSources((prev) => [...prev, `New_Document_${prev.length + 1}.pdf`])}
          className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-indigo-300 flex items-center justify-center space-x-1.5 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add material</span>
        </button>
      </div>

      {/* Course tools */}
      <div className="min-w-0 border-t xl:border-t-0 xl:border-l border-slate-800 bg-slate-950/80 p-4 flex flex-col space-y-4 shrink-0">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono border-b border-slate-800 pb-2">
          COURSE TOOLS
        </div>

        {/* Tool 1: Quiz Button */}
        <button
          onClick={() => {
            const activeNode = nodes.find((n) => n.status === 'AVAILABLE') || nodes[0];
            if (activeNode) onStartQuiz(activeNode);
          }}
          className="p-4 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 transition text-left flex flex-col space-y-1 group"
        >
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs">Take a quiz</span>
            <Sparkles className="w-4 h-4 text-amber-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-[10px] text-slate-400">
            Generate a short, source-grounded quiz for the current node.
          </p>
        </button>

        {/* Tool 2: Course Map Button */}
        <button
          onClick={() => setIsMapModalOpen(true)}
          className="p-4 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 transition text-left flex flex-col space-y-1 group"
        >
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs">Course Map</span>
            <Map className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-[10px] text-slate-400">
            Open the full course knowledge-neuron map.
          </p>
        </button>
      </div>

      {/* Course Map Overlay Modal */}
      {isMapModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-400" />
                <span>Neuron Course Map — {course.title}</span>
              </h3>
              <button
                onClick={() => setIsMapModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <NeuronGraphView
              course={course}
              nodes={nodes}
              edges={edges}
              onSelectNode={() => {}}
              onStartLesson={(n) => {
                setIsMapModalOpen(false);
                onStartLesson(n);
              }}
              onStartQuiz={(n) => {
                setIsMapModalOpen(false);
                onStartQuiz(n);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
