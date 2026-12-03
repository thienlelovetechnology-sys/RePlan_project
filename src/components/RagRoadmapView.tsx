import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  BookOpen,
  Award,
  Layers,
  CheckCircle2,
  Clock,
  Zap,
  ArrowRight,
  Database,
  FileText,
  Calendar,
  ShieldCheck,
  Search,
  PlusCircle,
  Brain,
  List,
} from 'lucide-react';
import { CertificationPathwayResponse, AiModelConfig } from '../types';
import { NeuralMindmapGraph } from './NeuralMindmapGraph';
import { AiModelSelector } from './AiModelSelector';

interface RagRoadmapViewProps {
  onTasksImported: () => void;
  onNavigateToCalendar: () => void;
}

export const RagRoadmapView: React.FC<RagRoadmapViewProps> = ({
  onTasksImported,
  onNavigateToCalendar,
}) => {
  const [userQuery, setUserQuery] = useState('AWS Certified Solutions Architect Associate SAA-C03');
  const [targetAchievement, setTargetAchievement] = useState('AWS Certified Solutions Architect Associate (SAA-C03)');
  const [isLoading, setIsLoading] = useState(false);
  const [pathway, setPathway] = useState<CertificationPathwayResponse | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<Record<string, boolean>>({});
  const [showDocsDrawer, setShowDocsDrawer] = useState(false);
  const [importSuccessMessage, setImportSuccessMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');

  // Heavy Deep Reasoning Model configuration for RAG Research & Roadmap Synthesis
  const [modelConfig, setModelConfig] = useState<AiModelConfig>({
    provider: 'openai',
    tier: 'heavy',
    modelId: 'gpt-4o',
  });

  // Preset Goals
  const goalPresets = [
    {
      id: 'aws-saa-c03',
      title: 'AWS Solutions Architect Associate (SAA-C03)',
      icon: '🏆',
      code: 'SAA-C03',
      provider: 'AWS',
      query: 'I want to learn AWS and get achievement: Cert SAA C03',
    },
    {
      id: 'gcp-ace',
      title: 'Google Associate Cloud Engineer (ACE)',
      icon: '☁️',
      code: 'GCP-ACE',
      provider: 'Google Cloud',
      query: 'I want to master Google Cloud Platform and pass GCP Associate Cloud Engineer exam',
    },
    {
      id: 'security-plus',
      title: 'CompTIA Security+ (SY0-701)',
      icon: '🛡️',
      code: 'SY0-701',
      provider: 'CompTIA',
      query: 'I want to build core cybersecurity skills and achieve CompTIA Security+ certification',
    },
  ];

  const fetchPathway = async (queryStr: string, targetStr: string, activeModelConfig?: AiModelConfig) => {
    setIsLoading(true);
    setImportSuccessMessage(null);
    try {
      const res = await fetch('/api/v1/ai/rag-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userQuery: queryStr,
          targetAchievement: targetStr,
          modelConfig: activeModelConfig || modelConfig,
        }),
      });


      if (res.ok) {
        const data: CertificationPathwayResponse = await res.json();
        setPathway(data);

        // Pre-select all tasks for convenient importing
        const initialSelected: Record<string, boolean> = {};
        data.milestones.forEach((m) => {
          m.tasks.forEach((t) => {
            initialSelected[t.title] = true;
          });
        });
        setSelectedTasks(initialSelected);
      }
    } catch (err) {
      console.error('Failed to generate pathway', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch for AWS SAA-C03
    fetchPathway(userQuery, targetAchievement);
  }, []);

  const handlePresetSelect = (preset: typeof goalPresets[0]) => {
    setUserQuery(preset.query);
    setTargetAchievement(preset.title);
    fetchPathway(preset.query, preset.title);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim()) return;
    fetchPathway(userQuery, targetAchievement || userQuery);
  };

  const toggleTaskSelection = (taskTitle: string) => {
    setSelectedTasks((prev) => ({
      ...prev,
      [taskTitle]: !prev[taskTitle],
    }));
  };

  const handleImportTasks = async () => {
    if (!pathway) return;

    // Collect all selected tasks across milestones
    const tasksToImport: any[] = [];
    pathway.milestones.forEach((m) => {
      m.tasks.forEach((t) => {
        if (selectedTasks[t.title]) {
          tasksToImport.push(t);
        }
      });
    });

    if (tasksToImport.length === 0) return;

    setIsImporting(true);
    try {
      const res = await fetch('/api/v1/ai/import-rag-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ importedTasks: tasksToImport }),
      });

      if (res.ok) {
        setImportSuccessMessage(
          `Successfully imported ${tasksToImport.length} certification study tasks into your RePlan AI task schedule!`
        );
        onTasksImported();
      }
    } catch (err) {
      console.error('Import failed', err);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Search Agent */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-900/40 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-xs border border-indigo-500/30 flex items-center space-x-1.5">
                <Database className="w-3.5 h-3.5 text-indigo-400" />
                <span>RAG Knowledge Retrieval Agent</span>
              </span>
              <span className="text-xs text-slate-400 font-mono">Grounded Curriculum Synthesis</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              AI Certification Pathway & Roadmap
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              Ask the RAG System for tailored study roadmaps grounded in official exam blueprints (e.g., <strong className="text-white">AWS SAA-C03</strong>). The agent retrieves core domains and constructs an actionable timeline aligned with your available weekly hours.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={() => setShowDocsDrawer(!showDocsDrawer)}
              className="px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 flex items-center justify-center space-x-2 transition-all shadow-md"
            >
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Inspect RAG Context Docs ({pathway?.retrievedDocuments.length || 0})</span>
            </button>
          </div>
        </div>

        {/* AI Model Selection Panel */}
        <div className="mt-5">
          <AiModelSelector
            currentConfig={modelConfig}
            onChangeConfig={(newConfig) => {
              setModelConfig(newConfig);
              if (userQuery) {
                fetchPathway(userQuery, targetAchievement, newConfig);
              }
            }}
          />
        </div>

        {/* Goal Preset Quick Selectors */}

        <div className="mt-6 pt-5 border-t border-indigo-900/30 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {goalPresets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetSelect(preset)}
              className={`p-3.5 rounded-xl border text-left transition-all flex items-start space-x-3 ${
                targetAchievement.includes(preset.code)
                  ? 'bg-indigo-900/40 border-indigo-500 text-white shadow-lg ring-1 ring-indigo-500/40'
                  : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:bg-slate-850 hover:border-slate-700'
              }`}
            >
              <span className="text-xl">{preset.icon}</span>
              <div>
                <span className="text-xs font-bold block text-white">{preset.title}</span>
                <span className="text-[10px] text-indigo-300/80 font-mono">Target: {preset.code}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Query Input Bar */}
        <form onSubmit={handleFormSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Ask agent: e.g. I want to learn AWS and get achievement Cert SAA C03..."
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center space-x-2 shadow-md shadow-indigo-600/20 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{isLoading ? 'Retrieving & Generating...' : 'Generate Roadmap'}</span>
          </button>
        </form>
      </div>

      {/* RAG Retrieved Context Docs Inspector Drawer */}
      {showDocsDrawer && pathway && (
        <div className="bg-slate-900 border border-indigo-900/50 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2 text-indigo-400 font-bold text-sm">
              <Database className="w-4 h-4" />
              <span>RAG Knowledge Retrieval Pipeline Context</span>
            </div>
            <span className="text-xs text-slate-400">
              {pathway.retrievedDocuments.length} Documents Matched & Grounded
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {pathway.retrievedDocuments.map((doc, i) => (
              <div
                key={i}
                className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {Math.round(doc.relevance * 100)}% Match
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Doc #{i + 1}</span>
                </div>
                <h4 className="text-xs font-bold text-white leading-tight">{doc.title}</h4>
                <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
                  {doc.snippet}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">Retrieving Course Knowledge & Blueprints...</h3>
            <p className="text-xs text-slate-400">
              RAG Agent is matching SAA-C03 exam domains, hands-on lab requirements, and calculating weekly capacity pace...
            </p>
          </div>
        </div>
      )}

      {/* Generated Certification Pathway View */}
      {!isLoading && pathway && (
        <div className="space-y-6">
          {/* Overview Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[11px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {pathway.provider}
                  </span>
                  <span className="text-xs font-mono font-bold text-indigo-400">
                    CODE: {pathway.certificationCode}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  {pathway.certificationTitle}
                </h2>
              </div>

              {/* Metrics Pills */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="bg-slate-800/80 border border-slate-700/80 px-3.5 py-2 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Total Hours
                  </span>
                  <span className="text-base font-black text-white">{pathway.totalEstimatedHours}h</span>
                </div>
                <div className="bg-slate-800/80 border border-slate-700/80 px-3.5 py-2 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Weekly Pace
                  </span>
                  <span className="text-base font-black text-emerald-400">
                    {pathway.recommendedWeeklyPaceHours}h/wk
                  </span>
                </div>
                <div className="bg-slate-800/80 border border-slate-700/80 px-3.5 py-2 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Est. Duration
                  </span>
                  <span className="text-base font-black text-indigo-300">
                    {pathway.estimatedWeeksToCompletion} Weeks
                  </span>
                </div>
              </div>
            </div>

            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              {pathway.overview}
            </p>

            {/* Exam Domains Distribution Grid */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Official Exam Domains & Weight Distribution
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {pathway.examDomains.map((domain, i) => (
                  <div
                    key={i}
                    className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white line-clamp-1">
                        {domain.domainName}
                      </span>
                      <span className="text-xs font-extrabold text-amber-300 font-mono">
                        {domain.weightPercent}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-indigo-500 to-amber-400 h-full rounded-full"
                        style={{ width: `${domain.weightPercent * 2.5}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {domain.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Import Success Banner */}
          {importSuccessMessage && (
            <div className="bg-emerald-950/80 border border-emerald-500/50 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xl animate-fade-in">
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-emerald-200">
                  {importSuccessMessage}
                </span>
              </div>
              <button
                onClick={onNavigateToCalendar}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 flex-shrink-0"
              >
                <span>View Resilient Calendar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* View Switcher Tabs: Brain Neural Graph vs Structured Roadmap List */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Curriculum Visualization Mode
              </span>
            </div>

            <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('graph')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-2 transition-all ${
                  viewMode === 'graph'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md ring-1 ring-indigo-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Brain className="w-4 h-4 text-purple-300" />
                <span>Brain Neural Graph</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-2 transition-all ${
                  viewMode === 'list'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <List className="w-4 h-4 text-indigo-300" />
                <span>Roadmap Task List</span>
              </button>
            </div>
          </div>

          {/* Render Neural Mindmap Graph */}
          {viewMode === 'graph' && (
            <NeuralMindmapGraph
              pathway={pathway}
              onSelectTask={(taskTitle) => {
                toggleTaskSelection(taskTitle);
              }}
            />
          )}

          {/* Sequential Milestones & Tasks Section */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <Layers className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-lg font-bold text-white">Certification Roadmap Milestones</h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select study tasks to automatically import into your weekly schedule and failure risk engine.
                </p>
              </div>

              <button
                onClick={handleImportTasks}
                disabled={isImporting}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center space-x-2 shadow-lg shadow-indigo-600/30"
              >
                <PlusCircle className="w-4 h-4 text-emerald-300" />
                <span>{isImporting ? 'Importing Tasks...' : 'Import Selected Tasks to RePlan AI'}</span>
              </button>
            </div>

            {/* Milestones Timeline List */}
            <div className="space-y-6">
              {pathway.milestones.map((milestone) => (
                <div
                  key={milestone.phase}
                  className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700/60 pb-3">
                    <div className="flex items-center space-x-3">
                      <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-extrabold text-xs flex items-center justify-center">
                        P{milestone.phase}
                      </span>
                      <h4 className="text-base font-bold text-white">{milestone.title}</h4>
                    </div>
                    <span className="text-xs text-indigo-300 font-mono bg-indigo-950/60 border border-indigo-500/30 px-3 py-1 rounded-full">
                      Target: {milestone.targetDurationDays} Days
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {milestone.description}
                  </p>

                  {/* Topics & Prerequisites */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {milestone.keyTopics.map((topic, ti) => (
                      <span
                        key={ti}
                        className="text-[10px] font-semibold px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>

                  {/* Actionable Study Tasks for this milestone */}
                  <div className="space-y-2.5 pt-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Milestone Action Tasks ({milestone.tasks.length})
                    </span>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {milestone.tasks.map((task) => {
                        const isChecked = selectedTasks[task.title] ?? true;
                        return (
                          <div
                            key={task.title}
                            onClick={() => toggleTaskSelection(task.title)}
                            className={`cursor-pointer rounded-xl p-3.5 border transition-all flex items-start space-x-3 ${
                              isChecked
                                ? 'bg-slate-800/90 border-indigo-500/70 ring-1 ring-indigo-500/30'
                                : 'bg-slate-800/30 border-slate-700/40 opacity-60'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="mt-1 w-4 h-4 text-indigo-600 rounded bg-slate-900 border-slate-700"
                            />

                            <div className="space-y-1 flex-1">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                  {task.courseCode}
                                </span>

                                {task.isLab && (
                                  <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center space-x-1">
                                    <Zap className="w-2.5 h-2.5 text-amber-400" />
                                    <span>HANDS-ON LAB</span>
                                  </span>
                                )}
                              </div>

                              <h5 className="text-xs font-bold text-white">{task.title}</h5>
                              <p className="text-[11px] text-slate-300 line-clamp-2">
                                {task.description}
                              </p>

                              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
                                <span className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3 text-slate-400" />
                                  <span>{task.estimatedMinutes}m</span>
                                </span>
                                <span className="text-indigo-400 font-bold">
                                  {task.priority} PRIORITY
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
