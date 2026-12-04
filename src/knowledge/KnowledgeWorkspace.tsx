import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronLeft, FileText, PanelLeft, PanelRight, Plus } from 'lucide-react';
import { createLocalStore } from '../study/localStore';
import { deleteSource, hubPost, loadSources, saveSource, sourcePayload, uploadSource } from './sourceStore';
import type { HubCitation, HubMessage, Level, LocalSource, Material, Note, Thread } from './types';
import './workspace.css';

const SourcePreview = lazy(() => import('./SourcePreview'));
const threadStore = createLocalStore<Thread[]>('knowledge-threads', []);
const noteStore = createLocalStore<Note[]>('knowledge-notes', []);
const materialStore = createLocalStore<Material[]>('knowledge-materials', []);
const newThread = (): Thread => ({ id: crypto.randomUUID(), title: 'Cuộc trò chuyện mới', messages: [], sources: [] });

export type StudioProps = {
  selected: LocalSource[];
  busy: boolean;
  perform: (label: string, work: () => Promise<void>) => Promise<void>;
  openCitation: (citation: HubCitation) => void;
  ask: (question: string) => void;
  notes: Note[];
  saveNote: (note: Note) => void;
  removeNote: (id: string) => void;
  materials: Material[];
  saveMaterial: (material: Material) => void;
  removeMaterial: (id: string) => void;
  draftNote: string | null;
  clearDraft: () => void;
  onTasksImported: () => void;
  onNavigateToCalendar: () => void;
};

type Props = {
  studio?: (props: StudioProps) => ReactNode;
  renderText?: (text: string) => ReactNode;
  onTasksImported: () => void;
  onNavigateToCalendar: () => void;
};

export function KnowledgeWorkspace({ studio, renderText, onTasksImported, onNavigateToCalendar }: Props) {
  const threads = threadStore.useValue();
  const notes = noteStore.useValue();
  const materials = materialStore.useValue();
  const [draft, setDraft] = useState(newThread);
  const [threadId, setThreadId] = useState<string>();
  const thread = threads.find(item => item.id === threadId) ?? draft;
  const [sources, setSources] = useState<LocalSource[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = sources.filter(source => selectedIds.includes(source.id));
  const key = selected.map(source => source.id).join(',');
  const [preview, setPreview] = useState<{ source: LocalSource; page: number }>();
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [studioOpen, setStudioOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState<Level>('academic');
  const [external, setExternal] = useState(false);
  const [question, setQuestion] = useState('');
  const [operation, setOperation] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [suggestions, setSuggestions] = useState<{ key: string; items: { question: string }[]; partial?: boolean }>();
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const locked = useRef(false);
  const busy = !!operation;
  const input = useRef<HTMLInputElement>(null);
  const uploadDialog = useRef<HTMLDialogElement>(null);
  const uploadRequest = useRef<AbortController | null>(null);
  const [queue, setQueue] = useState<{ id: string; file: File; status: string; error?: string }[]>([]);
  const chatHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let mounted = true;
    loadSources().then(items => {
      if (mounted) { setSources(items); setSelectedIds(items.map(item => item.id)); }
    }).catch(() => { if (mounted) setError('Không đọc được tài liệu lưu trên trình duyệt.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    // A changed scope invalidates the suggestions visibly, even if a previous response arrives later.
    if (!key) setSuggestions(undefined);
  }, [key]);

  async function perform(label: string, task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setOperation(label);
    setError('');
    setNotice('');
    try { await task(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thể hoàn tất thao tác.'); }
    finally { locked.current = false; setOperation(''); }
  }

  function storeThread(item: Thread) {
    threadStore.update(old => [item, ...old.filter(entry => entry.id !== item.id)]);
    setThreadId(item.id);
  }

  function newConversation() {
    setDraft(newThread());
    setThreadId(undefined);
    setQuestion('');
    setPreview(undefined);
  }

  function openCitation(citation: HubCitation) {
    const source = sources.find(item => item.id === citation.sourceId);
    if (!source) { setError('Nguồn này không có trong thư viện cục bộ của trình duyệt.'); return; }
    setPreview({ source, page: citation.page ?? 1 });
  }

  function citations(items?: HubCitation[]) {
    return items?.length ? <ul className="kh-citations" aria-label="Dẫn chứng">{items.map((item, i) => <li key={i}>
      <button className="kh-link" onClick={() => openCitation(item)} title={item.quote}>{item.name}{item.page !== null ? ` · Trang ${item.page}` : ''}</button>
      <details><summary>Xem trích đoạn</summary><blockquote>{item.quote}</blockquote></details>
    </li>)}</ul> : null;
  }

  async function suggest(scope = selected) {
    const result = await hubPost<{ questions: { question: string }[]; partial?: boolean }>('/suggest', { sources: sourcePayload(scope) });
    setSuggestions({ key: scope.map(item => item.id).join(','), items: result.questions, partial: result.partial });
  }

  function stage(files: File[]) {
    setQueue(old => [...old, ...files.map(file => ({ id: crypto.randomUUID(), file, status: 'Chờ tải' }))]);
  }

  async function ingest() {
    const pending = queue.filter(entry => entry.status !== 'Đã lưu');
    if (!pending.length) return;
    await perform('Đang xử lý tài liệu…', async () => {
      const request = new AbortController();
      uploadRequest.current = request;
      const change = (id: string, status: string, error?: string) =>
        setQueue(old => old.map(entry => entry.id === id ? { ...entry, status, error } : entry));
      const additions = [];
      const ids = new Set(sources.map(item => item.id));
      for (const { id, file } of pending) {
        if (request.signal.aborted) break;
        try {
          change(id, 'Đang đọc tệp…');
          const item = await uploadSource(file, request.signal, status => change(id, status));
          if (ids.has(item.id)) { change(id, 'Đã lưu', 'Nội dung trùng với một tài liệu trong thư viện.'); continue; }
          await saveSource(item);
          ids.add(item.id);
          additions.push(item);
          setSources(old => [...old, item]);
          setSelectedIds(old => [...old, item.id]);
          change(id, 'Đã lưu');
        } catch (cause) {
          change(id, request.signal.aborted ? 'Đã hủy' : 'Lỗi', request.signal.aborted ? undefined : cause instanceof Error ? cause.message : 'Không thể đọc tệp.');
        }
      }
      uploadRequest.current = null;
      if (additions.length) {
        setNotice(`Đã lưu ${additions.length} tài liệu.`);
      }
    });
  }

  function rename(item: LocalSource) {
    const name = window.prompt('Tên hiển thị của tài liệu', item.name)?.trim();
    if (!name || name.length > 255 || name === item.name) return;
    void perform('Đang đổi tên…', async () => {
      const updated = { ...item, name };
      await saveSource(updated);
      setSources(old => old.map(source => source.id === item.id ? updated : source));
      setPreview(current => current?.source.id === item.id ? { ...current, source: updated } : current);
    });
  }

  function remove(item: LocalSource) {
    if (!window.confirm(`Xóa tài liệu “${item.name}” khỏi thư viện?`)) return;
    void perform('Đang xóa…', async () => {
      await deleteSource(item.id);
      setSources(old => old.filter(source => source.id !== item.id));
      setSelectedIds(old => old.filter(id => id !== item.id));
      setPreview(current => current?.source.id === item.id ? undefined : current);
    });
  }

  function send(value: string, action?: string, replace?: string) {
    const content = value.trim();
    if (!content || !selected.length || locked.current) return;
    const selectedSet = new Set(selected.map(item => item.id));
    const validHistory = thread.messages.filter(item => item.role === 'user' || (item.citations?.length && item.citations.every(source => selectedSet.has(source.sourceId))));
    const message: HubMessage = { id: crypto.randomUUID(), role: 'user', text: content, action };
    const current = thread;
    void perform('Đang đọc nguồn để trả lời…', async () => {
      const result = await hubPost<{ answer: string; supplement?: string; citations: HubCitation[]; partial?: boolean }>('/ask', {
        question: content, action, history: validHistory, sources: sourcePayload(selected), level, external,
      });
      const reply: HubMessage = { id: crypto.randomUUID(), role: 'assistant', text: result.answer, citations: result.citations, partial: result.partial, supplement: result.supplement };
      const messages = replace ? current.messages.map(item => item.id === replace ? reply : item) : [...current.messages, message, reply];
      const scope = [...new Map([...current.sources, ...selected.map(({ id, name }) => ({ id, name }))].map(item => [item.id, item])).values()];
      storeThread({ ...current, sources: scope, title: current.messages.length ? current.title : content.slice(0, 65), messages });
      if (!action && !replace) setQuestion('');
    });
  }

  function saveNote(note: Note) {
    noteStore.update(old => [note, ...old.filter(item => item.id !== note.id)]);
  }

  function saveMaterial(material: Material) {
    materialStore.update(old => [material, ...old.filter(item => item.id !== material.id)]);
  }

  return <div className="knowledge-workspace kh">
    <header className="page-heading">
      <h1>Knowledge Hub</h1>
      <div className="kh-row">
        <button className="replan-button" aria-expanded={sourcesOpen} aria-controls="kh-sources" onClick={() => setSourcesOpen(!sourcesOpen)}><PanelLeft size={16} aria-hidden="true" /> Nguồn</button>
        <button className="replan-button" aria-expanded={studioOpen} aria-controls="kh-studio" onClick={() => setStudioOpen(!studioOpen)}><PanelRight size={16} aria-hidden="true" /> Studio</button>
      </div>
    </header>
    {error && <p className="kh-error" role="alert">{error}</p>}
    <div role="status" className="kh-muted">{operation || notice}</div>
    <div className="knowledge-layout kh-layout" data-sources={sourcesOpen} data-studio={studioOpen}>
      {sourcesOpen && <aside id="kh-sources" className="knowledge-sources kh-panel" aria-label="Nguồn tài liệu">
        <header className="kh-panel-header"><h2>Sources ({sources.length})</h2><span className="kh-muted">{selected.length} đã chọn</span></header>
        <div className="kh-stack kh-padding">
          <button className="replan-button" disabled={busy || loading} onClick={() => { uploadDialog.current?.showModal(); input.current?.click(); }}><Plus size={16} aria-hidden="true" /> Add sources</button>
          {loading ? <p>Đang đọc thư viện…</p> : !sources.length ? <p className="kh-muted">Tải tài liệu để bắt đầu hỏi đáp theo nguồn.</p> : <>
            <button className="replan-button" disabled={busy} onClick={() => setSelectedIds(selected.length === sources.length ? [] : sources.map(item => item.id))}>{selected.length === sources.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</button>
            <ul className="kh-file-list">{sources.map(item => <li key={item.id}>
              <input type="checkbox" aria-label={`Chọn ${item.name}`} checked={selectedIds.includes(item.id)} disabled={busy} onChange={event => setSelectedIds(old => event.target.checked ? [...old, item.id] : old.filter(id => id !== item.id))} />
              <button className="kh-file" title={item.name} onClick={() => setPreview({ source: item, page: 1 })}><FileText size={16} aria-hidden="true" /><span>{item.name}</span></button>
              <div className="kh-source-details kh-stack">
                <span className="kh-muted">{item.kind === 'pdf' ? `PDF · ${item.pages.length} trang` : 'TXT'} · {Math.max(1, Math.ceil(item.blob.size / 1024))} KB · Sẵn sàng</span>
                {item.warning && <span className="kh-muted">{item.warning}</span>}
                <div className="kh-row"><button className="kh-link" disabled={busy} onClick={() => rename(item)}>Đổi tên</button><button className="kh-link" disabled={busy} onClick={() => remove(item)}>Xóa</button></div>
              </div>
            </li>)}</ul>
          </>}
        </div>
      </aside>}
      <dialog ref={uploadDialog} className="kh-upload-dialog kh-stack" aria-labelledby="kh-upload-heading"
        onCancel={event => { if (uploadRequest.current) { event.preventDefault(); uploadRequest.current.abort(); } }}>
        <h2 id="kh-upload-heading">Thêm tài liệu</h2>
        <div className="kh-upload-drop kh-stack" onDragOver={event => event.preventDefault()}
          onDrop={event => { event.preventDefault(); if (!busy) stage([...event.dataTransfer.files]); }}>
          <p>Kéo thả PDF hoặc TXT vào đây. Tối đa 4 MB mỗi tệp.</p>
          <input ref={input} className="sr-only" type="file" multiple accept=".pdf,.txt,application/pdf,text/plain" tabIndex={-1} onChange={event => { stage([...event.target.files ?? []]); event.target.value = ''; }} />
          <button className="replan-button" disabled={busy} onClick={() => input.current?.click()}>Chọn tệp từ máy tính</button>
        </div>
        {!!queue.length && <ul className="kh-upload-queue kh-stack" aria-live="polite">{queue.map(entry => <li key={entry.id}>
          <span className="kh-upload-name" title={entry.file.name}>{entry.file.name}</span>
          <small>{entry.status}{entry.error && ` · ${entry.error}`}</small>
          {entry.status !== 'Đã lưu' && <button className="kh-link" disabled={busy} onClick={() => setQueue(old => old.filter(item => item.id !== entry.id))}>Bỏ tệp</button>}
        </li>)}</ul>}
        <div className="kh-row">
          <button className="replan-button" disabled={busy || !queue.some(entry => entry.status !== 'Đã lưu')} onClick={() => void ingest()}>{queue.some(entry => entry.status === 'Lỗi' || entry.status === 'Đã hủy') ? 'Thử tải lại' : 'Tải lên'}</button>
          <button className="replan-button" onClick={() => {
            if (uploadRequest.current) uploadRequest.current.abort();
            else { setQueue(old => old.filter(entry => entry.status !== 'Đã lưu')); uploadDialog.current?.close(); }
          }}>{busy ? 'Hủy tải' : 'Đóng'}</button>
        </div>
      </dialog>

      <section className="knowledge-chat kh-panel" aria-label="Vùng học tập">
        <header className="kh-panel-header">
          <h2 ref={chatHeading} tabIndex={-1}>Chat</h2>
          <button className="replan-button" disabled={busy} onClick={newConversation}>Cuộc trò chuyện mới</button>
          <button className="replan-button" aria-expanded={historyOpen} disabled={busy} onClick={() => setHistoryOpen(!historyOpen)}>Lịch sử</button>
        </header>
        <div className="kh-padding kh-stack" aria-busy={busy} id="kh-workspace">
          {historyOpen && <section className="kh-stack" aria-label="Lịch sử hội thoại">
            <label>Tìm hội thoại<input className="replan-field" value={historyQuery} onChange={event => setHistoryQuery(event.target.value)} /></label>
            {threads.filter(item => item.title.toLowerCase().includes(historyQuery.toLowerCase()) || item.messages.some(message => message.text.toLowerCase().includes(historyQuery.toLowerCase()))).map(item => <div className="kh-row" key={item.id}>
              <button className="replan-button" disabled={busy} onClick={() => { setThreadId(item.id); setPreview(undefined); setHistoryOpen(false); }}>Mở {item.title}</button>
              <label>Đổi tên<input className="replan-field" defaultValue={item.title} disabled={busy} onBlur={event => {
                const title = event.target.value.trim().slice(0, 100);
                if (title && title !== item.title) threadStore.update(old => old.map(entry => entry.id === item.id ? { ...entry, title } : entry));
              }} /></label>
              <button className="replan-button" disabled={busy} onClick={() => {
                if (!window.confirm(`Xóa hội thoại “${item.title}”?`)) return;
                threadStore.update(old => old.filter(entry => entry.id !== item.id));
                if (threadId === item.id) newConversation();
              }}>Xóa</button>
              {!!item.sources.length && <span className="kh-muted">{item.sources.map(source => source.name).join(', ')}</span>}
            </div>)}
            {!threads.length && <p className="kh-muted">Chưa có hội thoại đã lưu.</p>}
          </section>}

          {preview ? <Suspense fallback={<p role="status">Đang mở trình xem…</p>}>
            <SourcePreview key={preview.source.id + ':' + preview.page} source={preview.source} initialPage={preview.page} close={() => { setPreview(undefined); chatHeading.current?.focus(); }} />
          </Suspense> : <>
            <div className="kh-chat-log" role="log" aria-label="Tin nhắn">
              {!thread.messages.length && <div className="kh-stack">
                <h3>Hỏi về tài liệu đang chọn</h3>
                <p className="kh-muted">Tải tệp hoặc chọn nguồn để bắt đầu. Câu trả lời có thể mở trích đoạn và trang gốc.</p>
              </div>}
              {thread.messages.map((message, index) => <article className={`kh-message kh-${message.role}`} key={message.id}>
                <strong>{message.role === 'user' ? 'Bạn' : 'RePlan'}{message.action ? ` · ${message.action}` : ''}</strong>
                {renderText ? renderText(message.text) : <p className="kh-pre">{message.text}</p>}
                {citations(message.citations)}
                {message.partial && <p className="kh-muted">Câu trả lời dùng các đoạn được truy xuất từ tài liệu dài.</p>}
                {message.supplement && <details><summary>Kiến thức bổ sung ngoài tài liệu</summary><p>{message.supplement}</p></details>}
                {message.role === 'assistant' && <details>
                  <summary>Hành động</summary>
                  <div className="kh-row">
                    {['Giải thích dễ hiểu hơn', 'Giải thích từng bước', 'Cho ví dụ minh họa', 'Tóm tắt nội dung', 'Tạo bài tập tương tự'].map(action => <button key={action} type="button" className="replan-button" disabled={busy || !selected.length} onClick={() => send(message.text.slice(0, 6000), action)}>{action}</button>)}
                    <button className="replan-button" disabled={busy || !selected.length} onClick={() => send(thread.messages[index - 1]?.text || message.text, undefined, message.id)}>Tạo lại</button>
                    <button className="replan-button" onClick={() => { void perform('Đang sao chép…', async () => { await navigator.clipboard.writeText(message.text); setNotice('Đã sao chép.'); }); }}>Sao chép</button>
                    <button className="replan-button" disabled={busy} onClick={() => { saveNote({ id: crypto.randomUUID(), title: thread.title, text: message.text, group: '', sources: message.citations?.map(item => item.sourceId) ?? [] }); setNotice('Đã lưu ghi chú.'); }}>Lưu vào ghi chú</button>
                    <button className="replan-button" disabled={busy || !selected.length} onClick={() => { setDraftNote(message.text); setStudioOpen(true); }}>Tạo Flashcard</button>
                  </div>
                </details>}
              </article>)}
            </div>
            {key && <section className="kh-stack" aria-label="Câu hỏi gợi ý">
              <button className="replan-button" disabled={busy} onClick={() => void perform('Đang gợi ý câu hỏi…', () => suggest())}>Gợi ý câu hỏi</button>
              {suggestions?.key === key && <div className="kh-row">{suggestions.items.map(item => <button key={item.question} disabled={busy} className="replan-button" onClick={() => send(item.question)}>{item.question}</button>)}
              {suggestions.partial && <p className="kh-muted">Gợi ý từ các đoạn được chọn trong tài liệu dài.</p>}</div>}
            </section>}
            <form className="kh-stack" onSubmit={event => { event.preventDefault(); send(question); }}>
              <div className="kh-row"><label>Cấp giải thích <select value={level} onChange={event => setLevel(event.target.value as Level)} disabled={busy}>
                <option value="beginner">Beginner</option><option value="academic">Academic</option><option value="advanced">Advanced</option>
              </select></label><label><input type="checkbox" checked={external} onChange={event => setExternal(event.target.checked)} disabled={busy} /> Cho phép kiến thức bổ sung</label></div>
              <label htmlFor="kh-question">Câu hỏi</label>
              <textarea className="replan-field" id="kh-question" rows={3} maxLength={6000} value={question} onChange={event => setQuestion(event.target.value)} />
              {!selected.length && <p className="kh-muted">Chọn tài liệu để hỏi ở chế độ Grounded in Files.</p>}
              <button className="replan-button" data-variant="primary" disabled={!question.trim() || busy || !selected.length}>Gửi câu hỏi</button>
            </form>
          </>}
        </div>
      </section>

      {studioOpen && <aside id="kh-studio" className="knowledge-studio kh-panel" aria-label="Studio">
        <header className="kh-panel-header"><h2>Studio</h2><BookOpen size={16} aria-hidden="true" /></header>
        <div className="kh-padding kh-stack">
          {studio ? studio({ selected, busy, perform, openCitation, ask: send, notes, saveNote, removeNote: id => noteStore.update(old => old.filter(item => item.id !== id)), materials, saveMaterial, removeMaterial: id => materialStore.update(old => old.filter(item => item.id !== id)), draftNote, clearDraft: () => setDraftNote(null), onTasksImported, onNavigateToCalendar })
            : <button className="replan-button" onClick={() => setStudioOpen(false)}><ChevronLeft size={16} aria-hidden="true" /> Mở rộng Chat</button>}
        </div>
      </aside>}
    </div>
  </div>;
}
