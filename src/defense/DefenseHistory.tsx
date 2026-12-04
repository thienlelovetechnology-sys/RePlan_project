import { useState } from 'react';
import { formatTime, type Feedback } from './pipeline';
import { rubric, scoreText, type PresentationAssessment } from './assessment';
import { PresentationReport } from './PresentationReport';
import { createLocalStore } from '../study/localStore';

export interface DefenseAttempt {
  id: string;
  topic: string;
  endedAt: string;
  seconds: number;
  answered: number;
  questionCount: number;
  mode: 'sample' | 'evaluated' | 'self-review';
  feedback: Feedback | null;
  assignmentKey?: string;
  assessment?: PresentationAssessment;
  transcript?: string[];
  exchanges?: { question: string; answer: string; concept?: string }[];
}

const attempts = createLocalStore<DefenseAttempt[]>('defense-attempts', []);
const modeLabel = { sample: 'Luyện bài mẫu', evaluated: 'Có nhận xét Gemini', 'self-review': 'Tự đối chiếu' };
const emptyUrls = { assignment: '', solution: '' };
const dateLabel = (value: string) => new Date(value).toLocaleString('vi-VN');

export function saveDefenseAttempt(attempt: DefenseAttempt) {
  attempts.update(previous => [attempt, ...previous.filter(item => item.id !== attempt.id)]);
}

export function DefenseHistory() {
  const history = attempts.useValue();
  const [selection, setSelection] = useState<string>('');
  const [baseline, setBaseline] = useState<string>('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [error, setError] = useState('');
  const scored = history.filter(item => item.assessment && item.assignmentKey);
  const current = scored.find(item => item.id === selection);
  const comparable = current ? scored.filter(item => item.assignmentKey === current.assignmentKey && item.id !== current.id) : [];
  const previous = comparable.find(item => item.id === baseline);

  function remove(id: string) {
    try {
      attempts.update(items => items.filter(item => item.id !== id));
      setPendingDelete(null);
      setError('');
    } catch {
      setError('Không xóa được phiên trên trình duyệt này.');
    }
  }

  return <details className="dl-history-list">
    <summary>Lịch sử luyện thuyết trình ({history.length})</summary>
    {error && <p className="dl-alert" role="alert">{error}</p>}
    {history.length === 0 && <p className="dl-muted">Chưa có lượt luyện nào được lưu trên trình duyệt này.</p>}
    {scored.some(item => scored.some(other => other.id !== item.id && other.assignmentKey === item.assignmentKey)) && <section className="dl-divider">
      <h3>So sánh các lần bảo vệ cùng bài tập</h3>
      <div className="dl-actions">
        <label>Phiên cần xem <select value={current?.id || ''} onChange={event => { setSelection(event.target.value); setBaseline(''); }}>
          <option value="">Chọn phiên</option>
          {scored.map(item => <option key={item.id} value={item.id}>{item.topic} · {dateLabel(item.endedAt)}</option>)}
        </select></label>
        {current && <label>Phiên đối chiếu <select value={previous?.id || ''} onChange={event => setBaseline(event.target.value)}>
          <option value="">Chọn phiên cùng bài tập</option>
          {comparable.map(item => <option key={item.id} value={item.id}>{dateLabel(item.endedAt)}</option>)}
        </select></label>}
      </div>
      {current?.assessment && previous?.assessment && <div className="dl-comparison">
        <table>
          <caption>Điểm trên thang 10 theo từng phiên</caption>
          <thead><tr><th scope="col">Tiêu chí</th><th scope="col">Đối chiếu</th><th scope="col">Đang xem</th></tr></thead>
          <tbody>
            <tr><th scope="row">Tổng điểm</th><td>{scoreText(previous.assessment.total)}</td><td>{scoreText(current.assessment.total)}</td></tr>
            <tr><th scope="row">Trọng số có dữ liệu</th><td>{previous.assessment.activeWeight}%</td><td>{current.assessment.activeWeight}%</td></tr>
            {rubric.map(item => <tr key={item.id}><th scope="row">{item.label}</th><td>{scoreText(previous.assessment.criteria.find(row => row.id === item.id)?.score ?? null)}</td><td>{scoreText(current.assessment.criteria.find(row => row.id === item.id)?.score ?? null)}</td></tr>)}
          </tbody>
        </table>
        <p className="dl-muted">Nếu trọng số hoặc tiêu chí đủ dữ liệu khác nhau, hãy ưu tiên so sánh các điểm thành phần chung.</p>
      </div>}
      {current && comparable.length === 0 && <p className="dl-muted">Chưa có phiên thứ hai dùng cùng đề bài.</p>}
    </section>}
    <ul>{history.map(item => <li key={item.id}>
      <details>
        <summary>{item.topic}{item.assessment ? ` · ${scoreText(item.assessment.total)}${item.assessment.total === null ? '' : '/10'}` : ''}</summary>
        <p className="dl-muted">{dateLabel(item.endedAt)} · {modeLabel[item.mode]} · {formatTime(item.seconds)} · {item.answered}/{item.questionCount} câu đã trả lời</p>
        {item.feedback && <div className="dl-divider"><p>{item.feedback.summary}</p><p>{item.feedback.presentation}</p>
          {!!item.feedback.review.length && <ul>{item.feedback.review.map((note, index) => <li key={index}>{note}</li>)}</ul>}
        </div>}
        {item.assessment && <PresentationReport report={item.assessment} urls={emptyUrls} />}
        {item.transcript && <details className="dl-divider"><summary>Transcript đã lưu</summary>{item.transcript.map((note, index) => <p className="dl-preformatted" key={index}><strong>Phần {index + 1}</strong> · {note || 'Chưa có nội dung.'}</p>)}</details>}
        {item.exchanges && <details className="dl-divider"><summary>Câu hỏi và câu trả lời</summary><ol>{item.exchanges.map((entry, index) => <li key={index}>
          <strong>{index + 1}. {entry.question}</strong><p className="dl-preformatted">{entry.answer || 'Chưa trả lời.'}</p>
          {item.feedback?.answers[index] && <p className="dl-muted">{item.feedback.answers[index].feedback}</p>}
        </li>)}</ol></details>}
        <div className="dl-actions">
          {pendingDelete === item.id ? <>
            <span>Xóa điểm, transcript và câu trả lời của phiên này?</span>
            <button className="dl-button" onClick={() => remove(item.id)}>Xác nhận xóa</button>
            <button className="dl-button" onClick={() => setPendingDelete(null)}>Hủy</button>
          </> : <button className="dl-button dl-quiet" onClick={() => setPendingDelete(item.id)}>Xóa phiên này</button>}
        </div>
      </details>
    </li>)}</ul>
  </details>;
}
