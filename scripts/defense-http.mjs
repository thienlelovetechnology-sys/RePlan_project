import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const live = process.argv.includes('--live');
const reservation = createServer().listen(0, '127.0.0.1');
await once(reservation, 'listening');
const { port } = reservation.address();
await new Promise((resolve, reject) => reservation.close(error => error ? reject(error) : resolve()));
const server = spawn(process.execPath, ['build/server.cjs'], {
  env: {
    ...process.env, NODE_ENV: 'production', PORT: String(port),
    ...(!live && { GEMINI_API_KEY: '', API_KEY: '' }),
  },
  stdio: ['ignore', 'ignore', 'ignore'],
  windowsHide: true,
});
const exited = once(server, 'exit');
const origin = `http://127.0.0.1:${port}`;
const defense = '/api/v1/defense';
const options = { style: 'standard', level: 2 };

async function request(method, path, payload, expected) {
  const response = await fetch(origin + path, {
    method, signal: AbortSignal.timeout(60000),
    ...(payload !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
  });
  assert.match(response.headers.get('content-type') ?? '', /application\/json/, `${method} ${path} must reach the API router`);
  const value = await response.json();
  console.log(`${method} ${path} -> ${response.status}${value.code ? ` (${value.code})` : ''}`);
  assert.equal(response.status, expected, `${path}: ${value.error ?? 'unexpected HTTP status'}`);
  return value;
}

try {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(origin + defense + '/capabilities', { signal: AbortSignal.timeout(1000) })).ok) break;
    } catch {
      if (server.exitCode !== null) throw new Error(`Production server exited: ${server.exitCode}`);
    }
    await delay(250);
  }
  const capability = await request('GET', defense + '/capabilities', undefined, 200);
  assert.equal(capability.assignmentDefense, true);
  for (const path of ['/analyze', '/assignment/analyze', '/assignment/questions', '/assignment/turn', '/evaluate']) {
    await request('POST', defense + path, {}, 400);
  }
  assert.equal((await request('POST', defense + '/assignment/missing', {}, 404)).code, 'DEFENSE_ROUTE_NOT_FOUND');
  const documents = {};
  const pageText = {};
  for (const [role, expected] of [['assignment', 'Find the volume'], ['solution', '32*pi/5 cubic units']]) {
    const name = role + '.pdf';
    const content = await readFile(new URL('../examples/defense/' + name, import.meta.url), 'base64');
    documents[role] = { name, mime: 'application/pdf', content };
    const file = await request('POST', '/api/v1/knowledge/workspace/upload', documents[role], 201);
    assert.equal(file.kind, 'pdf');
    assert.equal(file.pages.length, 1);
    assert.ok(file.pages[0].includes(expected), name + ' must retain its own page text');
    pageText[role] = file.pages[0].replace(/\s+/g, ' ');
  }
  if (!live) {
    await request('POST', defense + '/assignment/analyze', { ...documents, options }, 503);
  } else {
    assert.equal(capability.configured, true, 'Live mode needs the existing Gemini configuration.');
    const { analysis } = await request('POST', defense + '/assignment/analyze', { ...documents, options }, 200);
    assert.equal(analysis.plan.steps.length, 4);
    const presentation = analysis.plan.steps.map(step => step.example);
    const { questions } = await request('POST', defense + '/assignment/questions', {
      ...documents, options, presentation, requirementIds: analysis.requirements.map(item => item.id),
    }, 200);
    assert.ok(questions.length > 0);
    const turns = [];
    for (const initial of questions) {
      let question = initial;
      for (let depth = 0; question && depth <= 2; depth++) {
        assert.equal(question.page, 1);
        assert.ok(pageText[question.sourceRole.toLowerCase()].includes(question.evidence.replace(/\s+/g, ' ')));
        const answer = question.expectedAnswer;
        const { turn } = await request('POST', defense + '/assignment/turn', { ...documents, options, question, answer, depth }, 200);
        turns.push({ question, answer });
        question = turn.followUp;
      }
      assert.equal(question, null);
    }
    const plan = {
      ...analysis.plan, questions: turns.map(({ question }) => ({
        question: question.question, expected: question.expectedAnswer,
        source: { role: question.sourceRole === 'ASSIGNMENT' ? 'assignment' : 'solution', page: question.page, quote: question.evidence },
      })),
    };
    const result = await request('POST', defense + '/evaluate', {
      plan, presentation, answers: turns.map(entry => entry.answer),
      assessment: { ...documents, elapsedSeconds: null, targetSeconds: 180 },
    }, 200);
    assert.equal(result.assessment.criteria.length, 6);
    assert.ok(Number.isFinite(result.assessment.total), 'Expected an AI assessment score');
    assert.equal(result.assessment.criteria.find(item => item.id === 'timing').score, null);
  }
  const created = await request('POST', '/api/v1/schedule/add', {
    courseTitle: 'Defense HTTP integration', nodeTitle: 'Review the assignment',
    plannedStart: new Date(Date.now() + 86400000).toISOString(), plannedDurationMinutes: 25,
  }, 200);
  assert.equal(created.item.nodeTitle, 'Review the assignment');
  console.log(live ? 'Live Gemini pipeline and Review schedule route passed.' : 'Production HTTP routing and Review schedule route passed without calling Gemini.');
} finally {
  if (server.exitCode === null) server.kill();
  await exited;
}
