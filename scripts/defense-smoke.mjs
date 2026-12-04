import assert from 'node:assert/strict';
import express from 'express';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const temporary = fs.mkdtempSync(path.join(process.cwd(), 'defense-check-'));
const require = createRequire(import.meta.url);
const { ApiError: GeminiApiError } = require('@google/genai');
fs.writeFileSync(path.join(temporary, 'package.json'), '{"type":"commonjs"}');
const sourceFiles = [
  'src/defense/pipeline.ts', 'src/defense/assignmentDefense.ts', 'src/defense/assessment.ts',
  'src/workflow/workflow.ts', 'backend/defense.ts', 'backend/assignmentDefense.ts',
  'backend/defenseGrounding.ts', 'backend/presentationAssessment.ts', 'backend/gemini.ts',
  'backend/hostedWorkspace.ts',
];
for (const file of sourceFiles) {
  const output = path.join(temporary, file.replace(/\.ts$/, '.js'));
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file.replace(/\.ts$/, '.cts'),
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.Node16, esModuleInterop: true },
  });
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, outputText);
}
const load = file => require(path.join(temporary, file));

const { DEMO_PLAN, DEMO_ASSIGNMENT, DEMO_SOLUTION, formatTime } = load('src/defense/pipeline.js');
const { transitionWorkflow } = load('src/workflow/workflow.js');
const { createDefenseRouter } = load('backend/defense.js');
const { loadGrounding } = load('backend/defenseGrounding.js');

const { generateWithGemini, describeGeminiError } = load('backend/gemini.js');

async function checkGeminiResilience() {
  const unavailable = () => new GeminiApiError({ status: 503, message: '{"error":{"status":"UNAVAILABLE","message":"High demand"}}' });
  const schema = { type: 'object' };
  const request = { model: 'gemini-8-flash', contents: [{ text: 'Original payload' }], config: { responseJsonSchema: schema } };
  const calls = [], waits = [], events = [];
  const clock = { sleep: async ms => { waits.push(ms); }, random: () => 0.5 };
  let listCalls = 0;
  const transport = { models: {
    list: async ({ config }) => {
      listCalls++;
      assert.equal(config.httpOptions.retryOptions.attempts, 1);
      return { page: [
        { name: 'models/gemini-10-flash-preview', supportedActions: ['generateContent'] },
        { name: 'models/gemini-9-flash', description: 'Deprecated', supportedActions: ['generateContent'] },
        { name: 'models/gemini-8-flash', supportedActions: ['generateContent'] },
        { name: 'models/gemini-7-flash', supportedActions: ['generateContent'] },
        { name: 'models/gemini-6-flash', supportedActions: ['generateContent'] },
      ] };
    },
    generateContent: async (value) => {
      calls.push(value);
      assert.equal(value.config.httpOptions.retryOptions.attempts, 1);
      if (value.contents[0].parts?.some(part => part.inlineData?.mimeType === 'application/pdf')) {
        return { text: value.model === 'gemini-6-flash' ? '{"token":"REPLAN-CHECK-271"}' : '{"token":"wrong"}' };
      }
      assert.equal(value.config.responseJsonSchema, schema);
      assert.equal(value.contents, request.contents);
      if (value.model === request.model) throw unavailable();
      return { text: 'real response from transport' };
    },
  } };
  const response = await generateWithGemini(transport, request, event => events.push(event), clock);
  assert.equal(response.text, 'real response from transport');
  assert.deepEqual(waits, [2250, 4500, 9000]);
  assert.equal(calls.filter(call => call.contents === request.contents).length, 4);
  assert.equal(calls.at(-1).model, 'gemini-6-flash');
  assert.equal(calls.some(call => call.model === 'gemini-9-flash'), false);
  assert.deepEqual(events.map(event => event?.phase), ['retry', 'retry', 'retry', 'fallback', undefined]);
  await generateWithGemini(transport, request, undefined, { sleep: async () => {}, random: () => 0 });
  assert.equal(listCalls, 1);

  for (const status of [400, 401, 403, 404, 429]) {
    let attempts = 0;
    const error = new GeminiApiError({ status, message: 'Upstream error' });
    const invalid = { models: { generateContent: async () => { attempts++; throw error; } } };
    await assert.rejects(generateWithGemini(invalid, request, undefined, clock), candidate => candidate === error);
    assert.equal(attempts, 1);
  }
  let attempts = 0;
  const noFallback = { models: {
    list: async () => ({ page: [] }),
    generateContent: async () => { attempts++; throw unavailable(); },
  } };
  await assert.rejects(generateWithGemini(noFallback, request, undefined, { sleep: async () => {}, random: () => 0 }), { status: 503 });
  assert.equal(attempts, 4);
  assert.equal(describeGeminiError(unavailable()).reason, 'UNAVAILABLE');
}
await checkGeminiResilience();

const docs = {
  assignment: { name: 'assignment.txt', mime: 'text/plain', content: DEMO_ASSIGNMENT },
  solution: { name: 'solution.txt', mime: 'text/plain', content: DEMO_SOLUTION },
};
const feedback = { summary: 'Summary', presentation: 'Presentation', answers: DEMO_PLAN.questions.map(() => ({ status: 'supported', feedback: 'Grounded' })), review: [] };
const point = (source) => ({ text: source.quote, source });
const assignmentSource = DEMO_PLAN.steps[0].source;
const solutionSource = DEMO_PLAN.steps[1].source;
const field = { question: DEMO_PLAN.questions[0].question, expectedAnswer: DEMO_PLAN.questions[0].expected, sourceRole: 'SOLUTION', page: null, evidence: DEMO_PLAN.questions[0].source.quote, concept: 'Radius', relatedRequirementId: 'R1', hint: 'Look at the cross section.' };
const advanced = {
  ...DEMO_PLAN,
  assignment: Object.fromEntries(['goal','requirements','conditions','constraints','expected'].map(id => [id, point(assignmentSource)])),
  solution: Object.fromEntries(['method','formulas','steps','reasoning','result'].map(id => [id, point(solutionSource)])),
  requirements: [{ id: 'R1', text: 'Compute volume', status: 'partial', reason: 'Needs explanation', assignmentSource, solutionSource }],
};
const assessmentData = {
  criteria: ['accuracy','coverage','method','structure','defense'].map((id, index) => ({
    id, score: [8, 7, 6, 9, 5][index], reason: 'Rubric explanation', evidence: [assignmentSource],
  })),
  strengths: [{ criterion: 'structure', text: 'Clear sequence' }], gaps: [{ criterion: 'method', text: 'Explain the radius' }], improvements: [{ part: 1, action: 'Explain the cross section' }],
};
let nextLegacyPlan = DEMO_PLAN;
let nextQuestions = [field];
let rejectSemantics = false;
let recoverFromExcerpt = false;
let reportPayload = assessmentData;
const prompts = [];
let turnCalls = 0;

function pdfWithText(text) {
  const stream = text ? `BT /F1 12 Tf 20 50 Td (${text}) Tj ET` : '';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 100] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let file = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = file.length;
  file += `xref\n0 6\n0000000000 65535 f \n${offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n${xref}\n%%EOF`;
  return { name: 'source.pdf', mime: 'application/pdf', content: Buffer.from(file).toString('base64') };
}

const model = async (_system, parts, schema) => {
  if (schema?.properties.questions?.items?.properties?.excerptId) {
    const { excerpts } = JSON.parse(parts[1].text);
    const match = excerpts.find(item => item.role === 'solution' && item.quote.includes(field.evidence));
    return { questions: recoverFromExcerpt && match ? [{ ...field, excerptId: match.excerptId, evidence: 'discard this', page: 999 }] : [] };
  }
  if (schema?.properties.assessment) return { ...feedback, assessment: reportPayload };
  const all = parts.map(part => part.text || '').join(' ');
  if (schema?.properties.checks) return { checks: JSON.parse(parts[1].text).map(item => ({ id: item.id, supported: !rejectSemantics })) };
  if (all.includes('"followUp":null')) {
    turnCalls++;
    return { status: 'partial', feedback: 'Explain the radius.', correct: [], missing: ['Explain the radius.'], contradictions: [], followUp: { ...field, question: 'What is the cross-section radius?' } };
  }
  if (all.includes('"assignment":{"goal"')) {
    assert.equal(JSON.parse(parts[0].text).sourceRole, 'ASSIGNMENT');
    assert.equal(JSON.parse(parts[1].text).sourceRole, 'SOLUTION');
    return structuredClone(advanced);
  }
  if (all.includes('relatedRequirementId') && all.includes('"questions"')) {
    prompts.push(all);
    return { questions: nextQuestions };
  }
  if (parts.length === 2) return feedback;
  return structuredClone(nextLegacyPlan);
};

const app = express();
app.use('/off', createDefenseRouter(async () => { throw Error('Model should not be called'); }, () => false));
app.use('/mock', createDefenseRouter(model, () => true));
app.use('/upstream-404', createDefenseRouter(async () => { throw new GeminiApiError({ status: 404, message: 'Provider model missing' }); }, () => true));
let continueProgress;
const pendingProgress = new Promise(resolve => { continueProgress = resolve; });
app.use('/retry-progress', createDefenseRouter(async (_system, _parts, _schema, report) => {
  report({ phase: 'retry', attempt: 1, waitMs: 2100 });
  await pendingProgress;
  throw new GeminiApiError({ status: 503, message: 'High demand' });
}, () => true));
const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
const base = `http://127.0.0.1:${server.address().port}`;
const post = (route, data) => fetch(base + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
const options = { level: 2, style: 'standard' };
const transcript = ['The region rotates.', 'The radius is x squared.', 'Integrate.', 'The result is volume.'];
const request = { ...docs, options, presentation: transcript, requirementIds: ['R1'] };

try {
  assert.equal(formatTime(125), '02:05');
  assert.equal(transitionWorkflow('HOME', { type: 'GO_DEFENSE' }), 'DEFENSE');
  assert.equal(transitionWorkflow('DEFENSE', { type: 'GO_HOME' }), 'HOME');
  assert.equal(transitionWorkflow('DEFENSE', { type: 'GO_LEARN' }), 'LEARN');
  assert.equal(DEMO_PLAN.steps.length, 4);
  assert.equal(DEMO_PLAN.questions.length, 3);
  for (const { source } of [...DEMO_PLAN.steps, ...DEMO_PLAN.questions]) assert.ok(docs[source.role].content.includes(source.quote));
  assert.equal((await (await fetch(base + '/off/capabilities')).json()).configured, false);
  assert.equal((await post('/off/analyze', docs)).status, 503);
  assert.equal((await post('/off/assignment/analyze', request)).status, 503);
  assert.equal((await post('/mock/analyze', {})).status, 400);
  assert.equal((await post('/mock/analyze', { ...docs, assignment: { name: 'bad.pdf', mime: 'application/pdf', content: 'bm90YXBkZg==' } })).status, 400);
  assert.equal((await (await post('/mock/analyze', docs)).json()).verification, 'TXT_QUOTE_CHECK');
  nextLegacyPlan = structuredClone(DEMO_PLAN);
  nextLegacyPlan.steps[0].source.quote = 'not in document';
  assert.equal((await post('/mock/analyze', docs)).status, 502);
  nextLegacyPlan = structuredClone(DEMO_PLAN);
  nextLegacyPlan.questions[0].source.quote = 'not in document';
  assert.equal((await (await post('/mock/analyze', docs)).json()).plan.questions.length, 2);

  const missingRoute = await post('/mock/assignment/missing', request);
  assert.equal(missingRoute.status, 404);
  assert.equal((await missingRoute.json()).code, 'DEFENSE_ROUTE_NOT_FOUND');
  const upstream = await post('/upstream-404/assignment/analyze', request);
  assert.equal(upstream.status, 502);
  assert.equal((await upstream.json()).code, 'GEMINI_MODEL_NOT_FOUND');
  const operationId = '11111111-2222-4333-8444-555555555555';
  const progressRequest = () => fetch(base + '/retry-progress/assignment/analyze', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-RePlan-Operation': operationId }, body: JSON.stringify(request),
  });
  const pending = progressRequest();
  try {
    let progress;
    for (let attempt = 0; attempt < 20; attempt++) {
      progress = (await (await fetch(base + '/retry-progress/progress/' + operationId)).json()).progress;
      if (progress) break;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.deepEqual(progress, { phase: 'retry', attempt: 1, waitMs: 2100 });
    assert.equal((await progressRequest()).status, 409);
  } finally {
    continueProgress();
  }
  const unavailable = await pending;
  assert.equal(unavailable.status, 503);
  assert.equal((await unavailable.json()).code, 'GEMINI_UNAVAILABLE');
  assert.equal((await (await fetch(base + '/retry-progress/progress/' + operationId)).json()).progress, null);

  const analyzed = await post('/mock/assignment/analyze', request);
  assert.equal(analyzed.status, 200);
  const { analysis } = await analyzed.json();
  assert.equal(analysis.plan.steps.length, 4);
  assert.equal(analysis.plan.questions.length, 0);
  assert.equal(analysis.requirements[0].status, 'partial');
  assert.equal(analysis.requirements[0].assignmentSource.role, 'assignment');
  assert.equal(analysis.requirements[0].solutionSource.role, 'solution');
  assert.equal((await post('/mock/assignment/analyze', { ...request, options: { ...options, level: 4 } })).status, 400);

  let question;
  for (const [level, style] of [[1, 'supportive'], [2, 'standard'], [3, 'strict']]) {
    const result = await post('/mock/assignment/questions', { ...request, options: { level, style } });
    assert.equal(result.status, 200);
    question = (await result.json()).questions[0];
    assert.equal(question.difficulty, level);
    assert.equal(question.sourceDocument, 'solution.txt');
    assert.equal(question.relatedRequirementId, 'R1');
    assert.equal(Boolean(question.hint), style === 'supportive');
    assert.ok(prompts.at(-1).includes(['Understand', 'Explain', 'Defend'][level - 1]));
    assert.ok(prompts.at(-1).includes(transcript[1]));
  }
  nextQuestions = [{ ...field, evidence: 'fabricated quote' }];
  assert.equal((await post('/mock/assignment/questions', request)).status, 422);
  recoverFromExcerpt = true;
  const recovered = await post('/mock/assignment/questions', request);
  assert.equal(recovered.status, 200);
  const [recoveredQuestion] = (await recovered.json()).questions;
  assert.equal(recoveredQuestion.page, null);
  assert.ok(docs.solution.content.includes(recoveredQuestion.evidence));
  recoverFromExcerpt = false;
  nextQuestions = [field];
  rejectSemantics = true;
  assert.equal((await post('/mock/assignment/questions', request)).status, 422);
  rejectSemantics = false;

  const skipped = await post('/mock/assignment/turn', { ...request, question, answer: '', depth: 0 });
  assert.equal((await skipped.json()).turn.status, 'unclear');
  assert.equal(turnCalls, 0);
  const followUp = await post('/mock/assignment/turn', { ...request, question, answer: 'Because it rotates.', depth: 0 });
  assert.equal(followUp.status, 200);
  const { turn } = await followUp.json();
  assert.equal(turn.status, 'partial');
  assert.ok(turn.followUp);
  assert.equal(turn.evidence.quote, field.evidence);
  const capped = await post('/mock/assignment/turn', { ...request, question, answer: 'Because it rotates.', depth: 2 });
  assert.equal((await capped.json()).turn.followUp, null);
  assert.equal((await post('/mock/assignment/turn', { ...request, question, answer: 'x', depth: 3 })).status, 400);

  const payload = { plan: DEMO_PLAN, presentation: transcript, answers: ['a', 'b', 'c'] };
  assert.equal((await (await post('/mock/evaluate', payload)).json()).feedback.answers.length, 3);
  assert.equal((await post('/mock/evaluate', { ...payload, answers: [] })).status, 400);
  const scored = await post('/mock/evaluate', { ...payload, assessment: { ...docs, elapsedSeconds: 180, targetSeconds: 180 } });
  assert.equal(scored.status, 200);
  const scoredReport = (await scored.json()).assessment;
  assert.equal(scoredReport.total, 7.35);
  assert.equal(scoredReport.activeWeight, 100);
  assert.equal(scoredReport.criteria[5].score, 10);
  assert.equal(scoredReport.criteria[0].evidence[0].kind, 'verified-text');
  assert.equal(scoredReport.gaps[0].evidence[0].quote, assignmentSource.quote);
  const partial = await post('/mock/evaluate', { ...payload, answers: ['', '', ''], assessment: { ...docs, elapsedSeconds: null, targetSeconds: 180 } });
  const partialReport = (await partial.json()).assessment;
  assert.equal(partialReport.activeWeight, 85);
  assert.equal(partialReport.total, 7.47);
  assert.equal(partialReport.criteria[4].score, null);
  assert.equal(partialReport.criteria[5].score, null);
  reportPayload = structuredClone(assessmentData);
  reportPayload.criteria[0].score = 11;
  assert.equal((await post('/mock/evaluate', { ...payload, assessment: docs })).status, 502);

  const validPdf = pdfWithText('The cross section is a circle.');
  const pdf = await loadGrounding({ ...docs, solution: validPdf });
  assert.equal(pdf.unreadable, false);
  assert.ok(pdf.verified({ role: 'solution', page: 1, quote: 'The cross section is a circle.' }));
  assert.equal(pdf.verified({ role: 'solution', page: 2, quote: 'The cross section is a circle.' }), null);
  assert.equal(pdf.verified({ role: 'assignment', page: null, quote: 'The cross section is a circle.' }), null);
  assert.equal(pdf.verified({ role: 'solution', page: 1, quote: 'A made-up quote' }), null);
  const unreadable = await post('/mock/assignment/analyze', { ...request, solution: pdfWithText('') });
  assert.equal(unreadable.status, 422);
  console.log('Defense smoke passed: legacy flow, separate sources, PDF page extraction, grounding, all profiles and levels, follow-up limits and weighted scoring.');
} finally {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(temporary, { recursive: true, force: true });
}
