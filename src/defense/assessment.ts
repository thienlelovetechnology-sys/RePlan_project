export const rubric = [
  { id: 'accuracy', label: 'Độ chính xác so với tài liệu', weight: 30, low: 'Có sai lệch trọng yếu', mid: 'Phần lớn khớp, còn điểm thiếu căn cứ', high: 'Các ý chính khớp và được đối chiếu rõ' },
  { id: 'coverage', label: 'Mức độ đầy đủ', weight: 20, low: 'Bỏ sót nhiều yêu cầu chính', mid: 'Đủ ý chính, thiếu một số chi tiết', high: 'Bao quát yêu cầu và các ý chính' },
  { id: 'method', label: 'Giải thích phương pháp', weight: 20, low: 'Chỉ nêu bước hoặc công thức', mid: 'Giải thích được phần lớn các bước', high: 'Lý giải lựa chọn, điều kiện và từng bước' },
  { id: 'structure', label: 'Cấu trúc và tính logic', weight: 15, low: 'Khó theo dõi lập luận', mid: 'Có trình tự, còn đoạn chuyển ý chưa rõ', high: 'Trình tự mạch lạc, kết luận nối với mục tiêu' },
  { id: 'defense', label: 'Trả lời phản biện', weight: 10, low: 'Lệch câu hỏi hoặc thiếu lý do chính', mid: 'Trả lời đúng trọng tâm, còn thiếu giải thích', high: 'Trả lời rõ, giải thích và đối chiếu nguồn' },
  { id: 'timing', label: 'Quản lý thời gian', weight: 5 },
] as const;

export type Criterion = typeof rubric[number]['id'];
export type ContentCriterion = Exclude<Criterion, 'timing'>;

export type AssessmentEvidence =
  | { kind: 'verified-text'; role: 'assignment' | 'solution'; quote: string }
  | { kind: 'verified-pdf'; role: 'assignment' | 'solution'; page: number; quote: string };

export type CriterionResult = {
  id: Criterion;
  score: number | null;
  reason: string;
  evidence: AssessmentEvidence[];
};

export type AssessmentObservation = { criterion: ContentCriterion; text: string; evidence: AssessmentEvidence[] };

export type PracticeTiming = { elapsedSeconds: number | null; targetSeconds: number | null };

export type PresentationAssessment = {
  criteria: CriterionResult[];
  total: number | null;
  activeWeight: number;
  timing: PracticeTiming;
  strengths: AssessmentObservation[];
  gaps: AssessmentObservation[];
  improvements: { part: number; action: string }[];
};

export const scoreText = (score: number | null) => score === null
  ? 'N/A'
  : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(score);

export function assessmentLevel(score: number | null) {
  if (score === null) return 'Chưa đủ dữ liệu';
  if (score >= 9) return 'Thành thạo';
  if (score >= 7) return 'Vững';
  if (score >= 5) return 'Đang phát triển';
  return 'Cần luyện thêm';
}
