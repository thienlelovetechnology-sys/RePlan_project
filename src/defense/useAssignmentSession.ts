import type { GeminiProgress } from '../../backend/gemini';
import { useEffect, useRef, useState } from 'react';
import { ApiError, apiRequest, jsonRequest } from '../services/apiClient';
import { saveDefenseAttempt } from './DefenseHistory';
import { DEMO_PLAN, type DefensePlan, type Feedback } from './pipeline';
import { questionSource, type DefenseDocuments, type DefenseOptions, type AssignmentAnalysis, type GroundedQuestion, type DefenseTurn } from './assignmentDefense';
import type { PresentationAssessment } from './assessment';
import { readDocument } from './readDocument';

export type DefenseStage = 'files' | 'analysis' | 'present' | 'defense' | 'report' | 'review';
type Entry = GroundedQuestion & { depth: number };
type Exchange = { entry: Entry; answer: string; turn?: DefenseTurn };
const base = '/api/v1/defense';
async function defenseRequest<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await apiRequest<T>(base + path, init);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new Error('Máy chủ RePlan đang chạy chưa có route Assignment Defense. Hãy khởi động lại backend từ mã nguồn hoặc bản build mới nhất rồi thử lại.');
    }
    throw error;
  }
}
const emptyTranscript = () => ['', '', '', ''];

function sampleEntries(): Entry[] {
  return DEMO_PLAN.questions.map((item, index) => ({
    questionId: `sample-${index}`, question: item.question, sourceDocument: item.source.role === 'assignment' ? 'Đề bài mẫu' : 'Lời giải mẫu',
    sourceRole: item.source.role === 'assignment' ? 'ASSIGNMENT' : 'SOLUTION', page: null, evidence: item.source.quote,
    expectedAnswer: item.expected, concept: DEMO_PLAN.steps[index + 1].title, difficulty: 2, relatedRequirementId: null, depth: 0,
  }));
}

function sampleAnalysis(): AssignmentAnalysis {
  const points = DEMO_PLAN.steps.map(step => ({ text: step.goal, source: step.source }));
  const missing = { text: 'Tài liệu mẫu không nêu ràng buộc bổ sung.', source: null };
  return {
    plan: DEMO_PLAN,
    assignment: {
      goal: points[0], requirements: points[0], conditions: { text: 'Miền giới hạn bởi các đường và quay quanh Ox.', source: points[0].source },
      constraints: missing, expected: { text: 'Thể tích vật thể tròn xoay.', source: points[0].source },
    },
    solution: {
      method: points[1], formulas: { text: 'Tính diện tích thiết diện rồi lấy tích phân.', source: points[2].source },
      steps: points[2], reasoning: { text: 'Thiết diện là hình tròn bán kính x².', source: points[1].source },
      result: { text: 'Thể tích 32π/5.', source: points[3].source },
    },
    requirements: [{
      id: 'R1', text: 'Tính thể tích vật thể khi quay quanh Ox.', status: 'met',
      reason: 'Lời giải trình bày diện tích thiết diện, tích phân và kết quả thể tích.',
      assignmentSource: points[0].source, solutionSource: points[2].source,
    }],
    limitations: [],
  };
}

export function useAssignmentSession() {
  const [stage, setStage] = useState<DefenseStage>('files');
  const [options, setOptions] = useState<DefenseOptions>({ style: 'standard', level: 2 });
  const [assignment, setAssignment] = useState<File | null>(null);
  const [solution, setSolution] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<AssignmentAnalysis | null>(null);
  const [demo, setDemo] = useState(false);
  const [transcript, setTranscript] = useState(emptyTranscript);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [report, setReport] = useState<PresentationAssessment | null>(null);
  const [operation, setOperation] = useState('');
  const [connectionStatus, setConnectionStatus] = useState<GeminiProgress | null>(null);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [reportFailed, setReportFailed] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [target, setTarget] = useState(3);
  const [running, setRunning] = useState(false);
  const [capabilities, setCapabilities] = useState<{ configured: boolean; model: string } | null>(null);
  const docs = useRef<DefenseDocuments | null>(null);
  const assignmentId = useRef<string | undefined>(undefined);
  const attemptId = useRef('');
  const elapsed = useRef(0);
  const started = useRef<number | null>(null);
  const inFlight = useRef(false);
  const active = useRef(true);
  const plan = demo ? DEMO_PLAN : analysis?.plan;
  const busy = !!operation;

  async function requestWithProgress<T>(path: string, init: RequestInit): Promise<T> {
    const id = crypto.randomUUID();
    const headers = new Headers(init.headers);
    headers.set('X-RePlan-Operation', id);
    const controller = new AbortController();
    let poll: ReturnType<typeof setTimeout>;
    async function refresh() {
      if (controller.signal.aborted || !active.current) return;
      try {
        const status = await defenseRequest<{ progress: GeminiProgress | null }>(`/progress/${id}`, { signal: controller.signal });
        if (!controller.signal.aborted && active.current) setConnectionStatus(status.progress);
      } catch { /* Losing a status update should not interrupt the request. */ }
      if (!controller.signal.aborted && active.current) poll = setTimeout(refresh, 1000);
    }
    poll = setTimeout(refresh, 600);
    try {
      return await defenseRequest<T>(path, { ...init, headers });
    } finally {
      controller.abort();
      clearTimeout(poll);
      if (active.current) setConnectionStatus(null);
    }
  }

  useEffect(() => {
    active.current = true;
    defenseRequest<{ configured: boolean; model: string }>('/capabilities')
      .then(value => { if (active.current) setCapabilities(value); }).catch(() => {});
    return () => { active.current = false; window.speechSynthesis?.cancel(); };
  }, []);

  function measured() {
    return Math.floor((elapsed.current + (started.current === null ? 0 : performance.now() - started.current)) / 1000);
  }
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds(measured()), 250);
    return () => window.clearInterval(timer);
  }, [running]);

  function stopTimer() {
    if (started.current !== null) elapsed.current += performance.now() - started.current;
    started.current = null;
    setSeconds(measured());
    setRunning(false);
  }

  function resetTimer() {
    started.current = null;
    elapsed.current = 0;
    setSeconds(0);
    setRunning(false);
  }

  function toggleTimer() {
    if (started.current !== null) stopTimer();
    else { started.current = performance.now(); setRunning(true); }
  }

  async function run(label: string, work: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setOperation(label);
    setError('');
    try { await work(); }
    catch (cause) { if (active.current) setError((cause as Error).message); }
    finally {
      inFlight.current = false;
      if (active.current) setOperation('');
    }
  }

  function reset() {
    window.speechSynthesis?.cancel();
    docs.current = null;
    assignmentId.current = undefined;
    setAnalysis(null);
    setDemo(false);
    setTranscript(emptyTranscript());
    setExchanges([]);
    setReport(null);
    setFeedback(null);
    setError('');
    setHistoryError('');
    setReportFailed(false);
    resetTimer();
    setStage('files');
  }

  function startDemo() {
    reset();
    attemptId.current = crypto.randomUUID();
    setDemo(true);
    setAnalysis(sampleAnalysis());
    setStage('analysis');
  }

  async function analyze() {
    if (!assignment || !solution) return;
    await run('Đang đọc và phân tích tài liệu', async () => {
      const [a, s] = await Promise.all([readDocument(assignment), readDocument(solution)]);
      if (!active.current) return;
      const { analysis: data } = await requestWithProgress<{ analysis: AssignmentAnalysis }>('/assignment/analyze', jsonRequest({ assignment: a, solution: s, options }));
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a.content));
      if (!active.current) return;
      docs.current = { assignment: a, solution: s };
      assignmentId.current = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
      attemptId.current = crypto.randomUUID();
      setAnalysis(data);
      setStage('analysis');
    });
  }

  async function prepareDefense() {
    stopTimer();
    await run('Đang tạo và kiểm chứng câu hỏi', async () => {
      const entries = demo ? sampleEntries() : (await requestWithProgress<{ questions: GroundedQuestion[] }>('/assignment/questions', jsonRequest({
        ...docs.current, options, presentation: transcript, requirementIds: analysis?.requirements.map(item => item.id) ?? [],
      }))).questions.map(item => ({ ...item, depth: 0 }));
      if (!active.current) return;
      setExchanges(entries.map(entry => ({ entry, answer: '' })));
      setReportFailed(false);
      setStage('defense');
    });
  }

  function editTranscript(index: number, value: string, append = false) {
    setTranscript(old => old.map((item, i) => i === index ? (append ? `${item} ${value}`.trim() : value).slice(0, 6000) : item));
  }

  function editAnswer(index: number, value: string, append = false) {
    setExchanges(old => old.map((item, i) => i === index ? { ...item, answer: (append ? `${item.answer} ${value}`.trim() : value).slice(0, 6000) } : item));
  }

  async function submitAnswer(index: number) {
    const item = exchanges[index];
    if (!item || item.turn) return;
    await run('Đang nhận xét câu trả lời', async () => {
      const hasFollowUp = exchanges[index + 1]?.entry.depth > item.entry.depth;
      const { turn } = await requestWithProgress<{ turn: DefenseTurn }>('/assignment/turn', jsonRequest({
        ...docs.current, options, question: item.entry, answer: item.answer, depth: hasFollowUp ? 2 : item.entry.depth,
      }));
      if (!active.current) return;
      const followUp = !hasFollowUp && item.entry.depth < 2 ? turn.followUp : null;
      setExchanges(old => [
        ...old.slice(0, index),
        { ...item, turn },
        ...(followUp ? [{ entry: { ...followUp, depth: item.entry.depth + 1 }, answer: '' }] : []),
        ...old.slice(index + 1),
      ]);
    });
  }

  function finish(result: Feedback | null = null, nextReport: PresentationAssessment | null = null) {
    if (!plan) return;
    window.speechSynthesis?.cancel();
    setReport(nextReport);
    setFeedback(result);
    setStage('report');
    try {
      saveDefenseAttempt({
        id: attemptId.current, topic: plan.topic, endedAt: new Date().toISOString(), seconds: measured(),
        answered: exchanges.filter(item => item.answer.trim()).length, questionCount: exchanges.length,
        mode: demo ? 'sample' : result ? 'evaluated' : 'self-review', feedback: result,
        assignmentKey: assignmentId.current, assessment: nextReport ?? undefined, transcript,
        exchanges: exchanges.map(({ entry, answer }) => ({ question: entry.question, answer, concept: entry.concept })),
      });
      setHistoryError('');
    } catch {
      setHistoryError('Không lưu được lượt luyện trên trình duyệt này.');
    }
  }

  async function evaluate() {
    if (!plan || !exchanges.length) return;
    setReportFailed(false);
    if (demo) { finish(); return; }
    await run('Đang tạo báo cáo', async () => {
      try {
        const evaluatedPlan: DefensePlan = { ...plan, questions: exchanges.map(({ entry }) => ({ question: entry.question, expected: entry.expectedAnswer, source: questionSource(entry) })) };
        const data = await requestWithProgress<{ feedback: Feedback; assessment: PresentationAssessment }>('/evaluate', jsonRequest({
          plan: evaluatedPlan, presentation: transcript, answers: exchanges.map(item => item.answer),
          assessment: { ...docs.current, elapsedSeconds: measured() || null, targetSeconds: target * 60 },
        }));
        if (!data.assessment) throw new Error('Máy chủ chưa trả về bảng điểm.');
        if (active.current) finish(data.feedback, data.assessment);
      } catch (cause) {
        if (active.current) setReportFailed(true);
        throw cause;
      }
    });
  }

  function revisit(stage: 'present' | 'defense', index?: number) {
    window.speechSynthesis?.cancel();
    setError('');
    if (index !== undefined) setExchanges(old => old.map((item, i) => i === index ? { ...item, turn: undefined } : item));
    attemptId.current = crypto.randomUUID();
    setFeedback(null);
    setReport(null);
    setReportFailed(false);
    if (stage === 'present') resetTimer();
    setStage(stage);
  }

  return {
    stage, setStage, options, setOptions, assignment, setAssignment, solution, setSolution, analysis, demo, plan,
    transcript, editTranscript, exchanges, editAnswer, feedback, report, operation, busy, error, setError, historyError,
    reportFailed, connectionStatus, seconds, target, setTarget, running, capabilities, resetTimer, toggleTimer, reset, startDemo, analyze,
    prepareDefense, submitAnswer, evaluate, finish, revisit,
  };
}
