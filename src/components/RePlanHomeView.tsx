import React from 'react';
import {
  BookOpen,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  GitFork,
  CheckCircle2,
  Clock,
  Zap,
  ShieldAlert,
} from 'lucide-react';
import { StudentProfile } from '../types';

interface RePlanHomeViewProps {
  student: StudentProfile;
  coursesCount: number;
  scheduleCount: number;
  debtCount: number;
  onNavigateToLearn: () => void;
  onNavigateToSchedule: () => void;
  onNavigateToRecovery: () => void;
  onOpenLearningDebt: () => void;
}

export const RePlanHomeView: React.FC<RePlanHomeViewProps> = ({
  student,
  coursesCount,
  scheduleCount,
  debtCount,
  onNavigateToLearn,
  onNavigateToSchedule,
  onNavigateToRecovery,
  onOpenLearningDebt,
}) => {
  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto">
      {/* Top Greeting Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-3 relative z-10">
          <div className="flex items-center space-x-2.5">
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>AI Course Architect & Resilience System</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
            Chào buổi chiều, {student.name || 'Phú Đặng'} 👋
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            AI tự động xác định môn học và thiết lập **lộ trình từ A đến Z** dưới dạng bản đồ nơ-ron kiến thức. Quản lý tiến độ linh hoạt qua 3 phân vùng cốt lõi bên dưới.
          </p>
        </div>
      </div>

      {/* THE 3 PRIMARY FEATURE CARDS: HỌC | LỊCH TRÌNH | NỢ HỌC TẬP */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* CARD 1: HỌC (LEARN / ROADMAP) */}
        <div
          onClick={onNavigateToLearn}
          className="group cursor-pointer bg-gradient-to-b from-slate-900 to-indigo-950/40 border border-indigo-500/30 hover:border-indigo-500 rounded-3xl p-6 shadow-xl space-y-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-indigo-500/10"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                <GitFork className="w-6 h-6" />
              </div>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {coursesCount} Môn học
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-white group-hover:text-indigo-300 transition-colors">
                1. Học (Roadmap từ A-Z)
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Xem bản đồ mạng nơ-ron kiến thức toàn bộ khóa học từ A đến Z. Theo dõi các node lý thuyết và bài kiểm tra checkpoint.
              </p>
            </div>
          </div>

          <div className="w-full py-3 px-4 rounded-xl bg-indigo-600/20 group-hover:bg-indigo-600 border border-indigo-500/40 text-indigo-200 group-hover:text-white font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition shadow-md">
            <span>Truy cập Lộ trình</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* CARD 2: LỊCH TRÌNH (SCHEDULE) */}
        <div
          onClick={onNavigateToSchedule}
          className="group cursor-pointer bg-gradient-to-b from-slate-900 to-cyan-950/40 border border-cyan-500/30 hover:border-cyan-500 rounded-3xl p-6 shadow-xl space-y-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-cyan-500/10"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-600 group-hover:text-white transition-all">
                <Calendar className="w-6 h-6" />
              </div>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                {scheduleCount} Buổi học
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-white group-hover:text-cyan-300 transition-colors">
                2. Lịch trình (Schedule)
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Lịch học tổng hợp từ tất cả môn học. Đánh dấu [Đã học] hoặc [Chưa học] để hệ thống ghi nhận trạng thái thực tế.
              </p>
            </div>
          </div>

          <div className="w-full py-3 px-4 rounded-xl bg-cyan-600/20 group-hover:bg-cyan-600 border border-cyan-500/40 text-cyan-200 group-hover:text-white font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition shadow-md">
            <span>Xem Lịch trình</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* CARD 3: NỢ HỌC TẬP (LEARNING DEBT) */}
        <div
          onClick={onOpenLearningDebt}
          className="group cursor-pointer bg-gradient-to-b from-slate-900 to-amber-950/40 border border-amber-500/30 hover:border-amber-500 rounded-3xl p-6 shadow-xl space-y-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-amber-500/10"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center text-amber-400 group-hover:bg-amber-600 group-hover:text-slate-950 transition-all">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <span className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
                debtCount > 0
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}>
                {debtCount > 0 ? `${debtCount} Bài nợ` : 'Không có nợ'}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-white group-hover:text-amber-300 transition-colors">
                3. Nợ học tập (Debt)
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Quản lý các bài học bỏ dở do bận rộn hoặc mệt mỏi. Sử dụng thuật toán AI để tái phân bổ bù bài mà không gây kiệt sức.
              </p>
            </div>
          </div>

          <div className="w-full py-3 px-4 rounded-xl bg-amber-500/20 group-hover:bg-amber-400 border border-amber-500/40 text-amber-200 group-hover:text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition shadow-md">
            <span>Xử lý Nợ học tập</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* CARD 4: PHỤC HỒI KẾ HOẠCH */}
        <div
          onClick={onNavigateToRecovery}
          className="group cursor-pointer bg-gradient-to-b from-slate-900 to-purple-950/40 border border-purple-500/30 hover:border-purple-500 rounded-3xl p-6 shadow-xl space-y-6 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-purple-500/10"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition-all">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                AI RePlan
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-white group-hover:text-purple-300 transition-colors">
                4. Phục hồi kế hoạch
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Chẩn đoán ma sát, mô phỏng phương án và duyệt kế hoạch học mới khi tuần học bị lệch nhịp.
              </p>
            </div>
          </div>

          <div className="w-full py-3 px-4 rounded-xl bg-purple-600/20 group-hover:bg-purple-600 border border-purple-500/40 text-purple-200 group-hover:text-white font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition shadow-md">
            <span>Mở Recovery Wizard</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>
    </div>
  );
};
