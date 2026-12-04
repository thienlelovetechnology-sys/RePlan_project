import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { DefenseDocuments } from '../src/defense/assignmentDefense.js';
import type { Source, UploadDocument } from '../src/defense/pipeline.js';

const MAX_PAGES = 150;
const MAX_TEXT = 350_000;
const normalize = (text: string) => text.normalize('NFC').replace(/\s+/g, ' ').trim();

async function readPages(file: UploadDocument) {
  if (file.mime === 'text/plain') return [normalize(file.content)];
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({
    data: Uint8Array.from(Buffer.from(file.content, 'base64')),
    standardFontDataUrl: join(dirname(createRequire(join(process.cwd(), 'package.json')).resolve('pdfjs-dist/package.json')), 'standard_fonts') + '/',
    disableFontFace: true,
    useSystemFonts: false,
  });
  const timeout = setTimeout(() => { void task.destroy().catch(() => {}); }, 12_000);
  try {
    const pdf = await task.promise;
    if (pdf.numPages > MAX_PAGES) throw new Error('PDF vượt giới hạn 150 trang. Hãy tách tài liệu theo phần cần bảo vệ.');
    const pages: string[] = [];
    let characters = 0;
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      const text = normalize(items.map(item => 'str' in item ? item.str : '').join(' '));
      characters += text.length;
      if (characters > MAX_TEXT) throw new Error('Văn bản PDF quá dài. Hãy tách tài liệu theo phần cần bảo vệ.');
      pages.push(text);
      page.cleanup();
    }
    return pages;
  } finally {
    clearTimeout(timeout);
    await task.destroy().catch(() => {});
  }
}

export async function loadGrounding(documents: DefenseDocuments) {
  const roles = ['assignment', 'solution'] as const;
  const pages = { assignment: [] as string[], solution: [] as string[] };
  const limitations: string[] = [];
  for (const role of roles) {
    const document = documents[role];
    try {
      pages[role] = await readPages(document);
    } catch {
      limitations.push(`${document.name}: không trích xuất được PDF đáng tin cậy. Hãy dùng PDF có lớp văn bản hoặc TXT, tối đa 150 trang PDF.`);
    }
    if (pages[role].some(page => !page)) {
      limitations.push(`${document.name}: một số trang không có văn bản trích xuất. Ảnh scan và công thức thiếu lớp chữ không thể dùng để xác minh.`);
    }
  }
  const verified = (reference: unknown, expectedRole?: Source['role']): Source | null => {
    if (!reference || typeof reference !== 'object') return null;
    const { role, page, quote } = reference as Record<string, unknown>;
    if ((role !== 'assignment' && role !== 'solution') || (expectedRole && role !== expectedRole)
        || typeof quote !== 'string' || quote.length > 2000) return null;
    const normalized = normalize(quote);
    if (normalized.length < 8) return null;
    const index = documents[role].mime === 'text/plain' ? (page === null ? 0 : -1)
      : typeof page === 'number' && Number.isSafeInteger(page) && page > 0 ? page - 1 : -1;
    return index >= 0 && pages[role][index]?.includes(normalized) ? { role, page: page as number | null, quote: normalized } : null;
  };
  const parts = roles.map(role => ({
    text: JSON.stringify({
      sourceRole: role === 'assignment' ? 'ASSIGNMENT' : 'SOLUTION',
      sourceDocument: documents[role].name,
      pages: pages[role].map((content, index) => ({ page: documents[role].mime === 'text/plain' ? null : index + 1, content })),
    }),
  }));
  function excerpts(presentation: string[]) {
    const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
    const spoken = new Set(words(presentation.join(' ')));
    return roles.flatMap(role => {
      const hits: { source: Source; relevance: number }[] = [];
      for (const [index, page] of pages[role].entries()) {
        for (let start = 0; start < page.length; start += 420) {
          const quote = page.slice(start, start + 650).trim();
          if (quote.length < 8) continue;
          const relevance = [...new Set(words(quote))].filter(word => spoken.has(word)).length;
          hits.push({ source: { role, page: documents[role].mime === 'text/plain' ? null : index + 1, quote }, relevance });
        }
      }
      return hits.sort((a, b) => b.relevance - a.relevance).slice(0, 5).map(item => item.source);
    });
  }
  return { verified, parts, excerpts, limitations, unreadable: roles.some(role => !pages[role].some(Boolean)) };
}

export type Grounding = Awaited<ReturnType<typeof loadGrounding>>;
