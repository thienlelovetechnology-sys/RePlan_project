import { setTimeout as delay } from 'node:timers/promises';
import { ApiError, type GenerateContentParameters, type GoogleGenAI } from '@google/genai';

export type GeminiProgress =
  | { phase: 'retry'; attempt: number; waitMs: number }
  | { phase: 'fallback'; model: string };

const sdkOptions = { retryOptions: { attempts: 1 } };
const retryDelays = [2000, 4000, 8000];
const verified = new WeakMap<GoogleGenAI, Map<string, { expires: number; result: Promise<string | undefined> }>>();

export const geminiStatus = (error: unknown) => error instanceof ApiError ? error.status : undefined;

export function describeGeminiError(error: unknown) {
  const status = geminiStatus(error);
  let message = error instanceof Error ? error.message : String(error);
  let reason: string | undefined;
  try {
    const envelope = JSON.parse(message)?.error;
    if (typeof envelope?.message === 'string') message = envelope.message;
    if (typeof envelope?.status === 'string' && /^[A-Z_]+$/.test(envelope.status)) reason = envelope.status;
  } catch { /* Some SDK errors contain plain text. */ }
  for (const key of [process.env.GEMINI_API_KEY, process.env.API_KEY]) {
    if (key) message = message.replaceAll(key, '[REDACTED]');
  }
  return { status, reason, message: message.replace(/AIza[\w-]+|(?:key|api_key)=[^&\s]+/gi, '[REDACTED]').slice(0, 500) };
}

function logFailure(model: string, error: unknown, phase: string) {
  console.warn('[Gemini]', { model, phase, ...describeGeminiError(error) });
}

function createProbePdf() {
  const mark = 'REPLAN-CHECK-271';
  const stream = `BT /F1 18 Tf 24 64 Td (${mark}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 100] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return { mark, data: Buffer.from(pdf).toString('base64') };
}

async function discover(ai: GoogleGenAI, primary: string) {
  const normalize = (name?: string) => name?.replace(/^models\//, '') ?? '';
  let candidates: string[] = [];
  try {
    const models = await ai.models.list({ config: { pageSize: 100, httpOptions: { ...sdkOptions, timeout: 5000 } } });
    candidates = models.page
      .filter(model => model.supportedActions?.includes('generateContent') && !/deprecated|discontinued/i.test(model.description ?? ''))
      .map(model => normalize(model.name))
      .filter(name => name !== normalize(primary) && /^gemini-\d+(?:\.\d+)?-(?:flash(?:-lite)?|pro)(?:-\d{3})?$/.test(name))
      .sort((left, right) => {
        const rank = (name: string) => name.includes('-pro') ? 2 : Number(name.includes('-lite') !== primary.includes('-lite'));
        return rank(left) - rank(right) || right.localeCompare(left, undefined, { numeric: true });
      });
  } catch (error) {
    logFailure(primary, error, 'list fallback models');
    return;
  }
  const { mark, data } = createProbePdf();
  const controller = new AbortController();
  try {
    return await Promise.any([...new Set(candidates)].slice(0, 3).map(async model => {
      try {
        const result = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [
            { text: 'Read the exact identifier printed on the PDF. Return it in the token field.' },
            { inlineData: { mimeType: 'application/pdf', data } },
          ] }],
          config: {
            abortSignal: controller.signal,
            httpOptions: { ...sdkOptions, timeout: 15_000 },
            responseMimeType: 'application/json',
            responseJsonSchema: { type: 'object', properties: { token: { type: 'string' } }, required: ['token'] },
            maxOutputTokens: 256,
          },
        });
        if (JSON.parse(result.text ?? 'null')?.token !== mark) throw new Error('PDF probe response did not match the schema and identifier');
        return model;
      } catch (error) {
        if (!controller.signal.aborted) logFailure(model, error, 'PDF and JSON capability probe');
        throw error;
      }
    }));
  } catch {
    return undefined;
  } finally {
    controller.abort();
  }
}

export async function findGeminiFallback(ai: GoogleGenAI, primary: string) {
  let cache = verified.get(ai);
  if (!cache) {
    cache = new Map();
    verified.set(ai, cache);
  }
  const cached = cache.get(primary);
  if (cached && cached.expires > Date.now()) return cached.result;
  if (cache.size >= 32) cache.delete(cache.keys().next().value!);
  const entry = { expires: Date.now() + 60_000, result: discover(ai, primary) };
  cache.set(primary, entry);
  const model = await entry.result;
  entry.expires = Date.now() + (model ? 600_000 : 30_000);
  return model;
}

export async function generateWithGemini(
  ai: GoogleGenAI,
  request: GenerateContentParameters,
  onProgress?: (event: GeminiProgress | null) => void,
  clock = { sleep: (ms: number) => delay(ms), random: Math.random },
) {
  let model = request.model;
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await ai.models.generateContent({
          ...request, model,
          config: { ...request.config, httpOptions: { ...request.config?.httpOptions, ...sdkOptions } },
        });
      } catch (error) {
        logFailure(model, error, `generation attempt ${attempt + 1}`);
        const base = retryDelays[attempt];
        if (geminiStatus(error) !== 503 || base === undefined) throw error;
        const waitMs = base + Math.floor(base * 0.25 * clock.random());
        onProgress?.({ phase: 'retry', attempt: attempt + 1, waitMs });
        if (attempt === retryDelays.length - 1) {
          // Discover alongside the last backoff. The fallback uses that last slot.
          const [fallback] = await Promise.all([findGeminiFallback(ai, request.model), clock.sleep(waitMs)]);
          if (fallback) {
            model = fallback;
            onProgress?.({ phase: 'fallback', model });
          }
        } else {
          await clock.sleep(waitMs);
        }
      }
    }
  } finally {
    onProgress?.(null);
  }
}
