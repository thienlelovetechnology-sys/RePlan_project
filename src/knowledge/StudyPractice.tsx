import { useEffect, useRef, useState } from 'react';
import type { StudioProps } from './KnowledgeWorkspace';
import { hubPost } from './sourceStore';
import type { ExamGrade, Material } from './types';

export function MockExam({ material, props }: { material: Material; props: StudioProps }) {
  const exam = material.exam;
  const [now, setNow] = useState(Date.now);
  const deadline = exam?.endsAt;
  useEffect(() => {
    if (!deadline || exam.submitted) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [deadline, exam?.submitted]);
  useEffect(() => {
    if (exam && !exam.submitted && now >= exam.endsAt) props.saveMaterial({ ...material, exam: { ...exam, submitted: true } });
  }, [now, exam, material, props.saveMaterial]);
  const minutes = Number(material.settings?.minutes) || 20;
  const start = (only?: string[]) => {
    setNow(Date.now());
    props.saveMaterial({ ...material, exam: { endsAt: Date.now() + minutes * 60_000, answers: {}, marked: [], index: 0, only } });
  };
  if (!exam) return <section className="kh-stack">
    <p>{material.items.length} câu · {minutes} phút. Đáp án xuất hiện sau khi nộp.</p>
    <button className="replan-button" data-variant="primary" onClick={() => start()}>Bắt đầu đề thi</button>
  </section>;

  const items = exam.only ? material.items.filter(item => exam.only.includes(item.id)) : material.items;
  const item = items[exam.index];
  const paused = exam.submitted || now >= exam.endsAt;
  const save = (changes: Partial<typeof exam>) => props.saveMaterial({ ...material, exam: { ...exam, ...changes } });
  const remaining = Math.max(0, Math.ceil((exam.endsAt - now) / 1000));
  const label = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  if (!paused) return <section className="kh-stack">
    <p><span role="timer" aria-label="Thời gian còn lại">{label}</span> · Câu {exam.index + 1}/{items.length}</p>
    <div className="kh-row" role="group" aria-label="Chuyển câu">{items.map((entry, index) => <button key={entry.id} className="replan-button" aria-pressed={index === exam.index} onClick={() => save({ index })}>{index + 1}{exam.marked.includes(entry.id) ? ' · Chưa chắc' : exam.answers[entry.id]?.trim() ? ' · Đã trả lời' : ''}</button>)}</div>
    <h3>{item.question}</h3>
    {item.choices?.length ? item.choices.map(choice => <button className="replan-button" key={choice} aria-pressed={exam.answers[item.id] === choice} onClick={() => save({ answers: { ...exam.answers, [item.id]: choice } })}>{choice}</button>) :
      <label>Trả lời tự luận<textarea className="replan-field" rows={5} maxLength={3500} value={exam.answers[item.id] || ''} onChange={event => save({ answers: { ...exam.answers, [item.id]: event.target.value } })} /></label>}
    <div className="kh-row">
      <button className="replan-button" aria-pressed={exam.marked.includes(item.id)} onClick={() => save({ marked: exam.marked.includes(item.id) ? exam.marked.filter(id => id !== item.id) : [...exam.marked, item.id] })}>Đánh dấu chưa chắc</button>
      <button className="replan-button" disabled={exam.index === 0} onClick={() => save({ index: exam.index - 1 })}>Câu trước</button>
      <button className="replan-button" disabled={exam.index >= items.length - 1} onClick={() => save({ index: exam.index + 1 })}>Câu tiếp theo</button>
      <button className="replan-button" data-variant="primary" onClick={() => { if (window.confirm('Nộp bài và xem đáp án?')) save({ submitted: true }); }}>Nộp bài</button>
    </div>
  </section>;

  const scored = items.map(entry => {
    if (entry.choices?.length) return exam.answers[entry.id] === entry.answer ? 10 : 0;
    return exam.answers[entry.id]?.trim() ? exam.reviews?.[entry.id]?.score : 0;
  });
  const evaluated = scored.filter(score => score !== undefined).length;
  const sum = scored.reduce<number>((total, points) => total + (points ?? 0), 0);
  const mcq = items.filter(entry => entry.choices?.length);
  const mcqCorrect = mcq.filter(entry => exam.answers[entry.id] === entry.answer).length;
  const weak = items.filter((_, index) => scored[index] !== undefined && scored[index] < 10);
  return <section className="kh-stack">
    <h3>Kết quả thi thử</h3>
    <p>Điểm {evaluated ? (sum / evaluated).toFixed(1) : '—'}/10 · Đã chấm {evaluated}/{items.length} câu</p>
    <p>Trắc nghiệm · {mcqCorrect} đúng, {mcq.length - mcqCorrect} sai hoặc bỏ trống</p>
    {evaluated < items.length && <p className="kh-muted">Điểm tạm tính chỉ dùng những câu đã chấm.</p>}
    {weak.length > 0 && <p>Cần ôn lại: {[...new Set(weak.map(entry => entry.topic || entry.title))].join(', ')}</p>}
    {items.map((entry, index) => <details className="kh-material-section" key={entry.id}>
      <summary>{index + 1}. {entry.question} · {scored[index] === undefined ? 'Chờ chấm' : scored[index] + '/10'}</summary>
      <p><strong>Bài làm:</strong> {exam.answers[entry.id] || 'Bỏ trống'}</p>
      <p><strong>Đáp án:</strong> {entry.answer}</p>
      <p>{entry.explanation}</p>
      <button className="kh-link" onClick={() => props.openCitation(entry.citation)}>{entry.citation.name}{entry.citation.page ? ` · Trang ${entry.citation.page}` : ''}</button>
      {exam.reviews?.[entry.id] && <p>Đánh giá luyện tập bởi AI · {exam.reviews[entry.id].feedback}</p>}
      {scored[index] === undefined && <button className="replan-button" disabled={props.busy} onClick={() => void props.perform('Đang chấm tự luận…', async () => {
        const grade = await hubPost<ExamGrade>('/grade', { item: entry, answer: exam.answers[entry.id] });
        save({ reviews: { ...exam.reviews, [entry.id]: grade } });
      })}>Chấm tự luận · rubric 5 chính xác, 3 đầy đủ, 2 lập luận</button>}
    </details>)}
    <button className="replan-button" disabled={!weak.length || props.busy} onClick={() => start(weak.map(entry => entry.id))}>Làm lại câu cần ôn</button>
  </section>;
}

type Point = { x: number; y: number };
export function MindMap({ material, props, close }: { material: Material; props: StudioProps; close: () => void }) {
  const [selected, setSelected] = useState(material.items[0]?.id);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState<Record<string, Point>>({});
  const drag = useRef<{ id: string; x: number; y: number; start: Point } | undefined>(undefined);
  const width = 750;
  const height = Math.ceil(material.items.length / 3) * 120 + 40;
  const coords = (id: string): Point => {
    const i = material.items.findIndex(item => item.id === id);
    return position[id] ?? { x: 120 + (i % 3) * 240, y: 70 + Math.floor(i / 3) * 120 };
  };
  const edges = material.edges ?? [];
  const hidden = new Set(collapsed.flatMap(id => edges.filter(edge => edge.from === id && !collapsed.includes(edge.to)).map(edge => edge.to)));
  const visible = material.items.filter(item => !hidden.has(item.id));
  const active = visible.find(item => item.id === selected);
  const move = (id: string, x: number, y: number) => setPosition(previous => ({
    ...previous, [id]: { x: Math.min(width - 100, Math.max(100, x)), y: Math.min(height - 30, Math.max(30, y)) },
  }));
  return <section className="kh-stack">
    <div className="kh-row">
      <button className="replan-button" disabled={scale >= 2} onClick={() => setScale(scale + .25)}>Phóng to</button>
      <button className="replan-button" disabled={scale <= .5} onClick={() => setScale(scale - .25)}>Thu nhỏ</button>
      <button className="replan-button" onClick={() => { setScale(1); setPosition({}); setCollapsed([]); }}>Đặt lại sơ đồ</button>
    </div>
    <p className="kh-muted">Kéo node để sắp xếp hoặc dùng phím mũi tên khi node có focus.</p>
    <div className="kh-preview" aria-label="Sơ đồ kiến thức">
      <div style={{ width: width * scale, height: height * scale, position: 'relative' }}>
        <div className="kh-map" style={{ width, height, transform: `scale(${scale})` }}>
          <svg width={width} height={height} aria-hidden="true">
            {edges.filter(edge => !hidden.has(edge.from) && !hidden.has(edge.to)).map((edge, index) => {
              const a = coords(edge.from), b = coords(edge.to);
              return <g key={index}><line x1={a.x} x2={b.x} y1={a.y} y2={b.y} /><text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} textAnchor="middle">{edge.label}</text></g>;
            })}
          </svg>
          {visible.map(item => {
            const point = coords(item.id);
            return <button type="button" className="replan-button kh-node" key={item.id} aria-pressed={item.id === selected} style={{ left: point.x, top: point.y }}
              onClick={() => setSelected(item.id)}
              onPointerDown={event => { drag.current = { id: item.id, x: event.clientX, y: event.clientY, start: point }; event.currentTarget.setPointerCapture(event.pointerId); }}
              onPointerMove={event => { const origin = drag.current; if (origin?.id === item.id) move(item.id, origin.start.x + (event.clientX - origin.x) / scale, origin.start.y + (event.clientY - origin.y) / scale); }}
              onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}
              onKeyDown={event => {
                const x = event.key === 'ArrowLeft' ? -12 : event.key === 'ArrowRight' ? 12 : 0;
                const y = event.key === 'ArrowUp' ? -12 : event.key === 'ArrowDown' ? 12 : 0;
                if (x || y) { event.preventDefault(); move(item.id, point.x + x, point.y + y); }
              }}>{item.title}</button>;
          })}
        </div>
      </div>
    </div>
    {active && <section className="kh-material-section">
      <h3>{active.title}</h3><p>{active.text}</p>
      <button className="kh-link" onClick={() => { close(); props.openCitation(active.citation); }}>{active.citation.name}{active.citation.page ? ` · Trang ${active.citation.page}` : ''}</button>
      <ul>{edges.filter(edge => edge.from === active.id).map((edge, index) => <li key={index}>{edge.label} → {material.items.find(node => node.id === edge.to)?.title}</li>)}</ul>
      <div className="kh-row">
        {edges.some(edge => edge.from === active.id) && <button className="replan-button" onClick={() => setCollapsed(old => old.includes(active.id) ? old.filter(id => id !== active.id) : [...old, active.id])}>{collapsed.includes(active.id) ? 'Mở nhánh' : 'Thu gọn nhánh'}</button>}
        <button className="replan-button" disabled={!props.selected.length || props.busy} onClick={() => { close(); props.ask(`Giải thích khái niệm ${active.title} theo nguồn đã chọn.`); }}>Hỏi trong Chat</button>
      </div>
    </section>}
  </section>;
}
