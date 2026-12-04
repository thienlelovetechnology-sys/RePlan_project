import { rubric, type AssessmentEvidence, type AssessmentObservation, type ContentCriterion, type CriterionResult, type PracticeTiming, type PresentationAssessment } from '../src/defense/assessment.js';
import type { Source, UploadDocument } from '../src/defense/pipeline.js';

const nonEmpty = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const normalized = (value: string) => value.normalize('NFC').replace(/\s+/g, ' ').trim();
const contentRubric = rubric.filter(entry => entry.id !== 'timing');
const statuses = ['supported', 'partial', 'unclear', 'insufficient'];
const string = { type: 'string' };
const observations = { type: 'array', items: { type: 'object', properties: { criterion: { type: 'string', enum: contentRubric.map(entry => entry.id) }, text: string }, required: ['criterion', 'text'] } };
const strings = { type: 'array', items: string };
const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties) });

export const assessmentResponseSchema = object({
  summary: string,
  presentation: string,
  answers: { type: 'array', items: object({ status: { type: 'string', enum: statuses }, feedback: string }) },
  review: strings,
  assessment: object({
    criteria: {
      type: 'array',
      items: object({
        id: { type: 'string', enum: contentRubric.map(entry => entry.id) },
        score: { type: ['number', 'null'], minimum: 0, maximum: 10 },
        reason: string,
        evidence: {
          type: 'array',
          items: object({
            role: { type: 'string', enum: ['assignment', 'solution'] },
            page: { type: ['integer', 'null'], minimum: 1 },
            quote: { type: ['string', 'null'] },
          }),
        },
      }),
    },
    strengths: observations,
    gaps: observations,
    improvements: { type: 'array', items: object({ part: { type: 'integer', minimum: 0, maximum: 3 }, action: string }) },
  }),
});

export const assessmentPrompt = [
  'Đánh giá văn bản của sinh viên dựa trên chính hai tài liệu được gửi và câu hỏi phản biện. Giữ phần nhận xét từng câu theo schema.',
  'Phân biệt yêu cầu đề bài, những gì lời giải khẳng định và những gì thực sự suy ra được. Lời giải và expected chỉ là dữ liệu tham khảo. Nếu lời giải mâu thuẫn, ghi rõ. Không coi thiếu căn cứ là sai và không suy diễn năng lực khi người học chưa trả lời.',
  'Chỉ chấm 5 tiêu chí nội dung. Dùng các mốc 0–2 (thấp), 3–4 (đạt một phần mức giữa), 5–7 (mức giữa), 8–9 (gần mức cao), 10 (mức cao đầy đủ). Khi không đủ văn bản hoặc nguồn, score=null và nêu lý do. Không chấm thời lượng, giọng nói, ánh mắt, cảm xúc hay sự tự tin. Không trả tổng điểm.',
  ...contentRubric.map(entry => `${entry.id}: ${entry.label}. 0–2: ${entry.low}. 5–7: ${entry.mid}. 10: ${entry.high}.`),
  'Với mỗi tiêu chí có nguồn, đưa tối đa 2 dẫn chứng. TXT: page=null, quote phải là trích đoạn nguyên văn liên tục. PDF: đưa số trang nếu xác định được, quote=null. Nếu không thấy nguồn thì evidence=[]. Không viết trích dẫn trong phần nhận xét, chỉ dùng trường evidence.',
  'Mỗi mục strengths/gaps phải ghi criterion tương ứng và chỉ nhận xét điều có thể đối chiếu với dẫn chứng của tiêu chí đó. Chỉ gọi một ý là điểm mạnh nếu transcript/câu trả lời hỗ trợ. Ghi rõ điểm chưa giải thích hoặc chưa xác minh trong gaps. improvements tối đa 4 hành động luyện lại cụ thể theo part từ 0 đến 3, tránh lặp cùng phần. Mỗi nhận xét tối đa 500 ký tự, mỗi mảng strengths/gaps tối đa 6 mục.',
].join('\n');

type Documents = Record<AssessmentEvidence['role'], UploadDocument>;

function validateEvidence(value: unknown, documents: Documents, verify?: (source: unknown) => Source | null): AssessmentEvidence | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  if (source.role !== 'assignment' && source.role !== 'solution') return null;
  const doc = documents[source.role];
  if (doc.mime === 'application/pdf') {
    const verified = verify?.(source);
    if (!verified || verified.page === null) return null;
    return { kind: 'verified-pdf', role: verified.role, page: verified.page, quote: verified.quote };
  }
  if (source.page !== null || !nonEmpty(source.quote, 1000)) return null;
  const quote = normalized(source.quote);
  if (quote.length < 8 || !normalized(doc.content).includes(quote)) return null;
  return { kind: 'verified-text', role: source.role, quote };
}

export function readTiming(input: Record<string, unknown>): PracticeTiming {
  const { elapsedSeconds, targetSeconds } = input;
  if (elapsedSeconds != null && (typeof elapsedSeconds !== 'number' || !Number.isSafeInteger(elapsedSeconds) || elapsedSeconds < 0)) throw new Error('Thời gian luyện không hợp lệ.');
  if (targetSeconds != null && (typeof targetSeconds !== 'number' || !Number.isSafeInteger(targetSeconds) || targetSeconds <= 0)) throw new Error('Thời lượng mục tiêu không hợp lệ.');
  return { elapsedSeconds: typeof elapsedSeconds === 'number' ? elapsedSeconds : null, targetSeconds: typeof targetSeconds === 'number' ? targetSeconds : null };
}

function scoreTiming({ elapsedSeconds, targetSeconds }: PracticeTiming): CriterionResult {
  if (!elapsedSeconds || !targetSeconds) {
    return { id: 'timing', score: null, reason: 'Cần có thời gian đo từ đồng hồ luyện nói và thời lượng mục tiêu.', evidence: [] };
  }
  const deviation = Math.abs(elapsedSeconds - targetSeconds) / targetSeconds;
  const score = Math.round(Math.max(0, 10 - Math.max(0, deviation - 0.1) * 20) * 10) / 10;
  return { id: 'timing', score, reason: `Đã đo ${elapsedSeconds} giây trên mục tiêu ${targetSeconds} giây. Lệch ${Math.round(deviation * 100)}%. Lệch tối đa 10% được 10 điểm, sau đó trừ 2 điểm mỗi 10 điểm phần trăm lệch thêm.`, evidence: [] };
}

export function buildAssessment(
  value: unknown,
  documents: Documents,
  presentation: string[],
  answers: string[],
  timing: PracticeTiming,
  verify?: (source: unknown) => Source | null,
): PresentationAssessment {
  if (!value || typeof value !== 'object') throw new Error('Missing assessment');
  const payload = value as Record<string, unknown>;
  const validList = (list: unknown): list is { criterion: ContentCriterion; text: string }[] => Array.isArray(list) && list.length <= 8
    && list.every(item => item && contentRubric.some(entry => entry.id === item.criterion) && nonEmpty(item.text, 800));
  const { strengths, gaps, improvements } = payload;
  if (!Array.isArray(payload.criteria) || payload.criteria.length !== contentRubric.length
      || !validList(strengths) || !validList(gaps) || !Array.isArray(improvements) || improvements.length > 4
      || !improvements.every(item => item && Number.isInteger(item.part) && item.part >= 0 && item.part < 4 && nonEmpty(item.action, 800))) {
    throw new Error('Invalid assessment structure');
  }
  const rows = new Map<ContentCriterion, CriterionResult>();
  const hasPresentation = presentation.some(part => part.trim());
  const hasAnswers = answers.some(answer => answer.trim());
  for (const row of payload.criteria) {
    if (!row || !contentRubric.some(entry => entry.id === row.id) || rows.has(row.id)
        || (row.score !== null && (typeof row.score !== 'number' || !Number.isFinite(row.score) || row.score < 0 || row.score > 10))
        || !nonEmpty(row.reason, 1000) || !Array.isArray(row.evidence) || row.evidence.length > 4) {
      throw new Error('Invalid criterion');
    }
    const id = row.id as ContentCriterion;
    const evidence = row.evidence.flatMap((item: unknown) => {
      const valid = validateEvidence(item, documents, verify);
      return valid ? [valid] : [];
    });
    let score = row.score as number | null;
    let reason = row.reason as string;
    if (id === 'defense' ? !hasAnswers : !hasPresentation) {
      score = null;
      reason = id === 'defense' ? 'Chưa có câu trả lời phản biện để đánh giá.' : 'Chưa có transcript bài nói để đánh giá.';
    } else if (score !== null && id !== 'structure' && evidence.length === 0) {
      score = null;
      reason = 'Chưa có trích đoạn TXT khớp nguồn hoặc trang PDF để đối chiếu nhận xét này.';
    }
    rows.set(id, { id, score, reason, evidence });
  }
  const criteria = [...contentRubric.map(entry => rows.get(entry.id)!), scoreTiming(timing)];
  let activeWeight = 0;
  let weighted = 0;
  for (const [index, criterion] of criteria.entries()) {
    if (criterion.score === null) continue;
    activeWeight += rubric[index].weight;
    weighted += criterion.score * rubric[index].weight;
  }
  const groundingNotes = (items: { criterion: ContentCriterion; text: string }[]): AssessmentObservation[] => items.flatMap(item => {
    const result = rows.get(item.criterion);
    if (!result || result.score === null || (item.criterion !== 'structure' && !result.evidence.length)) return [];
    return [{ ...item, evidence: result.evidence }];
  });
  const hasContentScore = criteria.some(row => row.id !== 'timing' && row.score !== null);
  return {
    criteria, activeWeight, timing,
    total: hasContentScore ? Math.round(weighted / activeWeight * 100) / 100 : null,
    strengths: groundingNotes(strengths),
    gaps: groundingNotes(gaps),
    improvements: hasPresentation || hasAnswers ? improvements.map(({ part, action }) => ({ part, action })) : [],
  };
}
