export type KnowledgeNotebook = {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  kind: 'course' | 'custom';
  courseId?: string;
  createdAt: string;
};
export type HubSource = { id: string; name: string; kind: 'pdf' | 'text'; pages: string[]; warning?: string };
export type LocalSource = HubSource & { blob: Blob; notebookIds?: string[] };
export type HubCitation = { sourceId: string; name: string; page: number | null; quote: string };
export type Level = 'beginner' | 'academic' | 'advanced';
export type Tool = 'guide' | 'formulas' | 'cards' | 'quiz' | 'exam' | 'map' | 'notes' | 'path';
export type StudyItem = {
  id: string; title: string; text: string; citation: HubCitation;
  topic?: string; formula?: string; original?: string; question?: string; answer?: string;
  choices?: string[]; explanation?: string;
};
export type Material = {
  id: string; title: string; tool: Tool; items: StudyItem[]; edges?: { from: string; to: string; label: string }[];
  sourceIds: string[]; partial: boolean; settings?: Record<string, unknown>;
  notebookId?: string;
  exam?: { endsAt: number; answers: Record<string,string>; marked: string[]; index: number; submitted?: boolean; only?: string[]; reviews?: Record<string,ExamGrade> };
  review?: { index: number; order: string[]; ratings: Record<string, string> };
  quiz?: { index: number; answers: Record<string, string>; hearts: number; finished?: boolean; reward?: number };
};
export type ExamGrade = { score: number; feedback: string };
export type HubMessage = { id: string; role: 'user' | 'assistant'; text: string; supplement?: string; citations?: HubCitation[]; partial?: boolean; action?: string };
export type Thread = { id: string; title: string; messages: HubMessage[]; sources: { id: string; name: string }[]; notebookId?: string };
export type Note = { id: string; title: string; text: string; group: string; sources: string[]; notebookId?: string };
