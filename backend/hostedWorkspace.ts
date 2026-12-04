import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';

class RedisCommandError extends Error {
  constructor(readonly reason: 'redis_http' | 'redis_response' | 'redis_timeout' | 'redis_connection', readonly status?: number) { super(reason); }
}

function logStorageFailure(stage: string, error: unknown) {
  // Provider messages, fetch errors and JSON parse errors can contain credentials or workspace data.
  const detail = error instanceof RedisCommandError
    ? { reason: error.reason, status: error.status }
    : { reason: 'workspace_error' };
  console.error('[RePlan workspace]', { stage, ...detail });
}

class Database {
  constructor(private readonly endpoint: string, private readonly token: string) {}

  async command<T>(...command: (string | number)[]): Promise<T> {
    const timeout = AbortSignal.timeout(5000);
    const connectionFailure = () => new RedisCommandError(timeout.aborted ? 'redis_timeout' : 'redis_connection');
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      signal: timeout,
    }).catch(() => {
      throw connectionFailure();
    });
    if (!response.ok) throw new RedisCommandError('redis_http', response.status);
    const data = await response.json().catch((error: unknown) => {
      if (error instanceof SyntaxError) throw new RedisCommandError('redis_response', response.status);
      throw connectionFailure();
    });
    if (!data || !Object.hasOwn(data, 'result') || data.error) throw new RedisCommandError('redis_response', response.status);
    return data.result;
  }
}

const quota = `
for i=1,#KEYS do
  if tonumber(redis.call('GET',KEYS[i]) or '0') >= tonumber(ARGV[i*2-1]) then return 0 end
end
for i=1,#KEYS do
  if redis.call('INCR',KEYS[i]) == 1 then redis.call('EXPIRE',KEYS[i],ARGV[i*2]) end
end
return 1`;
const finish = `
if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
if ARGV[2] ~= '' then redis.call('SET',KEYS[2],ARGV[2]) end
redis.call('DEL',KEYS[1])
return 1`;

const digest = (value: string) => createHash('sha256').update(value).digest();
const aiRoute = /^\/api\/v1\/(?:defense\/|ai\/|study\/|course\/chat|debt\/recovery-ai|recovery\/diagnose|courses\/create|knowledge\/(?:ask|quiz\/generate|workspace\/))/;

export function hostedRedis() {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (!url || !token) return null;
  const namespace = process.env.REPLAN_WORKSPACE_NAMESPACE || (process.env.VERCEL_ENV === 'production' ? 'production' : 'preview');
  return { db: new Database(url, token), prefix: `replan:${namespace}:v1` };
}

export function hostedWorkspace(capture: () => unknown, restore: (saved: any) => void): RequestHandler {
  const initialState = JSON.stringify(capture());
  const storage = hostedRedis();
const password = process.env.REPLAN_OWNER_PASSWORD;
const expected =
  password && password.length >= 24
    ? digest(`replan:${password}`)
    : null;

console.log('[RePlan Hosting Config]', {
  redisUrl: Boolean(process.env.UPSTASH_REDIS_REST_URL),
  redisToken: Boolean(process.env.UPSTASH_REDIS_REST_TOKEN),
  passwordConfigured: Boolean(password),
  passwordLength: password?.length ?? 0,
  passwordValid: Boolean(password && password.length >= 24),
  vercelEnv: process.env.VERCEL_ENV,
});

  return async (req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
if (!storage || !expected) {
  res.status(503).json({
    error: 'RePlan hosting is not configured.'
  });
  return;
}
    const { db, prefix } = storage;
    const auth = req.get('authorization') ?? '';
    const credentials = /^Basic ([A-Za-z0-9+/=]+)$/i.exec(auth)?.[1];
    if (!credentials || !timingSafeEqual(expected, digest(Buffer.from(credentials, 'base64').toString('utf8')))) {
      res.setHeader('WWW-Authenticate', 'Basic realm="RePlan", charset="UTF-8"');
      res.status(401).json({ error: 'Sign in to the private RePlan workspace.' });
      return;
    }
    const origin = req.get('origin');
    if (req.get('sec-fetch-site') === 'cross-site' || (origin && origin !== `https://${req.get('host')}`)) {
      res.status(403).json({ error: 'Cross-origin access is disabled.' });
      return;
    }
    if (req.method === 'GET' && req.path === '/api/v1/auth') { res.redirect(303, '/'); return; }

    const now = Date.now();
    const minute = Math.floor(now / 60_000);
    const day = Math.floor(now / 86_400_000);
    const isPost = !['HEAD', 'GET', 'OPTIONS'].includes(req.method);
    const requestPath = req.path.toLowerCase().replace(/\/$/, '');
    const costly = isPost && aiRoute.test(requestPath) && requestPath !== '/api/v1/knowledge/workspace/upload';
    const lock = `${prefix}:lock`;
    const state = `${prefix}:state`;
    const owner = randomUUID();
    let acquired = false;
    let stage = 'quota';
    try {
      const allowed = await db.command<number>('EVAL', quota, costly ? 3 : 1, `${prefix}:http:${minute}`,
        ...(costly ? [`${prefix}:ai:${minute}`, `${prefix}:ai-day:${day}`] : []),
        180, 120, ...(costly ? [12, 120, 120, 172800] : []));
      if (!allowed) {
        res.setHeader('Retry-After', '60');
        res.status(429).json({ error: 'Workspace request limit reached.' });
        return;
      }
      if (/^\/api\/v1\/(?:defense|knowledge\/workspace)(?:\/|$)/.test(requestPath)) { next(); return; }
      stage = 'lock';
      const deadline = Date.now() + 4500;
      do {
        acquired = await db.command('SET', lock, owner, 'NX', 'EX', 330) === 'OK';
        if (!acquired) await new Promise(resolve => setTimeout(resolve, 140));
      } while (!acquired && Date.now() < deadline);
      if (!acquired) {
        res.setHeader('Retry-After', '2');
        res.status(503).json({ error: 'The workspace is processing another change. Please retry.' });
        return;
      }
      stage = 'read';
      const current = await db.command<string | null>('GET', state);
      const serialized = current ?? initialState;
      stage = 'restore';
      restore(JSON.parse(serialized));
      const end = res.end.bind(res);
      let finishing = false;
      res.end = ((...args: Parameters<typeof res.end>) => {
        if (finishing) return res;
        finishing = true;
        void (async () => {
          try {
            const updated = JSON.stringify(capture());
            const saved = await db.command<number>('EVAL', finish, 2, lock, state, owner, updated === serialized ? '' : updated);
            if (!saved) throw new Error('Workspace lock expired');
            end(...args);
          } catch (error) {
            logStorageFailure('save', error);
            res.statusCode = 503;
            res.removeHeader('Content-Length');
            res.removeHeader('ETag');
            res.setHeader('Content-Type', 'application/json');
            end(JSON.stringify({ error: 'Could not save the workspace. Try again.' }));
          }
        })();
        return res;
      }) as typeof res.end;
      next();
    } catch (error) {
      logStorageFailure(stage, error);
      if (acquired) await db.command('EVAL', finish, 2, lock, state, owner, '').catch(() => {});
      res.status(503).json({ error: 'Workspace storage is temporarily unavailable.' });
    }
  };
}
