import { useState, type FormEvent } from 'react';
import { toLocalIso } from '../utils/dateTime';

export type ReviewSession = { courseTitle: string; nodeTitle: string; plannedStart: string; plannedDurationMinutes: number; courseColor: string };

export function ReviewSchedule({ topic, suggestion, onSchedule }: {
  topic: string; suggestion?: string; onSchedule: (session: ReviewSession) => Promise<boolean>;
}) {
  const [date, setDate] = useState(() => toLocalIso(new Date()).slice(0, 10));
  const [time, setTime] = useState('19:00');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const title = `Ôn bảo vệ: ${suggestion || topic}`.slice(0, 140);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || saved) return;
    const start = new Date(`${date}T${time}:00`);
    if (!Number.isFinite(start.getTime()) || start.getTime() <= Date.now()) {
      setMessage('Chọn một thời điểm trong tương lai.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const success = await onSchedule({ courseTitle: topic.slice(0, 100), nodeTitle: title, plannedStart: toLocalIso(start), plannedDurationMinutes: 25, courseColor: 'var(--rp-primary)' });
      setSaved(success);
      setMessage(success ? 'Đã thêm buổi ôn 25 phút vào Schedule.' : 'Không lưu được buổi ôn. Hãy thử lại.');
    } catch {
      setMessage('Không lưu được buổi ôn. Hãy thử lại.');
    } finally {
      setBusy(false);
    }
  }
  return <details className="dl-divider">
    <summary>Đề xuất một buổi ôn vào Schedule</summary>
    <p>{title} · 25 phút</p>
    <form onSubmit={event => void submit(event)} className="dl-settings">
      <label>Ngày <input className="replan-field" type="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
      <label>Giờ <input className="replan-field" type="time" required value={time} onChange={event => setTime(event.target.value)} /></label>
      <button className="dl-button dl-primary" disabled={busy || saved}>{busy ? 'Đang lưu…' : saved ? 'Đã thêm vào lịch' : 'Xác nhận thêm buổi ôn'}</button>
    </form>
    {message && <p role={saved ? 'status' : 'alert'}>{message}</p>}
  </details>;
}
