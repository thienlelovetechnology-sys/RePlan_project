import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

async function listen(listener) {
  const server = createServer(listener);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

const data = new Map();
const redis = await listen(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  const [command, key, ...args] = JSON.parse(body);
  let result;
  if (command === 'GET') result = data.get(key) ?? null;
  else if (command === 'SET') {
    const [value, condition] = args;
    result = condition === 'NX' && data.has(key) ? null : 'OK';
    if (result) data.set(key, value);
  } else if (command === 'EVAL' && key.includes("redis.call('INCR'")) {
    const [count, ...rest] = args;
    const keys = rest.slice(0, count);
    const limits = rest.slice(count);
    const allowed = keys.every((name, i) => (data.get(name) ?? 0) < limits[2*i]);
    if (allowed) keys.forEach(name => data.set(name, (data.get(name) ?? 0) + 1));
    result = Number(allowed);
  } else if (command === 'EVAL') {
    const [, lock, state, token, update] = args;
    result = Number(data.get(lock) === token);
    if (result) {
      if (update) data.set(state, update);
      data.delete(lock);
    }
  } else throw new Error('Unexpected Redis command');
  res.end(JSON.stringify({ result }));
});

const scratch = join(process.cwd(), 'tmp');
await mkdir(scratch, { recursive: true });
const folder = await mkdtemp(join(scratch, 'hosted-'));
const password = 'test-owner-password-not-a-secret';
Object.assign(process.env, {
  VERCEL_ENV: 'preview', REPLAN_OWNER_PASSWORD: password,
  UPSTASH_REDIS_REST_URL: redis.url, UPSTASH_REDIS_REST_TOKEN: 'test',
  GEMINI_API_KEY: '', API_KEY: '',
});
const servers = [];
try {
  const artifact = process.argv[2];
  const output = artifact ? resolve(artifact) : join(folder, 'compiled');
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  const entry = 'api/replan.ts';
  assert.ok(config.functions[entry]);
  assert.deepEqual(config.rewrites[0], { source: '/api/:path*', destination: '/api/replan?__replan_api_path=:path*' });
  if (!artifact) {
    execFileSync(process.execPath, [
      fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url)),
      '-p', 'tsconfig.api.json', '--noEmit', 'false', '--outDir', output,
    ], { stdio: 'inherit' });
  }
  async function newInstance() {
    const directory = join(folder, `instance-${servers.length}`);
    await cp(output, directory, { recursive: true });
    const { default: handler } = await import(pathToFileURL(join(directory, 'api', 'replan.js')).href);
    const instance = await listen(handler);
    servers.push(instance.server);
    return instance.url;
  }
  const a = await newInstance();
  const b = await newInstance();
  const headers = { authorization: 'Basic ' + Buffer.from('replan:' + password).toString('base64') };
  const rewritten = (route) => '/api/replan?__replan_api_path=' + encodeURIComponent(route.slice('/api/'.length));
  const health = await fetch(a + rewritten('/api/health'));
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, service: 'replan-api' });
  for (const route of ['availability', 'courses', 'debt', 'state', 'schedule', 'knowledge/mastery', 'defense/capabilities']) {
    const path = '/api/v1/' + route;
    for (const target of [path, rewritten(path)]) {
      const response = await fetch(a + target, { headers });
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type'), /application\/json/);
    }
    console.log('Hosted GET', path, '200');
  }
  const post = (url, route, value) => fetch(url + route, {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(value),
  });
  assert.equal((await fetch(a + '/api/v1/state')).status, 401);
  assert.equal((await fetch(a + '/api/v1/auth', { headers, redirect: 'manual' })).status, 303);
  assert.equal((await fetch(a + '/api/v1/state', { headers: { ...headers, origin: 'https://other.example' } })).status, 403);
  assert.equal((await fetch(a + '/api/v1/missing', { headers })).status, 404);
  const schedule = '/api/v1/schedule';
  for (const [instance, label] of [[a,'Hosted persistence A'], [b,'Hosted persistence B']]) {
    assert.equal((await post(instance, schedule + '/add', { nodeTitle: label, plannedStart: new Date().toISOString(), plannedDurationMinutes: 20 })).status, 200);
  }
  const c = await newInstance();
  const current = await (await fetch(c + schedule, { headers })).json();
  assert.ok(current.schedule.some(item => item.nodeTitle === 'Hosted persistence A'));
  assert.ok(current.schedule.some(item => item.nodeTitle === 'Hosted persistence B'));
  const file = await post(c, rewritten('/api/v1/knowledge/workspace/upload'), { name: 'hosted.txt', mime: 'text/plain', content: 'Hosted fixture text.' });
  assert.equal(file.status, 201);
  assert.deepEqual((await file.json()).pages, ['Hosted fixture text.']);
  const bytes = Buffer.alloc(4 * 1024 * 1024, 32);
  bytes.write('%PDF-1.4\n');
  const document = { name: 'request-size.pdf', mime: 'application/pdf', content: bytes.toString('base64') };
  const defense = '/api/v1/defense/assignment/analyze';
  const large = await post(c, rewritten(defense), { assignment: document, solution: document, options: { style: 'standard', level: 2 } });
  assert.equal(large.status, 503, 'The 10.67 MiB JSON must reach the missing-Gemini check');
  assert.match(JSON.stringify(await large.json()), /GEMINI|Gemini/);
  for (let i = 0; i < 12; i++) {
    assert.equal((await post(c, defense, {})).status, i === 11 ? 429 : 400);
  }
  console.log('Hosted API passed authentication, cross-origin rejection, 404, persistence across instances, upload and distributed AI quota.');
} finally {
  for (const s of [...servers, redis.server]) await new Promise(resolve => s.close(resolve));
  await rm(folder, { recursive: true, force: true });
}
