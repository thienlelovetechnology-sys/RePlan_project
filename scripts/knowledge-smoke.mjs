import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { once } from 'node:events';
import express from 'express';
const { ApiError } = createRequire(import.meta.url)('@google/genai');

const temporary = await mkdtemp(join(process.cwd(), 'knowledge-check-'));
let server;
try {
  const bundle = join(temporary, 'workspace.cjs');
  await build({ entryPoints: ['backend/knowledgeWorkspace.ts'], outfile: bundle, bundle: true, platform: 'node', packages: 'external', logLevel: 'silent' });
  const { createKnowledgeWorkspaceRouter } = createRequire(import.meta.url)(bundle);
  const observed = [];
  const run = async (instructions, input) => {
    observed.push({ instructions, input });
    const citation = { chunkId: input.excerpts?.[0]?.id, quote: 'The verified identifier is ORBITAL-127.' };
    if (input.question === 'Provider temporarily unavailable') throw new ApiError({ message: 'Unavailable', status: 503 });
    if (input.question === 'No evidence?') return { answer: '', insufficient: true, citations: [] };
    if (instructions.startsWith('Suggest')) return { questions: ['What identifier appears?', 'Where does it appear?', 'What is written?', 'Which identifier is verified?'].map(question => ({ question, citation })) };
    if (instructions.includes('Answer in the language')) return { answer: 'ORBITAL-127', supplement: 'outside', insufficient: false, citations: [citation, { chunkId: 'nonexistent', quote: 'fabricated citation' }] };
    if (instructions.startsWith('Grade')) return { score: 8, feedback: 'Reference matched' };
    if (instructions.startsWith('Make 4 to 12')) return { title: 'Map', items: [
      { title: 'Identifier', text: 'First', topic: 'Map', citation }, { title: 'Verification', text: 'Second', topic: 'Map', citation },
    ], edges: [{ from: 'Identifier', to: 'Verification', label: 'is checked by' }, { from: 'Bogus', to: 'Verification', label: 'reject' }] };
    if (instructions.startsWith('Create a timed')) return { title: 'Exam', items: [
      { title: 'Written', text: 'Use the identifier.', topic: 'Exam', citation, question: 'Explain the identifier.', answer: 'ORBITAL-127', explanation: 'Cited above', choices: [] },
    ] };
    if (instructions.startsWith('Summarize')) return { text: '**Organized note**' };
    if (instructions.startsWith('Extract formulas')) return { title: 'Formula sheet', items: [{ title: 'Area', text: 'Width times height.', topic: 'Area', original: 'A = w h', formula: 'A=w h', citation: { chunkId: input.excerpts[0].id, quote: 'The rectangle area is A = w h.' } }] };
    if (instructions.startsWith('Make distinctive') || instructions.startsWith('Create daily')) return { title: 'Practice', items: [{
      title: 'Identifier', text: 'The document contains an identifier.', topic: 'Definitions', citation,
      question: 'What identifier appears?', answer: 'ORBITAL-127', explanation: 'It follows the label in the source.', choices: ['ORBITAL-127', 'ORBITAL-128', 'ORBITAL-129', 'ORBITAL-130'],
    }] };
    return { title: 'Study notes', items: [{ title: 'Identifier', text: 'The verified identifier is ORBITAL-127.', topic: 'Chapters', citation }] };
  };
  const app = express();
  app.use('/workspace', createKnowledgeWorkspaceRouter(run));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const post = (route, body) => fetch(`http://127.0.0.1:${server.address().port}/workspace/${route}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  function pdf(content) {
    const stream = `BT /F1 12 Tf 20 50 Td (${content}) Tj ET`;
    const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 100] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
    let file = '%PDF-1.4\n';
    const offsets = objects.map((object, i) => {
      const offset = file.length;
      file += `${i + 1} 0 obj\n${object}\nendobj\n`;
      return offset;
    });
    const xref = file.length;
    return Buffer.from(file + `xref\n0 6\n0000000000 65535 f \n${offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n${xref}\n%%EOF`).toString('base64');
  }
  const imported = await post('upload', { name: 'actual.pdf', mime: 'application/pdf', content: pdf('The verified identifier is ORBITAL-127.') });
  assert.equal(imported.status, 201);
  const source = await imported.json();
  assert.equal(source.pages[0], 'The verified identifier is ORBITAL-127.');
  const other = await (await post('upload', { name: 'unselected.txt', mime: 'text/plain', content: 'This excluded content must not reach the request.' })).json();
  const sources = [source];
  for (const level of ['beginner', 'academic', 'advanced']) {
    const asked = await post('ask', { question: 'What identifier appears?', sources, level });
    assert.equal(asked.status, 200);
    const answer = await asked.json();
    assert.deepEqual(answer.citations, [{ sourceId: source.id, name: 'actual.pdf', page: 1, quote: source.pages[0] }]);
    assert.equal(answer.supplement, undefined);
    assert.ok(!JSON.stringify(observed.at(-1).input).includes(other.pages[0]));
  }
  assert.equal(new Set(observed.slice(0, 3).map(item => item.instructions)).size, 3);
  assert.equal((await post('ask', { question: 'Question?', sources: [], level: 'academic' })).status, 400);
  const unavailable = await post('ask', { question: 'Provider temporarily unavailable', sources, level: 'academic' });
  assert.equal(unavailable.status, 503);
  assert.match((await unavailable.json()).error, /nguồn đang chọn/);
  const insufficient = await (await post('ask', { question: 'No evidence?', sources, level: 'academic' })).json();
  assert.match(insufficient.answer, /Chưa đủ căn cứ/);
  assert.deepEqual(insufficient.citations, []);
  const suggested = await post('suggest', { sources });
  assert.equal((await suggested.json()).questions.length, 4);
  console.log('Phase 1 HTTP passed: actual PDF extraction, selected source, exact citation and page, three explanation levels, empty selection and personalized suggestions.');
  for (const tool of ['guide', 'cards', 'quiz', 'path']) {
    const response = await post('material', { tool, sources, count: 10, level: 'basic' });
    assert.equal(response.status, 200, tool);
    assert.equal((await response.json()).items[0].citation.sourceId, source.id);
  }
  const formulas = await post('material', { tool: 'formulas', sources: [{ id: 'math', name: 'math.txt', kind: 'text', pages: ['The rectangle area is A = w h.'] }] });
  assert.equal(formulas.status, 200);
  assert.equal((await formulas.json()).items[0].original, 'A = w h');
  assert.equal((await (await post('notes', { note: '# Original note' })).json()).text, '**Organized note**');
  console.log('Phase 2 HTTP passed: study guide, formulas, flashcards, Duolingo quiz, notes and learning path.');
  const exam = await (await post('material', { tool: 'exam', sources, format: 'written' })).json();
  assert.equal(exam.items[0].choices.length, 0);
  assert.equal((await (await post('grade', { item: exam.items[0], answer: 'ORBITAL-127' })).json()).score, 8);
  const map = await (await post('material', { tool: 'map', sources })).json();
  assert.equal(map.edges.length, 1);
  assert.equal(map.edges[0].from, map.items[0].id);
  console.log('Phase 3 HTTP passed: written exam, rubric grading, grounded mind map and invalid-edge filtering.');
} finally {
  if (server) await new Promise(resolve => server.close(resolve));
  await rm(temporary, { recursive: true, force: true });
}
