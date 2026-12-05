import { LabReadout, SimContext } from '../types';
import {
  clamp,
  drawArrow,
  drawGlowDot,
  drawGridAxes,
  drawPlotCurve,
  drawTag,
  numParam,
  strParam,
} from './drawUtils';

function renderSupplyDemand(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const dShift = numParam(params, 'demandShift', 0);
  const sShift = numParam(params, 'supplyShift', 0);
  const tax = numParam(params, 'tax', 0);

  // Demand: P = 100 + dShift - Q; Supply: P = 10 - sShift + Q
  const demandP = (q: number) => 100 + dShift - q;
  const supplyP = (q: number) => 10 - sShift + q;
  const supplyTaxP = (q: number) => supplyP(q) + tax;

  const qEq = clamp((90 + dShift + sShift) / 2, 5, 95);
  const pEq = demandP(qEq);
  const qTax = clamp((90 + dShift + sShift - tax) / 2, 2, 95);
  const pBuy = demandP(qTax);
  const pSell = supplyP(qTax);
  const dwl = 0.5 * tax * Math.max(0, qEq - qTax);

  const rect = { x: 42, y: 26, w: width - 84, h: height - 56 };
  const map = drawGridAxes(ctx, rect, 0, 105, 0, 145, palette, { xLabel: 'Sản lượng Q', yLabel: 'Giá P' });

  ctx.save();
  // Deadweight loss triangle when tax > 0
  if (tax > 0 && qEq > qTax) {
    const [xA, yA] = map.toPx(qTax, pBuy);
    const [xB, yB] = map.toPx(qTax, pSell);
    const [xC, yC] = map.toPx(qEq, pEq);
    ctx.fillStyle = 'rgba(225, 29, 72, 0.25)';
    ctx.beginPath();
    ctx.moveTo(xA, yA);
    ctx.lineTo(xB, yB);
    ctx.lineTo(xC, yC);
    ctx.closePath();
    ctx.fill();
  }

  drawPlotCurve(ctx, map, demandP, 0, 100, palette.blue, 2.8);
  drawPlotCurve(ctx, map, supplyP, 0, 100, palette.accent, 2.8);
  if (tax > 0) {
    drawPlotCurve(ctx, map, supplyTaxP, 0, 100, palette.rose, 2.2, true);
  }

  const [ex, ey] = map.toPx(qEq, pEq);
  drawGlowDot(ctx, ex, ey, 6.5, palette.amber);
  if (tax > 0) {
    const [tx, ty] = map.toPx(qTax, pBuy);
    drawGlowDot(ctx, tx, ty, 6, palette.rose);
  }

  drawTag(ctx, `Cân bằng: Q*=${qEq.toFixed(0)}, P*=${pEq.toFixed(0)}`, rect.x + rect.w - 10, rect.y + 10, palette.surface, palette.accent, palette.accent, 'right');
  ctx.restore();

  return [
    { label: 'Giá & Sản lượng Q*/P*', value: `${pEq.toFixed(0)} đ / ${qEq.toFixed(0)} sp`, tone: 'primary' },
    { label: 'Tổn thất vô ích (DWL)', value: `${dwl.toFixed(0)} đv`, tone: dwl > 0 ? 'danger' : 'success' },
  ];
}

function renderCompoundInterest(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const P = numParam(params, 'principal', 50);
  const r = numParam(params, 'rate', 9.0) / 100;
  const years = Math.round(numParam(params, 'years', 25));

  const finalComp = P * Math.pow(1 + r, years);
  const finalSimple = P * (1 + r * years);
  const maxVal = Math.max(finalComp * 1.12, P * 2);

  const rect = { x: 46, y: 28, w: width - 72, h: height - 58 };
  const map = drawGridAxes(ctx, rect, 0, years, 0, maxVal, palette, { xLabel: 'Số năm', yLabel: 'Triệu đ' });

  ctx.save();
  // Stacked bars for Principal vs Compound Gain every step
  const step = years > 22 ? 2 : 1;
  const barPx = Math.max(6, (rect.w / years) * step * 0.65);
  for (let y = step; y <= years; y += step) {
    const total = P * Math.pow(1 + r, y);
    const [px, yBase] = map.toPx(y, 0);
    const [, yPrin] = map.toPx(y, P);
    const [, yTot] = map.toPx(y, total);
    ctx.fillStyle = palette.blue;
    ctx.fillRect(px - barPx / 2, yPrin, barPx, yBase - yPrin);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(px - barPx / 2, yTot, barPx, yPrin - yTot);
  }

  // Simple interest dashed comparison line
  drawPlotCurve(ctx, map, (t) => P * (1 + r * t), 0, years, palette.rose, 2.2, true);
  drawTag(ctx, `Quy tắc 72: Nhân đôi sau ~${(72 / (r * 100)).toFixed(1)} năm`, rect.x + rect.w - 10, rect.y + 10, palette.surface, palette.accent, palette.accent, 'right');
  ctx.restore();

  return [
    { label: `Tổng lãi kép (${years} năm)`, value: `${finalComp.toFixed(0)} triệu`, tone: 'success' },
    { label: 'Hơn lãi đơn', value: `+${(finalComp - finalSimple).toFixed(0)} triệu`, tone: 'primary' },
    { label: 'Thời gian nhân đôi', value: `${(72 / (r * 100)).toFixed(1)} năm`, tone: 'warning' },
  ];
}

function renderPrisonersDilemma(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const game = strParam(params, 'game', 'prisoner');
  const pCoop = numParam(params, 'pCoop', 50) / 100;

  // Payoff matrices [CC, CD, DC, DD] for Player 1 & Player 2
  const games: Record<string, { title: string; cells: Array<[number, number]>; nash: number[] }> = {
    prisoner: { title: 'Song đề Tù nhân', cells: [[3, 3], [0, 5], [5, 0], [1, 1]], nash: [3] },
    stag: { title: 'Săn Hươu (Stag Hunt)', cells: [[4, 4], [0, 3], [3, 0], [2, 2]], nash: [0, 3] },
    hawk: { title: 'Diều hâu – Bồ câu', cells: [[3, 3], [1, 5], [5, 1], [0, 0]], nash: [1, 2] },
  };
  const spec = games[game] ?? games.prisoner;

  const evCoop = pCoop * spec.cells[0][0] + (1 - pCoop) * spec.cells[1][0];
  const evDefect = pCoop * spec.cells[2][0] + (1 - pCoop) * spec.cells[3][0];
  const bestMove = evCoop > evDefect ? 'Hợp tác (C)' : 'Phản bội (D)';

  // Draw 2x2 payoff matrix on left
  const gx = 48;
  const gy = 74;
  const cw = Math.min(148, width * 0.24);
  const ch = 84;

  ctx.save();
  ctx.fillStyle = palette.secondary;
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Đối thủ: Hợp tác', gx + cw * 0.5, gy - 12);
  ctx.fillText('Đối thủ: Phản bội', gx + cw * 1.5, gy - 12);

  spec.cells.forEach(([u1, u2], idx) => {
    const r = Math.floor(idx / 2);
    const c = idx % 2;
    const x = gx + c * cw;
    const y = gy + r * ch;
    const isNash = spec.nash.includes(idx);

    ctx.fillStyle = isNash ? (palette.isDark ? 'rgba(163,230,53,0.18)' : 'rgba(77,124,15,0.12)') : palette.surface;
    ctx.strokeStyle = isNash ? palette.accent : palette.border;
    ctx.lineWidth = isNash ? 2.6 : 1.4;
    ctx.fillRect(x, y, cw, ch);
    ctx.strokeRect(x, y, cw, ch);

    ctx.fillStyle = palette.text;
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillText(`(${u1}, ${u2})`, x + cw / 2, y + ch / 2 + 2);
    if (isNash) {
      ctx.fillStyle = palette.accent;
      ctx.font = '700 10.5px Inter, system-ui, sans-serif';
      ctx.fillText('★ Cân bằng Nash', x + cw / 2, y + ch - 12);
    }
  });

  // Expected Payoff bars on right
  const bx = gx + cw * 2 + 44;
  const bw = Math.max(120, width - bx - 32);
  const drawEv = (y: number, label: string, val: number, col: string) => {
    ctx.fillStyle = palette.subtle;
    ctx.fillRect(bx, y, bw, 32);
    ctx.fillStyle = col;
    ctx.fillRect(bx, y, clamp(val / 5, 0.04, 1) * bw, 32);
    ctx.fillStyle = palette.text;
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${label}: ${val.toFixed(2)} đ`, bx, y - 8);
  };
  drawEv(108, 'Kỳ vọng Hợp tác', evCoop, palette.teal);
  drawEv(180, 'Kỳ vọng Phản bội', evDefect, palette.rose);
  drawTag(ctx, `${spec.title} · Chọn tối ưu: ${bestMove}`, 48, 22, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Chiến lược tối ưu', value: bestMove, tone: evCoop > evDefect ? 'success' : 'warning' },
    { label: 'Điểm kỳ vọng C / D', value: `${evCoop.toFixed(2)} vs ${evDefect.toFixed(2)}`, tone: 'primary' },
  ];
}

function renderPortfolioFrontier(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const wA = numParam(params, 'weightA', 55) / 100;
  const corr = numParam(params, 'corr', 0.1);

  const retA = 14, sigA = 20; // Stocks
  const retB = 6, sigB = 8;   // Bonds

  const portStats = (w: number) => {
    const ret = w * retA + (1 - w) * retB;
    const varP = w * w * sigA * sigA + (1 - w) * (1 - w) * sigB * sigB + 2 * w * (1 - w) * corr * sigA * sigB;
    const sig = Math.sqrt(Math.max(1e-4, varP));
    return { ret, sig, sharpe: (ret - 3.5) / sig };
  };

  const cur = portStats(wA);
  const rect = { x: 42, y: 28, w: width - 68, h: height - 58 };
  const map = drawGridAxes(ctx, rect, 0, 24, 4, 16, palette, { xLabel: 'Rủi ro σ (%)', yLabel: 'Lợi nhuận (%)' });

  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const st = portStats(i / 60);
    const [px, py] = map.toPx(st.sig, st.ret);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  const [ax, ay] = map.toPx(sigA, retA);
  const [bx, by] = map.toPx(sigB, retB);
  const [cx, cy] = map.toPx(cur.sig, cur.ret);
  drawGlowDot(ctx, ax, ay, 6, palette.rose);
  drawGlowDot(ctx, bx, by, 6, palette.blue);
  drawGlowDot(ctx, cx, cy, 8, palette.amber);
  drawTag(ctx, `Danh mục (${Math.round(wA * 100)}% CP): Sharpe = ${cur.sharpe.toFixed(2)}`, rect.x + rect.w - 10, rect.y + 10, palette.surface, palette.accent, palette.accent, 'right');
  ctx.restore();

  return [
    { label: 'Lợi nhuận kỳ vọng', value: `${cur.ret.toFixed(1)}%/năm`, tone: 'success' },
    { label: 'Độ biến động σ', value: `${cur.sig.toFixed(1)}%`, tone: 'warning' },
    { label: 'Tỉ số Sharpe', value: cur.sharpe.toFixed(2), tone: 'primary' },
  ];
}

function renderInflationCpi(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const inf = numParam(params, 'inflation', 5.0) / 100;
  const inv = numParam(params, 'investRate', 8.0) / 100;
  const years = Math.round(numParam(params, 'years', 20));

  const cashReal = (t: number) => 100 / Math.pow(1 + inf, t);
  const invReal = (t: number) => 100 * Math.pow((1 + inv) / (1 + inf), t);

  const endCash = cashReal(years);
  const endInv = invReal(years);
  const maxY = Math.max(130, endInv * 1.15);

  const rect = { x: 46, y: 28, w: width - 72, h: height - 58 };
  const map = drawGridAxes(ctx, rect, 0, years, 0, maxY, palette, { xLabel: 'Số năm', yLabel: 'Sức mua (tr)' });

  drawPlotCurve(ctx, map, () => 100, 0, years, palette.secondary, 1.5, true);
  drawPlotCurve(ctx, map, cashReal, 0, years, palette.rose, 2.8);
  drawPlotCurve(ctx, map, invReal, 0, years, palette.teal, 2.8);

  drawTag(ctx, 'Xanh: Đầu tư thực · Đỏ: Tiền mặt bị bào mòn', rect.x + rect.w - 10, rect.y + 10, palette.surface, palette.accent, palette.accent, 'right');

  return [
    { label: 'Sức mua 100tr tiền mặt', value: `${endCash.toFixed(1)} triệu`, tone: 'danger' },
    { label: 'Sức mua thực đầu tư', value: `${endInv.toFixed(1)} triệu`, tone: endInv >= 100 ? 'success' : 'warning' },
    { label: 'Lãi suất thực', value: `${((inv - inf) * 100).toFixed(1)}%/năm`, tone: 'primary' },
  ];
}

function renderGiniLorenz(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const skew = numParam(params, 'skew', 2.2);

  // Lorenz curve L(p) = p^skew -> Exact Gini = (skew - 1) / (skew + 1)
  const gini = (skew - 1) / (skew + 1);
  const side = Math.min(width - 130, height - 76);
  const rect = { x: (width - side) / 2, y: 34, w: side, h: side };
  const map = drawGridAxes(ctx, rect, 0, 1, 0, 1, palette, { xLabel: 'Dân số tích lũy', yLabel: 'Thu nhập' });

  ctx.save();
  // Shaded Gini area A between diagonal and Lorenz curve
  ctx.fillStyle = 'rgba(225, 29, 72, 0.2)';
  ctx.beginPath();
  const [x0, y0] = map.toPx(0, 0);
  const [x1, y1] = map.toPx(1, 1);
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  for (let i = 60; i >= 0; i--) {
    const p = i / 60;
    const [px, py] = map.toPx(p, Math.pow(p, skew));
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  drawPlotCurve(ctx, map, (p) => p, 0, 1, palette.secondary, 1.8, true);
  drawPlotCurve(ctx, map, (p) => Math.pow(p, skew), 0, 1, palette.accent, 3);
  drawTag(ctx, `Hệ số Gini = ${gini.toFixed(3)}`, rect.x + 12, rect.y + 12, palette.surface, palette.rose, palette.rose);
  ctx.restore();

  const top20Share = (1 - Math.pow(0.8, skew)) * 100;
  return [
    { label: 'Hệ số Gini', value: gini.toFixed(3), tone: gini > 0.45 ? 'danger' : gini > 0.3 ? 'warning' : 'success' },
    { label: 'Top 20% nắm giữ', value: `${top20Share.toFixed(1)}% thu nhập`, tone: 'primary' },
  ];
}

function renderCentralLimit(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const dist = strParam(params, 'dist', 'skewed');
  const n = Math.round(numParam(params, 'sampleN', 6));

  const bins = 26;
  const counts = new Array<number>(bins).fill(0);
  const trials = 1600;
  let sumAll = 0;
  let sumSq = 0;

  let seed = 1337 + n * 97;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const drawOne = () => {
    const u = rand();
    if (dist === 'uniform') return u;
    if (dist === 'bimodal') return u < 0.5 ? Math.pow(u * 2, 2) * 0.28 : 1 - Math.pow((1 - u) * 2, 2) * 0.28;
    return clamp(-Math.log(Math.max(0.01, 1 - u)) / 3.8, 0, 1);
  };

  for (let t = 0; t < trials; t++) {
    let mean = 0;
    for (let j = 0; j < n; j++) mean += drawOne();
    mean /= n;
    sumAll += mean;
    sumSq += mean * mean;
    const b = clamp(Math.floor(mean * bins), 0, bins - 1);
    counts[b]++;
  }

  const avg = sumAll / trials;
  const std = Math.sqrt(Math.max(1e-5, sumSq / trials - avg * avg));
  const maxC = Math.max(1, ...counts);

  const rect = { x: 36, y: 28, w: width - 64, h: height - 58 };
  const map = drawGridAxes(ctx, rect, 0, 1, 0, 1.15, palette, { xLabel: 'Trung bình mẫu X̄', yLabel: 'Mật độ' });

  ctx.save();
  const barW = rect.w / bins - 2;
  counts.forEach((c, idx) => {
    const norm = c / maxC;
    const [px, py] = map.toPx((idx + 0.5) / bins, norm);
    const [, y0] = map.toPx(0, 0);
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(px - barW / 2, py, barW, y0 - py);
  });
  ctx.globalAlpha = 1;

  // Overlay ideal Gaussian bell curve
  drawPlotCurve(ctx, map, (x) => Math.exp(-Math.pow((x - avg) / Math.max(0.03, std), 2) / 2), 0, 1, palette.rose, 2.6);
  drawTag(ctx, `Cỡ mẫu n=${n} · Đỏ: Chuông Gauss chuẩn`, rect.x + rect.w - 10, rect.y + 10, palette.surface, palette.rose, palette.rose, 'right');
  ctx.restore();

  return [
    { label: 'Trung bình μ', value: avg.toFixed(3), tone: 'primary' },
    { label: 'Độ lệch chuẩn σ/√n', value: std.toFixed(3), tone: 'success' },
  ];
}

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const pdf = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
  const p = 1 - pdf * poly;
  return z >= 0 ? p : 1 - p;
}

function renderAbTesting(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const pA = numParam(params, 'crA', 10.0) / 100;
  const pB = numParam(params, 'crB', 12.5) / 100;
  const N = numParam(params, 'users', 800);

  const seA = Math.sqrt((pA * (1 - pA)) / N);
  const seB = Math.sqrt((pB * (1 - pB)) / N);
  const seDiff = Math.sqrt(seA * seA + seB * seB);
  const z = Math.abs(pB - pA) / Math.max(1e-5, seDiff);
  const pVal = clamp(2 * (1 - normalCdf(z)), 0.0001, 1);
  const sig = pVal < 0.05;

  const minX = Math.max(0, Math.min(pA, pB) - Math.max(seA, seB) * 4) * 100;
  const maxX = Math.min(35, Math.max(pA, pB) + Math.max(seA, seB) * 4) * 100;
  const rect = { x: 36, y: 30, w: width - 64, h: height - 62 };
  const map = drawGridAxes(ctx, rect, minX, maxX, 0, 1.15, palette, { xLabel: 'Tỉ lệ chuyển đổi (%)', yLabel: 'Phân phối' });

  drawPlotCurve(ctx, map, (x) => Math.exp(-0.5 * Math.pow((x / 100 - pA) / seA, 2)), minX, maxX, palette.blue, 2.8);
  drawPlotCurve(ctx, map, (x) => Math.exp(-0.5 * Math.pow((x / 100 - pB) / seB, 2)), minX, maxX, palette.accent, 2.8);

  drawTag(ctx, sig ? `Có ý nghĩa thống kê! (p = ${pVal.toFixed(4)})` : `Chưa đủ tin cậy (p = ${pVal.toFixed(3)})`, rect.x + rect.w - 10, rect.y + 10, palette.surface, sig ? palette.teal : palette.amber, sig ? palette.teal : palette.amber, 'right');

  return [
    { label: 'Giá trị p-value', value: pVal < 0.001 ? '< 0.001' : pVal.toFixed(4), tone: sig ? 'success' : 'warning' },
    { label: 'Điểm Z (Z-score)', value: z.toFixed(2), tone: 'primary' },
    { label: 'Chênh lệch B - A', value: `${((pB - pA) * 100).toFixed(1)}%`, tone: pB >= pA ? 'success' : 'danger' },
  ];
}

function renderPca2d(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const angDeg = numParam(params, 'angle', 35);
  const minorStd = numParam(params, 'minorStd', 0.35);

  const rad = (angDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const majorStd = 1.5;

  const rect = { x: 34, y: 26, w: width - 68, h: height - 54 };
  const map = drawGridAxes(ctx, rect, -3.4, 3.4, -2.5, 2.5, palette, { xLabel: 'Đặc trưng x₁', yLabel: 'Đặc trưng x₂' });

  ctx.save();
  for (let i = 0; i < 44; i++) {
    const u = ((i / 43) * 2 - 1) * majorStd * 1.45;
    const v = Math.sin(i * 7.3) * minorStd * 1.3;
    const x = u * cosA - v * sinA;
    const y = u * sinA + v * cosA;
    const [px, py] = map.toPx(x, y);
    drawGlowDot(ctx, px, py, 4.2, palette.blue);
  }

  const [ox, oy] = map.toPx(0, 0);
  const [p1x, p1y] = map.toPx(cosA * majorStd * 1.3, sinA * majorStd * 1.3);
  const [p2x, p2y] = map.toPx(-sinA * minorStd * 1.4, cosA * minorStd * 1.4);
  drawArrow(ctx, ox, oy, p1x, p1y, palette.rose, 3.2, 10, 'PC1');
  drawArrow(ctx, ox, oy, p2x, p2y, palette.teal, 2.4, 8, 'PC2');
  ctx.restore();

  const evr1 = (majorStd * majorStd) / (majorStd * majorStd + minorStd * minorStd);
  return [
    { label: 'Phương sai giữ lại PC1', value: `${(evr1 * 100).toFixed(1)}%`, tone: 'success' },
    { label: 'Phương sai PC2', value: `${((1 - evr1) * 100).toFixed(1)}%`, tone: 'primary' },
  ];
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
    }
    [M[i], M[piv]] = [M[piv], M[i]];
    const diag = Math.abs(M[i][i]) < 1e-9 ? 1e-9 : M[i][i];
    for (let c = i; c <= n; c++) M[i][c] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i];
      for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return M.map((row) => row[n]);
}

function renderOverfitting(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const deg = Math.round(numParam(params, 'degree', 3));
  const noise = numParam(params, 'noise', 0.25);

  const trueFn = (x: number) => Math.sin(x * 2.2) * 0.85;
  const trainPts = Array.from({ length: 10 }, (_, i) => {
    const x = -1 + (i / 9) * 2;
    const n = Math.sin(i * 19.3 + 2.1) * noise;
    return { x, y: trueFn(x) + n };
  });

  // Ridge-stabilized normal equations for polynomial of degree deg
  const m = deg + 1;
  const AtA = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const Atb = new Array<number>(m).fill(0);
  for (const pt of trainPts) {
    for (let r = 0; r < m; r++) {
      Atb[r] += Math.pow(pt.x, r) * pt.y;
      for (let c = 0; c < m; c++) {
        AtA[r][c] += Math.pow(pt.x, r + c);
      }
    }
  }
  for (let i = 0; i < m; i++) AtA[i][i] += 1e-6;
  const coeff = solveLinearSystem(AtA, Atb);
  const pred = (x: number) => coeff.reduce((sum, w, p) => sum + w * Math.pow(x, p), 0);

  let trainMse = 0;
  trainPts.forEach((p) => { trainMse += Math.pow(pred(p.x) - p.y, 2); });
  trainMse /= trainPts.length;

  let testMse = 0;
  for (let i = 0; i < 20; i++) {
    const x = -0.95 + (i / 19) * 1.9;
    testMse += Math.pow(pred(x) - trueFn(x), 2);
  }
  testMse /= 20;

  const rect = { x: 36, y: 28, w: width - 64, h: height - 58 };
  const map = drawGridAxes(ctx, rect, -1.1, 1.1, -1.8, 1.8, palette, { xLabel: 'x', yLabel: 'y' });

  drawPlotCurve(ctx, map, trueFn, -1.05, 1.05, palette.teal, 2.0, true);
  drawPlotCurve(ctx, map, pred, -1.05, 1.05, palette.rose, 2.8);
  trainPts.forEach((pt) => {
    const [px, py] = map.toPx(pt.x, pt.y);
    drawGlowDot(ctx, px, py, 5, palette.blue);
  });

  const diag = deg <= 1 ? 'Underfitting (Quá đơn giản)' : deg >= 6 ? 'Overfitting (Học vẹt nhiễu!)' : 'Tổng quát hóa tốt';
  drawTag(ctx, `Bậc ${deg}: ${diag}`, rect.x + rect.w - 10, rect.y + 10, palette.surface, deg >= 6 ? palette.rose : palette.accent, palette.accent, 'right');

  return [
    { label: 'Sai số Train (MSE)', value: trainMse.toFixed(3), tone: 'primary' },
    { label: 'Sai số Test (MSE)', value: testMse.toFixed(3), tone: testMse > 0.25 ? 'danger' : 'success' },
    { label: 'Chẩn đoán ML', value: diag, tone: deg >= 6 || deg <= 1 ? 'warning' : 'success' },
  ];
}

function renderMontyHall(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing } = sim;
  const speed = Math.round(numParam(params, 'speed', 5));

  if (!state.mhInit) {
    state.mhInit = true;
    state.mhGames = 0;
    state.mhSwitchWin = 0;
    state.mhStayWin = 0;
    state.mhCar = 1;
    state.mhPick = 0;
    state.mhHost = 2;
  }

  let games = Number(state.mhGames) || 0;
  let swWin = Number(state.mhSwitchWin) || 0;
  let stWin = Number(state.mhStayWin) || 0;
  let car = Number(state.mhCar) || 1;
  let pick = Number(state.mhPick) || 0;
  let host = Number(state.mhHost) || 2;

  if (playing && games < 2000) {
    const batch = Math.max(1, Math.floor(speed * 0.6));
    for (let i = 0; i < batch; i++) {
      games++;
      const s1 = ((games * 1664525 + 1013904223) >>> 0);
      car = s1 % 3;
      pick = (s1 >>> 8) % 3;
      host = [0, 1, 2].find((d) => d !== car && d !== pick) ?? 0;
      if (pick === car) stWin++;
      else swWin++;
    }
    state.mhGames = games;
    state.mhSwitchWin = swWin;
    state.mhStayWin = stWin;
    state.mhCar = car;
    state.mhPick = pick;
    state.mhHost = host;
  }

  // Draw 3 doors on top half
  const doorW = Math.min(110, width * 0.18);
  const doorH = 112;
  const gap = 24;
  const startX = (width - (doorW * 3 + gap * 2)) / 2;
  const doorY = 44;

  ctx.save();
  for (let d = 0; d < 3; d++) {
    const dx = startX + d * (doorW + gap);
    const isHost = d === host;
    const isPick = d === pick;
    ctx.fillStyle = isHost ? palette.subtle : palette.surface;
    ctx.strokeStyle = isPick ? palette.amber : isHost ? palette.rose : palette.accent;
    ctx.lineWidth = isPick ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(dx, doorY, doorW, doorH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Cửa ${d + 1}`, dx + doorW / 2, doorY + 26);
    ctx.fillStyle = isHost ? palette.rose : isPick ? palette.amber : palette.accent;
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillText(isHost ? 'MC mở: Dê' : isPick ? 'Bạn chọn' : 'Cửa Đổi?', dx + doorW / 2, doorY + 68);
  }

  const swRate = games > 0 ? (swWin / games) * 100 : 66.7;
  const stRate = games > 0 ? (stWin / games) * 100 : 33.3;

  // Win rate comparison bars at bottom
  const bx = 56;
  const bw = width - 112;
  const drawRate = (y: number, label: string, pct: number, col: string) => {
    ctx.fillStyle = palette.subtle;
    ctx.fillRect(bx, y, bw, 28);
    ctx.fillStyle = col;
    ctx.fillRect(bx, y, (pct / 100) * bw, 28);
    ctx.fillStyle = palette.text;
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${label}: ${pct.toFixed(1)}%`, bx, y - 7);
  };
  drawRate(doorY + doorH + 46, 'Thắng khi ĐỔI CỬA (Lý thuyết 66.7%)', swRate, palette.teal);
  drawRate(doorY + doorH + 104, 'Thắng khi GIỮ CỬA (Lý thuyết 33.3%)', stRate, palette.rose);
  ctx.restore();

  return [
    { label: 'Thắng khi Đổi cửa', value: `${swRate.toFixed(1)}%`, tone: 'success' },
    { label: 'Thắng khi Giữ cửa', value: `${stRate.toFixed(1)}%`, tone: 'danger' },
    { label: 'Số ván thử', value: `${games} ván`, tone: 'primary' },
  ];
}

function renderQueueTheory(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const lam = numParam(params, 'lambda', 12.0);
  const mu = numParam(params, 'mu', 16.0);

  const rho = lam / mu;
  const overloaded = rho >= 0.98;
  const lq = overloaded ? 40 : (rho * rho) / (1 - rho);
  const wqMin = overloaded ? 30 : (lq / lam) * 60; // seconds

  // Top: visual checkout desk & queue dots
  const deskX = width - 110;
  const queueY = 74;
  const shownQueue = Math.min(22, Math.round(lq));

  ctx.save();
  ctx.fillStyle = overloaded ? palette.rose : palette.accent;
  ctx.beginPath();
  ctx.roundRect(deskX, queueY - 26, 76, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Quầy μ', deskX + 38, queueY + 4);

  for (let i = 0; i < shownQueue; i++) {
    const bounce = Math.sin(time * 5 + i) * 2.5;
    const cx = deskX - 24 - i * 24;
    if (cx < 26) break;
    drawGlowDot(ctx, cx, queueY + bounce, 8, rho > 0.85 ? palette.rose : palette.blue);
  }

  // Bottom: L_q vs rho nonlinear explosion curve
  const rect = { x: 42, y: 126, w: width - 72, h: height - 156 };
  const map = drawGridAxes(ctx, rect, 0, 1.0, 0, 18, palette, { xLabel: 'Mức tải ρ = λ/μ', yLabel: 'Hàng đợi L_q' });
  drawPlotCurve(ctx, map, (r) => (r < 0.95 ? (r * r) / (1 - r) : 18), 0.02, 0.96, palette.accent, 2.8);

  const [cx, cy] = map.toPx(clamp(rho, 0.02, 0.96), clamp(lq, 0, 17.5));
  drawGlowDot(ctx, cx, cy, 7, overloaded ? palette.rose : palette.amber);
  drawTag(ctx, `Mức tải ρ = ${(rho * 100).toFixed(0)}%`, 36, 18, palette.surface, overloaded ? palette.rose : palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Mức tải hệ thống ρ', value: `${(rho * 100).toFixed(0)}%`, tone: rho > 0.85 ? 'danger' : 'success' },
    { label: 'Số người chờ TB (L_q)', value: overloaded ? 'Quá tải (→ ∞)' : `${lq.toFixed(1)} người`, tone: 'warning' },
    { label: 'Thời gian chờ TB', value: overloaded ? '> 30 phút' : `${wqMin.toFixed(0)} giây`, tone: 'primary' },
  ];
}

export function renderFinanceSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'fin-supply-demand':
      return renderSupplyDemand(sim);
    case 'fin-compound-interest':
      return renderCompoundInterest(sim);
    case 'fin-prisoners-dilemma':
      return renderPrisonersDilemma(sim);
    case 'fin-portfolio-frontier':
      return renderPortfolioFrontier(sim);
    case 'fin-inflation-cpi':
      return renderInflationCpi(sim);
    case 'fin-gini-lorenz':
      return renderGiniLorenz(sim);
    case 'fin-central-limit':
      return renderCentralLimit(sim);
    case 'fin-ab-testing':
      return renderAbTesting(sim);
    case 'fin-pca-2d':
      return renderPca2d(sim);
    case 'fin-overfitting':
      return renderOverfitting(sim);
    case 'fin-monty-hall':
      return renderMontyHall(sim);
    case 'fin-queue-theory':
      return renderQueueTheory(sim);
    default:
      return [];
  }
}
