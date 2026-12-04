import type { DefensePlan, Source, UploadDocument } from './pipeline.js';

export type PanelStyle = 'supportive' | 'standard' | 'strict';
export type DefenseLevel = 1 | 2 | 3;
export type DefenseOptions = { style: PanelStyle; level: DefenseLevel };
export type DefenseDocuments = Record<Source['role'], UploadDocument>;

export const panelStyles = {
  supportive: 'Giảng viên hỗ trợ',
  standard: 'Giảng viên tiêu chuẩn',
  strict: 'Hội đồng nghiêm khắc',
};
export const defenseLevels = { 1: 'Understand', 2: 'Explain', 3: 'Defend' };

export const requirementStatuses = {
  met: 'Đã đáp ứng',
  partial: 'Đáp ứng một phần',
  unmet: 'Chưa đáp ứng',
  contradiction: 'Có dấu hiệu mâu thuẫn',
  insufficient: 'Chưa đủ bằng chứng',
};

export type AnalysisPoint = { text: string; source: Source | null };
export type Requirement = {
  id: string;
  text: string;
  status: keyof typeof requirementStatuses;
  reason: string;
  assignmentSource: Source | null;
  solutionSource: Source | null;
};

export type AssignmentAnalysis = {
  plan: DefensePlan;
  assignment: Record<'goal' | 'requirements' | 'conditions' | 'constraints' | 'expected', AnalysisPoint>;
  solution: Record<'method' | 'formulas' | 'steps' | 'reasoning' | 'result', AnalysisPoint>;
  requirements: Requirement[];
  limitations: string[];
};

export type GroundedQuestion = {
  questionId: string;
  question: string;
  sourceDocument: string;
  sourceRole: 'ASSIGNMENT' | 'SOLUTION';
  page: number | null;
  evidence: string;
  expectedAnswer: string;
  concept: string;
  difficulty: DefenseLevel;
  relatedRequirementId: string | null;
  hint?: string;
};

export type DefenseTurn = {
  status: 'supported' | 'partial' | 'unclear' | 'insufficient';
  feedback: string;
  correct: string[];
  missing: string[];
  contradictions: string[];
  evidence: Source | null;
  followUp: GroundedQuestion | null;
};

export function questionSource(question: GroundedQuestion): Source {
  return { role: question.sourceRole === 'ASSIGNMENT' ? 'assignment' : 'solution', page: question.page, quote: question.evidence };
}
