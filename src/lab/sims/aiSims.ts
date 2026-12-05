import { LabReadout, SimContext } from '../types';
import {
  boolParam,
  clamp,
  drawArrow,
  drawGlowDot,
  drawGridAxes,
  drawPlotCurve,
  drawTag,
  numParam,
  strParam,
} from './drawUtils';

function seededRand(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// 1. Perceptron & Linear Decision Boundary
function simPerceptron(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, pointer, state, playing } = sim;
  const angleDeg = numParam(params, 'angle', 35);
  const biasParam = numParam(params, 'bias', 0);
  const noise = numParam(params, 'noise', 0.15);
  const autoTrain = boolParam(params, 'autoTrain', true);

  const rect = { x: 46, y: 24, w: width - 80, h: height - 56 };
  const m = drawGridAxes(ctx, rect, -3, 3, -2.5, 2.5, palette, { xLabel: 'x₁', yLabel: 'x₂' });

  // Deterministic dataset + user-added points
  type Pt = { x: number; y: number; cls: 1 | -1 };
  const userPts = (state.userPts as Pt[] | undefined) ?? [];
  if (pointer.clicked && pointer.inside) {
    const [wx, wy] = m.toWorld(pointer.x, pointer.y);
    if (wx >= -2.9 && wx <= 2.9 && wy >= -2.4 && wy <= 2.4) {
      userPts.push({ x: wx, y: wy, cls: wx + wy * 0.7 > 0 ? 1 : -1 });
      if (userPts.length > 16) userPts.shift();
      state.userPts = userPts;
    }
  }

  const pts: Pt[] = [];
  for (let i = 0; i < 28; i++) {
    const cls: 1 | -1 = i < 14 ? 1 : -1;
    const cx = cls === 1 ? 1.15 : -1.15;
    const cy = cls === 1 ? 0.85 : -0.85;
    const spread = 0.65 + noise * 1.45;
    const px = clamp(cx + (seededRand(i * 3.1 + 1) - 0.5) * 2 * spread, -2.75, 2.75);
    const py = clamp(cy + (seededRand(i * 5.7 + 9) - 0.5) * 2 * spread, -2.25, 2.25);
    pts.push({ x: px, y: py, cls });
  }
  for (const up of userPts) pts.push(up);

  let w1 = Math.cos((angleDeg * Math.PI) / 180);
  let w2 = Math.sin((angleDeg * Math.PI) / 180);
  let b = biasParam;

  if (autoTrain) {
    if (typeof state.w1 !== 'number' || state.lastNoise !== noise) {
      state.w1 = Math.cos(((angleDeg + 75) * Math.PI) / 180);
      state.w2 = Math.sin(((angleDeg + 75) * Math.PI) / 180);
      state.b = biasParam - 0.4;
      state.lastNoise = noise;
    }
    w1 = state.w1 as number;
    w2 = state.w2 as number;
    b = state.b as number;
    if (playing) {
      for (const p of pts) {
        const pred = w1 * p.x + w2 * p.y + b >= 0 ? 1 : -1;
        if (pred !== p.cls) {
          w1 += 0.012 * p.cls * p.x;
          w2 += 0.012 * p.cls * p.y;
          b += 0.012 * p.cls;
        }
      }
      const norm = Math.hypot(w1, w2) || 1;
      w1 /= norm;
      w2 /= norm;
      b = clamp(b / norm, -2.2, 2.2);
      state.w1 = w1;
      state.w2 = w2;
      state.b = b;
    }
  } else {
    state.w1 = w1;
    state.w2 = w2;
    state.b = b;
  }

  // Shade decision regions
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  const cols = 28;
  const rows = 18;
  const cw = rect.w / cols;
  const ch = rect.h / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const [wx, wy] = m.toWorld(rect.x + (c + 0.5) * cw, rect.y + (r + 0.5) * ch);
      const z = w1 * wx + w2 * wy + b;
      ctx.fillStyle = z >= 0 ? palette.accent : palette.blue;
      ctx.globalAlpha = 0.075;
      ctx.fillRect(rect.x + c * cw, rect.y + r * ch, cw + 0.5, ch + 0.5);
    }
  }
  ctx.globalAlpha = 1;

  // Draw decision boundary line: w1*x + w2*y + b = 0
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (Math.abs(w2) > 0.05) {
    const yL = (-b - w1 * -3.2) / w2;
    const yR = (-b - w1 * 3.2) / w2;
    const [x1p, y1p] = m.toPx(-3.2, yL);
    const [x2p, y2p] = m.toPx(3.2, yR);
    ctx.moveTo(x1p, y1p);
    ctx.lineTo(x2p, y2p);
  } else {
    const xv = -b / (w1 || 1);
    const [x1p, y1p] = m.toPx(xv, -2.6);
    const [x2p, y2p] = m.toPx(xv, 2.6);
    ctx.moveTo(x1p, y1p);
    ctx.lineTo(x2p, y2p);
  }
  ctx.stroke();

  // Normal vector w
  const [ox, oy] = m.toPx(-b * w1, -b * w2);
  drawArrow(ctx, ox, oy, ox + w1 * 48, oy - w2 * 48, palette.amber, 2.2, 8, 'w');
  ctx.restore();

  // Points
  let correct = 0;
  for (const p of pts) {
    const pred = w1 * p.x + w2 * p.y + b >= 0 ? 1 : -1;
    const ok = pred === p.cls;
    if (ok) correct++;
    const [px, py] = m.toPx(p.x, p.y);
    ctx.fillStyle = p.cls === 1 ? palette.accent : palette.blue;
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (!ok) {
      ctx.strokeStyle = palette.rose;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const acc = (correct / pts.length) * 100;
  drawTag(
    ctx,
    'Click để thêm điểm · Vòng đỏ = phân loại sai',
    rect.x + rect.w - 8,
    rect.y + 8,
    palette.surface,
    palette.secondary,
    palette.border,
    'right'
  );

  return [
    { label: 'Độ chính xác', value: `${acc.toFixed(1)}`, unit: '%', tone: acc > 88 ? 'success' : 'warning' },
    { label: 'Số điểm sai', value: `${pts.length - correct}/${pts.length}`, tone: pts.length - correct === 0 ? 'success' : 'danger' },
    { label: 'Trọng số w', value: `(${w1.toFixed(2)}, ${w2.toFixed(2)})`, tone: 'primary' },
    { label: 'Bias b', value: b.toFixed(2) },
  ];
}

// 2. Backpropagation animated 2-3-1 network
function simBackprop(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const x1 = numParam(params, 'x1', 0.7);
  const target = numParam(params, 'target', 0.85);
  const lr = numParam(params, 'lr', 0.4);
  const x2 = 0.45;

  const sig = (v: number) => 1 / (1 + Math.exp(-v));

  // Analytical converged-like live step simulation based on time cycle
  const stepCount = Math.min(20, Math.floor((time * 2.5) % 24));
  const wIH = [
    [0.6, -0.4],
    [-0.5, 0.7],
    [0.8, 0.3],
  ];
  const wHO = [0.7, -0.6, 0.8];

  let yHat = 0.5;
  let loss = 0;
  let hAct = [0.5, 0.5, 0.5];
  let gradHO = [0, 0, 0];

  for (let s = 0; s <= stepCount; s++) {
    hAct = wIH.map((row) => sig(row[0] * x1 + row[1] * x2));
    const zOut = hAct[0] * wHO[0] + hAct[1] * wHO[1] + hAct[2] * wHO[2];
    yHat = sig(zOut);
    loss = 0.5 * (yHat - target) * (yHat - target);
    const dOut = (yHat - target) * yHat * (1 - yHat);
    gradHO = hAct.map((h) => dOut * h);
    if (s < stepCount) {
      for (let j = 0; j < 3; j++) {
        const dH = dOut * wHO[j] * hAct[j] * (1 - hAct[j]);
        wHO[j] -= lr * gradHO[j];
        wIH[j][0] -= lr * dH * x1;
        wIH[j][1] -= lr * dH * x2;
      }
    }
  }

  const phase = (time * 1.1) % 2; // 0..1 forward, 1..2 backward
  const isBackward = phase >= 1;
  const prog = phase % 1;

  const lx = [width * 0.16, width * 0.5, width * 0.82];
  const inPos = [
    { x: lx[0], y: height * 0.36, val: x1, lbl: 'x₁' },
    { x: lx[0], y: height * 0.66, val: x2, lbl: 'x₂' },
  ];
  const hidPos = [0, 1, 2].map((i) => ({
    x: lx[1],
    y: height * (0.24 + i * 0.26),
    val: hAct[i],
    lbl: `h${i + 1}`,
  }));
  const outPos = { x: lx[2], y: height * 0.51, val: yHat, lbl: 'ŷ' };

  // Draw connections + pulses
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 3; j++) {
      const w = wIH[j][i];
      ctx.strokeStyle = w >= 0 ? palette.teal : palette.rose;
      ctx.lineWidth = clamp(Math.abs(w) * 2.4, 1, 4.5);
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(inPos[i].x, inPos[i].y);
      ctx.lineTo(hidPos[j].x, hidPos[j].y);
      ctx.stroke();
      ctx.globalAlpha = 1;

      const tPulse = isBackward ? 1 - prog : prog;
      const px = inPos[i].x + (hidPos[j].x - inPos[i].x) * tPulse;
      const py = inPos[i].y + (hidPos[j].y - inPos[i].y) * tPulse;
      if ((isBackward && prog > 0.45) || (!isBackward && prog < 0.55)) {
        drawGlowDot(ctx, px, py, 3.8, isBackward ? palette.rose : palette.teal);
      }
    }
  }

  for (let j = 0; j < 3; j++) {
    const w = wHO[j];
    ctx.strokeStyle = isBackward ? palette.rose : w >= 0 ? palette.accent : palette.amber;
    ctx.lineWidth = clamp(Math.abs(w) * 2.6, 1.2, 5);
    ctx.beginPath();
    ctx.moveTo(hidPos[j].x, hidPos[j].y);
    ctx.lineTo(outPos.x, outPos.y);
    ctx.stroke();

    const tPulse = isBackward ? 1 - prog : prog;
    const px = hidPos[j].x + (outPos.x - hidPos[j].x) * tPulse;
    const py = hidPos[j].y + (outPos.y - hidPos[j].y) * tPulse;
    drawGlowDot(ctx, px, py, 4.5, isBackward ? palette.rose : palette.teal);
  }

  // Draw neurons
  const drawNode = (x: number, y: number, lbl: string, val: number, color: string) => {
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, x, y - 2);
    ctx.fillStyle = color;
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillText(val.toFixed(2), x, y + 12);
  };

  inPos.forEach((n) => drawNode(n.x, n.y, n.lbl, n.val, palette.blue));
  hidPos.forEach((n) => drawNode(n.x, n.y, n.lbl, n.val, palette.accent));
  drawNode(outPos.x, outPos.y, outPos.lbl, outPos.val, isBackward ? palette.rose : palette.teal);

  // Target badge
  drawTag(
    ctx,
    `Mục tiêu y* = ${target.toFixed(2)}`,
    outPos.x,
    outPos.y + 34,
    palette.subtle,
    palette.amber,
    palette.border,
    'center'
  );
  drawTag(
    ctx,
    isBackward ? '← Lan truyền ngược (Cập nhật ∂L/∂w)' : '→ Lan truyền thuận (Tính ŷ)',
    width / 2,
    14,
    palette.surface,
    isBackward ? palette.rose : palette.teal,
    palette.border,
    'center'
  );

  const gradNorm = Math.hypot(...gradHO);
  return [
    { label: 'Dự đoán ŷ', value: yHat.toFixed(3), tone: 'primary' },
    { label: 'Sai số Loss L', value: loss.toFixed(4), tone: loss < 0.01 ? 'success' : 'danger' },
    { label: '‖∂L/∂w‖', value: gradNorm.toFixed(4), tone: 'warning' },
    { label: 'Bước cập nhật', value: `#${stepCount}` },
  ];
}

// 3. Self-Attention & Transformer
function simAttention(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const tokens = ['Con', 'mèo', 'ngủ', 'vì', 'nó', 'mệt'];
  const qIdx = clamp(Number(strParam(params, 'queryIdx', '4')) || 4, 0, tokens.length - 1);
  const head = strParam(params, 'head', 'semantic');
  const scale = numParam(params, 'scale', 1.8);

  const n = tokens.length;
  const rawScore = (i: number, j: number): number => {
    if (head === 'semantic') {
      if (i === 4 && j === 1) return 2.4;
      if (i === 1 && j === 4) return 1.8;
      if (i === 5 && (j === 1 || j === 4)) return 1.9;
      if (i === 2 && j === 1) return 1.6;
      if (i === j) return 1.1;
      return 0.25 - Math.abs(i - j) * 0.08;
    }
    if (head === 'syntax') {
      if (i === 2 && (j === 1 || j === 5)) return 2.1;
      if (i === 0 && j === 1) return 2.3;
      if (i === 3 && (j === 2 || j === 5)) return 1.9;
      if (i === 4 && j === 5) return 2.0;
      if (i === j) return 0.9;
      return 0.2;
    }
    return 1.8 - Math.abs(i - j) * 0.65;
  };

  const matrix: number[][] = [];
  for (let i = 0; i < n; i++) {
    const logits = tokens.map((_, j) => rawScore(i, j) * scale);
    const maxL = Math.max(...logits);
    const exps = logits.map((v) => Math.exp(v - maxL));
    const sum = exps.reduce((a, b) => a + b, 0);
    matrix.push(exps.map((e) => e / sum));
  }

  // Left: Attention heatmap
  const cell = Math.min(34, (width * 0.42) / (n + 1.5), (height - 90) / (n + 1));
  const mx0 = 56;
  const my0 = (height - cell * n) / 2 + 12;

  ctx.font = '600 11px Inter, system-ui, sans-serif';
  for (let i = 0; i < n; i++) {
    // Row label
    ctx.fillStyle = i === qIdx ? palette.accent : palette.secondary;
    ctx.textAlign = 'right';
    ctx.fillText(tokens[i], mx0 - 8, my0 + i * cell + cell * 0.62);
    // Col label
    ctx.fillStyle = palette.secondary;
    ctx.textAlign = 'center';
    ctx.fillText(tokens[i], mx0 + i * cell + cell / 2, my0 - 8);

    for (let j = 0; j < n; j++) {
      const w = matrix[i][j];
      const rx = mx0 + j * cell;
      const ry = my0 + i * cell;
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.08 + w * 0.88;
      ctx.beginPath();
      ctx.roundRect(rx + 1.5, ry + 1.5, cell - 3, cell - 3, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (i === qIdx) {
        ctx.strokeStyle = palette.amber;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx + 1, ry + 1, cell - 2, cell - 2);
      }
      ctx.fillStyle = w > 0.42 ? '#FFFFFF' : palette.text;
      ctx.font = '600 9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText((w * 100).toFixed(0), rx + cell / 2, ry + cell * 0.62);
    }
  }

  // Right: Token arc graph
  const rightX0 = mx0 + n * cell + 36;
  const rightW = Math.max(180, width - rightX0 - 24);
  const baseY = height * 0.68;
  const tokX = tokens.map((_, i) => rightX0 + ((i + 0.5) * rightW) / n);
  const qWeights = matrix[qIdx];

  for (let j = 0; j < n; j++) {
    const w = qWeights[j];
    const x1 = tokX[qIdx];
    const x2 = tokX[j];
    const midX = (x1 + x2) / 2;
    const arcH = j === qIdx ? 42 : 34 + Math.abs(j - qIdx) * 24;
    ctx.strokeStyle = w > 0.3 ? palette.accent : palette.blue;
    ctx.globalAlpha = clamp(w * 1.45, 0.12, 1);
    ctx.lineWidth = 1 + w * 7;
    ctx.beginPath();
    if (j === qIdx) {
      ctx.arc(x1, baseY - 26, 16, Math.PI * 0.15, Math.PI * 0.85, true);
    } else {
      ctx.moveTo(x1, baseY - 18);
      ctx.quadraticCurveTo(midX, baseY - 18 - arcH, x2, baseY - 18);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (w > 0.15 && j !== qIdx) {
      const t = (time * 0.8 + j * 0.2) % 1;
      const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
      const by = (1 - t) * (1 - t) * (baseY - 18) + 2 * (1 - t) * t * (baseY - 18 - arcH) + t * t * (baseY - 18);
      drawGlowDot(ctx, bx, by, 3.2, palette.amber);
    }
  }

  tokens.forEach((tok, i) => {
    const isQ = i === qIdx;
    const x = tokX[i];
    ctx.fillStyle = isQ ? palette.accent : palette.surface;
    ctx.strokeStyle = isQ ? palette.accent : palette.border;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x - 22, baseY - 12, 44, 28, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isQ ? '#FFFFFF' : palette.text;
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tok, x, baseY + 6);

    ctx.fillStyle = palette.secondary;
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText(`${(qWeights[i] * 100).toFixed(0)}%`, x, baseY + 30);
  });

  drawTag(ctx, 'Ma trận trọng số QKᵀ (%)', mx0, 12, palette.surface, palette.accent, palette.border);
  drawTag(
    ctx,
    `Query = “${tokens[qIdx]}”`,
    rightX0 + rightW,
    12,
    palette.surface,
    palette.amber,
    palette.border,
    'right'
  );

  let topJ = 0;
  for (let j = 1; j < n; j++) if (qWeights[j] > qWeights[topJ]) topJ = j;
  const entropy = -qWeights.reduce((s, p) => s + (p > 1e-6 ? p * Math.log2(p) : 0), 0);

  return [
    { label: 'Chú ý mạnh nhất', value: `“${tokens[topJ]}”`, tone: 'primary' },
    { label: 'Trọng số đỉnh', value: `${(qWeights[topJ] * 100).toFixed(1)}`, unit: '%', tone: 'success' },
    { label: 'Entropy chú ý', value: entropy.toFixed(2), unit: 'bit' },
  ];
}

// 4. CNN Convolution Kernel
function simCnnKernel(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const kName = strParam(params, 'kernel', 'edgeX');
  const pattern = strParam(params, 'pattern', 'cross');
  const contrast = numParam(params, 'contrast', 1.2);

  const kernels: Record<string, number[][]> = {
    edgeX: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]],
    edgeY: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]],
    laplace: [[0, -1, 0], [-1, 4, -1], [0, -1, 0]],
    blur: [[0.11, 0.11, 0.11], [0.11, 0.11, 0.11], [0.11, 0.11, 0.11]],
    sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
  };
  const K = kernels[kName] ?? kernels.edgeX;

  const N = 8;
  const img: number[][] = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      if (pattern === 'cross') return r === 3 || r === 4 || c === 3 || c === 4 ? 1 : 0.08;
      if (pattern === 'box') return r >= 2 && r <= 5 && c >= 2 && c <= 5 && (r === 2 || r === 5 || c === 2 || c === 5) ? 1 : 0.08;
      return Math.abs(r - (N - 1 - c)) <= 1 ? 1 : 0.08;
    })
  );

  const outN = N - 2; // 6x6
  const out: number[][] = Array.from({ length: outN }, (_, r) =>
    Array.from({ length: outN }, (_, c) => {
      let sum = 0;
      for (let kr = 0; kr < 3; kr++) {
        for (let kc = 0; kc < 3; kc++) {
          sum += img[r + kr][c + kc] * K[kr][kc];
        }
      }
      return sum;
    })
  );

  const scanIdx = Math.floor((time * 4.5) % (outN * outN));
  const sr = Math.floor(scanIdx / outN);
  const sc = scanIdx % outN;

  const cell = Math.min(28, (width * 0.32) / N, (height - 96) / N);
  const inX0 = 32;
  const inY0 = (height - N * cell) / 2 + 12;

  // Input 8x8 grid
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = img[r][c];
      ctx.fillStyle = palette.isDark
        ? `rgba(226, 232, 240, ${0.08 + v * 0.85})`
        : `rgba(30, 41, 59, ${0.06 + v * 0.82})`;
      ctx.fillRect(inX0 + c * cell, inY0 + r * cell, cell - 2, cell - 2);
    }
  }
  // Sliding 3x3 highlight
  ctx.strokeStyle = palette.amber;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(inX0 + sc * cell - 1, inY0 + sr * cell - 1, cell * 3, cell * 3);

  // Center: 3x3 Kernel weights
  const kx0 = width * 0.45 - 48;
  const ky0 = height * 0.5 - 42;
  const kCell = 32;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const w = K[r][c];
      ctx.fillStyle = w > 0 ? palette.teal : w < 0 ? palette.rose : palette.subtle;
      ctx.globalAlpha = w === 0 ? 1 : 0.25;
      ctx.fillRect(kx0 + c * kCell, ky0 + r * kCell, kCell - 2, kCell - 2);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(kx0 + c * kCell, ky0 + r * kCell, kCell - 2, kCell - 2);
      ctx.fillStyle = palette.text;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(Number(w.toFixed(1)).toString(), kx0 + c * kCell + kCell / 2 - 1, ky0 + r * kCell + 20);
    }
  }

  // Output 6x6 Feature Map
  const outCell = Math.min(34, (width * 0.3) / outN, (height - 96) / outN);
  const outX0 = width - outN * outCell - 32;
  const outY0 = (height - outN * outCell) / 2 + 12;
  for (let r = 0; r < outN; r++) {
    for (let c = 0; c < outN; c++) {
      const val = out[r][c] * contrast;
      const mag = clamp(Math.abs(val) / 2.6, 0, 1);
      ctx.fillStyle = val >= 0 ? palette.accent : palette.blue;
      ctx.globalAlpha = 0.08 + mag * 0.88;
      ctx.fillRect(outX0 + c * outCell, outY0 + r * outCell, outCell - 2, outCell - 2);
      ctx.globalAlpha = 1;
    }
  }
  ctx.strokeStyle = palette.amber;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(outX0 + sc * outCell - 1, outY0 + sr * outCell - 1, outCell, outCell);

  // Connecting arrows
  drawArrow(ctx, inX0 + N * cell + 8, height * 0.5, kx0 - 8, height * 0.5, palette.secondary, 1.8, 7);
  drawArrow(ctx, kx0 + 3 * kCell + 8, height * 0.5, outX0 - 8, height * 0.5, palette.secondary, 1.8, 7);

  drawTag(ctx, 'Ảnh vào 8×8', inX0, 14, palette.surface, palette.text, palette.border);
  drawTag(ctx, 'Kernel 3×3', kx0 + 48, 14, palette.surface, palette.amber, palette.border, 'center');
  drawTag(ctx, 'Feature Map 6×6', outX0 + outN * outCell, 14, palette.surface, palette.accent, palette.border, 'right');

  const curVal = out[sr][sc];
  const maxAbs = Math.max(...out.flat().map((v) => Math.abs(v)));
  return [
    { label: 'Ô đang quét', value: `(${sr + 1}, ${sc + 1})`, tone: 'primary' },
    { label: 'Tích chập (I*K)', value: curVal.toFixed(2), tone: Math.abs(curVal) > 1 ? 'success' : 'neutral' },
    { label: 'Đỉnh đặc trưng', value: maxAbs.toFixed(2), tone: 'warning' },
  ];
}

// 5. Activation Functions & Derivatives
function simActivations(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params } = sim;
  const fnName = strParam(params, 'fn', 'gelu');
  const x0 = numParam(params, 'x0', 0.8);
  const showDeriv = boolParam(params, 'showDeriv', true);

  const evalFn = (x: number): number => {
    if (fnName === 'relu') return Math.max(0, x);
    if (fnName === 'leaky') return x >= 0 ? x : 0.15 * x;
    if (fnName === 'sigmoid') return 1 / (1 + Math.exp(-x));
    if (fnName === 'tanh') return Math.tanh(x);
    // GELU approx
    return 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x * x * x)));
  };
  const evalDf = (x: number): number => (evalFn(x + 0.001) - evalFn(x - 0.001)) / 0.002;

  const rect = { x: 46, y: 24, w: width - 74, h: height - 56 };
  const yMin = fnName === 'sigmoid' ? -0.3 : -1.8;
  const yMax = fnName === 'sigmoid' || fnName === 'tanh' ? 1.5 : 4.2;
  const m = drawGridAxes(ctx, rect, -5, 5, yMin, yMax, palette, { xLabel: 'x', yLabel: 'y' });

  drawPlotCurve(ctx, m, evalFn, -5, 5, palette.accent, 2.8);
  if (showDeriv) {
    drawPlotCurve(ctx, m, evalDf, -5, 5, palette.amber, 2.1, true);
  }

  const y0 = evalFn(x0);
  const dy0 = evalDf(x0);
  const [px, py] = m.toPx(x0, y0);
  const [, pdy] = m.toPx(x0, dy0);

  ctx.strokeStyle = palette.border;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(px, rect.y);
  ctx.lineTo(px, rect.y + rect.h);
  ctx.stroke();
  ctx.setLineDash([]);

  drawGlowDot(ctx, px, py, 6, palette.accent);
  if (showDeriv) drawGlowDot(ctx, px, pdy, 5, palette.amber);

  drawTag(
    ctx,
    'Nét liền: f(x) · Nét đứt: đạo hàm f′(x)',
    rect.x + rect.w - 8,
    rect.y + 8,
    palette.surface,
    palette.secondary,
    palette.border,
    'right'
  );

  const vanishing = Math.abs(dy0) < 0.08;
  return [
    { label: 'f(x₀)', value: y0.toFixed(3), tone: 'primary' },
    { label: 'Đạo hàm f′(x₀)', value: dy0.toFixed(3), tone: vanishing ? 'danger' : 'success' },
    { label: 'Trạng thái gradient', value: vanishing ? 'Bão hòa / Triệt tiêu' : 'Truyền tốt', tone: vanishing ? 'warning' : 'success' },
  ];
}

// 6. Softmax & Temperature
function simSoftmaxTemp(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params } = sim;
  const temp = numParam(params, 'temp', 1);
  const topP = numParam(params, 'topP', 0.85);
  const gap = numParam(params, 'gap', 1.2);

  const words = ['khoa học', 'tương lai', 'nghệ thuật', 'vũ trụ', 'âm nhạc'];
  const baseLogits = [2.4, 1.5, 0.8, 0.2, -0.4].map((v, i) => 2.4 - (2.4 - v) * gap);
  const scaled = baseLogits.map((z) => z / temp);
  const maxS = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - maxS));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((e) => e / sum);

  let cum = 0;
  const kept: boolean[] = probs.map((p) => {
    const keep = cum < topP || cum === 0;
    cum += p;
    return keep;
  });

  const padX = 52;
  const baseY = height - 56;
  const maxH = height - 122;
  const barSlot = (width - padX * 2) / words.length;
  const barW = Math.min(72, barSlot * 0.62);

  // Horizontal guidelines
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  for (const pct of [0.25, 0.5, 0.75, 1]) {
    const gy = baseY - pct * maxH;
    ctx.beginPath();
    ctx.moveTo(padX, gy);
    ctx.lineTo(width - padX, gy);
    ctx.stroke();
    ctx.fillStyle = palette.secondary;
    ctx.font = '500 10.5px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${pct * 100}%`, padX - 8, gy + 4);
  }

  probs.forEach((p, i) => {
    const cx = padX + (i + 0.5) * barSlot;
    const h = p * maxH;
    const isKept = kept[i];
    ctx.fillStyle = isKept ? (i === 0 ? palette.accent : palette.blue) : palette.border;
    ctx.beginPath();
    ctx.roundRect(cx - barW / 2, baseY - h, barW, h, [7, 7, 2, 2]);
    ctx.fill();

    ctx.fillStyle = isKept ? palette.text : palette.secondary;
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${(p * 100).toFixed(1)}%`, cx, baseY - h - 8);

    ctx.font = '600 11.5px Inter, system-ui, sans-serif';
    ctx.fillText(words[i], cx, baseY + 18);
    ctx.fillStyle = palette.secondary;
    ctx.font = '500 10px ui-monospace, monospace';
    ctx.fillText(`z=${baseLogits[i].toFixed(1)}`, cx, baseY + 34);
  });

  drawTag(
    ctx,
    `Top-p = ${(topP * 100).toFixed(0)}% · Giữ ${kept.filter(Boolean).length}/5 từ`,
    width - padX,
    14,
    palette.surface,
    palette.accent,
    palette.border,
    'right'
  );

  const entropy = -probs.reduce((s, p) => s + (p > 1e-6 ? p * Math.log2(p) : 0), 0);
  const perplexity = Math.pow(2, entropy);

  return [
    { label: 'Xác suất Top-1', value: `${(probs[0] * 100).toFixed(1)}`, unit: '%', tone: 'primary' },
    { label: 'Entropy H', value: entropy.toFixed(2), unit: 'bit', tone: entropy < 1 ? 'success' : 'warning' },
    { label: 'Perplexity 2ᴴ', value: perplexity.toFixed(2) },
    { label: 'Từ lọt Top-p', value: `${kept.filter(Boolean).length} / 5` },
  ];
}

// 7. Bias-Variance & Ridge Regression
function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
    [M[i], M[pivot]] = [M[pivot], M[i]];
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

function simBiasVariance(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params } = sim;
  const deg = Math.round(numParam(params, 'degree', 3));
  const lam = numParam(params, 'lambda', 0.04);
  const noise = numParam(params, 'noise', 0.18);

  const trueFn = (x: number) => Math.sin(x * Math.PI * 0.85);
  const trainPts = Array.from({ length: 12 }, (_, i) => {
    const x = -0.92 + (1.84 * i) / 11;
    const y = trueFn(x) + (seededRand(i * 11 + 3) - 0.5) * 2 * noise;
    return { x, y };
  });
  const testPts = Array.from({ length: 18 }, (_, i) => {
    const x = -0.88 + (1.76 * i) / 17;
    const y = trueFn(x) + (seededRand(i * 19 + 41) - 0.5) * 2 * noise;
    return { x, y };
  });

  // Fit Ridge polynomial in [-1, 1]
  const mDim = deg + 1;
  const XtX = Array.from({ length: mDim }, () => Array(mDim).fill(0));
  const Xty = Array(mDim).fill(0);
  for (const pt of trainPts) {
    const phi = Array.from({ length: mDim }, (_, p) => Math.pow(pt.x, p));
    for (let r = 0; r < mDim; r++) {
      Xty[r] += phi[r] * pt.y;
      for (let c = 0; c < mDim; c++) XtX[r][c] += phi[r] * phi[c];
    }
  }
  for (let d = 1; d < mDim; d++) XtX[d][d] += lam;
  const w = solveLinearSystem(XtX, Xty);

  const pred = (x: number) => {
    let s = 0;
    let xp = 1;
    for (let k = 0; k < w.length; k++) {
      s += w[k] * xp;
      xp *= x;
    }
    return s;
  };

  const mse = (arr: Array<{ x: number; y: number }>) =>
    arr.reduce((s, p) => s + (pred(p.x) - p.y) ** 2, 0) / arr.length;
  const trainMse = mse(trainPts);
  const testMse = mse(testPts);

  const rect = { x: 46, y: 24, w: width - 74, h: height - 56 };
  const m = drawGridAxes(ctx, rect, -1.05, 1.05, -1.7, 1.9, palette, { xLabel: 'x', yLabel: 'y' });

  drawPlotCurve(ctx, m, trueFn, -1, 1, palette.teal, 2, true);
  drawPlotCurve(ctx, m, pred, -1, 1, palette.accent, 2.8);

  for (const pt of trainPts) {
    const [px, py] = m.toPx(pt.x, pt.y);
    ctx.fillStyle = palette.blue;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const pt of testPts) {
    const [px, py] = m.toPx(pt.x, pt.y);
    ctx.strokeStyle = palette.amber;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  const regime = deg <= 2 ? 'Underfit (Thiếu khớp)' : testMse > trainMse * 2.6 + 0.04 ? 'Overfit (Học vẹt!)' : 'Tổng quát tốt';
  drawTag(
    ctx,
    'Xanh đặc: Train · Vòng vàng: Test · Nét đứt: Hàm thật',
    rect.x + rect.w - 8,
    rect.y + 8,
    palette.surface,
    palette.secondary,
    palette.border,
    'right'
  );

  return [
    { label: 'Train MSE', value: trainMse.toFixed(3), tone: 'primary' },
    { label: 'Test MSE', value: testMse.toFixed(3), tone: testMse < 0.06 ? 'success' : 'danger' },
    { label: 'Chẩn đoán', value: regime, tone: regime.includes('tốt') ? 'success' : 'warning' },
  ];
}

// 8. Dropout Regularization
function simDropout(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const p = numParam(params, 'dropRate', 0.35);
  const evalMode = boolParam(params, 'evalMode', false);

  const layers = [3, 5, 5, 2];
  const epoch = Math.floor(time * 1.4);
  const xPos = layers.map((_, l) => width * (0.14 + (l / (layers.length - 1)) * 0.72));
  const nodes = layers.map((cnt, l) =>
    Array.from({ length: cnt }, (_, i) => {
      const y = height * 0.18 + ((i + 0.5) / cnt) * (height * 0.68);
      const isHidden = l > 0 && l < layers.length - 1;
      const dropped = !evalMode && isHidden && seededRand(epoch * 37 + l * 13 + i * 7) < p;
      return { x: xPos[l], y, dropped };
    })
  );

  let activeEdges = 0;
  let totalEdges = 0;
  for (let l = 0; l < layers.length - 1; l++) {
    for (const a of nodes[l]) {
      for (const b of nodes[l + 1]) {
        totalEdges++;
        const active = !a.dropped && !b.dropped;
        if (active) activeEdges++;
        ctx.strokeStyle = active ? palette.accent : palette.border;
        ctx.globalAlpha = active ? (evalMode ? 0.55 : 0.72) : 0.14;
        ctx.lineWidth = active ? (evalMode ? 1.5 : 2) : 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;

  for (let l = 0; l < layers.length; l++) {
    for (const n of nodes[l]) {
      ctx.fillStyle = n.dropped ? palette.subtle : l === 0 ? palette.blue : l === layers.length - 1 ? palette.teal : palette.accent;
      ctx.strokeStyle = n.dropped ? palette.rose : palette.surface;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (n.dropped) {
        ctx.strokeStyle = palette.rose;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(n.x - 6, n.y - 6);
        ctx.lineTo(n.x + 6, n.y + 6);
        ctx.moveTo(n.x + 6, n.y - 6);
        ctx.lineTo(n.x - 6, n.y + 6);
        ctx.stroke();
      }
    }
  }

  const scaleFactor = evalMode ? 1 : 1 / Math.max(0.2, 1 - p);
  drawTag(
    ctx,
    evalMode ? 'Suy luận (Eval): Giữ 100% nơ-ron' : `Huấn luyện (Batch #${epoch + 1}): Tắt ngẫu nhiên ${(p * 100).toFixed(0)}%`,
    width / 2,
    14,
    palette.surface,
    evalMode ? palette.teal : palette.accent,
    palette.border,
    'center'
  );

  return [
    { label: 'Cạnh hoạt động', value: `${activeEdges}/${totalEdges}`, tone: 'primary' },
    { label: 'Hệ số bù 1/(1−p)', value: `${scaleFactor.toFixed(2)}×`, tone: 'warning' },
    { label: 'Chế độ', value: evalMode ? 'Suy luận' : 'Huấn luyện', tone: evalMode ? 'success' : 'primary' },
  ];
}

// 9. Q-Learning Gridworld
function simQLearning(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, state, playing } = sim;
  const eps = numParam(params, 'epsilon', 0.25);
  const gamma = numParam(params, 'gamma', 0.9);
  const alpha = numParam(params, 'alpha', 0.45);

  const G = 5;
  const isWall = (r: number, c: number) => (r === 1 && c === 1) || (r === 2 && c === 3) || (r === 3 && c === 1);
  const isHazard = (r: number, c: number) => (r === 1 && c === 3) || (r === 3 && c === 2);
  const isGoal = (r: number, c: number) => r === 0 && c === 4;

  const key = `${gamma.toFixed(2)}-${alpha.toFixed(2)}`;
  if (!state.qTable || state.qKey !== key) {
    state.qTable = Array.from({ length: G * G }, () => [0, 0, 0, 0]);
    state.agentR = 4;
    state.agentC = 0;
    state.episodes = 0;
    state.stepIdx = 0;
    state.qKey = key;
  }

  const Q = state.qTable as number[][];
  const dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  let ar = state.agentR as number;
  let ac = state.agentC as number;
  let episodes = state.episodes as number;
  let stepIdx = state.stepIdx as number;

  if (playing) {
    for (let k = 0; k < 4; k++) {
      const s = ar * G + ac;
      stepIdx++;
      let action = 0;
      if (seededRand(stepIdx * 17.3 + episodes) < eps) {
        action = Math.floor(seededRand(stepIdx * 31.1 + 7) * 4) % 4;
      } else {
        let best = -1e9;
        for (let a = 0; a < 4; a++) {
          if (Q[s][a] > best) {
            best = Q[s][a];
            action = a;
          }
        }
      }
      let nr = clamp(ar + dirs[action][0], 0, G - 1);
      let nc = clamp(ac + dirs[action][1], 0, G - 1);
      if (isWall(nr, nc)) {
        nr = ar;
        nc = ac;
      }
      const reward = isGoal(nr, nc) ? 10 : isHazard(nr, nc) ? -10 : -0.2;
      const ns = nr * G + nc;
      const maxNext = isGoal(nr, nc) || isHazard(nr, nc) ? 0 : Math.max(...Q[ns]);
      Q[s][action] += alpha * (reward + gamma * maxNext - Q[s][action]);

      if (isGoal(nr, nc) || isHazard(nr, nc)) {
        ar = 4;
        ac = 0;
        episodes++;
      } else {
        ar = nr;
        ac = nc;
      }
    }
    state.agentR = ar;
    state.agentC = ac;
    state.episodes = episodes;
    state.stepIdx = stepIdx;
  }

  const cell = Math.min(58, (height - 64) / G, (width - 120) / G);
  const x0 = (width - cell * G) / 2;
  const y0 = (height - cell * G) / 2 + 12;

  for (let r = 0; r < G; r++) {
    for (let c = 0; c < G; c++) {
      const cx = x0 + c * cell;
      const cy = y0 + r * cell;
      const s = r * G + c;
      const bestQ = Math.max(...Q[s]);
      let bestA = 0;
      for (let a = 1; a < 4; a++) if (Q[s][a] > Q[s][bestA]) bestA = a;

      if (isWall(r, c)) {
        ctx.fillStyle = palette.border;
      } else if (isGoal(r, c)) {
        ctx.fillStyle = palette.teal;
      } else if (isHazard(r, c)) {
        ctx.fillStyle = palette.rose;
      } else {
        const norm = clamp(bestQ / 10, -1, 1);
        ctx.fillStyle = norm >= 0 ? palette.teal : palette.rose;
        ctx.globalAlpha = 0.08 + Math.abs(norm) * 0.42;
      }
      ctx.beginPath();
      ctx.roundRect(cx + 2, cy + 2, cell - 4, cell - 4, 6);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      if (isGoal(r, c)) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px Inter, sans-serif';
        ctx.fillText('★ +10', cx + cell / 2, cy + cell / 2 + 5);
      } else if (isHazard(r, c)) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px Inter, sans-serif';
        ctx.fillText('✕ −10', cx + cell / 2, cy + cell / 2 + 5);
      } else if (!isWall(r, c)) {
        if (Math.abs(bestQ) > 0.05) {
          const d = dirs[bestA];
          drawArrow(
            ctx,
            cx + cell / 2 - d[1] * 8,
            cy + cell / 2 - d[0] * 8,
            cx + cell / 2 + d[1] * 11,
            cy + cell / 2 + d[0] * 11,
            palette.accent,
            2,
            6
          );
        }
        ctx.fillStyle = palette.secondary;
        ctx.font = '600 9.5px ui-monospace, monospace';
        ctx.fillText(bestQ.toFixed(1), cx + cell / 2, cy + cell - 6);
      }
    }
  }

  // Agent marker
  drawGlowDot(ctx, x0 + (ac + 0.5) * cell, y0 + (ar + 0.5) * cell, 10, palette.amber);
  drawTag(ctx, 'Mũi tên = Chính sách tối ưu π*(s)', width / 2, 10, palette.surface, palette.accent, palette.border, 'center');

  const startV = Math.max(...Q[4 * G + 0]);
  return [
    { label: 'Lượt thử (Episodes)', value: `${episodes}`, tone: 'primary' },
    { label: 'Giá trị Q(Start)', value: startV.toFixed(2), tone: startV > 3 ? 'success' : 'warning' },
    { label: 'Khám phá ε', value: `${(eps * 100).toFixed(0)}`, unit: '%' },
  ];
}

// 10. SVM Maximum Margin
function simSvmMargin(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params } = sim;
  const sep = numParam(params, 'sep', 1.6);
  const cVal = numParam(params, 'cVal', 3);
  const outlier = boolParam(params, 'outlier', false);

  const rect = { x: 46, y: 24, w: width - 74, h: height - 56 };
  const m = drawGridAxes(ctx, rect, -3.5, 3.5, -2.5, 2.5, palette, { xLabel: 'x₁', yLabel: 'x₂' });

  const shift = outlier ? clamp(cVal * 0.045, 0.05, 0.42) : 0;
  const halfMargin = clamp((sep * 0.52) - shift * 0.7, 0.25, 1.35);

  // Draw margin band
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  const bSlope = -0.75;
  const bOffset = shift;
  const drawBoundary = (offset: number, color: string, dashed: boolean, lw: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    if (dashed) ctx.setLineDash([6, 4]);
    else ctx.setLineDash([]);
    const [x1, y1] = m.toPx(-3.6, bSlope * -3.6 + offset);
    const [x2, y2] = m.toPx(3.6, bSlope * 3.6 + offset);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  // Fill margin corridor
  const [ax1, ay1] = m.toPx(-3.6, bSlope * -3.6 + bOffset + halfMargin);
  const [ax2, ay2] = m.toPx(3.6, bSlope * 3.6 + bOffset + halfMargin);
  const [bx2, by2] = m.toPx(3.6, bSlope * 3.6 + bOffset - halfMargin);
  const [bx1, by1] = m.toPx(-3.6, bSlope * -3.6 + bOffset - halfMargin);
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = 0.09;
  ctx.beginPath();
  ctx.moveTo(ax1, ay1);
  ctx.lineTo(ax2, ay2);
  ctx.lineTo(bx2, by2);
  ctx.lineTo(bx1, by1);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  drawBoundary(bOffset, palette.accent, false, 2.8);
  drawBoundary(bOffset + halfMargin, palette.amber, true, 1.8);
  drawBoundary(bOffset - halfMargin, palette.amber, true, 1.8);
  ctx.restore();

  // Support vectors and cluster points
  const svPos = [
    { x: -0.9, y: bSlope * -0.9 + bOffset + halfMargin, cls: 1 },
    { x: 1.1, y: bSlope * 1.1 + bOffset + halfMargin, cls: 1 },
    { x: -0.4, y: bSlope * -0.4 + bOffset - halfMargin, cls: -1 },
  ];
  const pts: Array<{ x: number; y: number; cls: 1 | -1; sv?: boolean }> = [
    ...svPos.map((p) => ({ ...p, cls: p.cls as 1 | -1, sv: true })),
  ];
  for (let i = 0; i < 12; i++) {
    const x1 = -2.2 + seededRand(i * 4.1 + 1) * 4.4;
    pts.push({ x: x1, y: clamp(bSlope * x1 + halfMargin + 0.35 + seededRand(i * 7.3) * 1.1, -2.3, 2.3), cls: 1 });
    const x2 = -2.2 + seededRand(i * 6.7 + 19) * 4.4;
    pts.push({ x: x2, y: clamp(bSlope * x2 - halfMargin - 0.35 - seededRand(i * 9.1) * 1.1, -2.3, 2.3), cls: -1 });
  }
  if (outlier) {
    pts.push({ x: 0.25, y: bSlope * 0.25 + 0.28, cls: -1, sv: true });
  }

  for (const p of pts) {
    const [px, py] = m.toPx(p.x, p.y);
    if (p.sv) {
      drawGlowDot(ctx, px, py, 6.5, palette.amber);
    }
    ctx.fillStyle = p.cls === 1 ? palette.accent : palette.blue;
    ctx.beginPath();
    ctx.arc(px, py, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const marginWidth = (2 * halfMargin) / Math.hypot(1, bSlope);
  const wNorm = 2 / Math.max(0.15, marginWidth);
  drawTag(ctx, 'Vòng phát sáng = Support Vectors', rect.x + rect.w - 8, rect.y + 8, palette.surface, palette.amber, palette.border, 'right');

  return [
    { label: 'Bề rộng lề (2/‖w‖)', value: marginWidth.toFixed(2), tone: marginWidth > 1.2 ? 'success' : 'warning' },
    { label: '‖w‖', value: wNorm.toFixed(2), tone: 'primary' },
    { label: 'Support Vectors', value: `${outlier ? 4 : 3} điểm` },
  ];
}

// 11. Autoencoder & Latent Bottleneck
function simAutoencoder(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const k = Math.round(numParam(params, 'latentDim', 2));
  const noise = numParam(params, 'inputNoise', 0.15);
  const shape = strParam(params, 'shape', 'flower');

  const sampleShape = (t: number): [number, number] => {
    if (shape === 'ring') return [Math.cos(t), Math.sin(t)];
    if (shape === 'figure8') return [Math.sin(t), Math.sin(t) * Math.cos(t) * 1.45];
    const r = 0.72 + 0.34 * Math.cos(4 * t);
    return [r * Math.cos(t), r * Math.sin(t)];
  };

  // Reconstructed approximation quality grows with bottleneck k
  const sampleRecon = (t: number): [number, number] => {
    const [x, y] = sampleShape(t);
    if (k === 1) return [x * 0.9, 0.35 * Math.sin(t)];
    if (k === 2) {
      if (shape === 'flower') {
        const r = 0.76 + 0.12 * Math.cos(4 * t);
        return [r * Math.cos(t), r * Math.sin(t)];
      }
      return [x * 0.94, y * 0.88];
    }
    const fidelity = clamp(0.86 + (k - 2) * 0.045, 0.86, 0.99);
    return [x * fidelity, y * fidelity];
  };

  const rBox = Math.min(width * 0.22, height * 0.34);
  const leftCx = width * 0.18;
  const rightCx = width * 0.82;
  const cy = height * 0.54;

  // Draw original + noisy points on left
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const [sx, sy] = sampleShape((i / 100) * Math.PI * 2);
    const px = leftCx + sx * rBox;
    const py = cy - sy * rBox;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  for (let i = 0; i < 42; i++) {
    const t = (i / 42) * Math.PI * 2 + time * 0.15;
    const [sx, sy] = sampleShape(t);
    const nx = sx + (seededRand(i * 13 + 1) - 0.5) * noise * 1.1;
    const ny = sy + (seededRand(i * 17 + 5) - 0.5) * noise * 1.1;
    ctx.fillStyle = palette.blue;
    ctx.beginPath();
    ctx.arc(leftCx + nx * rBox, cy - ny * rBox, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center: Hourglass Bottleneck diagram
  const midX = width * 0.5;
  const archCols = [6, 4, k, 4, 6];
  const colSpan = Math.min(width * 0.32, 200);
  const colX = archCols.map((_, idx) => midX - colSpan / 2 + (idx / 4) * colSpan);
  const colNodes = archCols.map((cnt, ci) =>
    Array.from({ length: cnt }, (_, ni) => ({
      x: colX[ci],
      y: cy - ((cnt - 1) * 20) / 2 + ni * 20,
    }))
  );
  for (let c = 0; c < 4; c++) {
    for (const a of colNodes[c]) {
      for (const b of colNodes[c + 1]) {
        ctx.strokeStyle = c === 1 || c === 2 ? palette.accent : palette.border;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
  colNodes.forEach((nodes, ci) => {
    nodes.forEach((n) => {
      ctx.fillStyle = ci === 2 ? palette.amber : palette.accent;
      ctx.beginPath();
      ctx.arc(n.x, n.y, ci === 2 ? 6.5 : 4.8, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Right: Reconstructed curve
  let mse = 0;
  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const t = (i / 100) * Math.PI * 2;
    const [ox, oy] = sampleShape(t);
    const [rx, ry] = sampleRecon(t);
    mse += (ox - rx) ** 2 + (oy - ry) ** 2;
    const px = rightCx + rx * rBox;
    const py = cy - ry * rBox;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  mse = mse / 101 + noise * 0.06 / k;

  drawTag(ctx, 'Đầu vào x (+nhiễu)', leftCx, 14, palette.surface, palette.blue, palette.border, 'center');
  drawTag(ctx, `Cổ chai ẩn z (k = ${k})`, midX, 14, palette.surface, palette.amber, palette.border, 'center');
  drawTag(ctx, 'Tái tạo x̂', rightCx, 14, palette.surface, palette.teal, palette.border, 'center');

  const ratio = (6 / k).toFixed(1);
  return [
    { label: 'Sai số tái tạo', value: mse.toFixed(3), tone: mse < 0.04 ? 'success' : 'warning' },
    { label: 'Tỉ lệ nén', value: `${ratio}×`, tone: 'primary' },
    { label: 'Chiều ẩn k', value: `${k} / 6` },
  ];
}

// 12. 2D Diffusion Denoising
function simDiffusion(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const manualT = numParam(params, 'tStep', 0.55);
  const manifold = strParam(params, 'manifold', 'spiral');
  const autoLoop = boolParam(params, 'autoLoop', true);
  const showField = boolParam(params, 'showField', true);

  // Smooth ping-pong or reverse diffusion 1 -> 0
  const rawPhase = (time * 0.16) % 1.25;
  const t = autoLoop ? clamp(1 - rawPhase, 0, 1) : manualT;
  const alphaBar = Math.cos(((t + 0.008) / 1.008) * (Math.PI / 2)) ** 2;
  const sSignal = Math.sqrt(clamp(alphaBar, 0, 1));
  const sNoise = Math.sqrt(clamp(1 - alphaBar, 0, 1));

  const rect = { x: 46, y: 24, w: width - 74, h: height - 56 };
  const m = drawGridAxes(ctx, rect, -2.8, 2.8, -2.2, 2.2, palette, { xLabel: 'z₁', yLabel: 'z₂', showNumbers: false });

  const targetPoint = (i: number, n: number): [number, number] => {
    const u = i / n;
    if (manifold === 'rings') {
      const r = i % 2 === 0 ? 1.55 : 0.72;
      const a = u * Math.PI * 2 * 2;
      return [r * Math.cos(a), r * Math.sin(a)];
    }
    if (manifold === 'star') {
      const a = u * Math.PI * 2;
      const r = 1.15 + 0.55 * Math.cos(5 * a);
      return [r * Math.cos(a), r * Math.sin(a)];
    }
    const arm = i % 2 === 0 ? 0 : Math.PI;
    const rad = 0.25 + u * 1.55;
    const ang = arm + u * Math.PI * 3.1;
    return [rad * Math.cos(ang), rad * Math.sin(ang)];
  };

  // Optional denoising score field arrows
  if (showField && t > 0.06) {
    ctx.globalAlpha = 0.55;
    for (let gx = -2.2; gx <= 2.21; gx += 0.75) {
      for (let gy = -1.6; gy <= 1.61; gy += 0.65) {
        const rad = Math.hypot(gx, gy) || 1;
        const targetR = manifold === 'rings' ? (rad > 1.1 ? 1.55 : 0.72) : 1.1;
        const dx = ((targetR - rad) * gx) / rad;
        const dy = ((targetR - rad) * gy) / rad;
        const [px, py] = m.toPx(gx, gy);
        drawArrow(ctx, px, py, px + dx * 18, py - dy * 18, palette.blue, 1.2, 5);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Particles
  const N = 150;
  for (let i = 0; i < N; i++) {
    const [x0, y0] = targetPoint(i, N);
    // Box-Muller deterministic Gaussian noise
    const u1 = clamp(seededRand(i * 19.1 + 1), 0.02, 0.98);
    const u2 = seededRand(i * 31.7 + 3);
    const gMag = Math.sqrt(-2 * Math.log(u1)) * 0.75;
    const ex = gMag * Math.cos(2 * Math.PI * u2);
    const ey = gMag * Math.sin(2 * Math.PI * u2);

    const xt = sSignal * x0 + sNoise * ex;
    const yt = sSignal * y0 + sNoise * ey;
    const [px, py] = m.toPx(xt, yt);
    ctx.fillStyle = i % 2 === 0 ? palette.accent : palette.teal;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTag(
    ctx,
    `t = ${t.toFixed(2)} · ${t < 0.15 ? 'Ảnh sạch x₀' : t > 0.8 ? 'Nhiễu Gaussian ε' : 'Đang khử nhiễu…'}`,
    rect.x + rect.w - 8,
    rect.y + 8,
    palette.surface,
    palette.accent,
    palette.border,
    'right'
  );

  const snrDb = 10 * Math.log10((alphaBar + 1e-4) / (1 - alphaBar + 1e-4));
  return [
    { label: 'Bước khuếch tán t', value: t.toFixed(2), tone: 'primary' },
    { label: 'Tỉ lệ tín hiệu √ᾱₜ', value: `${(sSignal * 100).toFixed(0)}`, unit: '%', tone: sSignal > 0.8 ? 'success' : 'warning' },
    { label: 'SNR', value: snrDb.toFixed(1), unit: 'dB' },
  ];
}

export function renderAiSim(labId: string, sim: SimContext): LabReadout[] {
  switch (labId) {
    case 'ai-perceptron':
      return simPerceptron(sim);
    case 'ai-backprop':
      return simBackprop(sim);
    case 'ai-attention':
      return simAttention(sim);
    case 'ai-cnn-kernel':
      return simCnnKernel(sim);
    case 'ai-activations':
      return simActivations(sim);
    case 'ai-softmax-temp':
      return simSoftmaxTemp(sim);
    case 'ai-bias-variance':
      return simBiasVariance(sim);
    case 'ai-dropout':
      return simDropout(sim);
    case 'ai-qlearning':
      return simQLearning(sim);
    case 'ai-svm-margin':
      return simSvmMargin(sim);
    case 'ai-autoencoder':
      return simAutoencoder(sim);
    case 'ai-diffusion':
      return simDiffusion(sim);
    default:
      return [];
  }
}
