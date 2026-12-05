import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ClipboardPaste,
  FilePlus2,
  FileText,
  History,
  PanelLeft,
  PanelRight,
  Plus,
  Send,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { HelpTip } from '../components/ui/UiPrimitives';
import { createLocalStore } from '../study/localStore';
import type { CourseItem } from '../types';
import {
  loadSources,
  removeSourceFromNotebook,
  saveSource,
  saveSourceForNotebook,
  sourceBelongsToNotebook,
  sourcePayload,
  uploadSource,
  uploadTextSource,
  hubPost,
} from './sourceStore';
import type {
  HubCitation,
  HubMessage,
  KnowledgeNotebook,
  Level,
  LocalSource,
  Material,
  Note,
  Thread,
} from './types';
import './workspace.css';

const SourcePreview = lazy(() => import('./SourcePreview'));
export const threadStore = createLocalStore<Thread[]>('knowledge-threads', []);
export const noteStore = createLocalStore<Note[]>('knowledge-notes', []);
export const materialStore = createLocalStore<Material[]>('knowledge-materials', []);
const newThread = (notebookId: string): Thread => ({
  id: crypto.randomUUID(),
  title: 'Cuộc trò chuyện mới',
  messages: [],
  sources: [],
  notebookId,
});

const STARTER_PROMPTS = [
  'Tóm tắt các ý chính trong nguồn',
  'Liệt kê khái niệm & công thức quan trọng',
  'Đặt 5 câu hỏi kiểm tra hiểu bài',
];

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
  notebook: KnowledgeNotebook;
  linkedCourse?: CourseItem;
  includeLegacy?: boolean;
  onBack: () => void;
  studio?: (props: StudioProps) => ReactNode;
  renderText?: (text: string) => ReactNode;
  onTasksImported: () => void;
  onNavigateToCalendar: () => void;
};

function buildCourseSyllabusText(course: CourseItem): string {
  const lines: string[] = [
    `KHÓA HỌC: ${course.title}`,
    course.goalTopic ? `Chủ đề mục tiêu: ${course.goalTopic}` : '',
    course.desiredOutcome ? `Kết quả kỳ vọng: ${course.desiredOutcome}` : '',
    course.learningPreferences ? `Phương pháp học: ${course.learningPreferences}` : '',
    '',
    'CẤU TRÚC LỘ TRÌNH & NỘI DUNG BÀI HỌC:',
  ];

  for (const node of course.nodes ?? []) {
    lines.push(`\n• ${node.title} [${node.type}]`);
    if (node.summaryText) lines.push(`  Tóm tắt: ${node.summaryText}`);
    if (node.learningObjectives?.length) {
      lines.push(`  Mục tiêu: ${node.learningObjectives.join('; ')}`);
    }
    if (node.lessonOutline?.length) {
      lines.push(
        `  Nội dung chính: ${node.lessonOutline
          .map((item) => `${item.title} (${item.detail})`)
          .join(' | ')}`
      );
    }
    if (node.practicePrompt) lines.push(`  Thực hành: ${node.practicePrompt}`);
  }

  return lines.filter((line) => line !== undefined).join('\n').trim();
}

export function KnowledgeWorkspace({
  notebook,
  linkedCourse,
  includeLegacy = false,
  onBack,
  studio,
  renderText,
  onTasksImported,
  onNavigateToCalendar,
}: Props) {
  const allThreads = threadStore.useValue();
  const allNotes = noteStore.useValue();
  const allMaterials = materialStore.useValue();

  const notebookThreads = useMemo(
    () =>
      allThreads.filter(
        (t) => t.notebookId === notebook.id || (includeLegacy && !t.notebookId)
      ),
    [allThreads, includeLegacy, notebook.id]
  );
  const notebookNotes = useMemo(
    () =>
      allNotes.filter(
        (n) => n.notebookId === notebook.id || (includeLegacy && !n.notebookId)
      ),
    [allNotes, includeLegacy, notebook.id]
  );
  const notebookMaterials = useMemo(
    () =>
      allMaterials.filter(
        (m) => m.notebookId === notebook.id || (includeLegacy && !m.notebookId)
      ),
    [allMaterials, includeLegacy, notebook.id]
  );

  const [draft, setDraft] = useState<Thread>(() => newThread(notebook.id));
  const [threadId, setThreadId] = useState<string>();
  const thread = notebookThreads.find((item) => item.id === threadId) ?? draft;

  const [sources, setSources] = useState<LocalSource[]>([]);
  const notebookSources = useMemo(
    () =>
      sources.filter((source) =>
        sourceBelongsToNotebook(source, notebook.id, includeLegacy)
      ),
    [includeLegacy, notebook.id, sources]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = useMemo(
    () => notebookSources.filter((source) => selectedIds.includes(source.id)),
    [notebookSources, selectedIds]
  );
  const key = selected.map((source) => source.id).join(',');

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
  const [suggestions, setSuggestions] = useState<{
    key: string;
    items: { question: string }[];
    partial?: boolean;
  }>();
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [uploadTab, setUploadTab] = useState<'file' | 'paste'>('file');
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');

  const locked = useRef(false);
  const busy = !!operation;
  const input = useRef<HTMLInputElement>(null);
  const uploadDialog = useRef<HTMLDialogElement>(null);
  const uploadRequest = useRef<AbortController | null>(null);
  const [queue, setQueue] = useState<
    { id: string; file: File; status: string; error?: string }[]
  >([]);
  const chatHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    loadSources()
      .then((items) => {
        if (!mounted) return;
        setSources(items);
        const scoped = items.filter((s) =>
          sourceBelongsToNotebook(s, notebook.id, includeLegacy)
        );
        setSelectedIds(scoped.map((item) => item.id));
      })
      .catch(() => {
        if (mounted) setError('Không đọc được tài liệu lưu trên trình duyệt.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [includeLegacy, notebook.id]);

  useEffect(() => {
    setDraft(newThread(notebook.id));
    setThreadId(undefined);
    setQuestion('');
    setPreview(undefined);
    setHistoryOpen(false);
    setSuggestions(undefined);
    setError('');
    setNotice('');
  }, [notebook.id]);

  useEffect(() => {
    if (!key) setSuggestions(undefined);
  }, [key]);

  async function perform(label: string, task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setOperation(label);
    setError('');
    setNotice('');
    try {
      await task();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Không thể hoàn tất thao tác.'
      );
    } finally {
      locked.current = false;
      setOperation('');
    }
  }

  function storeThread(item: Thread) {
    const stamped: Thread = { ...item, notebookId: notebook.id };
    threadStore.update((old) => [
      stamped,
      ...old.filter((entry) => entry.id !== stamped.id),
    ]);
    setThreadId(stamped.id);
  }

  function newConversation() {
    setDraft(newThread(notebook.id));
    setThreadId(undefined);
    setQuestion('');
    setPreview(undefined);
  }

  function openCitation(citation: HubCitation) {
    const source = notebookSources.find((item) => item.id === citation.sourceId);
    if (!source) {
      setError('Nguồn này không có trong thư viện cục bộ của sổ tay.');
      return;
    }
    setPreview({ source, page: citation.page ?? 1 });
  }

  function citations(items?: HubCitation[]) {
    return items?.length ? (
      <ul className="kh-citations" aria-label="Dẫn chứng">
        {items.map((item, i) => (
          <li key={i}>
            <button
              className="kh-link"
              onClick={() => openCitation(item)}
              title={item.quote}
            >
              {item.name}
              {item.page !== null ? ` · Trang ${item.page}` : ''}
            </button>
            <details>
              <summary>Xem trích đoạn</summary>
              <blockquote>{item.quote}</blockquote>
            </details>
          </li>
        ))}
      </ul>
    ) : null;
  }

  async function suggest(scope = selected) {
    const result = await hubPost<{
      questions: { question: string }[];
      partial?: boolean;
    }>('/suggest', { sources: sourcePayload(scope) });
    setSuggestions({
      key: scope.map((item) => item.id).join(','),
      items: result.questions,
      partial: result.partial,
    });
  }

  function stage(files: File[]) {
    setQueue((old) => [
      ...old,
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        file,
        status: 'Chờ tải',
      })),
    ]);
  }

  function attachSavedSource(saved: LocalSource) {
    setSources((old) =>
      old.some((s) => s.id === saved.id)
        ? old.map((s) => (s.id === saved.id ? saved : s))
        : [...old, saved]
    );
    setSelectedIds((old) => (old.includes(saved.id) ? old : [...old, saved.id]));
  }

  async function ingest() {
    const pending = queue.filter((entry) => entry.status !== 'Đã lưu');
    if (!pending.length) return;
    await perform('Đang xử lý tài liệu…', async () => {
      const request = new AbortController();
      uploadRequest.current = request;
      const change = (id: string, status: string, err?: string) =>
        setQueue((old) =>
          old.map((entry) =>
            entry.id === id ? { ...entry, status, error: err } : entry
          )
        );
      const additions: LocalSource[] = [];
      const notebookIds = new Set(notebookSources.map((item) => item.id));
      for (const { id, file } of pending) {
        if (request.signal.aborted) break;
        try {
          change(id, 'Đang đọc tệp…');
          const item = await uploadSource(file, request.signal, (status) =>
            change(id, status)
          );
          if (notebookIds.has(item.id)) {
            change(id, 'Đã lưu', 'Nội dung trùng với một nguồn đã có trong sổ tay.');
            continue;
          }
          const saved = await saveSourceForNotebook(item, notebook.id);
          notebookIds.add(saved.id);
          additions.push(saved);
          attachSavedSource(saved);
          change(id, 'Đã lưu');
        } catch (cause) {
          change(
            id,
            request.signal.aborted ? 'Đã hủy' : 'Lỗi',
            request.signal.aborted
              ? undefined
              : cause instanceof Error
              ? cause.message
              : 'Không thể đọc tệp.'
          );
        }
      }
      uploadRequest.current = null;
      if (additions.length) {
        setNotice(`Đã thêm ${additions.length} nguồn vào sổ tay.`);
      }
    });
  }

  async function handleSavePastedText(event: React.FormEvent) {
    event.preventDefault();
    const content = pasteText.trim();
    if (!content) {
      setError('Vui lòng dán nội dung văn bản trước khi lưu.');
      return;
    }
    await perform('Đang lưu đoạn văn bản làm nguồn…', async () => {
      const controller = new AbortController();
      uploadRequest.current = controller;
      const uploaded = await uploadTextSource(
        pasteTitle || `Ghi chú nhanh ${notebookSources.length + 1}`,
        content,
        controller.signal
      );
      uploadRequest.current = null;
      if (notebookSources.some((s) => s.id === uploaded.id)) {
        setNotice('Nội dung này đã có trong sổ tay.');
        uploadDialog.current?.close();
        return;
      }
      const saved = await saveSourceForNotebook(uploaded, notebook.id);
      attachSavedSource(saved);
      setPasteTitle('');
      setPasteText('');
      uploadDialog.current?.close();
      setNotice(`Đã thêm nguồn “${saved.name}”.`);
    });
  }

  function importCourseSyllabus() {
    if (!linkedCourse) return;
    const textContent = buildCourseSyllabusText(linkedCourse);
    if (!textContent) return;
    void perform('Đang nhập đề cương khóa học…', async () => {
      const controller = new AbortController();
      const uploaded = await uploadTextSource(
        `${linkedCourse.title} · Đề cương khóa học`,
        textContent,
        controller.signal
      );
      if (notebookSources.some((s) => s.id === uploaded.id)) {
        setNotice('Đề cương khóa học đã có trong cột Dữ liệu.');
        return;
      }
      const saved = await saveSourceForNotebook(uploaded, notebook.id);
      attachSavedSource(saved);
      setNotice(`Đã nhập đề cương “${linkedCourse.title}” vào Dữ liệu.`);
    });
  }

  function rename(item: LocalSource) {
    const name = window.prompt('Tên hiển thị của tài liệu', item.name)?.trim();
    if (!name || name.length > 255 || name === item.name) return;
    void perform('Đang đổi tên…', async () => {
      const updated = { ...item, name };
      await saveSource(updated);
      setSources((old) =>
        old.map((source) => (source.id === item.id ? updated : source))
      );
      setPreview((current) =>
        current?.source.id === item.id ? { ...current, source: updated } : current
      );
    });
  }

  function remove(item: LocalSource) {
    if (!window.confirm(`Xóa tài liệu “${item.name}” khỏi sổ tay này?`)) return;
    void perform('Đang xóa…', async () => {
      await removeSourceFromNotebook(item, notebook.id);
      const remaining = (item.notebookIds ?? []).filter((id) => id !== notebook.id);
      setSources((old) =>
        remaining.length === 0
          ? old.filter((source) => source.id !== item.id)
          : old.map((source) =>
              source.id === item.id ? { ...source, notebookIds: remaining } : source
            )
      );
      setSelectedIds((old) => old.filter((id) => id !== item.id));
      setPreview((current) =>
        current?.source.id === item.id ? undefined : current
      );
    });
  }

  function send(value: string, action?: string, replace?: string) {
    const content = value.trim();
    if (!content || !selected.length || locked.current) return;
    const selectedSet = new Set(selected.map((item) => item.id));
    const validHistory = thread.messages.filter(
      (item) =>
        item.role === 'user' ||
        (item.citations?.length &&
          item.citations.every((source) => selectedSet.has(source.sourceId)))
    );
    const message: HubMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: content,
      action,
    };
    const current = thread;
    void perform('Đang đọc nguồn để trả lời…', async () => {
      const result = await hubPost<{
        answer: string;
        supplement?: string;
        citations: HubCitation[];
        partial?: boolean;
      }>('/ask', {
        question: content,
        action,
        history: validHistory,
        sources: sourcePayload(selected),
        level,
        external,
      });
      const reply: HubMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: result.answer,
        citations: result.citations,
        partial: result.partial,
        supplement: result.supplement,
      };
      const messages = replace
        ? current.messages.map((item) => (item.id === replace ? reply : item))
        : [...current.messages, message, reply];
      const scope = [
        ...new Map(
          [
            ...current.sources,
            ...selected.map(({ id, name }) => ({ id, name })),
          ].map((item) => [item.id, item])
        ).values(),
      ];
      storeThread({
        ...current,
        notebookId: notebook.id,
        sources: scope,
        title: current.messages.length ? current.title : content.slice(0, 65),
        messages,
      });
      if (!action && !replace) setQuestion('');
    });
  }

  function saveNote(note: Note) {
    const stamped: Note = { ...note, notebookId: note.notebookId || notebook.id };
    noteStore.update((old) => [
      stamped,
      ...old.filter((item) => item.id !== stamped.id),
    ]);
  }

  function saveMaterial(material: Material) {
    const stamped: Material = {
      ...material,
      notebookId: material.notebookId || notebook.id,
    };
    materialStore.update((old) => [
      stamped,
      ...old.filter((item) => item.id !== stamped.id),
    ]);
  }

  function openAddSourceModal(mode: 'file' | 'paste' = 'file') {
    setUploadTab(mode);
    uploadDialog.current?.showModal();
  }

  return (
    <div className="knowledge-workspace kh animate-fade-in">
      <header className="kh-notebook-topbar">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="replan-button shrink-0"
            data-size="sm"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Sổ tay</span>
          </button>
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ background: notebook.color || 'var(--rp-primary)' }}
            aria-hidden="true"
          />
          <h1 className="min-w-0 truncate text-lg font-semibold text-ink sm:text-xl" title={notebook.title}>
            {notebook.title}
          </h1>
          <span
            className="replan-badge shrink-0"
            data-tone={notebook.kind === 'course' ? 'primary' : undefined}
          >
            {notebook.kind === 'course' ? 'Khóa học' : 'Sổ tay'}
          </span>
          <HelpTip
            title="Không gian 3 cột"
            text="Cột trái quản lý dữ liệu nguồn, giữa để hỏi đáp AI có trích dẫn, cột phải tạo Flashcard, Mind Map, Quiz và đề thi thử."
            align="left"
          />
        </div>

        <div className="kh-row shrink-0">
          {(operation || notice) && (
            <span role="status" className="hidden xl:inline-block max-w-[14rem] truncate rounded-md bg-subtle px-2.5 py-1 text-xs text-secondary">
              {operation || notice}
            </span>
          )}
          <button
            type="button"
            className="replan-button"
            data-size="sm"
            aria-pressed={sourcesOpen}
            aria-expanded={sourcesOpen}
            aria-controls="kh-sources"
            onClick={() => setSourcesOpen(!sourcesOpen)}
          >
            <PanelLeft size={15} aria-hidden="true" />
            <span>Dữ liệu ({notebookSources.length})</span>
          </button>
          <button
            type="button"
            className="replan-button"
            data-size="sm"
            aria-pressed={studioOpen}
            aria-expanded={studioOpen}
            aria-controls="kh-studio"
            onClick={() => setStudioOpen(!studioOpen)}
          >
            <PanelRight size={15} aria-hidden="true" />
            <span>Tính năng</span>
          </button>
        </div>
      </header>

      {error && (
        <p className="kh-error" role="alert">
          {error}
        </p>
      )}
      {(operation || notice) && (
        <div role="status" className="kh-muted mt-1.5 px-1 text-xs xl:hidden">
          {operation || notice}
        </div>
      )}

      <div
        className="knowledge-layout kh-layout mt-3"
        data-sources={sourcesOpen}
        data-studio={studioOpen}
      >
        {/* Column 1: Dữ liệu (Sources) */}
        {sourcesOpen && (
          <aside
            id="kh-sources"
            className="knowledge-sources kh-panel"
            aria-label="Dữ liệu nguồn"
          >
            <header className="kh-panel-header">
              <h2>Dữ liệu</h2>
              <span className="replan-badge tabular-nums">
                {selected.length}/{notebookSources.length} chọn
              </span>
            </header>
            <div className="kh-panel-body kh-padding kh-stack">
              <div className="grid gap-2">
                <button
                  type="button"
                  className="replan-button w-full justify-center"
                  data-variant="primary"
                  data-size="sm"
                  disabled={busy || loading}
                  onClick={() => openAddSourceModal('file')}
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>Thêm dữ liệu</span>
                </button>

                {linkedCourse && (linkedCourse.nodes?.length ?? 0) > 0 && (
                  <button
                    type="button"
                    className="replan-button w-full justify-center"
                    data-size="sm"
                    disabled={busy || loading}
                    onClick={importCourseSyllabus}
                    title="Chuyển toàn bộ đề cương & các bài Neuron của khóa học này thành nguồn để hỏi đáp AI"
                  >
                    <FilePlus2 size={14} aria-hidden="true" />
                    <span>Nhập đề cương khóa học</span>
                  </button>
                )}
              </div>

              {loading ? (
                <p className="kh-muted">Đang đọc thư viện…</p>
              ) : !notebookSources.length ? (
                <div className="rounded-lg border border-dashed border-line bg-subtle p-4 text-center">
                  <FileText
                    size={22}
                    className="mx-auto text-secondary"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-xs font-medium text-ink">
                    Chưa có tài liệu trong sổ tay này
                  </p>
                  <p className="mt-1 text-xs text-secondary">
                    Tải PDF/TXT hoặc dán văn bản để AI chỉ trả lời dựa trên nguồn của bạn.
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="replan-button w-full justify-between"
                    data-size="sm"
                    disabled={busy}
                    onClick={() =>
                      setSelectedIds(
                        selected.length === notebookSources.length
                          ? []
                          : notebookSources.map((item) => item.id)
                      )
                    }
                  >
                    <span>
                      {selected.length === notebookSources.length
                        ? 'Bỏ chọn tất cả'
                        : 'Chọn tất cả'}
                    </span>
                    <span className="tabular-nums text-xs text-secondary">
                      {selected.length}/{notebookSources.length}
                    </span>
                  </button>

                  <ul className="kh-file-list">
                    {notebookSources.map((item) => (
                      <li key={item.id}>
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${item.name}`}
                          checked={selectedIds.includes(item.id)}
                          disabled={busy}
                          onChange={(event) =>
                            setSelectedIds((old) =>
                              event.target.checked
                                ? [...old, item.id]
                                : old.filter((id) => id !== item.id)
                            )
                          }
                        />
                        <button
                          type="button"
                          className="kh-file"
                          title={item.name}
                          onClick={() => setPreview({ source: item, page: 1 })}
                        >
                          <FileText size={15} aria-hidden="true" />
                          <span>{item.name}</span>
                        </button>
                        <div className="kh-source-details kh-stack">
                          <span className="kh-muted text-xs">
                            {item.kind === 'pdf'
                              ? `PDF · ${item.pages.length} trang`
                              : 'TXT'}{' '}
                            · {Math.max(1, Math.ceil(item.blob.size / 1024))} KB
                          </span>
                          {item.warning && (
                            <span className="kh-muted text-xs">{item.warning}</span>
                          )}
                          <div className="kh-row text-xs">
                            <button
                              type="button"
                              className="kh-link"
                              disabled={busy}
                              onClick={() => rename(item)}
                            >
                              Đổi tên
                            </button>
                            <button
                              type="button"
                              className="kh-link"
                              disabled={busy}
                              onClick={() => remove(item)}
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </aside>
        )}

        {/* Upload / Paste Modal */}
        <dialog
          ref={uploadDialog}
          className="kh-upload-dialog kh-stack"
          aria-labelledby="kh-upload-heading"
          onCancel={(event) => {
            if (uploadRequest.current) {
              event.preventDefault();
              uploadRequest.current.abort();
            }
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="kh-upload-heading" className="text-base font-semibold">
              Thêm dữ liệu vào “{notebook.title}”
            </h2>
            <button
              type="button"
              onClick={() => {
                if (uploadRequest.current) uploadRequest.current.abort();
                else uploadDialog.current?.close();
              }}
              aria-label="Đóng"
              className="focus-ring grid h-7 w-7 place-items-center rounded text-secondary hover:text-ink"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="rp-segmented" role="tablist" aria-label="Cách thêm dữ liệu">
            <button
              type="button"
              role="tab"
              aria-selected={uploadTab === 'file'}
              onClick={() => setUploadTab('file')}
            >
              <Upload size={14} className="inline mr-1" aria-hidden="true" />
              Tải tệp (PDF/TXT)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={uploadTab === 'paste'}
              onClick={() => setUploadTab('paste')}
            >
              <ClipboardPaste size={14} className="inline mr-1" aria-hidden="true" />
              Dán văn bản
            </button>
          </div>

          {uploadTab === 'file' ? (
            <>
              <div
                className="kh-upload-drop kh-stack"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (!busy) stage([...event.dataTransfer.files]);
                }}
              >
                <p className="text-sm">
                  Kéo thả PDF hoặc TXT vào đây. Tối đa 4 MB mỗi tệp.
                </p>
                <input
                  ref={input}
                  className="sr-only"
                  type="file"
                  multiple
                  accept=".pdf,.txt,application/pdf,text/plain"
                  tabIndex={-1}
                  onChange={(event) => {
                    stage([...(event.target.files ?? [])]);
                    event.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="replan-button"
                  disabled={busy}
                  onClick={() => input.current?.click()}
                >
                  Chọn tệp từ máy tính
                </button>
              </div>
              {!!queue.length && (
                <ul className="kh-upload-queue kh-stack" aria-live="polite">
                  {queue.map((entry) => (
                    <li key={entry.id}>
                      <span className="kh-upload-name" title={entry.file.name}>
                        {entry.file.name}
                      </span>
                      <small>
                        {entry.status}
                        {entry.error && ` · ${entry.error}`}
                      </small>
                      {entry.status !== 'Đã lưu' && (
                        <button
                          type="button"
                          className="kh-link"
                          disabled={busy}
                          onClick={() =>
                            setQueue((old) =>
                              old.filter((item) => item.id !== entry.id)
                            )
                          }
                        >
                          Bỏ tệp
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <div className="kh-row justify-end">
                <button
                  type="button"
                  className="replan-button"
                  data-variant="primary"
                  disabled={
                    busy || !queue.some((entry) => entry.status !== 'Đã lưu')
                  }
                  onClick={() => void ingest()}
                >
                  {queue.some(
                    (entry) => entry.status === 'Lỗi' || entry.status === 'Đã hủy'
                  )
                    ? 'Thử tải lại'
                    : 'Tải lên'}
                </button>
                <button
                  type="button"
                  className="replan-button"
                  onClick={() => {
                    if (uploadRequest.current) uploadRequest.current.abort();
                    else {
                      setQueue((old) =>
                        old.filter((entry) => entry.status !== 'Đã lưu')
                      );
                      uploadDialog.current?.close();
                    }
                  }}
                >
                  {busy ? 'Hủy tải' : 'Đóng'}
                </button>
              </div>
            </>
          ) : (
            <form className="kh-stack" onSubmit={(e) => void handleSavePastedText(e)}>
              <label className="text-xs font-semibold">
                Tiêu đề nguồn
                <input
                  className="replan-field mt-1"
                  maxLength={200}
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="VD: Tóm tắt Chương 3 · Bài giảng hôm nay"
                  disabled={busy}
                />
              </label>
              <label className="text-xs font-semibold">
                Nội dung văn bản
                <textarea
                  className="replan-field mt-1"
                  rows={7}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Dán nội dung bài giảng, ghi chú hoặc trích đoạn sách vào đây…"
                  disabled={busy}
                />
              </label>
              <div className="kh-row justify-end">
                <button
                  type="button"
                  className="replan-button"
                  onClick={() => uploadDialog.current?.close()}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="replan-button"
                  data-variant="primary"
                  disabled={busy || !pasteText.trim()}
                >
                  Lưu làm nguồn
                </button>
              </div>
            </form>
          )}
        </dialog>

        {/* Column 2: Chat (Center Pane) */}
        <section className="knowledge-chat kh-panel" aria-label="Hỏi đáp AI">
          <header className="kh-panel-header">
            <h2 ref={chatHeading} tabIndex={-1}>
              Chat
            </h2>
            <button
              type="button"
              className="replan-button"
              data-size="sm"
              disabled={busy}
              onClick={newConversation}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Mới</span>
            </button>
            <button
              type="button"
              className="replan-button"
              data-size="sm"
              aria-expanded={historyOpen}
              disabled={busy}
              onClick={() => setHistoryOpen(!historyOpen)}
            >
              <History size={14} aria-hidden="true" />
              <span>Lịch sử ({notebookThreads.length})</span>
            </button>
          </header>

          <div className="kh-panel-body kh-padding kh-stack" aria-busy={busy} id="kh-workspace">
            {historyOpen && (
              <section
                className="kh-stack rounded-lg border border-line bg-subtle p-3"
                aria-label="Lịch sử hội thoại"
              >
                <label className="text-xs font-semibold">
                  Tìm hội thoại
                  <input
                    className="replan-field mt-1"
                    value={historyQuery}
                    onChange={(event) => setHistoryQuery(event.target.value)}
                    placeholder="Lọc theo tiêu đề hoặc nội dung…"
                  />
                </label>
                {notebookThreads
                  .filter(
                    (item) =>
                      item.title.toLowerCase().includes(historyQuery.toLowerCase()) ||
                      item.messages.some((message) =>
                        message.text
                          .toLowerCase()
                          .includes(historyQuery.toLowerCase())
                      )
                  )
                  .map((item) => (
                    <div
                      className="kh-row justify-between border-t border-line pt-2"
                      key={item.id}
                    >
                      <button
                        type="button"
                        className="replan-button"
                        data-size="sm"
                        disabled={busy}
                        onClick={() => {
                          setThreadId(item.id);
                          setPreview(undefined);
                          setHistoryOpen(false);
                        }}
                      >
                        Mở: {item.title}
                      </button>
                      <div className="kh-row">
                        <input
                          className="replan-field max-w-[10rem]"
                          aria-label="Đổi tên hội thoại"
                          defaultValue={item.title}
                          disabled={busy}
                          onBlur={(event) => {
                            const title = event.target.value.trim().slice(0, 100);
                            if (title && title !== item.title) {
                              threadStore.update((old) =>
                                old.map((entry) =>
                                  entry.id === item.id ? { ...entry, title } : entry
                                )
                              );
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="replan-button"
                          data-size="sm"
                          disabled={busy}
                          onClick={() => {
                            if (!window.confirm(`Xóa hội thoại “${item.title}”?`))
                              return;
                            threadStore.update((old) =>
                              old.filter((entry) => entry.id !== item.id)
                            );
                            if (threadId === item.id) newConversation();
                          }}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ))}
                {!notebookThreads.length && (
                  <p className="kh-muted">Chưa có hội thoại nào trong sổ tay này.</p>
                )}
              </section>
            )}

            {preview ? (
              <Suspense fallback={<p role="status">Đang mở trình xem…</p>}>
                <SourcePreview
                  key={preview.source.id + ':' + preview.page}
                  source={preview.source}
                  initialPage={preview.page}
                  close={() => {
                    setPreview(undefined);
                    chatHeading.current?.focus();
                  }}
                />
              </Suspense>
            ) : (
              <>
                <div className="kh-chat-log" role="log" aria-label="Tin nhắn">
                  {!thread.messages.length && (
                    <div className="kh-empty-chat rounded-xl border border-line bg-subtle p-5">
                      <div className="flex items-center gap-2 text-primary">
                        <Sparkles size={18} aria-hidden="true" />
                        <h3 className="text-base font-semibold text-ink">
                          {notebook.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-secondary">
                        {selected.length} nguồn đang chọn · AI trả lời bám sát tài liệu kèm trích dẫn từng trang.
                      </p>

                      {selected.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {STARTER_PROMPTS.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              disabled={busy}
                              onClick={() => send(prompt)}
                              className="replan-button text-xs"
                              data-size="sm"
                            >
                              {prompt}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="replan-button text-xs"
                            data-size="sm"
                            disabled={busy}
                            onClick={() =>
                              void perform('Đang gợi ý câu hỏi…', () => suggest())
                            }
                          >
                            <Sparkles size={13} aria-hidden="true" />
                            <span>Gợi ý câu hỏi AI</span>
                          </button>
                        </div>
                      ) : (
                        <div className="mt-4">
                          <button
                            type="button"
                            className="replan-button"
                            data-size="sm"
                            data-variant="primary"
                            onClick={() => openAddSourceModal('file')}
                          >
                            <Plus size={14} aria-hidden="true" />
                            <span>Thêm nguồn đầu tiên</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {thread.messages.map((message, index) => (
                    <article
                      className={`kh-message kh-${message.role}`}
                      key={message.id}
                    >
                      <strong>
                        {message.role === 'user' ? 'Bạn' : 'RePlan'}
                        {message.action ? ` · ${message.action}` : ''}
                      </strong>
                      {renderText ? (
                        renderText(message.text)
                      ) : (
                        <p className="kh-pre">{message.text}</p>
                      )}
                      {citations(message.citations)}
                      {message.partial && (
                        <p className="kh-muted">
                          Câu trả lời dùng các đoạn được truy xuất từ tài liệu dài.
                        </p>
                      )}
                      {message.supplement && (
                        <details>
                          <summary>Kiến thức bổ sung ngoài tài liệu</summary>
                          <p>{message.supplement}</p>
                        </details>
                      )}
                      {message.role === 'assistant' && (
                        <details>
                          <summary>Hành động</summary>
                          <div className="kh-row">
                            {[
                              'Giải thích dễ hiểu hơn',
                              'Giải thích từng bước',
                              'Cho ví dụ minh họa',
                              'Tóm tắt nội dung',
                              'Tạo bài tập tương tự',
                            ].map((action) => (
                              <button
                                key={action}
                                type="button"
                                className="replan-button"
                                data-size="sm"
                                disabled={busy || !selected.length}
                                onClick={() =>
                                  send(message.text.slice(0, 6000), action)
                                }
                              >
                                {action}
                              </button>
                            ))}
                            <button
                              type="button"
                              className="replan-button"
                              data-size="sm"
                              disabled={busy || !selected.length}
                              onClick={() =>
                                send(
                                  thread.messages[index - 1]?.text || message.text,
                                  undefined,
                                  message.id
                                )
                              }
                            >
                              Tạo lại
                            </button>
                            <button
                              type="button"
                              className="replan-button"
                              data-size="sm"
                              onClick={() => {
                                void perform('Đang sao chép…', async () => {
                                  await navigator.clipboard.writeText(message.text);
                                  setNotice('Đã sao chép.');
                                });
                              }}
                            >
                              Sao chép
                            </button>
                            <button
                              type="button"
                              className="replan-button"
                              data-size="sm"
                              disabled={busy}
                              onClick={() => {
                                saveNote({
                                  id: crypto.randomUUID(),
                                  title: thread.title,
                                  text: message.text,
                                  group: notebook.title,
                                  sources:
                                    message.citations?.map((item) => item.sourceId) ??
                                    [],
                                  notebookId: notebook.id,
                                });
                                setNotice('Đã lưu ghi chú.');
                              }}
                            >
                              Lưu ghi chú
                            </button>
                            <button
                              type="button"
                              className="replan-button"
                              data-size="sm"
                              disabled={busy || !selected.length}
                              onClick={() => {
                                setDraftNote(message.text);
                                setStudioOpen(true);
                              }}
                            >
                              Tạo Flashcard
                            </button>
                          </div>
                        </details>
                      )}
                    </article>
                  ))}
                </div>

                {key && thread.messages.length > 0 && (
                  <section className="kh-stack" aria-label="Câu hỏi gợi ý">
                    <div>
                      <button
                        type="button"
                        className="replan-button"
                        data-size="sm"
                        disabled={busy}
                        onClick={() =>
                          void perform('Đang gợi ý câu hỏi…', () => suggest())
                        }
                      >
                        <Sparkles size={13} aria-hidden="true" />
                        <span>Gợi ý câu hỏi</span>
                      </button>
                    </div>
                    {suggestions?.key === key && (
                      <div className="kh-row">
                        {suggestions.items.map((item) => (
                          <button
                            key={item.question}
                            type="button"
                            disabled={busy}
                            className="replan-button"
                            data-size="sm"
                            onClick={() => send(item.question)}
                          >
                            {item.question}
                          </button>
                        ))}
                        {suggestions.partial && (
                          <p className="kh-muted">
                            Gợi ý từ các đoạn được chọn trong tài liệu dài.
                          </p>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </div>

          {!preview && (
            <form
              className="kh-composer kh-stack"
              onSubmit={(event) => {
                event.preventDefault();
                send(question);
              }}
            >
              <div className="kh-row justify-between text-xs">
                <div className="kh-row">
                  <label className="flex items-center gap-1.5">
                    <span className="text-secondary">Mức độ</span>
                    <select
                      value={level}
                      onChange={(event) => setLevel(event.target.value as Level)}
                      disabled={busy}
                      style={{ minHeight: '30px' }}
                    >
                      <option value="beginner">Cơ bản</option>
                      <option value="academic">Học thuật</option>
                      <option value="advanced">Nâng cao</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-secondary">
                    <input
                      type="checkbox"
                      checked={external}
                      onChange={(event) => setExternal(event.target.checked)}
                      disabled={busy}
                    />
                    Kiến thức ngoài
                  </label>
                </div>
                <span className="replan-badge tabular-nums">
                  {selected.length} nguồn
                </span>
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label htmlFor="kh-question" className="sr-only">
                    Câu hỏi
                  </label>
                  <textarea
                    className="replan-field"
                    id="kh-question"
                    rows={2}
                    maxLength={6000}
                    value={question}
                    placeholder={
                      selected.length
                        ? 'Hỏi AI dựa trên các nguồn đã chọn… (Enter để gửi)'
                        : 'Chọn hoặc thêm nguồn ở cột Dữ liệu để bắt đầu hỏi…'
                    }
                    onChange={(event) => setQuestion(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        send(question);
                      }
                    }}
                  />
                </div>
                <button
                  type="submit"
                  className="replan-button shrink-0"
                  data-variant="primary"
                  disabled={!question.trim() || busy || !selected.length}
                >
                  <Send size={15} aria-hidden="true" />
                  <span>Gửi</span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Column 3: Tính năng bổ sung (Studio) */}
        {studioOpen && (
          <aside
            id="kh-studio"
            className="knowledge-studio kh-panel"
            aria-label="Tính năng bổ sung Studio"
          >
            <header className="kh-panel-header">
              <h2>Tính năng bổ sung</h2>
              <HelpTip
                title="Studio NotebookLM"
                text="Biến nguồn đang chọn thành Flashcards, Quiz, Đề thi thử, Mind Map, Bảng công thức hoặc Smart Notes."
                align="right"
              />
            </header>
            <div className="kh-panel-body kh-padding kh-stack">
              {studio ? (
                studio({
                  selected,
                  busy,
                  perform,
                  openCitation,
                  ask: send,
                  notes: notebookNotes,
                  saveNote,
                  removeNote: (id) =>
                    noteStore.update((old) =>
                      old.filter((item) => item.id !== id)
                    ),
                  materials: notebookMaterials,
                  saveMaterial,
                  removeMaterial: (id) =>
                    materialStore.update((old) =>
                      old.filter((item) => item.id !== id)
                    ),
                  draftNote,
                  clearDraft: () => setDraftNote(null),
                  onTasksImported,
                  onNavigateToCalendar,
                })
              ) : (
                <button
                  type="button"
                  className="replan-button"
                  onClick={() => setStudioOpen(false)}
                >
                  <ChevronLeft size={16} aria-hidden="true" /> Mở rộng Chat
                </button>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
