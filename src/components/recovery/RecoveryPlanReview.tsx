import React from 'react';
import { ArrowLeft, CalendarCheck, CheckCircle2, Clock3, Loader2, Sparkles } from 'lucide-react';
import { LearningDebtItem } from '../../types';
import { DEBT_REASON_LABELS } from '../../utils/workflowLabels';
import { HelpTip } from '../ui/UiPrimitives';

interface RecoveryPlanReviewProps {
  debtItems: LearningDebtItem[];
  isApplying: boolean;
  onBack: () => void;
  onApply: (intensity: 'LIGHT' | 'BALANCED' | 'INTENSIVE') => Promise<boolean>;
}

export const RecoveryPlanReview: React.FC<RecoveryPlanReviewProps> = ({ debtItems, isApplying, onBack, onApply }) => {
  const totalMinutes = debtItems.reduce((sum, item) => sum + item.minutes, 0);
  const recommendationFor = (reason: LearningDebtItem['reason']) => {
    if (reason === 'TOO_DIFFICULT' || reason === 'MISSING_KNOWLEDGE') return 'Chia nhỏ kiến thức nền & bài tập hướng dẫn.';
    if (reason === 'TOO_TIRED') return 'Rút ngắn thời lượng và dời sang khung giờ tỉnh táo.';
    if (reason === 'FORGOT') return 'Thêm bước ôn nhanh 10 phút trước khi học tiếp.';
    if (reason === 'NO_TIME' || reason === 'SCHEDULE_CHANGED') return 'Dời sang khung giờ rảnh gần nhất.';
    return 'Xếp lại ca gọn hơn hoặc bỏ qua nếu không bắt buộc.';
  };

  return (
    <div className="recovery-workspace" data-testid="recovery-plan-review">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="replan-button" data-size="sm" data-variant="quiet">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to today</span>
        </button>
        <HelpTip
          title="Cách RePlan điều chỉnh"
          text="Mọi thay đổi chỉ áp dụng khi bạn bấm duyệt."
          items={[
            'Bài khó/thiếu nền → Chia nhỏ',
            'Mệt → Rút ngắn ca học',
            'Quên → Thêm bước ôn nhanh',
            'Bận → Dời sang giờ rảnh',
          ]}
        />
      </div>

      <header className="recovery-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1>Recovery plan</h1>
          <span className="replan-badge font-semibold">
            {debtItems.length} mục · {totalMinutes} min
          </span>
        </div>
      </header>

      <section className="recovery-layout">
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-secondary">1. Danh sách ca chưa xong</h2>
          {debtItems.map((item) => (
            <article key={item.id} className="replan-panel p-3.5">
              <div className="flex items-start gap-3">
                <Clock3 size={17} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">{item.nodeTitle}</h3>
                    <span className="text-xs font-medium text-secondary">{item.minutes} min</span>
                  </div>
                  <p className="mt-0.5 text-xs text-secondary">{item.courseTitle} · {DEBT_REASON_LABELS[item.reason]}</p>
                  <p className="mt-1.5 text-xs font-medium text-primary">→ {recommendationFor(item.reason)}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="recovery-approval">
          <h2 className="text-sm font-semibold text-ink">2. Xác nhận cập nhật lịch</h2>
          <ul className="mt-3 space-y-2 text-xs text-secondary">
            <li className="flex items-center gap-2"><CheckCircle2 size={14} className="shrink-0 text-success" aria-hidden="true" />Dời các ca lỡ</li>
            <li className="flex items-center gap-2"><CheckCircle2 size={14} className="shrink-0 text-success" aria-hidden="true" />Giữ nguyên giờ nghỉ</li>
            <li className="flex items-center gap-2"><CalendarCheck size={14} className="shrink-0 text-primary" aria-hidden="true" />Chỉ đổi sau khi bấm duyệt</li>
          </ul>
          <button
            type="button"
            onClick={() => onApply('BALANCED')}
            disabled={isApplying || debtItems.length === 0}
            data-variant="primary"
            className="replan-button mt-4 w-full"
          >
            {isApplying ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
            <span>{isApplying ? 'Updating…' : 'Apply recovery plan'}</span>
          </button>
          <button type="button" onClick={onBack} disabled={isApplying} className="replan-button mt-2 w-full" data-variant="quiet" data-size="sm">
            Để sau
          </button>
        </aside>
      </section>
    </div>
  );
};
