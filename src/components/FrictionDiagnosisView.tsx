import React, { useState } from 'react';
import {
  Brain,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  RefreshCw,
  MessageSquare,
  BarChart2,
  FileText,
} from 'lucide-react';
import { FrictionAssessment, AiModelConfig } from '../types';
import { AiModelSelector } from './AiModelSelector';

interface FrictionDiagnosisViewProps {
  initialReflectionText?: string;
  onLaunchRecovery: () => void;
}

export const FrictionDiagnosisView: React.FC<FrictionDiagnosisViewProps> = ({
  initialReflectionText = 'Bài lab AWS VPC Architecture Lab quá dài (150 phút continuous block), lại vướng phần Subnetting & CIDR notation nên mình thấy hoang mang và hoãn bắt đầu từ tối qua.',
  onLaunchRecovery,
}) => {
  const [reflectionText, setReflectionText] = useState(initialReflectionText);
  const [loading, setLoading] = useState(false);

  // Fast Light/Medium Tier Model for friction diagnosis & quick scheduling tasks
  const [modelConfig, setModelConfig] = useState<AiModelConfig>({
    provider: 'openai',
    tier: 'light',
    modelId: 'gpt-4o-mini',
  });

  const [assessment, setAssessment] = useState<FrictionAssessment | null>({
    observedEvidence: [
      'Session "AWS VPC Architecture Lab" is scheduled as a single unbroken 150-minute block on Wednesday evening.',
      'Subnetting & CIDR Notation (NET-102) mastery level is currently recorded at 32% (Learning Debt).',
      'Historical execution logs show +25% completion duration variance on hands-on cloud architecture labs.',
    ],
    studentReportedEvidence: [reflectionText],
    hypotheses: [
      {
        category: 'TASK_SIZE',
        label: 'Oversized Session Block (>90m Fatigue Risk)',
        confidence: 0.88,
        reasoning: 'Attempting a 150-minute uninterrupted cloud lab session triggers initiation hesitation and rapid cognitive fatigue.',
      },
      {
        category: 'KNOWLEDGE_GAP',
        label: 'Unresolved Prerequisite Knowledge Debt',
        confidence: 0.82,
        reasoning: 'Uncertainty around subnet CIDR masking (/24 vs /28) causes friction when configuring custom VPC route tables.',
      },
      {
        category: 'ESTIMATE_ERROR',
        label: 'Cloud Console Provisioning Overhead',
        confidence: 0.65,
        reasoning: 'The 150-minute estimate does not account for IAM credential setup and AWS console provisioning latency.',
      },
    ],
    unknowns: [
      'Does the student have a pre-configured AWS Sandbox account ready?',
      'Would a 25-minute Subnetting refresher cheat sheet remove initiation hesitation?',
    ],
    recommendedActions: [
      'Decompose 150m VPC Lab into two focused 60-minute modules.',
      'Insert a 25-minute Subnetting Prerequisite Bridge prior to Part 1.',
      'Shift Database assignment away from Friday evening rest window.',
    ],
  });

  const handleAnalyzeFriction = async () => {
    if (!reflectionText.trim()) return;
    setLoading(true);

    try {
      const res = await fetch('/api/v1/ai/diagnose-friction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reflectionText, modelConfig }),
      });

      if (res.ok) {
        const data = await res.json();
        setAssessment(data);
      }
    } catch (err) {
      console.error('Failed to run AI friction diagnosis', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950/40 to-slate-900 border border-purple-900/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 font-bold text-xs border border-purple-500/30 flex items-center space-x-1.5">
                <Brain className="w-3.5 h-3.5 text-purple-400" />
                <span>Non-Clinical Friction Classifier</span>
              </span>
              <span className="text-xs text-slate-400">Multi-Model AI Diagnosis</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              AI Friction Diagnosis
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Express your feelings or friction regarding your current workload. Select your preferred AI model engine to diagnose non-clinical execution roadblocks (Task Size, Knowledge Gap, Schedule Conflict).
            </p>
          </div>

          <button
            onClick={onLaunchRecovery}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-extrabold flex items-center space-x-2 shadow-lg shadow-indigo-600/30 transition-all whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Simulate Recovery Plan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* AI Model Engine Selector */}
      <AiModelSelector
        currentConfig={modelConfig}
        onChangeConfig={(newConfig) => setModelConfig(newConfig)}
      />

      {/* Input Reflection Box */}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center space-x-2 text-white font-bold text-sm">
          <MessageSquare className="w-4 h-4 text-indigo-400" />
          <span>Student Reflection Input</span>
        </div>

        <textarea
          value={reflectionText}
          onChange={(e) => setReflectionText(e.target.value)}
          rows={3}
          placeholder="What is feeling difficult or overwhelming right now?"
          className="w-full bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder-slate-500 resize-none"
        />

        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-400">
            Tip: Share specific tasks or topics you feel stuck or hesitant to start on.
          </p>

          <button
            onClick={handleAnalyzeFriction}
            disabled={loading || !reflectionText.trim()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center space-x-2 shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Analyzing with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Diagnose Friction</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Diagnosis Results Section */}
      {assessment && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1: Evidence (Observed vs Reported) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
              <FileText className="w-4 h-4 text-sky-400" />
              <span>Evidence Baseline</span>
            </h3>

            {/* Student Reported */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Student Reported Evidence
              </span>
              <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3 text-xs text-slate-200 italic">
                "{assessment.studentReportedEvidence[0] || reflectionText}"
              </div>
            </div>

            {/* Observed Telemetry */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Observed System Data
              </span>
              <ul className="space-y-2">
                {assessment.observedEvidence.map((ev, i) => (
                  <li
                    key={i}
                    className="text-xs text-slate-300 bg-slate-800/40 border border-slate-700/40 rounded-lg p-2.5 flex items-start space-x-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-1.5 flex-shrink-0" />
                    <span>{ev}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Column 2: AI Hypotheses & Confidence Meter */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <BarChart2 className="w-4 h-4 text-purple-400" />
                <span>AI Diagnosed Hypotheses (Non-Clinical Taxonomy)</span>
              </h3>
              <span className="text-xs text-purple-400 font-bold bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                Non-Blaming Strategy
              </span>
            </div>

            <div className="space-y-4">
              {assessment.hypotheses.map((hypo, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {hypo.category}
                      </span>
                      <h4 className="text-sm font-bold text-white">{hypo.label}</h4>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-purple-300 font-mono">
                        {Math.round(hypo.confidence * 100)}% Confidence
                      </span>
                    </div>
                  </div>

                  {/* Confidence Progress Bar */}
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.round(hypo.confidence * 100)}%` }}
                    />
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{hypo.reasoning}</p>
                </div>
              ))}
            </div>

            {/* Unknowns & Recommendations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-4 space-y-2">
                <span className="text-xs font-bold text-amber-400 flex items-center space-x-1.5">
                  <HelpCircle className="w-4 h-4" />
                  <span>Unknowns / Clarification</span>
                </span>
                <ul className="space-y-1.5">
                  {assessment.unknowns.map((u, i) => (
                    <li key={i} className="text-xs text-slate-300 flex items-start space-x-1.5">
                      <span className="text-amber-400 font-bold">•</span>
                      <span>{u}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-800/40 border border-emerald-500/30 rounded-xl p-4 space-y-2">
                <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Recommended Action Steps</span>
                </span>
                <ul className="space-y-1.5">
                  {assessment.recommendedActions.map((act, i) => (
                    <li key={i} className="text-xs text-slate-300 flex items-start space-x-1.5">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
