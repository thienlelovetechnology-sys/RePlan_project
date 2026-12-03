import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Clock,
  Brain,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  Square,
  HelpCircle,
  Zap,
  RotateCcw,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Task, Course, LearningNode, RecoverySimulation, RecoveryStrategy } from '../types';

interface GuidedRecoveryWizardProps {
  tasks: Task[];
  courses: Course[];
  simulations: RecoverySimulation[];
  onApplyPlan: (approvedChangeIds: string[]) => Promise<void>;
  onNavigateToCalendar: () => void;
  onCloseWizard?: () => void;
}

export const GuidedRecoveryWizard: React.FC<GuidedRecoveryWizardProps> = ({
  tasks,
  courses,
  simulations,
  onApplyPlan,
  onNavigateToCalendar,
  onCloseWizard,
}) => {
  // 4-Step Guided Wizard State: 1 | 2 | 3 | 4
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1 State: Expand full analysis
  const [showFullAnalysis, setShowFullAnalysis] = useState(false);

  // Step 2 State: Friction Chips & Reflection
  const [selectedChips, setSelectedChips] = useState<string[]>([
    'Oversized session block',
    'Missing background knowledge',
  ]);
  const [reflectionText, setReflectionText] = useState(
    'Bài lab AWS VPC quá dài (150 phút), lại vướng phần Subnetting nên mình ngại bắt đầu.'
  );
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [aiHypothesisApproved, setAiHypothesisApproved] = useState(false);

  // Step 3 State: Selected Strategy & Option Comparison Toggle
  const [selectedStrategy, setSelectedStrategy] = useState<RecoveryStrategy>('BALANCED');
  const [showAllOptions, setShowAllOptions] = useState(false);

  // Step 4 State: Approved Plan Changes Checklist
  const activeSimulation =
    simulations.find((s) => s.strategy === selectedStrategy) || simulations[0];

  const [approvedChangeIds, setApprovedChangeIds] = useState<string[]>(
    activeSimulation ? activeSimulation.changes.map((c) => c.id) : []
  );
  const [expandedChangeId, setExpandedChangeId] = useState<string | null>(null);

  const [isApplying, setIsApplying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const highRiskTask = tasks.find((t) => t.id === 'task-vpc-lab') || tasks[0];
  const getCourse = (courseId: string) => courses.find((c) => c.id === courseId);

  const frictionOptions = [
    { id: 'Oversized session block', label: '⏳ Session quá dài (>90 phút)' },
    { id: 'Didn\'t know where to start', label: '❓ Chưa biết bắt đầu từ đâu' },
    { id: 'Missing background knowledge', label: '📚 Thiếu kiến thức nền (Subnetting)' },
    { id: 'Schedule changed', label: '🗓️ Lịch đột xuất / Bận việc khác' },
    { id: 'Low energy', label: '😴 Mệt mỏi & thiếu tập trung' },
  ];

  const toggleChip = (chipId: string) => {
    setSelectedChips((prev) =>
      prev.includes(chipId) ? prev.filter((c) => c !== chipId) : [...prev, chipId]
    );
  };

  const handleStep2Submit = async () => {
    setIsDiagnosing(true);
    // Simulate lightweight AI diagnosis call
    setTimeout(() => {
      setIsDiagnosing(false);
      setAiHypothesisApproved(true);
    }, 600);
  };

  const toggleChangeApproval = (id: string) => {
    setApprovedChangeIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApplyPlan(approvedChangeIds);
      setIsCompleted(true);
    } catch (err) {
      console.error('Failed to apply recovery plan', err);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-w-4xl mx-auto">
      {/* Step Indicator Header */}
      {!isCompleted && (
        <div className="space-y-4 border-b border-slate-800 pb-6">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>BƯỚC {currentStep} / 4</span>
            <span className="text-cyan-400 font-bold">
              {currentStep === 1 && '1. Xác định vị trí quá tải'}
              {currentStep === 2 && '2. Nguyên nhân vướng mắc'}
              {currentStep === 3 && '3. Kịch bản đề xuất'}
              {currentStep === 4 && '4. Duyệt thay đổi lịch'}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden flex">
            <div
              className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-full transition-all duration-300"
              style={{ width: `${(currentStep / 4) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* ==================== STEP 1: NEEDS ATTENTION ==================== */}
      {currentStep === 1 && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-slate-950 border border-rose-900/40 rounded-2xl p-6 space-y-4">
            <div className="flex items-start space-x-3">
              <div className="p-3 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-white">Tuần học của bạn đang cần lưu ý</h2>
                <p className="text-xs text-slate-300">
                  Tổng khối lượng học tập là <strong className="text-rose-400">11h 40m</strong>, vượt quá sức học thực tế (<strong className="text-emerald-400">7h 20m</strong>) khoảng <strong className="text-amber-400">+4h 20m</strong>.
                </p>
              </div>
            </div>

            {/* Main Bottleneck Task Card */}
            {highRiskTask && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: getCourse(highRiskTask.courseId)?.color || '#3B82F6' }}
                    >
                      {getCourse(highRiskTask.courseId)?.code}
                    </span>
                    <span className="text-xs font-bold text-white">{highRiskTask.title}</span>
                  </div>
                  <span className="text-xs text-rose-400 font-bold">Hạn nộp: Thứ Sáu (Friday)</span>
                </div>

                <div className="text-xs text-slate-300 space-y-1 bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                  <div className="font-bold text-slate-200">3 lý do cần ưu tiên xử lý:</div>
                  <ul className="list-disc list-inside space-y-1 text-slate-400">
                    <li>Khối lượng quá dài (150 phút continuous block) dễ gây mệt mỏi.</li>
                    <li>Vướng hổng kiến thức nền: Subnetting & CIDR notation.</li>
                    <li>Sát deadline nhưng chưa có khung giờ dự phòng.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Expandable Full Analysis */}
            <div>
              <button
                onClick={() => setShowFullAnalysis(!showFullAnalysis)}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-bold flex items-center space-x-1"
              >
                <span>{showFullAnalysis ? 'Ẩn phân tích chi tiết' : 'See full analysis (Xem phân tích chi tiết)'}</span>
                {showFullAnalysis ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showFullAnalysis && (
                <div className="mt-3 p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-2">
                  <p>• Historical Duration Variance: +25% delay on cloud lab tasks.</p>
                  <p>• Subnetting Mastery: 38% (Prerequisite knowledge gap detected).</p>
                  <p>• Scheduled Window: Wednesday evening (High fatigue period after classes).</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs flex items-center space-x-2 shadow-lg transition active:scale-95"
            >
              <span>Tiếp tục (Chẩn đoán nguyên nhân)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 2: WHAT GOT IN THE WAY ==================== */}
      {currentStep === 2 && (
        <div className="space-y-6 animate-fade-in">
          <div className="space-y-2">
            <h2 className="text-lg font-extrabold text-white">Điều gì khiến bài tập này gặp khó khăn?</h2>
            <p className="text-xs text-slate-400">
              Chọn các yếu tố bạn gặp phải để AI đề xuất kịch bản phục hồi chính xác nhất.
            </p>
          </div>

          {/* Friction Selectable Chips */}
          <div className="flex flex-wrap gap-2.5">
            {frictionOptions.map((opt) => {
              const isSelected = selectedChips.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  onClick={() => toggleChip(opt.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Optional Reflection Input */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Ghi chú bổ sung (Tùy chọn)</label>
            <textarea
              rows={2}
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              placeholder="e.g. Tối qua mình định làm nhưng thấy mệt quá..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* AI Hypothesis Card after submitting */}
          {aiHypothesisApproved ? (
            <div className="bg-slate-950 border border-indigo-900/40 rounded-2xl p-4 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-indigo-300">
                <Brain className="w-4 h-4 text-indigo-400" />
                <span>AI tìm thấy 2 nguyên nhân cốt lõi:</span>
              </div>
              <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside">
                <li>Bài lab 150 phút quá dài → Cần chia nhỏ thành 2 buổi 60 phút.</li>
                <li>Vướng Subnetting CIDR → Cần 20 phút ôn tập kiến thức nền trước khi làm bài.</li>
              </ul>
            </div>
          ) : (
            <button
              onClick={handleStep2Submit}
              disabled={isDiagnosing}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 font-bold text-xs flex items-center justify-center space-x-2 transition"
            >
              {isDiagnosing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                  <span>Đang phân tích nguyên nhân...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Xác nhận nguyên nhân & Đề xuất kịch bản</span>
                </>
              )}
            </button>
          )}

          <div className="flex justify-between items-center">
            <button
              onClick={() => setCurrentStep(1)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition"
            >
              ← Quay lại
            </button>
            <button
              onClick={() => setCurrentStep(3)}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs flex items-center space-x-2 shadow-lg transition active:scale-95"
            >
              <span>Tiếp tục (Xem Kịch bản đề xuất)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 3: RECOMMENDED RECOVERY PLAN ==================== */}
      {currentStep === 3 && (
        <div className="space-y-6 animate-fade-in">
          <div className="space-y-2">
            <span className="text-xs bg-emerald-950 text-emerald-300 border border-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
              KỊCH BẢN ĐỀ XUẤT HÀNG ĐẦU
            </span>
            <h2 className="text-xl font-extrabold text-white">Kịch bản Cân bằng (Balanced Recovery)</h2>
          </div>

          {/* Primary Recommended Plan Card */}
          <div className="bg-slate-950 border-2 border-indigo-500 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="space-y-2">
              <h3 className="text-sm font-extrabold text-indigo-300">Vì sao giải pháp này tối ưu nhất:</h3>
              <ul className="text-xs text-slate-200 space-y-2 list-disc list-inside">
                <li>Bảo vệ an toàn <strong>deadline Thứ Sáu</strong> không bị trễ nộp.</li>
                <li>Duy trì <strong>2 giờ nghỉ ngơi dự phòng (Protected Buffer)</strong> vào tối Thứ Sáu.</li>
                <li>Bổ sung <strong>20 phút Ôn tập Subnetting</strong> trước khi bắt đầu bài lab.</li>
                <li>Chia nhỏ bài lab 150 phút thành <strong>2 phiên học tập 60 phút</strong> nhẹ nhàng.</li>
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                onClick={() => {
                  setSelectedStrategy('BALANCED');
                  setCurrentStep(4);
                }}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg transition active:scale-95"
              >
                Áp dụng kịch bản này (Use this plan)
              </button>

              <button
                onClick={() => setShowAllOptions(!showAllOptions)}
                className="text-xs text-slate-400 hover:text-white underline font-bold"
              >
                {showAllOptions ? 'Ẩn các lựa chọn khác' : 'So sánh các kịch bản khác (Compare options)'}
              </button>
            </div>
          </div>

          {/* Optional 3-Way Strategy Comparison */}
          {showAllOptions && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
              {simulations.map((sim) => (
                <div
                  key={sim.strategy}
                  onClick={() => setSelectedStrategy(sim.strategy)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-3 ${
                    selectedStrategy === sim.strategy
                      ? 'bg-indigo-950/40 border-indigo-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="font-extrabold text-xs text-white">{sim.strategyName}</div>
                  <p className="text-[11px] leading-relaxed">{sim.tradeoffSummary}</p>
                  <div className="text-[10px] font-mono text-cyan-400">Buffer: +{sim.protectedBufferMinutes}m</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between items-center">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition"
            >
              ← Quay lại
            </button>
            <button
              onClick={() => setCurrentStep(4)}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs flex items-center space-x-2 shadow-lg transition active:scale-95"
            >
              <span>Xem thay đổi cụ thể (Review Changes)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 4: REVIEW CHANGES & APPLY ==================== */}
      {currentStep === 4 && !isCompleted && (
        <div className="space-y-6 animate-fade-in">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-white">Duyệt danh sách thay đổi ({activeSimulation?.changes.length || 0} mục)</h2>
            <p className="text-xs text-slate-400">
              Tích chọn những điều chỉnh bạn muốn đưa vào Google Calendar.
            </p>
          </div>

          {/* Plan Diff Checklist */}
          <div className="space-y-3">
            {activeSimulation?.changes.map((change) => {
              const isChecked = approvedChangeIds.includes(change.id);
              const isExpanded = expandedChangeId === change.id;

              return (
                <div
                  key={change.id}
                  className={`p-4 rounded-2xl border transition-all space-y-2 ${
                    isChecked
                      ? 'bg-slate-950 border-indigo-500/60'
                      : 'bg-slate-950/40 border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <button
                      onClick={() => toggleChangeApproval(change.id)}
                      className="flex items-start space-x-3 text-left"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-xs font-extrabold text-white">{change.description}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {change.proposedTimeSlot}
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => setExpandedChangeId(isExpanded ? null : change.id)}
                      className="text-[11px] text-cyan-400 font-bold hover:underline"
                    >
                      {isExpanded ? 'Thu gọn' : 'Why? (Lý do)'}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="p-3 bg-slate-900 rounded-xl text-xs text-slate-300 space-y-1 border border-slate-800">
                      <div className="font-bold text-indigo-300">Giải thích từ AI Coach:</div>
                      <p>{change.reasoning}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              onClick={() => setCurrentStep(3)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition"
            >
              ← Quay lại
            </button>
            <button
              onClick={handleApply}
              disabled={isApplying || approvedChangeIds.length === 0}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg transition active:scale-95 disabled:opacity-50"
            >
              {isApplying ? 'Đang cập nhật lịch...' : `Xác nhận áp dụng ${approvedChangeIds.length} thay đổi`}
            </button>
          </div>
        </div>
      )}

      {/* ==================== COMPLETED SCREEN ==================== */}
      {isCompleted && (
        <div className="py-8 text-center space-y-5 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto text-3xl">
            🎉
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-white">Tuần học của bạn đã được cập nhật!</h2>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              Đã cập nhật thành công các phiên học mới vào thời khóa biểu. Khung giờ nghỉ ngơi tối Thứ Sáu của bạn đã được bảo vệ an toàn.
            </p>
          </div>

          <div className="flex justify-center space-x-3 pt-2">
            <button
              onClick={onNavigateToCalendar}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-lg transition active:scale-95"
            >
              Xem thời khóa biểu mới (View Calendar)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
