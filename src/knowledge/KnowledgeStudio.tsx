import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Calculator, Layers, ClipboardList, GitBranch, NotebookPen, Route, Swords, X } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useDialogFocus } from '../components/ui/useDialogFocus';
import { createLocalStore } from '../study/localStore';
import { useStudyStreak } from '../study/streak';
import { apiRequest, jsonRequest } from '../services/apiClient';
import type { CourseItem } from '../types';
import { KnowledgeNotebookLibrary } from './KnowledgeNotebookLibrary';
import { KnowledgeWorkspace, materialStore, noteStore, threadStore, type StudioProps } from './KnowledgeWorkspace';
import { hubPost, loadSources, sourcePayload } from './sourceStore';
import { MindMap, MockExam } from './StudyPractice';
const LegacyRoadmap = lazy(() => import('../components/RagRoadmapView').then(module => ({ default: module.RagRoadmapView })));
import type { HubCitation, KnowledgeNotebook, LocalSource, Material, Note, StudyItem, Tool } from './types';

const customNotebookStore = createLocalStore<KnowledgeNotebook[]>('knowledge-notebooks', []);

const tools = [
  ['guide', 'Study Guide', 'Tóm tắt theo chương', BookOpen],
  ['formulas', 'Formula Sheet', 'Bảng công thức', Calculator],
  ['cards', 'Flashcards', 'Thẻ ghi nhớ', Layers],
  ['quiz', 'Quiz Duolingo', 'Luyện nhanh + XP', Swords],
  ['exam', 'Mock Exam', 'Thi thử bấm giờ', ClipboardList],
  ['map', 'Mind Map', 'Sơ đồ khái niệm', GitBranch],
  ['notes', 'Smart Notes', 'Ghi chú thông minh', NotebookPen],
  ['path', 'Learning Path', 'Lộ trình ôn tập', Route],
] as const;

function Markup({ children }: { children: string }) {
  return <div className="kh-markup"><Markdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{children}</Markdown></div>;
}

function MathFormula({ item }: { item: StudyItem }) {
  const normalize = (value: string) => value.replace(/\\(?:left|right|cdot|times|,|;|!)/g, '').replace(/[\s{}]/g, '').replace(/²/g, '^2').replace(/³/g, '^3');
  if (!item.original || !item.formula || normalize(item.original) !== normalize(item.formula)) {
    return <div><code>{item.original}</code><p className="kh-muted">Hiển thị công thức trích nguyên văn vì bản LaTeX chưa đối chiếu được.</p></div>;
  }
  const html = katex.renderToString(item.formula, { throwOnError: false, trust: false, displayMode: true, output: 'htmlAndMathml' });
  return <div className="kh-formula" dangerouslySetInnerHTML={{ __html: html }} />;
}

function Evidence({ citation, open }: { citation: HubCitation; open: (citation: HubCitation) => void }) {
  return <details><summary>{citation.name}{citation.page ? ` · Trang ${citation.page}` : ''}</summary><blockquote>{citation.quote}</blockquote>
    {!citation.sourceId.startsWith('note-') && <button type="button" className="kh-link" onClick={() => open(citation)}>Mở nguồn</button>}
  </details>;
}

function WidePanel({ close, title, children }: { close: () => void; title: string; children: ReactNode }) {
  const ref = useDialogFocus<HTMLElement>(true, close);
  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center bg-scrim/55 p-3" onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <section ref={ref} role="dialog" aria-modal="true" aria-label={title} className="kh kh-dialog kh-stack replan-panel">
        <header className="kh-row"><h2 className="kh-title">{title}</h2><button className="replan-button" onClick={close}>Đóng</button></header>
        {children}
      </section>
    </div>,
    document.body
  );
}

type StudioRender = (material: Material, props: StudioProps, close: () => void) => ReactNode;

function FlashcardDeck({ material, save, open }: { material: Material; save: (material: Material) => void; open: StudioProps['openCitation'] }) {
  const [revealed, setRevealed] = useState(false);
  const review = material.review ?? { index: 0, order: material.items.map(item => item.id), ratings: {} };
  const item = material.items.find(entry => entry.id === review.order[review.index]);
  function update(next: typeof review) { save({ ...material, review: next }); setRevealed(false); }
  function shuffle() {
    const order = [...review.order];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    update({ ...review, index: 0, order });
  }
  return <div className="kh-stack">
    {item ? <>
      <p>Thẻ {review.index + 1}/{review.order.length}{review.ratings[item.id] ? ` · ${review.ratings[item.id]}` : ''}</p>
      <progress max={review.order.length} value={review.index + 1} aria-label="Tiến độ luyện thẻ" />
      <button type="button" className="kh-card" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}><span>{revealed ? item.answer : item.question}</span><small>{revealed ? 'Xem câu hỏi' : 'Lật xem đáp án'}</small></button>
      {revealed && <><Markup>{item.explanation || ''}</Markup><Evidence citation={item.citation} open={open} /><div className="kh-row">{['Chưa nhớ', 'Hơi khó', 'Đã nhớ'].map(rating => <button className="replan-button" key={rating} onClick={() => update({ ...review, ratings: { ...review.ratings, [item.id]: rating }, index: Math.min(review.order.length - 1, review.index + 1) })}>{rating}</button>)}</div></>}
      <div className="kh-row">
        <button className="replan-button" disabled={!review.index} onClick={() => update({ ...review, index: review.index - 1 })}>Thẻ trước</button>
        <button className="replan-button" disabled={review.index >= review.order.length - 1} onClick={() => update({ ...review, index: review.index + 1 })}>Thẻ tiếp theo</button>
        <button className="replan-button" onClick={shuffle}>Xáo trộn</button>
      </div>
    </> : <p>Không có thẻ trong lượt luyện này.</p>}
    <div className="kh-row">
      <button className="replan-button" disabled={!material.items.some(entry => review.ratings[entry.id] === 'Chưa nhớ')} onClick={() => update({ ...review, index: 0, order: material.items.filter(entry => review.ratings[entry.id] === 'Chưa nhớ').map(entry => entry.id) })}>Luyện thẻ chưa nhớ</button>
      <button className="replan-button" onClick={() => update({ ...review, index: 0, order: material.items.map(entry => entry.id) })}>Toàn bộ thẻ</button>
    </div>
  </div>;
}

function DailyQuiz({ material, props, refreshXp }: { material: Material; props: StudioProps; refreshXp: () => void }) {
  const quiz = material.quiz ?? { index: 0, answers: {}, hearts: 3 };
  const current = material.items[quiz.index];
  const answer = quiz.answers[current.id];
  const correct = material.items.filter(item => quiz.answers[item.id] === item.answer).length;
  const [char, setChar] = useState('');
  if (quiz.finished) return <div className="kh-stack"><p>Đúng {correct}/{material.items.length} · {quiz.reward ?? 0} XP</p><button className="replan-button" onClick={() => { props.saveMaterial({ ...material, quiz: undefined }); setChar(''); }}>Luyện lại</button></div>;
  return <div className="kh-stack">
    <p>Câu {quiz.index + 1}/{material.items.length} · {quiz.hearts} Hearts</p>
    <Markup>{current.question || ''}</Markup>
    {current.choices?.map(option => <button className="replan-button" key={option} aria-pressed={char === option || answer === option} disabled={!!answer || props.busy} onClick={() => setChar(option)}>{option}</button>)}
    {answer ? <><p role="status">{answer === current.answer ? 'Chính xác.' : 'Chưa đúng.'} {current.explanation}</p><Evidence citation={current.citation} open={props.openCitation} />
      <button className="replan-button" disabled={props.busy} onClick={() => {
        if (quiz.index < material.items.length - 1 && quiz.hearts > 0) {
          props.saveMaterial({ ...material, quiz: { ...quiz, index: quiz.index + 1 } }); setChar('');
        } else void props.perform('Đang lưu kết quả quiz…', async () => {
          const result = await apiRequest<{ xpEarned: number }>('/api/v1/knowledge/quiz/submit', jsonRequest({
            userAnswers: quiz.answers, questions: material.items.map(item => ({ id: item.id, correctAnswer: item.answer })),
          }));
          props.saveMaterial({ ...material, quiz: { ...quiz, finished: true, reward: result.xpEarned } });
          refreshXp();
        });
      }}>{quiz.index === material.items.length - 1 || quiz.hearts === 0 ? 'Hoàn tất quiz' : 'Câu tiếp theo'}</button>
    </> : <button className="replan-button" data-variant="primary" disabled={!char} onClick={() => props.saveMaterial({
      ...material, quiz: { ...quiz, answers: { ...quiz.answers, [current.id]: char }, hearts: Math.max(0, quiz.hearts - Number(char !== current.answer)) },
    })}>Kiểm tra</button>}
  </div>;
}

function WorkspaceStudio(props: StudioProps & { extended?: StudioRender }) {
  const { notes, materials, busy } = props;
  const [tool, setTool] = useState<Tool>();
  const [activeId, setActiveId] = useState<string>();
  const [topic, setTopic] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState('academic');
  const [category, setCategory] = useState('mixed');
  const [length, setLength] = useState('standard');
  const [format, setFormat] = useState('mixed');
  const [minutes, setMinutes] = useState(20);
  const [noteId, setNoteId] = useState<string>();
  const [rewrite, setRewrite] = useState<{ id: string; previous: string; text: string }>();
  const [assetQuery, setAssetQuery] = useState('');
  const [editingGuide, setEditingGuide] = useState(false);
  const [xp, setXp] = useState<number>();
  const streak = useStudyStreak();
  const [imported, setImported] = useState<string[]>([]);
  const active = materials.find(item => item.id === activeId);
  const currentNote = notes.find(item => item.id === noteId);
  const dialog = !!active || tool === 'notes';
  const toolLabel = (id: Tool) => tools.find(item => item[0] === id)?.[1] ?? id;
  const processedDraft = useRef<string | null>(null);

  function loadXp() {
    void apiRequest<{ studentXp: number }>('/api/v1/knowledge/mastery').then(value => setXp(value.studentXp)).catch(() => {});
  }
  useEffect(loadXp, []);

  useEffect(() => {
    if (!props.draftNote || props.draftNote === processedDraft.current) return;
    processedDraft.current = props.draftNote;
    setTopic(props.draftNote.slice(0, 250));
    setCount(10);
    setTool('cards');
    props.clearDraft();
  }, [props.draftNote]);

  function open(id: string) { setAssetQuery(''); setEditingGuide(false); setActiveId(id); }
  function choose(id: Tool) { setTool(id); setTopic(''); setCount(id === 'exam' ? 5 : 10); }

  function generate(id: Tool, existing?: Material, note?: Note) {
    if (!props.selected.length && !note) return;
    const settings = existing?.settings || { topic, count, level: difficulty, category, length, format, minutes };
    const sources = sourcePayload(props.selected);
    if (note) sources.push({ id: 'note-' + note.id, name: note.title, kind: 'text', pages: [note.text] });
    void props.perform(`Đang tạo ${toolLabel(id)}…`, async () => {
      const result = await hubPost<Pick<Material, 'title' | 'items' | 'edges' | 'partial'>>('/material', { ...settings, tool: id, sources });
      const item: Material = {
        ...result, id: crypto.randomUUID(), tool: id, sourceIds: sources.map(source => source.id), settings,
      };
      props.saveMaterial(item);
      setTool(undefined);
      open(item.id);
    });
  }

  function createNote() {
    const item = { id: crypto.randomUUID(), title: 'Ghi chú mới', text: '', group: '', sources: props.selected.map(source => source.id) };
    props.saveNote(item);
    setNoteId(item.id);
    setRewrite(undefined);
  }

  return <>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
      <span>{xp !== undefined ? `${xp} XP · ${streak} ngày liên tiếp` : `${streak} ngày liên tiếp`}</span>
      <button type="button" className="replan-button" data-size="sm" onClick={() => choose('notes')}>
        <NotebookPen size={13} aria-hidden="true" />
        <span>Ghi chú ({notes.length})</span>
      </button>
    </div>

    <ul className="kh-tools-grid">{tools.filter(([id]) => props.extended || !['exam', 'map'].includes(id)).map(([id, name, description, Icon]) => (
      <li key={id}>
        <button type="button" className="kh-tool-tile focus-ring" onClick={() => choose(id)} aria-pressed={tool === id} disabled={busy}>
          <Icon size={17} aria-hidden="true" />
          <strong>{name}</strong>
          <small>{description}</small>
        </button>
      </li>
    ))}</ul>

    {tool && tool !== 'notes' && <form className="kh-tool-config kh-stack" onSubmit={event => { event.preventDefault(); generate(tool); }}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">{toolLabel(tool)}</h3>
        <button type="button" aria-label="Đóng cấu hình" className="focus-ring grid h-6 w-6 place-items-center rounded text-secondary hover:text-ink" onClick={() => setTool(undefined)}>
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <label className="text-xs font-medium">Chủ đề hoặc phạm vi<input className="replan-field mt-1" maxLength={250} value={topic} onChange={event => setTopic(event.target.value)} placeholder="VD: Chương 1, công thức chính…" /></label>
      {tool === 'guide' && <label className="text-xs font-medium">Độ dài <select value={length} onChange={event => setLength(event.target.value)}><option value="short">Ngắn</option><option value="standard">Tiêu chuẩn</option><option value="detailed">Chi tiết</option></select></label>}
      {['cards', 'quiz', 'exam'].includes(tool) && <label className="text-xs font-medium">Độ khó <select value={difficulty} onChange={event => setDifficulty(event.target.value)}><option value="basic">Cơ bản</option><option value="academic">Trung bình</option><option value="advanced">Nâng cao</option></select></label>}
      {['cards', 'exam'].includes(tool) && <label className="text-xs font-medium">Số lượng <select value={count} onChange={event => setCount(Number(event.target.value))}>{(tool === 'cards' ? [10, 20, 30] : [5, 10, 15]).map(value => <option key={value}>{value}</option>)}</select></label>}
      {tool === 'cards' && <label className="text-xs font-medium">Nội dung <select value={category} onChange={event => setCategory(event.target.value)}><option value="mixed">Tổng hợp</option><option value="theory">Lý thuyết</option><option value="formulas">Công thức</option><option value="concepts">Khái niệm</option></select></label>}
      {tool === 'exam' && <>
        <label className="text-xs font-medium">Thời gian <select value={minutes} onChange={event => setMinutes(Number(event.target.value))}>{[10, 20, 30, 45, 60].map(value => <option key={value} value={value}>{value} phút</option>)}</select></label>
        <label className="text-xs font-medium">Dạng đề <select value={format} onChange={event => setFormat(event.target.value)}><option value="mixed">Kết hợp</option><option value="mcq">Trắc nghiệm</option><option value="written">Tự luận</option></select></label>
      </>}
      {!props.selected.length && <p className="kh-muted text-xs">Chọn ít nhất 1 nguồn bên trái.</p>}
      <button className="replan-button w-full justify-center" data-size="sm" data-variant="primary" disabled={busy || !props.selected.length}>Tạo {toolLabel(tool)}</button>
    </form>}

    {tool === 'path' && <details className="text-xs"><summary>Lộ trình chứng chỉ có sẵn</summary><p className="kh-muted">Chế độ lộ trình cũ dùng kho tham khảo chứng chỉ của RePlan.</p><Suspense fallback={<p>Đang mở lộ trình…</p>}><LegacyRoadmap onTasksImported={props.onTasksImported} onNavigateToCalendar={props.onNavigateToCalendar} /></Suspense></details>}

    <section className="kh-stack border-t border-line pt-3" aria-label="Nội dung đã tạo">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">Nội dung đã tạo</h3>
        <span className="replan-badge tabular-nums">{materials.length}</span>
      </div>
      {materials.length ? <>
        <input className="replan-field" aria-label="Tìm nội dung đã tạo" placeholder="Tìm nhanh…" value={query} onChange={event => setQuery(event.target.value)} style={{ minHeight: '36px' }} />
        <select aria-label="Lọc công cụ" value={filter} onChange={event => setFilter(event.target.value)}><option value="">Tất cả công cụ</option>{tools.filter(item => item[0] !== 'notes').map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        <ul className="kh-save-list">{materials.filter(item => (!filter || filter === item.tool) && item.title.toLowerCase().includes(query.toLowerCase())).map(item => <li key={item.id}>
          <button className="kh-link font-medium text-sm" onClick={() => open(item.id)}>{item.title}</button><small>{toolLabel(item.tool)}</small>
        </li>)}</ul>
      </> : <p className="kh-muted text-xs">Flashcards, Mind Map, Quiz &amp; tài liệu đã tạo sẽ xuất hiện tại đây.</p>}
    </section>

    {dialog && <WidePanel title={active?.title ?? 'Smart Notes'} close={() => { setActiveId(undefined); if (tool === 'notes') setTool(undefined); }}>
      {busy && <p role="status">Đang xử lý…</p>}
      {active ? <>
        <div className="kh-row">
          <label>Tên tài liệu<input className="replan-field" defaultValue={active.title} key={active.id} disabled={busy} onBlur={event => {
            const title = event.target.value.trim().slice(0, 150);
            if (title && title !== active.title) props.saveMaterial({ ...active, title });
          }} /></label>
          <button className="replan-button" disabled={busy || !props.selected.length} onClick={() => generate(active.tool, active)}>Tạo bản mới từ nguồn đang chọn</button>
          <button className="replan-button" disabled={busy} onClick={() => { if (window.confirm('Xóa nội dung học tập này?')) { props.removeMaterial(active.id); setActiveId(undefined); } }}>Xóa</button>
        </div>
        {active.partial && <p className="kh-muted">Tài liệu dài. Nội dung này dùng các đoạn truy xuất, phạm vi có thể chưa bao quát toàn bộ.</p>}
        {active.tool === 'cards' && <FlashcardDeck key={active.id} material={active} save={props.saveMaterial} open={props.openCitation} />}
        {active.tool === 'quiz' && <DailyQuiz key={active.id} material={active} props={props} refreshXp={loadXp} />}
        {['guide', 'formulas', 'path'].includes(active.tool) && <>
          <div className="kh-row">
            {active.tool === 'guide' && <button className="replan-button" onClick={() => setEditingGuide(!editingGuide)}>{editingGuide ? 'Đóng chỉnh sửa' : 'Chỉnh sửa Study Guide'}</button>}
            {active.tool === 'formulas' && <><input className="replan-field" aria-label="Tìm công thức" value={assetQuery} onChange={event => setAssetQuery(event.target.value)} /><button className="replan-button" onClick={() => window.print()}>In hoặc lưu PDF</button></>}
            <button className="replan-button" onClick={() => void props.perform('Đang sao chép…', async () => { await navigator.clipboard.writeText(active.items.map(item => `${item.title}\n${item.formula || item.text}`).join('\n\n')); })}>Sao chép nội dung</button>
            {active.tool === 'path' && <><button className="replan-button" disabled={busy || imported.includes(active.id)} onClick={() => {
              if (!window.confirm('Đưa các bước trong lộ trình vào lịch học?')) return;
              void props.perform('Đang thêm lộ trình…', async () => {
                await apiRequest('/api/v1/ai/import-rag-roadmap', jsonRequest({ importedTasks: active.items.map(item => ({ title: item.title, description: item.text })) }));
                setImported(old => [...old, active.id]);
                props.onTasksImported();
              });
            }}>{imported.includes(active.id) ? 'Đã thêm' : 'Thêm lộ trình vào lịch'}</button><button className="replan-button" onClick={props.onNavigateToCalendar}>Mở lịch</button></>}
          </div>
          {Object.entries(active.items.reduce<Record<string, StudyItem[]>>((groups, item) => {
            (groups[item.topic || 'Nội dung'] ??= []).push(item); return groups;
          }, {})).map(([section, entries]) => <section className="kh-material-section" key={section}><h3>{section}</h3>
            {(entries ?? []).filter(item => !assetQuery || [item.title, item.original, item.text, item.topic].join(' ').toLowerCase().includes(assetQuery.toLowerCase())).map(item => <article key={item.id}>
              <h4>{item.title}</h4>
              {active.tool === 'formulas' && <><MathFormula item={item} /><button className="kh-link" onClick={() => void props.perform('Đang sao chép…', async () => navigator.clipboard.writeText(item.original || ''))}>Sao chép công thức</button></>}
              {editingGuide ? <textarea aria-label={`Nội dung ${item.title}`} rows={4} className="replan-field" defaultValue={item.text} onBlur={event => props.saveMaterial({ ...active, items: active.items.map(entry => entry.id === item.id ? { ...entry, text: event.target.value } : entry) })} /> : <Markup>{item.text}</Markup>}
              <Evidence citation={item.citation} open={props.openCitation} />
            </article>)}
          </section>)}
        </>}
        {props.extended?.(active, props, () => setActiveId(undefined))}
      </> : <>
        <button className="replan-button" onClick={createNote}>Ghi chú mới</button>
        <input className="replan-field" value={assetQuery} aria-label="Tìm ghi chú" onChange={event => setAssetQuery(event.target.value)} />
        <div className="kh-row">{notes.filter(note => (note.title + note.text + note.group).toLowerCase().includes(assetQuery.toLowerCase())).map(note => <button key={note.id} className="replan-button" onClick={() => { setNoteId(note.id); setRewrite(undefined); }}>{note.title}</button>)}</div>
        {!notes.length && <p className="kh-muted">Chưa có ghi chú. Bạn cũng có thể lưu trực tiếp câu trả lời trong Chat.</p>}
        {currentNote && <>
          <label>Tiêu đề<input className="replan-field" value={currentNote.title} maxLength={150} onChange={event => props.saveNote({ ...currentNote, title: event.target.value })} /></label>
          <label>Môn học hoặc chủ đề<input className="replan-field" value={currentNote.group} onChange={event => props.saveNote({ ...currentNote, group: event.target.value })} /></label>
          <div className="kh-muted">Tự lưu · {currentNote.sources.length} nguồn liên quan</div>
          <label>Nội dung Markdown và LaTeX<textarea className="replan-field" rows={8} value={currentNote.text} maxLength={18000} onChange={event => props.saveNote({ ...currentNote, text: event.target.value })} /></label>
          <Markup>{currentNote.text}</Markup>
          <div className="kh-row">
            <button className="replan-button" disabled={busy || !currentNote.text.trim()} onClick={() => void props.perform('Đang sắp xếp ghi chú…', async () => {
              const result = await hubPost<{ text: string }>('/notes', { note: currentNote.text });
              setRewrite({ id: currentNote.id, previous: currentNote.text, text: result.text });
            })}>Tóm tắt và sắp xếp bằng Gemini</button>
            {(['cards', 'quiz'] as const).map(id => <button key={id} className="replan-button" disabled={busy || !currentNote.text.trim()} onClick={() => generate(id, undefined, currentNote)}>Tạo {toolLabel(id)} từ ghi chú</button>)}
            <button className="replan-button" disabled={busy} onClick={() => { if (window.confirm('Xóa ghi chú này?')) { props.removeNote(currentNote.id); setNoteId(undefined); } }}>Xóa ghi chú</button>
          </div>
          {rewrite?.id === currentNote.id && <section className="kh-stack"><h3>Đề xuất của Gemini</h3><Markup>{rewrite.text}</Markup>
            <button className="replan-button" onClick={() => { props.saveNote({ ...currentNote, id: crypto.randomUUID(), title: currentNote.title + ' · Bản sắp xếp', text: rewrite.text }); setRewrite(undefined); }}>Lưu thành bản mới</button>
            <button className="replan-button" onClick={() => setRewrite(undefined)}>Bỏ đề xuất</button>
          </section>}
        </>}
      </>}
    </WidePanel>}
  </>;
}

export function KnowledgeHubNext(props: {
  courses?: CourseItem[];
  coursesLoading?: boolean;
  onTasksImported: () => void;
  onNavigateToCalendar: () => void;
  extended?: StudioRender;
}) {
  const courses = props.courses ?? [];
  const customNotebooks = customNotebookStore.useValue();
  const threads = threadStore.useValue();
  const notes = noteStore.useValue();
  const materials = materialStore.useValue();

  const [sources, setSources] = useState<LocalSource[]>([]);
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);

  const refreshSources = useCallback(() => {
    void loadSources().then(setSources).catch(() => {});
  }, []);

  useEffect(() => {
    refreshSources();
  }, [refreshSources]);

  const allNotebooks = useMemo<KnowledgeNotebook[]>(() => {
    const fromCourses: KnowledgeNotebook[] = courses.map(course => ({
      id: `course:${course.id}`,
      title: course.title,
      subtitle: course.desiredOutcome || course.goalTopic || 'Sổ tay gắn với khóa học',
      color: course.color || '#4F5FA8',
      kind: 'course',
      courseId: course.id,
      createdAt: '',
    }));
    return [...fromCourses, ...customNotebooks];
  }, [courses, customNotebooks]);

  const activeNotebook = allNotebooks.find(nb => nb.id === activeNotebookId) ?? null;
  const linkedCourse = activeNotebook?.courseId
    ? courses.find(c => c.id === activeNotebook.courseId)
    : undefined;
  const firstNotebookId = allNotebooks[0]?.id;

  if (activeNotebook) {
    return (
      <KnowledgeWorkspace
        key={activeNotebook.id}
        notebook={activeNotebook}
        linkedCourse={linkedCourse}
        includeLegacy={activeNotebook.id === firstNotebookId}
        onBack={() => {
          setActiveNotebookId(null);
          refreshSources();
        }}
        onTasksImported={props.onTasksImported}
        onNavigateToCalendar={props.onNavigateToCalendar}
        renderText={text => <Markup>{text}</Markup>}
        studio={studio => (
          <WorkspaceStudio
            {...studio}
            extended={
              props.extended ??
              ((material, runtime, close) =>
                material.tool === 'exam' ? (
                  <MockExam key={material.id} material={material} props={runtime} />
                ) : material.tool === 'map' ? (
                  <MindMap key={material.id} material={material} props={runtime} close={close} />
                ) : null)
            }
          />
        )}
      />
    );
  }

  return (
    <KnowledgeNotebookLibrary
      courses={courses}
      coursesLoading={props.coursesLoading}
      customNotebooks={customNotebooks}
      sources={sources}
      threads={threads}
      materials={materials}
      notes={notes}
      onOpenNotebook={(nb) => setActiveNotebookId(nb.id)}
      onCreateNotebook={({ title, subtitle, color }) => {
        const created: KnowledgeNotebook = {
          id: `custom:${crypto.randomUUID()}`,
          title,
          subtitle,
          color,
          kind: 'custom',
          createdAt: new Date().toISOString(),
        };
        customNotebookStore.update(old => [created, ...old]);
        setActiveNotebookId(created.id);
      }}
      onRenameNotebook={(id, title) => {
        customNotebookStore.update(old => old.map(nb => nb.id === id ? { ...nb, title } : nb));
      }}
      onDeleteNotebook={(id) => {
        customNotebookStore.update(old => old.filter(nb => nb.id !== id));
        if (activeNotebookId === id) setActiveNotebookId(null);
      }}
    />
  );
}
