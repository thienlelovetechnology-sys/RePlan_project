/// <reference types="vite/client" />
import { useEffect, useRef, useState } from 'react';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { LocalSource } from './types';

export default function SourcePreview({ source, initialPage, close }: { source: LocalSource; initialPage: number; close: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(initialPage);
  const [zoom, setZoom] = useState(1);
  const [pdf, setPdf] = useState<import('pdfjs-dist').PDFDocumentProxy | null>(null);
  const [loading, setLoading] = useState(source.kind === 'pdf');
  const [error, setError] = useState('');
  useEffect(() => {
    if (source.kind !== 'pdf') return;
    let active = true;
    let task: import('pdfjs-dist').PDFDocumentLoadingTask | undefined;
    void (async () => {
      try {
        const engine = await import('pdfjs-dist');
        const data = new Uint8Array(await source.blob.arrayBuffer());
        if (!active) return;
        engine.GlobalWorkerOptions.workerSrc = workerUrl;
        task = engine.getDocument({ data, useSystemFonts: true });
        const document = await task.promise;
        if (active) {
          setPage(current => Math.min(document.numPages, Math.max(1, current)));
          setPdf(document);
        }
      } catch {
        if (active) { setError('Không mở được PDF trong trình duyệt.'); setLoading(false); }
      }
    })();
    return () => { active = false; void task?.destroy().catch(() => {}); };
  }, [source]);

  useEffect(() => {
    if (!pdf || !canvas.current) return;
    let current = true;
    let render: import('pdfjs-dist').RenderTask | undefined;
    const element = canvas.current;
    setLoading(true);
    setError('');
    void pdf.getPage(page).then(documentPage => {
      if (!current) return;
      const viewport = documentPage.getViewport({ scale: zoom });
      element.width = viewport.width;
      element.height = viewport.height;
      render = documentPage.render({ canvas: element, viewport });
      return render.promise;
    }).then(() => { if (current) setLoading(false); }).catch(() => {
      if (current) { setError('Không hiển thị được trang này.'); setLoading(false); }
    });
    return () => { current = false; render?.cancel(); };
  }, [page, pdf, zoom]);

  return <section className="kh-stack" aria-label="Xem trước tài liệu">
    <div className="kh-row"><h2 className="kh-title">{source.name}</h2><button className="replan-button" onClick={close}>Đóng xem trước</button></div>
    {source.kind === 'pdf' ? <>
      <div className="kh-row">
        <button className="replan-button" disabled={page <= 1 || !pdf} onClick={() => setPage(page - 1)}>Trang trước</button>
        <span aria-live="polite">Trang {page}/{pdf?.numPages ?? source.pages.length}</span>
        <button className="replan-button" disabled={!pdf || page >= pdf.numPages} onClick={() => setPage(page + 1)}>Trang sau</button>
        <button className="replan-button" aria-label="Thu nhỏ" disabled={zoom <= .5} onClick={() => setZoom(zoom - .25)}>−</button>
        <span>{Math.round(zoom * 100)}%</span>
        <button className="replan-button" aria-label="Phóng to" disabled={zoom >= 3} onClick={() => setZoom(zoom + .25)}>+</button>
      </div>
      {loading && <p role="status">Đang hiển thị trang PDF…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="kh-preview"><canvas ref={canvas} aria-label={`Ảnh trang ${page} của ${source.name}`} /></div>
      {source.pages[page - 1] && <details><summary>Văn bản đã trích xuất từ trang này</summary><p className="kh-pre">{source.pages[page - 1]}</p></details>}
    </> : <p className="kh-pre">{source.pages[0]}</p>}
  </section>;
}
