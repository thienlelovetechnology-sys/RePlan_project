import React, { useState } from 'react';
import { Activity, Copy, Download, Plus, Trash2 } from 'lucide-react';
import { trialsToCsv, trialsToMarkdown } from './labProgress';
import type { LabDefinition, LabReadout, LabTrialRow } from './types';

export interface TelemetryPoint {
  t: number;
  values: Record<string, number>;
}

interface LabTelemetryPanelProps {
  lab: LabDefinition;
  readouts: LabReadout[];
  history: TelemetryPoint[];
  trials: LabTrialRow[];
  onRecordTrial: () => void;
  onClearTrials: () => void;
}

const SPARK_COLORS = ['var(--sl-accent)', '#0284C7', '#059669', '#D97706'];

export const LabTelemetryPanel: React.FC<LabTelemetryPanelProps> = ({
  lab,
  readouts,
  history,
  trials,
  onRecordTrial,
  onClearTrials,
}) => {
  const [copied, setCopied] = useState(false);

  // Extract numeric series present in history
  const seriesKeys = Array.from(
    new Set(history.flatMap((pt) => Object.keys(pt.values)))
  ).slice(0, 3);

  const handleDownloadCsv = () => {
    const csv = trialsToCsv(trials);
    if (!csv) return;
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lab.id}-measurements.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = () => {
    const md = trialsToMarkdown(trials);
    if (!md) return;
    void navigator.clipboard.writeText(md).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  const paramHeaders = Array.from(new Set(trials.flatMap((r) => Object.keys(r.params))));
  const readoutHeaders = Array.from(new Set(trials.flatMap((r) => r.readouts.map((ro) => ro.label))));

  return (
    <section className="sl-telemetry-card" aria-label="Đồ thị thời gian thực và Nhật ký đo">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
        <div className="flex items-center gap-2">
          <Activity size={16} aria-hidden="true" style={{ color: 'var(--sl-accent)' }} />
          <h3 className="text-sm font-semibold text-ink">Đồ thị thời gian thực &amp; Nhật ký đo</h3>
          <span className="sl-symbol-chip">{trials.length} mẫu</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-variant="primary"
            data-size="sm"
            className="replan-button focus-ring"
            disabled={readouts.length === 0}
            onClick={onRecordTrial}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Ghi mẫu</span>
          </button>
          <button
            type="button"
            data-size="sm"
            className="replan-button focus-ring"
            disabled={trials.length === 0}
            onClick={handleCopyMarkdown}
          >
            <Copy size={13} aria-hidden="true" />
            <span>{copied ? 'Đã chép MD' : 'Chép MD'}</span>
          </button>
          <button
            type="button"
            data-size="sm"
            className="replan-button focus-ring"
            disabled={trials.length === 0}
            onClick={handleDownloadCsv}
          >
            <Download size={13} aria-hidden="true" />
            <span>Xuất CSV</span>
          </button>
          {trials.length > 0 && (
            <button
              type="button"
              data-size="sm"
              className="replan-button focus-ring"
              onClick={onClearTrials}
              aria-label="Xóa toàn bộ mẫu đo"
              title="Xóa mẫu đo"
            >
              <Trash2 size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {seriesKeys.length > 0 ? (
        <div className="sl-spark-grid mt-3">
          {seriesKeys.map((label, sIdx) => {
            const vals = history
              .map((pt) => pt.values[label])
              .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
            const min = vals.length ? Math.min(...vals) : 0;
            const max = vals.length ? Math.max(...vals) : 1;
            const span = Math.max(1e-4, max - min);
            const latest = vals[vals.length - 1] ?? 0;
            const color = SPARK_COLORS[sIdx % SPARK_COLORS.length];

            const points = vals
              .map((v, i) => {
                const x = vals.length > 1 ? (i / (vals.length - 1)) * 180 : 90;
                const y = 38 - ((v - min) / span) * 32;
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');

            return (
              <div key={label} className="sl-spark-box">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-secondary" title={label}>
                    {label}
                  </span>
                  <span className="font-semibold tabular-nums" style={{ color }}>
                    {Number(latest.toFixed(2))}
                  </span>
                </div>
                <svg viewBox="0 0 180 42" className="mt-1.5 h-10 w-full" aria-hidden="true">
                  <polyline
                    points={points}
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="flex justify-between text-[11px] tabular-nums text-secondary">
                  <span>Min: {Number(min.toFixed(2))}</span>
                  <span>Max: {Number(max.toFixed(2))}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-xs text-secondary">
          Đang ghi nhận dao động số liệu trực tiếp… Thay đổi thông số để thấy đồ thị phản ứng.
        </p>
      )}

      {trials.length > 0 && (
        <div className="sl-trial-table-wrap">
          <table className="sl-trial-table">
            <thead>
              <tr>
                <th>Lần đo</th>
                {paramHeaders.map((p) => (
                  <th key={p}>{p}</th>
                ))}
                {readoutHeaders.map((r) => (
                  <th key={r}>{r}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {trials.map((row) => {
                const roMap = new Map(row.readouts.map((ro) => [ro.label, ro.value]));
                return (
                  <tr key={row.id}>
                    <td className="font-semibold text-ink">{row.label}</td>
                    {paramHeaders.map((p) => (
                      <td key={p}>{row.params[p] ?? '—'}</td>
                    ))}
                    {readoutHeaders.map((r) => (
                      <td key={r} className="font-medium" style={{ color: 'var(--sl-accent)' }}>
                        {roMap.get(r) ?? '—'}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
