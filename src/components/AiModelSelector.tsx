import React, { useState } from 'react';
import {
  Sparkles,
  Zap,
  Brain,
  Shield,
  Check,
  ChevronDown,
  Cpu,
  Search,
  BookOpen,
  Calendar,
} from 'lucide-react';
import { AiModelConfig, AiProvider, AiModelTier } from '../types';

interface AiModelSelectorProps {
  currentConfig: AiModelConfig;
  onChangeConfig: (newConfig: AiModelConfig) => void;
  compact?: boolean;
}

export const AiModelSelector: React.FC<AiModelSelectorProps> = ({
  currentConfig,
  onChangeConfig,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const modelOptions: {
    id: string;
    name: string;
    provider: AiProvider;
    tier: AiModelTier;
    badge: string;
    description: string;
    recommendedFor: string;
    icon: string;
  }[] = [
    {
      id: 'gpt-4o-mini',
      name: 'OpenAI GPT-4o Mini',
      provider: 'openai',
      tier: 'light',
      badge: 'Light / Medium',
      description: 'Ultra-fast, low latency model optimized for calendar allocations and study session updates.',
      recommendedFor: 'Task Scheduling & Calendar Optimization',
      icon: '⚡',
    },
    {
      id: 'gpt-4o',
      name: 'OpenAI GPT-4o',
      provider: 'openai',
      tier: 'heavy',
      badge: 'Heavy / Deep Research',
      description: 'High intelligence reasoning engine for complex exam blueprints and RAG documentation synthesis.',
      recommendedFor: 'RAG Roadmap Research & Deep Blueprint Analysis',
      icon: '🧠',
    },
    {
      id: 'o3-mini',
      name: 'OpenAI o3-mini (Reasoning)',
      provider: 'openai',
      tier: 'heavy',
      badge: 'Deep Reasoning',
      description: 'Advanced STEM reasoning model for intricate architectural dependency problem solving.',
      recommendedFor: 'Complex Architectural Prerequisites & High-Risk Bottlenecks',
      icon: '🔬',
    },
    {
      id: 'gemini-3.8-flash',
      name: 'Google Gemini 3.8 Flash',
      provider: 'gemini',
      tier: 'light',
      badge: 'Light / Medium',
      description: 'Fast, responsive Google DeepMind engine for instant friction diagnosis and capacity analysis.',
      recommendedFor: 'Quick Reflection Diagnosis & Schedule Buffers',
      icon: '✨',
    },
    {
      id: 'gemini-3.8-pro',
      name: 'Google Gemini 3.8 Pro',
      provider: 'gemini',
      tier: 'heavy',
      badge: 'Heavy / Deep Research',
      description: 'Flagship reasoning engine with extended context window for comprehensive RAG synthesis.',
      recommendedFor: 'Comprehensive Cloud Roadmaps & Exam Domain Blueprints',
      icon: '💎',
    },
  ];

  const currentOption =
    modelOptions.find((m) => m.id === currentConfig.modelId) || modelOptions[0];

  if (compact) {
    return (
      <div className="relative inline-block text-left">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center space-x-2 bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 px-3 py-1.5 rounded-xl text-xs text-slate-200 transition-all shadow-sm"
        >
          <span className="text-sm">{currentOption.icon}</span>
          <span className="font-bold text-white">{currentOption.name}</span>
          <span
            className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded border ${
              currentOption.tier === 'light'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
            }`}
          >
            {currentOption.tier === 'light' ? 'Light Model (Fast)' : 'Heavy Model (Research)'}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2 z-50 space-y-1">
            <div className="px-3 py-2 border-b border-slate-800">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Select Active AI Engine & Model Tier
              </span>
            </div>

            {modelOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  onChangeConfig({
                    provider: opt.provider,
                    tier: opt.tier,
                    modelId: opt.id,
                  });
                  setIsOpen(false);
                }}
                className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start space-x-2.5 ${
                  currentConfig.modelId === opt.id
                    ? 'bg-indigo-900/40 border border-indigo-500/50 text-white'
                    : 'hover:bg-slate-800/80 text-slate-300'
                }`}
              >
                <span className="text-base mt-0.5">{opt.icon}</span>
                <div className="space-y-0.5 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{opt.name}</span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                        opt.tier === 'light'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 line-clamp-1">{opt.recommendedFor}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2">
          <Cpu className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            AI Engine & Model Selection
          </h3>
        </div>
        <span className="text-[11px] text-slate-400 font-mono">
          OpenAI & Gemini Multi-Model Architecture
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {modelOptions.map((opt) => {
          const isSelected = currentConfig.modelId === opt.id;
          return (
            <div
              key={opt.id}
              onClick={() =>
                onChangeConfig({
                  provider: opt.provider,
                  tier: opt.tier,
                  modelId: opt.id,
                })
              }
              className={`cursor-pointer rounded-xl p-3.5 border transition-all flex flex-col justify-between space-y-2.5 ${
                isSelected
                  ? 'bg-gradient-to-br from-indigo-950/80 to-slate-900 border-indigo-500 ring-2 ring-indigo-500/30 shadow-lg'
                  : 'bg-slate-800/50 border-slate-700/60 hover:bg-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-lg">{opt.icon}</span>
                  <span
                    className={`text-[9px] font-extrabold px-2 py-0.5 rounded border ${
                      opt.tier === 'light'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                    }`}
                  >
                    {opt.badge}
                  </span>
                </div>

                <h4 className="text-xs font-bold text-white mt-1">{opt.name}</h4>
                <p className="text-[11px] text-slate-300 leading-relaxed">{opt.description}</p>
              </div>

              <div className="pt-2 border-t border-slate-700/50 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-indigo-300 flex items-center space-x-1">
                  {opt.tier === 'light' ? (
                    <Calendar className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Search className="w-3 h-3 text-purple-400" />
                  )}
                  <span className="line-clamp-1">{opt.recommendedFor}</span>
                </span>

                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
