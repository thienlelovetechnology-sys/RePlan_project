import React, { useState, useEffect } from 'react';
import {
  Brain,
  Award,
  AlertTriangle,
  Zap,
  TrendingUp,
  CheckCircle2,
  Clock,
  BookOpen,
  Sparkles,
  Plus,
  RefreshCw,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { ConceptMasteryItem, StudentStateSnapshot, ModelAdaptationLog, Task } from '../types';

interface LearningStateModuleViewProps {
  onNavigateToCalendar?: () => void;
  onAddTask?: (task: Partial<Task>) => void;
}

export const LearningStateModuleView: React.FC<LearningStateModuleViewProps> = ({
  onNavigateToCalendar,
  onAddTask,
}) => {
  const [concepts, setConcepts] = useState<ConceptMasteryItem[]>([]);
  const [studentXp, setStudentXp] = useState(420);
  const [logs, setLogs] = useState<ModelAdaptationLog[]>([]);
  const [bridgeAdded, setBridgeAdded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch concept mastery & model adaptation logs
  const fetchData = async () => {
    try {
      const [masteryRes, stateRes] = await Promise.all([
        fetch('/api/v1/knowledge/mastery'),
        fetch('/api/v1/state'),
      ]);

      if (masteryRes.ok) {
        const data = await masteryRes.json();
        setConcepts(data.concepts || []);
        setStudentXp(data.studentXp || 420);
      }

      if (stateRes.ok) {
        const data = await stateRes.json();
        setLogs(data.adaptationLogs || []);
      }
    } catch (err) {
      console.warn('Failed to load learning state data', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle adding a 20-minute Prerequisite Bridge study block
  const handleAddPrerequisiteBridge = async (conceptName: string) => {
    setIsLoading(true);
    try {
      const bridgeTask: Partial<Task> = {
        title: `Ôn tập nền tảng: ${conceptName}`,
        description: `Phiên học nhanh 20 phút để bổ sung lỗ hổng kiến thức trước bài lab AWS VPC Architecture.`,
        estimatedMinutes: 20,
        priority: 'HIGH',
        isOptional: false,
      };

      const res = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bridgeTask),
      });

      if (res.ok) {
        setBridgeAdded(true);
        if (onAddTask) onAddTask(bridgeTask);
        await fetchData();
      }
    } catch (err) {
      console.error('Failed to add Prerequisite Bridge', err);
    } finally {
      setIsLoading(false);
    }
  };

  const needsReviewCount = concepts.filter((c) => c.masteryLevel < 0.5).length;
  const learningCount = concepts.filter((c) => c.masteryLevel >= 0.5 && c.masteryLevel < 0.75).length;
  const strongCount = concepts.filter((c) => c.masteryLevel >= 0.75).length;

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      {/* Top Banner: Progress & Knowledge Gaps Header */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950/60 to-slate-900 border border-purple-900/40 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-purple-400" />
              <span>Progress & Knowledge Profile</span>
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">
            Tiến độ Học tập & Lỗ hổng Kiến thức
          </h1>
          <p className="text-xs text-slate-300 max-w-xl">
            Theo dõi mức độ làm chủ các khái niệm, phát hiện các điểm kiến thức cần củng cố và tối ưu lịch học dựa trên thói quen cá nhân.
          </p>
        </div>

        <div className="bg-slate-950 px-4 py-2.5 rounded-2xl border border-slate-800 flex items-center space-x-3">
          <Award className="w-6 h-6 text-amber-400" />
          <div>
            <div className="text-xs text-slate-400 font-bold">Tổng điểm XP</div>
            <div className="text-base font-extrabold text-amber-300">{studentXp} XP</div>
          </div>
        </div>
      </div>

      {/* Mastery Level Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 space-y-1">
          <div className="text-xs font-bold text-slate-400">Vững vàng (Strong / Mastered)</div>
          <div className="text-2xl font-black text-emerald-400">{strongCount} khái niệm</div>
          <div className="text-[11px] text-slate-500">Đã đạt độ hiểu sâu trên 75%</div>
        </div>

        <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-4 space-y-1">
          <div className="text-xs font-bold text-slate-400">Đang học (Learning)</div>
          <div className="text-2xl font-black text-cyan-400">{learningCount} khái niệm</div>
          <div className="text-[11px] text-slate-500">Đang củng cố qua bài tập</div>
        </div>

        <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-4 space-y-1">
          <div className="text-xs font-bold text-slate-400">Cần ôn tập (Needs Review)</div>
          <div className="text-2xl font-black text-rose-400">{needsReviewCount} khái niệm</div>
          <div className="text-[11px] text-rose-400 font-semibold">Cần bổ sung trước thi cử</div>
        </div>
      </div>

      {/* Main Knowledge Gap Alert Card */}
      {concepts.some((c) => c.masteryLevel < 0.5) && (
        <div className="bg-slate-900 border-2 border-amber-500/40 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-950 border border-amber-800 px-2 py-0.5 rounded">
                  Lỗ hổng kiến thức ưu tiên (Priority Gap)
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Subnetting & CIDR Notation (Chỉ đạt 38% làm chủ)
                </h3>
              </div>
            </div>

            {bridgeAdded ? (
              <div className="flex items-center space-x-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-3 py-1.5 rounded-xl text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Đã thêm lịch ôn tập 20m</span>
              </div>
            ) : (
              <button
                onClick={() => handleAddPrerequisiteBridge('Subnetting & CIDR')}
                disabled={isLoading}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center space-x-2 shadow-lg transition active:scale-95 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{isLoading ? 'Đang thêm...' : 'Thêm buổi ôn tập 20m'}</span>
              </button>
            )}
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Khái niệm này là điều kiện tiên quyết bắt buộc cho bài lab <strong>AWS VPC Architecture Lab</strong>. Việc củng cố 20 phút trước khi bắt đầu bài lab sẽ giúp bạn giảm 80% áp lực và tránh hoãn làm bài.
          </p>
        </div>
      )}

      {/* Concept Mastery List */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-400" />
          <span>Chi tiết mức độ làm chủ khái niệm ({concepts.length})</span>
        </h3>

        <div className="space-y-3">
          {concepts.map((c) => {
            const pct = Math.round(c.masteryLevel * 100);
            return (
              <div
                key={c.conceptId}
                className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-white">{c.conceptName}</span>
                    <span className="text-[10px] text-slate-500 font-mono">({c.courseCode})</span>
                  </div>
                  <div className="w-48 bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pct < 50 ? 'bg-rose-500' : pct < 75 ? 'bg-cyan-500' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-200">{pct}% Làm chủ</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {pct < 50 ? 'Needs Review' : pct < 75 ? 'Learning' : 'Strong'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
