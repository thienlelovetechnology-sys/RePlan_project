import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { sourceLabel, type Source } from './pipeline';

export type DocumentUrls = Record<Source['role'], string>;

export function useDocumentUrl(file: File | null) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file || !/\.(pdf|txt)$/i.test(file.name)) {
      setUrl('');
      return;
    }
    const type = /\.pdf$/i.test(file.name) ? 'application/pdf' : 'text/plain';
    const next = URL.createObjectURL(file.slice(0, file.size, type));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

export function DocumentRow({ label, file, url, example, disabled, locked, onChange }: {
  label: string;
  file: File | null;
  url: string;
  example?: string;
  disabled: boolean;
  locked: boolean;
  onChange: (file: File | null) => void;
}) {
  const [preview, setPreview] = useState<{ file: File; text: string } | null>(null);
  const isText = file && /\.txt$/i.test(file.name);
  async function loadPreview() {
    if (!file || preview?.file === file) return;
    try {
      const text = await file.slice(0, 48_000).text();
      setPreview({ file, text: text.slice(0, 12_000) + (file.size > 48_000 || text.length > 12_000 ? '\n…' : '') });
    } catch {
      setPreview({ file, text: 'Không đọc được bản xem trước.' });
    }
  }

  return <li className="dl-document">
    <div className="dl-document-title"><FileText size={18} aria-hidden="true" /><div>
      <strong>{label}</strong>
      <p className="dl-muted">{example ? 'Tài liệu mẫu' : file ? file.name : 'Chưa chọn tệp'}</p>
    </div></div>
    {!example && !locked && <div className="dl-actions">
      <label className={'dl-button dl-file-picker' + (disabled ? ' dl-disabled' : '')}>
        {file ? 'Thay tệp' : 'Chọn tệp'}<span className="sr-only"> {label.toLowerCase()}</span>
        <input type="file" accept=".pdf,.txt,application/pdf,text/plain" disabled={disabled} onChange={event => {
          const selected = event.currentTarget.files?.[0];
          if (selected) onChange(selected);
          event.currentTarget.value = '';
        }} />
      </label>
      {file && <button type="button" className="dl-button dl-quiet" disabled={disabled} onClick={() => onChange(null)} aria-label={`Xóa ${label.toLowerCase()}`}>Xóa</button>}
    </div>}
    {(example || isText) && <details key={example || (file ? file.name + file.size + file.lastModified : undefined)} onToggle={event => { if (event.currentTarget.open && isText) void loadPreview(); }}>
      <summary>Xem trước nội dung</summary>
      <p className="dl-preformatted dl-preview">{example || (preview?.file === file ? preview?.text : 'Đang đọc…')}</p>
    </details>}
    {!example && file && !isText && url && <a href={url} target="_blank" rel="noreferrer">Mở bản gốc trong tab mới</a>}
  </li>;
}

export function Evidence({ source, urls, demo, verified = false }: { source: Source; urls: DocumentUrls; demo: boolean; verified?: boolean }) {
  const url = demo ? '' : urls[source.role];
  return <details className="dl-evidence">
    <summary>{sourceLabel(source)}</summary>
    <blockquote className="dl-preformatted">{source.quote}</blockquote>
    {url && <a href={url + (source.page ? `#page=${source.page}` : '')} target="_blank" rel="noreferrer">Đối chiếu tệp gốc</a>}
    {!demo && !verified && source.page && <p className="dl-muted">Gemini trích từ PDF. Hãy kiểm tra lại nội dung và số trang.</p>}
  </details>;
}
