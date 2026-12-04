import { randomUUID } from 'node:crypto';
import { defenseLevels, questionSource, requirementStatuses } from '../src/defense/assignmentDefense.js';
import type { AnalysisPoint, AssignmentAnalysis, DefenseDocuments, DefenseLevel, DefenseOptions, DefenseTurn, GroundedQuestion, Requirement } from '../src/defense/assignmentDefense.js';
import type { GuideStep, Source } from '../src/defense/pipeline.js';
import type { Grounding } from './defenseGrounding.js';

export type RunDefenseModel = (instructions: string, parts: { text: string }[], schema?: unknown) => Promise<any>;
const text = (value: unknown, limit = 1000): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
const roles = ['ASSIGNMENT', 'SOLUTION'];
const styles = {
  supportive: 'Giọng giảng viên hỗ trợ, rõ ràng, câu hỏi dễ tiếp cận, soạn gợi ý ngắn không tiết lộ đáp án.',
  standard: 'Giọng giảng viên tiêu chuẩn, cân bằng giữa hiểu bài và lập luận, không cung cấp gợi ý.',
  strict: 'Giọng hội đồng nghiêm khắc nhưng tôn trọng, yêu cầu giải thích điều kiện và chứng minh bằng trích đoạn, không cung cấp gợi ý.',
};
const levels = {
  1: 'Kiểm tra ý nghĩa công thức, thuật ngữ, khái niệm trong bài làm.',
  2: 'Hỏi lý do chọn phương pháp và mối liên hệ giữa các bước.',
  3: 'Hỏi giả định, điều kiện áp dụng, tính nhất quán và mức độ đáp ứng đề bài.',
};

export function readOptions(input: any): DefenseOptions {
  if (!input || typeof input.style !== 'string' || !Object.hasOwn(styles, input.style) || ![1, 2, 3].includes(input.level)) throw new Error('Phong cách hoặc cấp độ phản biện không hợp lệ.');
  return { style: input.style, level: input.level };
}

const settings = ({ style, level }: DefenseOptions) => `${styles[style]} Cấp độ ${level} — ${defenseLevels[level]}. ${levels[level]}`;
const sourceShape = '{"role":"assignment|solution","page":null,"quote":"trích nguyên văn liên tục"}';
const pointShape = `{"text":"...","source":${sourceShape}}`;
const requirementShape = `{"id":"R1","text":"...","status":"met|partial|unmet|contradiction|insufficient","reason":"...","assignmentSource":${sourceShape},"solutionSource":${sourceShape}}`;
const questionShape = '{"question":"...","sourceRole":"ASSIGNMENT|SOLUTION","page":null,"evidence":"...","expectedAnswer":"...","concept":"...","relatedRequirementId":null,"hint":null}';

const jsonString = { type: 'string' };
const nullableString = { type: ['string', 'null'] };
const jsonObject = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties) });
const questionSchema = jsonObject({
  question: jsonString, sourceRole: { type: 'string', enum: roles },
  page: { type: ['integer', 'null'] }, evidence: jsonString, expectedAnswer: jsonString, concept: jsonString,
  relatedRequirementId: nullableString, hint: nullableString,
});
const questionsSchema = jsonObject({ questions: { type: 'array', items: questionSchema } });
const excerptQuestionSchema = jsonObject({ questions: { type: 'array', items: jsonObject({
  excerptId: { type: 'integer' }, question: jsonString, expectedAnswer: jsonString, concept: jsonString,
  relatedRequirementId: nullableString, hint: nullableString,
}) } });
const verificationSchema = jsonObject({ checks: {
  type: 'array', items: jsonObject({ id: { type: 'integer' }, supported: { type: 'boolean' } }),
} });
const textList = { type: 'array', items: jsonString };
const turnSchema = jsonObject({
  status: { type: 'string', enum: ['supported', 'partial', 'unclear', 'insufficient'] },
  feedback: jsonString, correct: textList, missing: textList, contradictions: textList,
  followUp: { ...questionSchema, type: ['object', 'null'] },
});

export async function analyzeAssignment(run: RunDefenseModel, system: string, grounding: Grounding, options: DefenseOptions): Promise<AssignmentAnalysis> {
  const result = await run(system, [...grounding.parts, { text: `Phân tích riêng từng nguồn, đối chiếu từng yêu cầu. Không mặc định lời giải đúng. ${settings(options)}. Trả JSON:
  {"topic":"...","notes":"...","assignment":{"goal":${pointShape},"requirements":${pointShape},"conditions":${pointShape},"constraints":${pointShape},"expected":${pointShape}},"solution":{"method":${pointShape},"formulas":${pointShape},"steps":${pointShape},"reasoning":${pointShape},"result":${pointShape}},"requirements":[${requirementShape}],"steps":[{"title":"...","goal":"...","cue":"...","example":"...","source":${sourceShape}}]}.
  Tạo đúng 4 phần Mở đầu / Phương pháp / Thực hiện / Kết luận. Nếu thiếu dữ liệu, source=null, không bịa. Giữ id yêu cầu dạng R1…R12. Tiêu đề 200 ký tự, các đoạn khác tối đa 1000 ký tự. Không đặt câu hỏi phản biện ở lượt này.` }]);
  if (!result || !text(result.topic, 300) || typeof result.notes !== 'string' || result.notes.length > 3000
      || !Array.isArray(result.steps) || result.steps.length !== 4 || !Array.isArray(result.requirements) || result.requirements.length > 12
      || !result.assignment || !result.solution) throw new Error('Phân tích không đúng cấu trúc.');
  const mapPoints = <K extends string>(keys: readonly K[], role: Source['role']): Record<K, AnalysisPoint> =>
    Object.fromEntries(keys.map(key => {
      const point = result[role][key];
      const source = grounding.verified(point?.source, role);
      return [key, { text: source && text(point?.text) ? point.text : 'Chưa đủ căn cứ từ tài liệu.', source }];
    })) as Record<K, AnalysisPoint>;

  const requirements: Requirement[] = [];
  const ids = new Set<string>();
  for (const item of result.requirements) {
    if (!item || typeof item.id !== 'string' || !/^R(?:[1-9]|1[0-2])$/.test(item.id) || ids.has(item.id)) continue;
    const assignmentSource = grounding.verified(item.assignmentSource, 'assignment');
    if (!assignmentSource) continue;
    ids.add(item.id);
    const solutionSource = grounding.verified(item.solutionSource, 'solution');
    const status = solutionSource && Object.hasOwn(requirementStatuses, item.status) ? item.status : 'insufficient';
    requirements.push({
      id: item.id, text: text(item.text) ? item.text : assignmentSource.quote, status,
      reason: status !== 'insufficient' && text(item.reason) ? item.reason : 'Chưa tìm được căn cứ đủ rõ trong lời giải để xác minh yêu cầu.',
      assignmentSource, solutionSource,
    });
  }

  const steps: GuideStep[] = result.steps.map((item: any, index: number) => {
    if (!item || !text(item.title, 200) || !text(item.goal) || !text(item.cue) || !text(item.example)) throw new Error('Dàn ý không hợp lệ.');
    const source = grounding.verified(item.source);
    return source ? { title: item.title, goal: item.goal, cue: item.cue, example: item.example, source } : {
      title: ['Mở đầu', 'Phương pháp', 'Thực hiện', 'Kết luận'][index],
      goal: 'Trình bày phần này bằng nội dung có thể đối chiếu trong tài liệu.',
      cue: 'Bạn có thể chỉ ra đoạn nào trong bài làm hỗ trợ ý mình sắp nói?',
      example: 'Chưa đủ bằng chứng để tạo lời nói mẫu cho phần này.',
      source: null,
    };
  });
  return {
    plan: { topic: result.topic, notes: result.notes, steps, questions: [] },
    assignment: mapPoints(['goal', 'requirements', 'conditions', 'constraints', 'expected'], 'assignment'),
    solution: mapPoints(['method', 'formulas', 'steps', 'reasoning', 'result'], 'solution'),
    requirements, limitations: grounding.limitations,
  };
}

function groundedQuestion(input: any, grounding: Grounding, documents: DefenseDocuments, options: DefenseOptions, requirementIds: string[]): GroundedQuestion | null {
  if (!input || !roles.includes(input.sourceRole) || !text(input.question, 700) || !text(input.expectedAnswer)
      || !text(input.concept, 180)) return null;
  const role = input.sourceRole === 'ASSIGNMENT' ? 'assignment' : 'solution';
  const ref = grounding.verified({ role, page: input.page, quote: input.evidence });
  if (!ref) return null;
  return {
    questionId: randomUUID(), question: input.question, sourceDocument: documents[role].name,
    sourceRole: input.sourceRole, page: ref.page, evidence: ref.quote, expectedAnswer: input.expectedAnswer,
    concept: input.concept, difficulty: options.level,
    relatedRequirementId: requirementIds.includes(input.relatedRequirementId) ? input.relatedRequirementId : null,
    ...(options.style === 'supportive' && text(input.hint, 300) ? { hint: input.hint } : {}),
  };
}

async function verifySemantics(run: RunDefenseModel, system: string, questions: GroundedQuestion[]) {
  if (!questions.length) return questions;
  const checked = await run(system, [
    { text: 'Kiểm định độc lập chỉ dựa vào trích đoạn được cung cấp. Chỉ supported=true nếu câu hỏi phù hợp với đoạn trích và mọi ý trọng yếu của đáp án dự kiến suy ra được trực tiếp từ đoạn đó. Có thể diễn đạt lại bằng lời khác nếu ý nghĩa giống nhau. Nếu phải dùng kiến thức bên ngoài, gắn false. Trả {"checks":[{"id":1,"supported":true}]}.' },
    { text: JSON.stringify(questions.map(({ question, evidence, expectedAnswer }, index) => ({ id: index + 1, question, evidence, expectedAnswer }))) },
  ], verificationSchema);
  if (!Array.isArray(checked?.checks)) return [];
  return questions.filter((_, index) => checked.checks.filter((row: any) => row?.id === index + 1).length === 1
    && checked.checks.some((row: any) => row?.id === index + 1 && row.supported === true));
}

export class QuestionGroundingError extends Error {
  constructor(readonly reason: 'citation' | 'semantic') {
    super('Không tìm được câu hỏi vượt qua kiểm chứng tài liệu.');
  }
}

export async function prepareQuestions(run: RunDefenseModel, system: string, grounding: Grounding, documents: DefenseDocuments, options: DefenseOptions, presentation: string[], requirements: string[]) {
  const instructions = `${settings(options)} Chỉ đặt câu hỏi gắn với tài liệu và những nội dung sinh viên đã hoặc chưa giải thích trong transcript. Không xem transcript là bằng chứng học thuật. Trả {"questions":[${questionShape}]} gồm 1–3 câu khác nhau. Phải có đoạn trích nguyên văn hỗ trợ được cả đáp án và câu hỏi, đúng vai trò và số trang. TXT dùng page=null. relatedRequirementId phải thuộc danh sách hoặc null. Đáp án ngắn và chỉ nêu ý có thể đối chiếu ngay với đoạn trích. Với phép tính hoặc điều kiện, trích đủ cả dữ kiện lẫn kết luận cần hỏi.`;
  const response = await run(system, [...grounding.parts,
    { text: instructions },
    { text: JSON.stringify({ presentation, requirements }) },
  ], questionsSchema);
  const validate = (values: unknown) => !Array.isArray(values) || values.length > 3 ? [] : values.flatMap(value => {
    const question = groundedQuestion(value, grounding, documents, options, requirements);
    return question ? [question] : [];
  });
  const initial = validate(response?.questions);
  const verified = await verifySemantics(run, system, initial);
  if (verified.length) return verified;

  // Give Gemini fewer, pre-verified excerpts. Model output never supplies the fallback citation.
  const excerpts = grounding.excerpts(presentation);
  if (excerpts.length) {
    const retry = await run(system, [
      { text: `${settings(options)} Soạn 1–3 câu hỏi dựa trực tiếp trên các trích đoạn bên dưới. Chọn excerptId đã cung cấp. Đáp án chỉ được nêu các ý suy ra ngay từ trích đoạn đã chọn. Không chép lại trích dẫn. Transcript chỉ dùng để chọn trọng tâm. relatedRequirementId thuộc danh sách hoặc null.` },
      { text: JSON.stringify({ excerpts: excerpts.map((source, index) => ({ excerptId: index + 1, ...source })), presentation, requirements }) },
    ], excerptQuestionSchema);
    const values = Array.isArray(retry?.questions) && retry.questions.length <= 3 ? retry.questions.flatMap((item: any) => {
      if (!Number.isInteger(item?.excerptId)) return [];
      const source = excerpts[item.excerptId - 1];
      if (!source) return [];
      return [{ ...item, sourceRole: source.role === 'assignment' ? 'ASSIGNMENT' : 'SOLUTION', page: source.page, evidence: source.quote }];
    }) : [];
    const recovered = await verifySemantics(run, system, validate(values));
    if (recovered.length) return recovered;
  }
  throw new QuestionGroundingError(initial.length ? 'semantic' : 'citation');

}

export async function assessTurn(run: RunDefenseModel, system: string, grounding: Grounding, documents: DefenseDocuments, options: DefenseOptions, current: GroundedQuestion, answer: string, depth: number): Promise<DefenseTurn> {
  const source = grounding.verified(questionSource(current));
  if (!source) throw new Error('Dẫn chứng của câu hỏi không còn khớp tài liệu.');
  if (!answer.trim()) return { status: 'unclear', feedback: 'Bạn đã bỏ qua câu này.', correct: [], missing: [], contradictions: [], evidence: source, followUp: null };
  if (!(await verifySemantics(run, system, [current])).length) {
    return { status: 'insufficient', feedback: 'Chưa xác minh được đáp án dự kiến từ đoạn trích. RePlan ghi nhận câu trả lời này nhưng chưa đánh giá đúng sai.', correct: [], missing: [], contradictions: [], evidence: source, followUp: null };
  }
  const response = await run(system, [
    { text: `${settings(options)} Nhận xét dựa trên dẫn chứng đã cung cấp. Chỉ nêu nội dung có thể xác minh từ đoạn trích, nếu thiếu căn cứ dùng insufficient. Không tiết lộ đáp án. Trả {"status":"supported|partial|unclear|insufficient","feedback":"...","correct":[],"missing":[],"contradictions":[],"followUp":null}. ${depth < 2 ? `Nếu cần làm rõ, followUp là ${questionShape} dựa trên chính đoạn trích, không lặp lại câu cũ.` : 'Không đặt thêm câu hỏi.'}` },
    { text: JSON.stringify({ current, answer }) },
  ], turnSchema);
  const validList = (value: unknown): value is string[] => Array.isArray(value) && value.length <= 5 && value.every(item => text(item, 500));
  if (!response || !['supported', 'partial', 'unclear', 'insufficient'].includes(response.status)
      || !text(response.feedback) || !validList(response.correct) || !validList(response.missing) || !validList(response.contradictions)) throw new Error('Nhận xét không đúng cấu trúc.');
  const followUp = depth < 2 && response.status !== 'supported'
    ? groundedQuestion(response.followUp, grounding, documents, options, current.relatedRequirementId ? [current.relatedRequirementId] : []) : null;
  const verifiedFollowUp = followUp && followUp.question.trim() !== current.question.trim() && (await verifySemantics(run, system, [followUp])).length ? followUp : null;
  return {
    status: response.status, feedback: response.feedback, evidence: source,
    correct: response.status === 'insufficient' ? [] : response.correct,
    missing: response.status === 'insufficient' ? [] : response.missing,
    contradictions: response.status === 'insufficient' ? [] : response.contradictions,
    followUp: verifiedFollowUp,
  };
}
