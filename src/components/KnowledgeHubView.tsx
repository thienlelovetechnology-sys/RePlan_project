import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  MessageSquare,
  Award,
  BookOpen,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Database,
  Search,
  Zap,
  ArrowRight,
  Brain,
  ListCheck,
  RotateCcw,
  ExternalLink,
  Plus,
  Mic,
  ChevronDown,
  Sliders,
  MoreVertical,
  PanelLeftClose,
  PanelRightClose,
  Heart,
  Flame,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';

import { KnowledgeFile, ConceptMasteryItem, QuizQuestion, AiModelConfig } from '../types';
import { NeuralMindmapGraph } from './NeuralMindmapGraph';
import { RagRoadmapView } from './RagRoadmapView';

interface KnowledgeHubViewProps {
  onTasksImported: () => void;
  onNavigateToCalendar: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  explanation?: string;
  citations?: { sourceTitle: string; reference: string; snippet?: string }[];
  webSupplementary?: string;
  confidenceScore?: number;
  timestamp: string;
}

export const KnowledgeHubView: React.FC<KnowledgeHubViewProps> = ({
  onTasksImported,
  onNavigateToCalendar,
}) => {
  // Column display toggles
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightStudio, setShowRightStudio] = useState(true);

  // Active Studio Tab: 'roadmap' | 'quiz'
  const [studioTab, setStudioTab] = useState<'roadmap' | 'quiz'>('quiz');

  // AI Model Selector state (Inline dropdown inside Chat input bar)
  const [modelConfig, setModelConfig] = useState<AiModelConfig>({
    provider: 'gemini',
    tier: 'light',
    modelId: 'gemini-3.8-flash',
  });
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);

  // Available models for inline selector dropdown
  const modelOptions = [
    { id: 'gemini-3.8-flash', label: 'Flash', fullname: 'Google Gemini 3.8 Flash', provider: 'gemini', tier: 'light' },
    { id: 'gemini-3.8-pro', label: 'Pro', fullname: 'Google Gemini 3.8 Pro', provider: 'gemini', tier: 'heavy' },
    { id: 'gpt-4o', label: 'GPT-4o', fullname: 'OpenAI GPT-4o', provider: 'openai', tier: 'heavy' },
    { id: 'o3-mini', label: 'o3-mini', fullname: 'OpenAI o3-mini (Reasoning)', provider: 'openai', tier: 'reasoning' },
  ];

  // State: Documents & Sources
  const [files, setFiles] = useState<KnowledgeFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [webSearchQuery, setWebSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'FILE_ONLY' | 'FILE_PLUS_WEB'>('FILE_ONLY');

  // State: Chat
  const [inputQuestion, setInputQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: 'Chào bạn! Mình là AI Assistant hỗ trợ học tập dựa trên đúng tài liệu của bạn (RAG Grounded Engine).',
      explanation: 'Bạn có thể tải thêm tài liệu bài giảng ở cột Trái, hỏi bất kỳ thắc mắc nào ở cột Giữa, hoặc ôn luyện với Quiz Duolingo & Lộ trình ở cột Phải.',
      citations: [
        {
          sourceTitle: 'VPC_Subnetting_Scanned_Lecture_Notes.pdf',
          reference: 'Trang 4 — Mục 2.1',
          snippet: 'AWS reserves 5 IP addresses per subnet (.0, .1, .2, .3, .255).',
        },
      ],
      confidenceScore: 0.98,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // State: Duolingo Gamified Quiz
  const [studentXp, setStudentXp] = useState(420);
  const [streakDays, setStreakDays] = useState(5);
  const [livesCount, setLivesCount] = useState(3); // ❤️ ❤️ ❤️
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answerFeedback, setAnswerFeedback] = useState<{
    isCorrect: boolean;
    explanation: string;
  } | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Fetch initial knowledge & sources
  const fetchKnowledgeData = async () => {
    try {
      const [filesRes, masteryRes] = await Promise.all([
        fetch('/api/v1/knowledge/files'),
        fetch('/api/v1/knowledge/mastery'),
      ]);

      if (filesRes.ok) {
        const data = await filesRes.json();
        setFiles(data.files || []);
      }
      if (masteryRes.ok) {
        const data = await masteryRes.json();
        setStudentXp(data.studentXp || 420);
      }
    } catch (err) {
      console.warn('Failed to load knowledge data', err);
    }
  };

  useEffect(() => {
    fetchKnowledgeData();
  }, []);

  // Handle Upload
  const handleFileUploadSim = async (filename: string, isScanned = false) => {
    setIsUploading(true);
    try {
      const res = await fetch('/api/v1/knowledge/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename,
          fileSize: '3.4 MB',
          mimeType: 'application/pdf',
          isScanned,
        }),
      });

      if (res.ok) {
        await fetchKnowledgeData();
      }
    } catch (err) {
      console.error('Upload error', err);
    } finally {
      setIsUploading(false);
    }
  };

  // Handle Send Chat
  const handleSendChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputQuestion.trim()) return;

    const userText = inputQuestion;
    setInputQuestion('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsAsking(true);

    try {
      const res = await fetch('/api/v1/knowledge/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: userText,
          searchMode,
          modelConfig,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: data.answer,
          explanation: data.explanation,
          citations: data.citations || [],
          webSupplementary: data.webSupplementary,
          confidenceScore: data.confidenceScore,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, aiMsg]);
      }
    } catch (err) {
      console.error('Q&A error', err);
    } finally {
      setIsAsking(false);
    }
  };

  // Handle Gamified Quiz Generation
  const handleGenerateQuiz = async (topicStr?: string) => {
    setIsGeneratingQuiz(true);
    setQuizSubmitted(false);
    setSelectedAnswer(null);
    setAnswerFeedback(null);
    setCurrentQuestionIdx(0);

    try {
      const res = await fetch('/api/v1/knowledge/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicStr || 'AWS VPC Subnetting & Resiliency',
          difficulty: 2,
          modelConfig,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setQuizQuestions(data.questions || []);
      }
    } catch (err) {
      console.error('Quiz generation failed', err);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  // Handle Duolingo Option Select
  const handleCheckDuolingoAnswer = (optionKey: string) => {
    if (!quizQuestions || answerFeedback || !quizQuestions[currentQuestionIdx]) return;

    const currentQ = quizQuestions[currentQuestionIdx];
    setSelectedAnswer(optionKey);

    const correctAnsStr = currentQ.correctAnswer || (currentQ as any).correctAnswerKey || '';
    const isCorrect =
      optionKey.trim().toLowerCase() === correctAnsStr.trim().toLowerCase() ||
      (currentQ as any).correctAnswerKey === optionKey;

    if (isCorrect) {
      setStudentXp((prev) => prev + 25);
      setAnswerFeedback({
        isCorrect: true,
        explanation: currentQ.explanation || 'Chính xác! Bạn nhận được +25 XP.',
      });
    } else {
      setLivesCount((prev) => Math.max(0, prev - 1));
      setAnswerFeedback({
        isCorrect: false,
        explanation: currentQ.explanation || `Đáp án đúng là: ${correctAnsStr}`,
      });
    }
  };

  const handleNextDuolingoQuestion = () => {
    if (!quizQuestions) return;
    if (currentQuestionIdx + 1 < quizQuestions.length) {
      setCurrentQuestionIdx((prev) => prev + 1);
      setSelectedAnswer(null);
      setAnswerFeedback(null);
    } else {
      setQuizSubmitted(true);
    }
  };

  const selectedModelObj = modelOptions.find((m) => m.id === modelConfig.modelId) || modelOptions[0];

  return (
    <div className="knowledge-workspace flex min-w-0 flex-col">
      {/* Workspace Top Toolbar */}
      <div className="bg-slate-900 border-b border-slate-800 px-3 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowLeftSidebar(!showLeftSidebar)}
            className={`focus-ring grid min-h-11 min-w-11 place-items-center rounded-lg border transition-colors ${
              showLeftSidebar ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
            }`}
            aria-label="Toggle sources panel"
            aria-expanded={showLeftSidebar}
            title="Toggle Sources Sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
          <div className="flex items-center space-x-2">
            <h1 className="font-extrabold text-base text-white tracking-tight">Knowledge Hub</h1>

          </div>
        </div>

        {/* Right Studio Controls & Gamification summary */}
        <div className="flex items-center space-x-3">
          <div className="hidden sm:flex items-center space-x-3 text-xs bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 font-medium">
            <span className="flex items-center text-amber-400 font-bold gap-1">
              <Award className="w-3.5 h-3.5" />
              {studentXp} XP
            </span>
            <span className="text-slate-600">|</span>
            <span className="flex items-center text-orange-400 font-bold gap-1">
              <Flame className="w-3.5 h-3.5" />
              {streakDays} Days
            </span>
            <span className="text-slate-600">|</span>
            <span className="flex items-center text-rose-400 font-bold gap-1">
              <Heart className="w-3.5 h-3.5 fill-rose-500" />
              {livesCount}
            </span>
          </div>

          <button
            onClick={() => setShowRightStudio(!showRightStudio)}
            className={`focus-ring grid min-h-11 min-w-11 place-items-center rounded-lg border transition-colors ${
              showRightStudio ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
            }`}
            aria-label="Toggle Studio panel"
            aria-expanded={showRightStudio}
            title="Toggle Studio Panel"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3 Columns Main Grid */}
      <div className="knowledge-layout" data-sources={showLeftSidebar} data-studio={showRightStudio}>
        {showLeftSidebar && (
          <div className="knowledge-sources" role="region" aria-label="Sources">
            {/* Sources Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span>Sources ({files.length})</span>
              </h2>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto">
              {/* + Add Sources Button */}
              <button
                onClick={() => handleFileUploadSim('AWS_S3_Deep_Dive_Lecture.pdf', false)}
                disabled={isUploading}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 flex items-center justify-center space-x-2 transition-all shadow-sm active:scale-95 disabled:opacity-50"
              >
                <Plus className="w-4 h-4 text-indigo-400" />
                <span>{isUploading ? 'Extracting File...' : 'Add sources'}</span>
              </button>

              {/* Search Web / Internet Research Toggle */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                <label className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
                  Search the web for new sources
                </label>
                <div className="flex items-center space-x-1.5">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={webSearchQuery}
                      onChange={(e) => setWebSearchQuery(e.target.value)}
                      aria-label="Search Google Web"
                      placeholder="Search Google Web..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-7 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus-ring"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-2.5" />
                  </div>
                  <button
                    onClick={() => setSearchMode(searchMode === 'FILE_ONLY' ? 'FILE_PLUS_WEB' : 'FILE_ONLY')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      searchMode === 'FILE_PLUS_WEB'
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {searchMode === 'FILE_PLUS_WEB' ? '🌐 Web' : '🔒 File'}
                  </button>
                </div>
              </div>

              {/* Saved Sources List */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Saved sources
                </div>

                {files.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 text-xs space-y-2">
                    <FileText className="w-8 h-8 text-slate-600 mx-auto" />
                    <p>Saved sources will appear here.</p>
                    <p className="text-[11px] text-slate-600">Add files, websites, or OCR images.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {files.map((f) => (
                      <div
                        key={f.id}
                        className="px-2 py-3 border-b border-slate-800 space-y-1.5 group"
                      >
                        <div className="flex min-w-0 items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <span className="text-sm font-semibold text-slate-200 break-words">
                              {f.filename}
                            </span>
                            <div className="text-[10px] text-slate-500 flex items-center space-x-2 font-mono">
                              <span>{f.pageCount} Pages</span>
                              <span>•</span>
                              <span>{f.fileSize}</span>
                            </div>
                          </div>
                          {f.isScanned && (
                            <span className="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-1.5 py-0.5 rounded font-semibold">
                              OCR
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== CHAT ==================== */}
        <section className="knowledge-chat" aria-label="Document conversation">
          {/* Chat Header */}
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold text-white">Chat</h2>
            </div>
            <div className="text-xs text-slate-400 font-mono">
              {searchMode === 'FILE_PLUS_WEB' ? 'Mode: RAG + Web Grounded' : 'Mode: Grounded in Files'}
            </div>
          </div>

          {/* Chat Messages Area */}
          <div role="log" aria-label="Knowledge Hub messages" className="max-h-[55dvh] min-h-56 flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl p-4 space-y-3 ${
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-100 border-l border-slate-700'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.text}</p>

                  {/* AI Explanation & Citations */}
                  {msg.explanation && (
                    <div className="text-xs text-slate-300 pt-2 border-t border-slate-800 space-y-1">
                      <div className="font-semibold text-indigo-300">Explanation:</div>
                      <p className="leading-relaxed">{msg.explanation}</p>
                    </div>
                  )}

                  {msg.citations && msg.citations.length > 0 && (
                    <div className="pt-2 border-t border-slate-800 space-y-1">
                      <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        <span>Source Citations ({msg.citations.length})</span>
                      </div>
                      <div className="space-y-1">
                        {msg.citations.map((c, idx) => (
                          <div
                            key={idx}
                            className="bg-slate-950 p-2 rounded-lg border border-amber-900/30 text-[11px] text-slate-300 space-y-0.5"
                          >
                            <div className="font-bold text-amber-300">{c.sourceTitle} — {c.reference}</div>
                            {c.snippet && <p className="italic text-slate-400 text-[10px]">"{c.snippet}"</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-[10px] text-slate-500 text-right font-mono">{msg.timestamp}</div>
                </div>
              </div>
            ))}

            {isAsking && (
              <div className="flex justify-start">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3 text-xs text-slate-400">
                  <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                  <span>Searching documents & generating grounded response...</span>
                </div>
              </div>
            )}
          </div>

          {/* Question composer */}
          <div className="p-4 bg-slate-900/60 border-t border-slate-800">
            <form onSubmit={handleSendChat} className="relative">
              <div className="bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 flex flex-wrap items-center gap-2 focus-within:border-indigo-500 transition-all">
                {/* Plus (+) Button to add sources/files */}
                <button
                  type="button"
                  onClick={() => handleFileUploadSim('Uploaded_Snippet_Notes.pdf', false)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  title="Add file or snippet"
                >
                  <Plus className="w-5 h-5" />
                </button>

                {/* Question Input Field */}
                <input
                  type="text"
                  value={inputQuestion}
                  onChange={(e) => setInputQuestion(e.target.value)}
                  aria-label="Ask a question or create something"
                  placeholder="Ask a question or create something"
                  className="focus-ring min-h-11 min-w-0 flex-[1_1_9rem] bg-transparent text-base text-white placeholder-slate-500"
                />

                {/* INLINE AI MODEL SELECTOR DROPDOWN (STRICTLY MATCHING IMAGE 3: "Flash ∨") */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                    className="flex items-center space-x-1 text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1 rounded-full transition-all"
                  >
                    <span>{selectedModelObj.label}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {/* Model Selector Popup Menu */}
                  {isModelDropdownOpen && (
                    <div className="absolute left-0 bottom-full w-60 max-w-[calc(100vw-4rem)] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 space-y-1">
                      <div className="text-[10px] font-bold text-slate-500 px-3 py-1 uppercase tracking-wider">
                        Select AI Model
                      </div>
                      {modelOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setModelConfig({
                              provider: opt.provider,
                              tier: opt.tier,
                              modelId: opt.id,
                            });
                            setIsModelDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-all ${
                            modelConfig.modelId === opt.id
                              ? 'bg-indigo-600 text-white font-bold'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <div>
                            <div className="font-bold">{opt.label}</div>
                            <div className="text-[10px] text-slate-400 font-normal">{opt.fullname}</div>
                          </div>
                          {modelConfig.modelId === opt.id && <Check className="w-4 h-4 text-white" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Microphone Icon */}
                <button
                  type="button"
                  className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  title="Voice input"
                >
                  <Mic className="w-5 h-5" />
                </button>

                {/* Send Button */}
                <button
                  type="submit"
                  disabled={!inputQuestion.trim() || isAsking}
                  aria-label="Send message"
                  className="replan-primary focus-ring ml-auto grid min-h-11 min-w-11 place-items-center rounded-xl disabled:opacity-40"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* ==================== STUDIO ==================== */}
        {showRightStudio && (
          <div className="knowledge-studio" role="region" aria-label="Studio">
            {/* Studio Header & Tab Switching */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Studio</span>
              </h2>

              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setStudioTab('quiz')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    studioTab === 'quiz'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🏆 Quiz Duolingo
                </button>
                <button
                  onClick={() => setStudioTab('roadmap')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    studioTab === 'roadmap'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🎓 Lộ trình
                </button>
              </div>
            </div>

            <div className="p-4 flex-1 overflow-y-auto space-y-6">
              {/* STUDIO TAB 1: DUOLINGO GAMIFIED QUIZ */}
              {studioTab === 'quiz' && (
                <div className="space-y-5">
                  {/* Duolingo Header Bar: Hearts, Streak, XP */}
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-1.5 text-rose-400 font-extrabold">
                        {[...Array(3)].map((_, i) => (
                          <Heart
                            key={i}
                            className={`w-4 h-4 ${
                              i < livesCount ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>

                      <div className="flex items-center space-x-1 text-orange-400 font-extrabold">
                        <Flame className="w-4 h-4 fill-orange-400" />
                        <span>{streakDays} Days Streak</span>
                      </div>

                      <div className="flex items-center space-x-1 text-amber-400 font-extrabold">
                        <Award className="w-4 h-4" />
                        <span>{studentXp} XP</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400 font-semibold">
                        <span>Level 3 Mastery</span>
                        <span>420 / 500 XP</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full w-[84%]" />
                      </div>
                    </div>
                  </div>

                  {/* Quiz Controls / Generation */}
                  {!quizQuestions && (
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/40">
                        <Award className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold text-white">Gamified Duolingo Quiz</h3>
                        <p className="text-xs text-slate-400">
                          Tự động rút ra bài test trắc nghiệm từ tài liệu của bạn. Trả lời đúng để tích điểm XP và giữ vững Chuỗi Ngày Streak!
                        </p>
                      </div>

                      <button
                        onClick={() => handleGenerateQuiz()}
                        disabled={isGeneratingQuiz}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-emerald-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-slate-950 font-black text-xs tracking-wider uppercase shadow-xl flex items-center justify-center space-x-2 transition-all active:scale-95 disabled:opacity-50"
                      >
                        {isGeneratingQuiz ? (
                          <>
                            <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                            <span>Creating Quiz...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4" />
                            <span>Bắt đầu Bài Quiz (5 phút)</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Active Question Cards (Duolingo Style) */}
                  {quizQuestions && quizQuestions.length > 0 && quizQuestions[currentQuestionIdx] && !quizSubmitted && (() => {
                    const currentQ = quizQuestions[currentQuestionIdx];
                    const questionText = currentQ.question || (currentQ as any).questionText || 'Câu hỏi trắc nghiệm';
                    const rawOptions: any[] = currentQ.options || ['A', 'B'];

                    const normalizedOptions = rawOptions.map((opt: any, idx: number) => {
                      if (typeof opt === 'string') {
                        return { key: opt, label: opt, display: opt };
                      } else if (opt && typeof opt === 'object') {
                        const k = opt.key || opt.id || String(idx);
                        const t = opt.text || opt.label || JSON.stringify(opt);
                        return { key: k, label: t, display: `(${k}) ${t}` };
                      }
                      return { key: String(opt), label: String(opt), display: String(opt) };
                    });

                    return (
                      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-5 shadow-xl">
                        {/* Question Header */}
                        <div className="flex items-center justify-between text-xs text-slate-400 font-semibold border-b border-slate-800 pb-3">
                          <span>Câu {currentQuestionIdx + 1} / {quizQuestions.length}</span>
                          <span className="text-amber-400 font-mono">+25 XP / Correct</span>
                        </div>

                        {/* Question Text */}
                        <div className="space-y-2">
                          <h4 className="text-sm font-extrabold text-white leading-relaxed">
                            {questionText}
                          </h4>
                        </div>

                        {/* Options */}
                        <div className="space-y-2.5">
                          {normalizedOptions.map((opt, idx) => (
                            <button
                              key={`quiz-opt-${currentQ.id || currentQuestionIdx}-${idx}`}
                              onClick={() => handleCheckDuolingoAnswer(opt.key)}
                              disabled={answerFeedback !== null}
                              className={`w-full p-3.5 rounded-xl text-xs font-bold text-left border transition-all flex items-center justify-between ${
                                selectedAnswer === opt.key
                                  ? answerFeedback?.isCorrect
                                    ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                                    : 'bg-rose-950 border-rose-500 text-rose-200'
                                  : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-700'
                              }`}
                            >
                              <span>{opt.display}</span>
                              {selectedAnswer === opt.key && (
                                <span>{answerFeedback?.isCorrect ? '✅' : '❌'}</span>
                              )}
                            </button>
                          ))}
                        </div>

                        {/* Answer Feedback Toast (Duolingo Banner) */}
                        {answerFeedback && (
                          <div
                            className={`p-4 rounded-xl border text-xs space-y-2 animate-fade-in ${
                              answerFeedback.isCorrect
                                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
                                : 'bg-rose-950/80 border-rose-500/60 text-rose-200'
                            }`}
                          >
                            <div className="font-extrabold flex items-center gap-1.5">
                              {answerFeedback.isCorrect ? '🎉 Tuyệt vời! (+25 XP)' : '💡 Giải thích chi tiết:'}
                            </div>
                            <p>{answerFeedback.explanation}</p>

                            <button
                              onClick={handleNextDuolingoQuestion}
                              className="w-full mt-2 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow transition"
                            >
                              Tiếp theo →
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Completed Quiz Screen */}
                  {quizSubmitted && (
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-xl">
                      <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40 text-2xl">
                        🏆
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-base font-extrabold text-white">Hoàn thành Bài Quiz!</h3>
                        <p className="text-xs text-slate-400">
                          Bạn đã xuất sắc hoàn thành tất cả các câu hỏi trắc nghiệm từ tài liệu.
                        </p>
                      </div>

                      <button
                        onClick={() => handleGenerateQuiz()}
                        className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow transition"
                      >
                        Làm bài Quiz khác
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* STUDIO TAB 2: RAG ROADMAP & MINDMAP */}
              {studioTab === 'roadmap' && (
                <div className="space-y-6">
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Brain className="w-4 h-4 text-indigo-400" />
                        <span>Mindmap Kiến thức Tự động</span>
                      </h3>
                    </div>
                    <div className="h-64 rounded-xl border border-slate-800 overflow-hidden bg-slate-900">
                      <NeuralMindmapGraph />
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Lộ trình Luyện Thi Certification Roadmap</span>
                    </h3>
                    <RagRoadmapView
                      onTasksImported={onTasksImported}
                      onNavigateToCalendar={onNavigateToCalendar}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
