import { apiRequest, jsonRequest } from '../services/apiClient';
import type { HubSource, LocalSource } from './types';

const apiRoot = '/api/v1/knowledge/workspace';
export const hubPost = <T>(route: string, body: unknown) => apiRequest<T>(apiRoot + route, jsonRequest(body));
export const sourcePayload = (sources: LocalSource[]) => sources.map(({ id, name, pages, kind }) => ({ id, name, pages, kind }));

let database: Promise<IDBDatabase> | undefined;
function openDb() {
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('replan-knowledge-workspace', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('sources', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => { database = undefined; throw error; });
  return database;
}

export async function loadSources(): Promise<LocalSource[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction('sources').objectStore('sources').getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveSource(value: LocalSource) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('sources', 'readwrite');
    transaction.objectStore('sources').put(value);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function deleteSource(id: string) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('sources', 'readwrite');
    transaction.objectStore('sources').delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

export function sourceBelongsToNotebook(source: LocalSource, notebookId: string, includeLegacy: boolean): boolean {
  const owners = source.notebookIds;
  if (owners && owners.length > 0) return owners.includes(notebookId);
  return includeLegacy;
}

export async function saveSourceForNotebook(item: LocalSource, notebookId: string): Promise<LocalSource> {
  const all = await loadSources();
  const existing = all.find(entry => entry.id === item.id);
  const notebookIds = Array.from(new Set([...(existing?.notebookIds ?? []), ...(item.notebookIds ?? []), notebookId]));
  const merged: LocalSource = {
    ...(existing ?? item),
    name: item.name || existing?.name || 'Tài liệu',
    pages: item.pages.length ? item.pages : existing?.pages ?? [],
    blob: item.blob ?? existing?.blob,
    notebookIds,
  };
  await saveSource(merged);
  return merged;
}

export async function removeSourceFromNotebook(item: LocalSource, notebookId: string): Promise<void> {
  const remaining = (item.notebookIds ?? []).filter(id => id !== notebookId);
  if (remaining.length === 0) {
    await deleteSource(item.id);
  } else {
    await saveSource({ ...item, notebookIds: remaining });
  }
}

export async function uploadTextSource(
  title: string,
  textContent: string,
  signal: AbortSignal,
  onProgress: (status: string) => void = () => {}
): Promise<LocalSource> {
  const cleanTitle = (title.trim() || 'Tài liệu văn bản').slice(0, 240);
  const fileName = /\.txt$/i.test(cleanTitle) ? cleanTitle : `${cleanTitle}.txt`;
  const file = new File([textContent], fileName, { type: 'text/plain' });
  return uploadSource(file, signal, onProgress);
}

export async function uploadSource(file: File, signal: AbortSignal, onProgress: (status: string) => void): Promise<LocalSource> {
  if (file.size > 4 * 1024 * 1024) throw new Error('Tệp vượt quá 4 MB.');
  if (!file.size) throw new Error('Tệp rỗng.');
  const kind = /\.pdf$/i.test(file.name) ? 'application/pdf' : /\.txt$/i.test(file.name) ? 'text/plain' : '';
  if (!kind) throw new Error('Chỉ hỗ trợ PDF hoặc TXT.');
  const content = kind === 'text/plain' ? await file.text() : await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Không đọc được tệp.'));
    reader.readAsDataURL(file);
  });
  signal.throwIfAborted();
  const source = await new Promise<HubSource>((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    request.open('POST', apiRoot + '/upload');
    request.responseType = 'json';
    request.setRequestHeader('Content-Type', 'application/json');
    request.upload.onprogress = event => onProgress(event.lengthComputable ? `Đang tải ${Math.round(100 * event.loaded / event.total)}%` : 'Đang tải…');
    request.upload.onload = () => onProgress('Đang trích xuất…');
    request.onload = () => {
      if (request.status === 201 && request.response?.id) resolve(request.response);
      else reject(new Error(request.response?.error || (request.status === 413
        ? 'Tệp vượt giới hạn upload của máy chủ. Hãy dùng tệp nhỏ hơn.'
        : `Tải tệp thất bại (HTTP ${request.status}).`)));
    };
    request.onerror = () => reject(new Error('Mất kết nối khi tải tệp.'));
    request.ontimeout = () => reject(new Error('Máy chủ mất quá nhiều thời gian để đọc tệp.'));
    request.onabort = () => reject(new DOMException('Đã hủy', 'AbortError'));
    request.onloadend = () => signal.removeEventListener('abort', abort);
    request.timeout = 45_000;
    signal.addEventListener('abort', abort, { once: true });
    request.send(JSON.stringify({ name: file.name, mime: kind, content }));
  });
  return { ...source, blob: file.slice(0, file.size, kind) };
}
