import React from 'react';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { HelpTip } from '../ui/UiPrimitives';

interface DebtSummaryProps {
  debtCount: number;
  debtMinutes: number;
  overdueCount: number;
  activeRiskCount: number;
  onReview: () => void;
  onRecover: () => void;
  onOpenSchedule: () => void;
}

export const DebtSummary: React.FC<DebtSummaryProps> = ({
  debtCount,
  debtMinutes,
  overdueCount,
  activeRiskCount,
  onReview,
  onRecover,
  onOpenSchedule,
}) => {
  if (debtCount === 0) {
    if (overdueCount > 0) {
      return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-subtle p-3">
          <div className="flex items-center gap-2 min-w-0">
            <RotateCcw size={16} className="shrink-0 text-warning" aria-hidden="true" />
            <span className="text-sm font-semibold">{overdueCount} ca cần check-in</span>
            <HelpTip
              title="Xác nhận tiến độ"
              text="Đánh dấu đã học hoặc chưa học trong Schedule để RePlan cập nhật kế hoạch chính xác."
            />
          </div>
          <button
            type="button"
            onClick={onOpenSchedule}
            className="replan-button"
            data-size="sm"
          >
            Schedule <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-subtle p-3">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 size={16} className="shrink-0 text-success" aria-hidden="true" />
          <span className="text-sm font-semibold">
            {activeRiskCount > 0 ? `On track · ${activeRiskCount} signals` : 'On track'}
          </span>
        </div>
        <HelpTip
          title="Trạng thái kế hoạch"
          text={
            activeRiskCount > 0
              ? 'Chưa có bài tồn đọng. RePlan sẽ cảnh báo nếu lịch học bị quá tải.'
              : 'Không có bài học tồn đọng. Tập trung vào phiên học tiếp theo.'
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-lg border border-line bg-warning-bg p-3" aria-labelledby="debt-heading">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <RotateCcw size={16} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <h3 id="debt-heading" className="text-sm font-semibold">
              {debtCount} bài tồn ({debtMinutes} min)
            </h3>
            <button
              type="button"
              onClick={onReview}
              className="mt-0.5 text-xs font-semibold text-secondary underline underline-offset-2 hover:text-ink"
            >
              Xem lý do
            </button>
          </div>
        </div>
        <HelpTip
          title="Learning Debt"
          text="Các ca học bị lỡ sẽ được xếp lại hoặc chia nhỏ phù hợp với lịch rảnh của bạn."
        />
      </div>
      <button
        type="button"
        onClick={onRecover}
        className="replan-button w-full"
        data-size="sm"
        data-variant="primary"
      >
        <span>Recover plan</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>
    </div>
  );
};
