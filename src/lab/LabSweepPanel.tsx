import React, { useMemo, useState } from 'react';
import { Download, Play, Sliders, TrendingUp } from 'lucide-react';
import { extractFirstNumber } from './labProgress';
import { getSimPalette } from './sims/drawUtils';
import { runLabSimulation } from './sims';
import type { LabDefinition, LabParamValues, LabRangeParamDef, LabSubjectMeta } from './types';

export interface SweepPoint {
  x: number;
  y: number;
}

function createNoopCtx(): CanvasRenderingContext2D {
  const noop = () => {};
  const grad = { addColorStop: noop };
  const stub: Record<string, unknown> = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '12px Inter',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    imageSmoothingEnabled: true,
    save: noop,
    restore: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    roundRect: noop,
    rect: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    fillText: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    setTransform: noop,
    setLineDash: noop,
    drawImage: noop,
    measureText: (txt: string) => ({ width: txt.length * 6.5 }),
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
    createImageData: (w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: noop,
  };
  return stub as unknown as CanvasRenderingContext2D;
}

export function runParameterSweep(
  lab: LabDefinition,
  accent: string,
  baseParams: LabParamValues,
  xParam: LabRangeParamDef,
  steps = 25
): { readoutLabels: string[]; seriesByLabel: Record<string, SweepPoint[]> } {
  const ctx = createNoopCtx();
  const palette = getSimPalette(false, accent);
  const seriesByLabel: Record<string, SweepPoint[]> = {};
  const labelOrder: string[] = [];

  for (let i = 0; i < steps; i++) {
    const rawX = xParam.min + ((xParam.max - xParam.min) * i) / Math.max(1, steps - 1);
    const snappedX =
      Math.round((rawX - xParam.min) / xParam.step) * xParam.step + xParam.min;
    const xVal = Number(Math.min(xParam.max, Math.max(xParam.min, snappedX)).toFixed(4));
    const trialParams: LabParamValues = { ...baseParams, [xParam.key]: xVal };
    const simState: Record<string, unknown> = {};

    let latestReadouts = runLabSimulation(lab.subject, lab.id, {
      ctx,
      width: 640,
      height: 360,
      time: 0,
      dt: 0.033,
      playing: true,
      params: trialParams,
      palette,
      pointer: { x: 0, y: 0, normX: 0.5, normY: 0.5, down: false, inside: false, clicked: false },
      state: simState,
    });

    // Warm 5 frames so iterative simulations settle cleanly
    for (let f = 1; f <= 5; f++) {
      latestReadouts = runLabSimulation(lab.subject, lab.id, {
        ctx,
        width: 640,
        height: 360,
        time: f * 0.25,
        dt: 0.033,
        playing: true,
        params: trialParams,
        palette,
        pointer: { x: 0, y: 0, normX: 0.5, normY: 0.5, down: false, inside: false, clicked: false },
        state: simState,
      });
    }

    for (const ro of latestReadouts) {
      const num = extractFirstNumber(ro.value);
      if (num === null) continue;
      if (!seriesByLabel[ro.label]) {
        seriesByLabel[ro.label] = [];
        labelOrder.push(ro.label);
      }
      seriesByLabel[ro.label].push({ x: xVal, y: num });
    }
  }

  return { readoutLabels: labelOrder, seriesByLabel };
}

interface LabSweepPanelProps {
  lab: LabDefinition;
  subject: LabSubjectMeta;
  params: LabParamValues;
  onApplyParamValue: (key: string, value: number) => void;
}

export const LabSweepPanel: React.FC<LabSweepPanelProps> = ({
  lab,
  subject,
  params,
  onApplyParamValue,
}) => {
  const rangeParams = useMemo(
    () => lab.params.filter((p): p is LabRangeParamDef => p.type === 'range'),
    [lab.params]
  );

  const [selectedXKey, setSelectedXKey] = useState<string>(() => rangeParams[0]?.key ?? '');
  const [selectedYLabel, setSelectedYLabel] = useState<string>('');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [runSeed, setRunSeed] = useState(0);

  const activeXParam =
    rangeParams.find((p) => p.key === selectedXKey) ?? rangeParams[0] ?? null;

  const sweepResult = useMemo(() => {
    if (!activeXParam) return { readoutLabels: [], seriesByLabel: {} };
    // runSeed triggers manual refresh if user tweaks other sliders
    void runSeed;
    return runParameterSweep(lab, subject.accentLight, params, activeXParam, 25);
  }, [activeXParam, lab, params, runSeed, subject.accentLight]);

  const activeYLabel =
    sweepResult.readoutLabels.includes(selectedYLabel)
      ? selectedYLabel
      : sweepResult.readoutLabels[0] ?? '';

  const points = activeYLabel ? sweepResult.seriesByLabel[activeYLabel] ?? [] : [];

  if (rangeParams.length === 0) {
    return (
      <section className="sl-telemetry-card" aria-label="Quét tham số X→Y">
        <p className="text-xs text-secondary">
          Thí nghiệm này không có tham số dạng thanh trượt liên tục để quét đường cong X → Y.
        </p>
      </section>
    );
  }

  const xMin = activeXParam.min;
  const xMax = activeXParam.max;
  const yVals = points.map((p) => p.y);
  const yMinRaw = yVals.length ? Math.min(...yVals) : 0;
  const yMaxRaw = yVals.length ? Math.max(...yVals) : 1;
  const yPad = Math.max(0.001, (yMaxRaw - yMinRaw) * 0.12);
  const yMin = yMinRaw === yMaxRaw ? yMinRaw - 1 : yMinRaw - yPad;
  const yMax = yMinRaw === yMaxRaw ? yMaxRaw + 1 : yMaxRaw + yPad;

  const svgW = 540;
  const svgH = 168;
  const padL = 46;
  const padR = 18;
  const padT = 16;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const mapX = (x: number) => padL + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * plotW;
  const mapY = (y: number) => padT + plotH - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

  let minPt = points[0];
  let maxPt = points[0];
  for (const pt of points) {
    if (pt.y < minPt.y) minPt = pt;
    if (pt.y > maxPt.y) maxPt = pt;
  }

  const currentX =
    typeof params[activeXParam.key] === 'number'
      ? (params[activeXParam.key] as number)
      : activeXParam.defaultValue;

  const polyPoints = points.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ');
  const areaPoints =
    points.length > 1
      ? `${mapX(points[0].x).toFixed(1)},${(padT + plotH).toFixed(1)} ${polyPoints} ${mapX(points[points.length - 1].x).toFixed(1)},${(padT + plotH).toFixed(1)}`
      : '';

  const hovered = hoverIdx !== null ? points[hoverIdx] ?? null : null;

  const handleExportSweepCsv = () => {
    if (!points.length) return;
    const header = `"${activeXParam.label}","${activeYLabel}"`;
    const body = points.map((p) => `${p.x},${p.y}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + '\n' + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lab.id}-sweep-${activeXParam.key}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="sl-telemetry-card" aria-label="Quét tham số X→Y tự động">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
        <div className="flex items-center gap-2">
          <TrendingUp size={16} aria-hidden="true" style={{ color: 'var(--sl-accent)' }} />
          <h3 className="text-sm font-semibold text-ink">Quét đồ thị hàm số X → Y</h3>
          <span className="sl-symbol-chip">25 điểm mẫu</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="sr-only" htmlFor="sweep-x-select">Tham số trục X</label>
          <select
            id="sweep-x-select"
            className="replan-field"
            style={{ minHeight: '32px', padding: '0.15rem 0.5rem', fontSize: '0.76rem', width: 'auto' }}
            value={activeXParam.key}
            onChange={(e) => {
              setSelectedXKey(e.target.value);
              setHoverIdx(null);
            }}
          >
            {rangeParams.map((p) => (
              <option key={p.key} value={p.key}>
                X: {p.label}
              </option>
            ))}
          </select>

          {sweepResult.readoutLabels.length > 0 && (
            <>
              <label className="sr-only" htmlFor="sweep-y-select">Chỉ số trục Y</label>
              <select
                id="sweep-y-select"
                className="replan-field"
                style={{ minHeight: '32px', padding: '0.15rem 0.5rem', fontSize: '0.76rem', width: 'auto' }}
                value={activeYLabel}
                onChange={(e) => setSelectedYLabel(e.target.value)}
              >
                {sweepResult.readoutLabels.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    Y: {lbl}
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            data-size="sm"
            className="replan-button focus-ring"
            onClick={() => setRunSeed((n) => n + 1)}
            title="Quét lại theo các thông số hiện tại"
          >
            <Play size={12} aria-hidden="true" />
            <span>Quét lại</span>
          </button>

          <button
            type="button"
            data-size="sm"
            className="replan-button focus-ring"
            disabled={points.length === 0}
            onClick={handleExportSweepCsv}
          >
            <Download size={13} aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {points.length > 1 ? (
        <div className="mt-3">
          <div className="sl-sweep-stats">
            <span>
              Min: <strong>{Number(minPt.y.toFixed(3))}</strong> tại X = {Number(minPt.x.toFixed(2))}
            </span>
            <span>
              Max: <strong style={{ color: 'var(--sl-accent)' }}>{Number(maxPt.y.toFixed(3))}</strong> tại X = {Number(maxPt.x.toFixed(2))}
            </span>
            <span className="inline-flex items-center gap-1 text-secondary">
              <Sliders size={11} aria-hidden="true" />
              Click điểm bất kỳ trên đường cong để áp dụng ngay X đó
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="sl-sweep-svg mt-2 w-full"
            role="img"
            aria-label={`Đồ thị ${activeYLabel} theo ${activeXParam.label}`}
            onMouseLeave={() => setHoverIdx(null)}
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((frac) => {
              const gy = padT + frac * plotH;
              const yVal = yMax - frac * (yMax - yMin);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    y1={gy}
                    x2={svgW - padR}
                    y2={gy}
                    stroke="var(--rp-border)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 6}
                    y={gy + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--rp-secondary)"
                    fontFamily="ui-monospace, monospace"
                  >
                    {Number(yVal.toFixed(2))}
                  </text>
                </g>
              );
            })}

            {/* Current X reference line */}
            <line
              x1={mapX(currentX)}
              y1={padT}
              x2={mapX(currentX)}
              y2={padT + plotH}
              stroke="var(--sl-accent)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              opacity="0.65"
            />

            {/* Area & Curve */}
            {areaPoints && (
              <polygon points={areaPoints} fill="var(--sl-accent-soft)" opacity="0.6" />
            )}
            <polyline
              points={polyPoints}
              fill="none"
              stroke="var(--sl-accent)"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Interactive clickable sample dots */}
            {points.map((pt, i) => {
              const cx = mapX(pt.x);
              const cy = mapY(pt.y);
              const isMax = pt === maxPt;
              const isHover = hoverIdx === i;
              return (
                <g key={i} className="cursor-pointer">
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHover ? 5.5 : isMax ? 4.5 : 2.8}
                    fill={isHover ? '#D97706' : isMax ? '#059669' : 'var(--sl-accent)'}
                    onMouseEnter={() => setHoverIdx(i)}
                    onClick={() => onApplyParamValue(activeXParam.key, pt.x)}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={10}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(i)}
                    onClick={() => onApplyParamValue(activeXParam.key, pt.x)}
                  />
                </g>
              );
            })}

            {/* X axis tick labels */}
            <text x={padL} y={svgH - 7} fontSize="10" fill="var(--rp-secondary)" fontFamily="ui-monospace, monospace">
              {xMin}{activeXParam.unit ? ` ${activeXParam.unit}` : ''}
            </text>
            <text x={padL + plotW / 2} y={svgH - 7} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--rp-text)">
              {activeXParam.label}
            </text>
            <text x={svgW - padR} y={svgH - 7} textAnchor="end" fontSize="10" fill="var(--rp-secondary)" fontFamily="ui-monospace, monospace">
              {xMax}{activeXParam.unit ? ` ${activeXParam.unit}` : ''}
            </text>

            {/* Hover readout pill */}
            {hovered && (
              <g>
                <rect
                  x={Math.min(svgW - 156, Math.max(padL, mapX(hovered.x) - 68))}
                  y={4}
                  width="148"
                  height="20"
                  rx="5"
                  fill="var(--rp-surface)"
                  stroke="var(--sl-accent)"
                />
                <text
                  x={Math.min(svgW - 156, Math.max(padL, mapX(hovered.x) - 68)) + 74}
                  y={17}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  fill="var(--rp-text)"
                  fontFamily="ui-monospace, monospace"
                >
                  X={Number(hovered.x.toFixed(2))} → Y={Number(hovered.y.toFixed(3))}
                </text>
              </g>
            )}
          </svg>
        </div>
      ) : (
        <p className="mt-3 text-xs text-secondary">
          Không tìm thấy chỉ số đo dạng số để vẽ đường cong cho thông số này.
        </p>
      )}
    </section>
  );
};
