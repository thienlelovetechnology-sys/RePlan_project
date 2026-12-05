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
  wavelengthToHex,
} from './drawUtils';

// 1. Human Eye Optics & Corrective Lenses
function simEyeOptics(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params } = sim;
  const eyeType = strParam(params, 'eyeType', 'myopia');
  const lensD = numParam(params, 'lensD', 0);
  const dist = numParam(params, 'dist', 4);

  const errorD = eyeType === 'myopia' ? 3.0 : eyeType === 'hyperopia' ? -2.5 : 0;
  const netError = errorD + lensD - (1 / dist - 0.25) * 0.2;

  const cy = height * 0.54;
  const eyeCx = width * 0.66;
  const eyeR = Math.min(height * 0.34, width * 0.19);
  const lensX = eyeCx - eyeR * 0.68;
  const glassX = eyeCx - eyeR * 1.48;
  const retinaX = eyeCx + eyeR * 0.94;
  const focusX = clamp(retinaX - netError * (eyeR * 0.15), lensX + 26, width - 22);

  // Eyeball outline
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(eyeCx, cy, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Retina highlight arc on back wall
  ctx.strokeStyle = palette.amber;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(eyeCx, cy, eyeR - 3, -0.58, 0.58);
  ctx.stroke();

  // Crystalline lens inside eye
  ctx.fillStyle = palette.blue;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.ellipse(lensX, cy, 10, eyeR * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = palette.blue;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Corrective eyeglass lens
  if (Math.abs(lensD) > 0.05) {
    ctx.strokeStyle = palette.accent;
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    const h = eyeR * 0.68;
    if (lensD > 0) {
      ctx.ellipse(glassX, cy, 9, h, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(glassX - 9, cy - h);
      ctx.quadraticCurveTo(glassX - 1, cy, glassX - 9, cy + h);
      ctx.lineTo(glassX + 9, cy + h);
      ctx.quadraticCurveTo(glassX + 1, cy, glassX + 9, cy - h);
      ctx.closePath();
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Light rays
  const rayOffsets = [-eyeR * 0.32, 0, eyeR * 0.32];
  for (const off of rayOffsets) {
    const startX = 28;
    const midY = off * (1 - clamp(lensD * 0.045, -0.22, 0.22));
    ctx.strokeStyle = palette.amber;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(startX, cy + off);
    ctx.lineTo(glassX, cy + off);
    ctx.lineTo(lensX, cy + midY);
    ctx.lineTo(focusX, cy);
    if (focusX < retinaX - 2) {
      const slope = -midY / Math.max(10, focusX - lensX);
      ctx.lineTo(retinaX, cy + slope * (retinaX - focusX));
    }
    ctx.stroke();
  }

  const sharp = Math.abs(netError) < 0.35;
  drawGlowDot(ctx, focusX, cy, 5.5, sharp ? palette.teal : palette.rose);

  // Labels
  ctx.fillStyle = palette.secondary;
  ctx.font = '600 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Kính sửa', glassX, cy + eyeR * 0.85);
  ctx.fillText('Thủy tinh thể', lensX, cy - eyeR * 0.56);
  ctx.fillText('Võng mạc', eyeCx + eyeR * 0.65, cy - eyeR * 0.82);

  drawTag(
    ctx,
    sharp ? '✓ Ảnh hội tụ sắc nét trên võng mạc' : focusX < retinaX ? 'Hội tụ TRƯỚC võng mạc (Cận)' : 'Hội tụ SAU võng mạc (Viễn)',
    width / 2,
    14,
    palette.surface,
    sharp ? palette.teal : palette.rose,
    palette.border,
    'center'
  );

  const clarity = clamp(100 - Math.abs(netError) * 28, 12, 100);
  return [
    { label: 'Sai lệch hội tụ', value: `${netError >= 0 ? '+' : ''}${netError.toFixed(2)}`, unit: 'D', tone: sharp ? 'success' : 'danger' },
    { label: 'Độ rõ ảnh', value: `${clarity.toFixed(0)}`, unit: '%', tone: clarity > 88 ? 'success' : 'warning' },
    { label: 'Kính đang đeo', value: `${lensD >= 0 ? '+' : ''}${lensD.toFixed(2)}`, unit: 'D', tone: 'primary' },
  ];
}

// 2. Poiseuille Blood Flow & Atherosclerosis
function simBloodFlow(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const plaquePct = numParam(params, 'plaque', 30);
  const dp = numParam(params, 'pressure', 95);
  const eta = numParam(params, 'viscosity', 3.5);

  const rRatio = clamp(1 - plaquePct / 100, 0.25, 1);
  const flowRel = Math.pow(rRatio, 4) * (dp / 95) * (3.5 / eta);
  const velRatio = 1 / Math.max(0.08, rRatio * rRatio);

  const cy = height * 0.53;
  const halfH = Math.min(height * 0.26, 76);
  const x0 = 36;
  const x1 = width - 36;
  const midX = width * 0.5;
  const pinchSpan = (x1 - x0) * 0.24;

  const wallHalfAt = (x: number) => {
    const d = (x - midX) / pinchSpan;
    const bump = Math.exp(-d * d * 2.2) * (1 - rRatio);
    return halfH * (1 - bump);
  };

  // Blood vessel lumen
  ctx.fillStyle = palette.rose;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(x0, cy - halfH, x1 - x0, halfH * 2);
  ctx.globalAlpha = 1;

  // Plaque buildup top & bottom
  if (plaquePct > 0) {
    ctx.fillStyle = palette.amber;
    ctx.globalAlpha = 0.72;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x0, cy + dir * halfH);
      for (let px = x0; px <= x1; px += 6) {
        ctx.lineTo(px, cy + dir * wallHalfAt(px));
      }
      ctx.lineTo(x1, cy + dir * halfH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Vessel walls
  ctx.strokeStyle = palette.rose;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, cy - halfH);
  ctx.lineTo(x1, cy - halfH);
  ctx.moveTo(x0, cy + halfH);
  ctx.lineTo(x1, cy + halfH);
  ctx.stroke();

  // Animated Red Blood Cells accelerating through stenosis
  const baseSpeed = 38 + flowRel * 75;
  for (let i = 0; i < 34; i++) {
    const lane = ((i % 7) - 3) / 3.6;
    const progress = ((time * baseSpeed * 0.0028 + i * 0.073) % 1);
    const px = x0 + 12 + progress * (x1 - x0 - 24);
    const localHalf = wallHalfAt(px);
    const py = cy + lane * (localHalf - 7);
    const squeeze = clamp(localHalf / halfH, 0.35, 1);

    ctx.fillStyle = palette.rose;
    ctx.beginPath();
    ctx.ellipse(px, py, 8 / Math.sqrt(squeeze), 4.8 * Math.sqrt(squeeze), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(px - 1, py - 1, 3, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTag(
    ctx,
    `Bán kính còn ${(rRatio * 100).toFixed(0)}% → r⁴ = ${(Math.pow(rRatio, 4) * 100).toFixed(1)}%`,
    width / 2,
    14,
    palette.surface,
    flowRel < 0.35 ? palette.rose : palette.accent,
    palette.border,
    'center'
  );

  return [
    { label: 'Lưu lượng Q', value: `${(flowRel * 100).toFixed(1)}`, unit: '% chuẩn', tone: flowRel < 0.3 ? 'danger' : flowRel < 0.65 ? 'warning' : 'success' },
    { label: 'Vận tốc chỗ hẹp', value: `${velRatio.toFixed(1)}×`, tone: velRatio > 3 ? 'danger' : 'primary' },
    { label: 'Hệ số r⁴', value: `${(Math.pow(rRatio, 4) * 100).toFixed(1)}`, unit: '%' },
  ];
}

// 3. Pharmacokinetics & Half-life Multi-dose
function simPharmacokinetics(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params } = sim;
  const dose = numParam(params, 'dose', 28);
  const interval = numParam(params, 'interval', 8);
  const halfLife = numParam(params, 'halfLife', 8);

  const k = Math.LN2 / halfLife;
  const concAt = (t: number) => {
    let c = 0;
    for (let d = 0; d <= t; d += interval) {
      const dt = t - d;
      // Fast absorption + exponential decay
      c += dose * (1 - Math.exp(-2.2 * dt)) * Math.exp(-k * dt);
    }
    return c;
  };

  const rect = { x: 46, y: 24, w: width - 74, h: height - 56 };
  const m = drawGridAxes(ctx, rect, 0, 72, 0, 115, palette, { xLabel: 'Giờ (h)', yLabel: 'mg/L' });

  // Therapeutic window band (20..65) & toxic zone (> 65)
  const [, yTox] = m.toPx(0, 65);
  const [, yMin] = m.toPx(0, 22);
  ctx.fillStyle = palette.teal;
  ctx.globalAlpha = 0.12;
  ctx.fillRect(rect.x, yTox, rect.w, yMin - yTox);
  ctx.fillStyle = palette.rose;
  ctx.globalAlpha = 0.08;
  ctx.fillRect(rect.x, rect.y, rect.w, yTox - rect.y);
  ctx.globalAlpha = 1;

  // Threshold lines
  ctx.strokeStyle = palette.rose;
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rect.x, yTox);
  ctx.lineTo(rect.x + rect.w, yTox);
  ctx.stroke();

  ctx.strokeStyle = palette.teal;
  ctx.beginPath();
  ctx.moveTo(rect.x, yMin);
  ctx.lineTo(rect.x + rect.w, yMin);
  ctx.stroke();
  ctx.setLineDash([]);

  drawPlotCurve(ctx, m, concAt, 0, 72, palette.accent, 2.6, false, 300);

  let peak = 0;
  let steadyMin = 999;
  for (let t = 36; t <= 72; t += 0.25) {
    const c = concAt(t);
    if (c > peak) peak = c;
    if (c < steadyMin) steadyMin = c;
  }

  const status = peak > 65 ? 'Quá ngưỡng độc!' : steadyMin < 22 ? 'Dưới ngưỡng trị liệu' : 'Trong cửa sổ an toàn';
  drawTag(
    ctx,
    'Vùng xanh: An toàn (22–65) · Vạch đỏ: Ngưỡng độc',
    rect.x + rect.w - 8,
    rect.y + 8,
    palette.surface,
    palette.secondary,
    palette.border,
    'right'
  );

  return [
    { label: 'Đỉnh ổn định C_max', value: peak.toFixed(1), unit: 'mg/L', tone: peak > 65 ? 'danger' : 'primary' },
    { label: 'Đáy ổn định C_min', value: steadyMin.toFixed(1), unit: 'mg/L', tone: steadyMin < 22 ? 'warning' : 'success' },
    { label: 'Đánh giá liều', value: status, tone: status.includes('an toàn') ? 'success' : 'danger' },
  ];
}

// 4. Cochlea Tonotopic Frequency Map
function simCochlea(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const freq = numParam(params, 'freq', 1800);
  const db = numParam(params, 'db', 65);

  const logMin = Math.log10(100);
  const logMax = Math.log10(14000);
  // High freq peaks near base (left), low freq near apex (right)
  const peakNorm = clamp(1 - (Math.log10(freq) - logMin) / (logMax - logMin), 0.08, 0.92);
  const ampScale = clamp((db - 15) / 90, 0.15, 1.15);

  const x0 = 50;
  const x1 = width - 46;
  const cy = height * 0.54;
  const span = x1 - x0;

  // Tapered basilar membrane tube
  ctx.fillStyle = palette.subtle;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x0, cy - 26);
  ctx.lineTo(x1, cy - 68);
  ctx.lineTo(x1, cy + 68);
  ctx.lineTo(x0, cy + 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Traveling wave + envelope
  const envAt = (u: number) => {
    const d = (u - peakNorm) / 0.14;
    return Math.exp(-d * d) * (u <= peakNorm + 0.22 ? 1 : Math.exp(-((u - peakNorm - 0.22) * 14)));
  };

  // Envelope fill
  ctx.fillStyle = db >= 90 ? palette.rose : palette.accent;
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const y = cy - envAt(u) * ampScale * 58;
    if (i === 0) ctx.moveTo(x0 + u * span, y);
    else ctx.lineTo(x0 + u * span, y);
  }
  for (let i = 140; i >= 0; i--) {
    const u = i / 140;
    ctx.lineTo(x0 + u * span, cy + envAt(u) * ampScale * 58);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Instantaneous oscillation wave
  ctx.strokeStyle = db >= 90 ? palette.rose : palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  const kWave = 14 + (1 - peakNorm) * 20;
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    const y = cy + envAt(u) * ampScale * 54 * Math.sin(u * kWave - time * 9);
    if (i === 0) ctx.moveTo(x0 + u * span, y);
    else ctx.lineTo(x0 + u * span, y);
  }
  ctx.stroke();

  const peakX = x0 + peakNorm * span;
  drawGlowDot(ctx, peakX, cy, 6.5, db >= 90 ? palette.rose : palette.amber);

  // Frequency landmarks
  ctx.fillStyle = palette.secondary;
  ctx.font = '600 11px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Đáy ốc tai (12 kHz · Cứng, hẹp)', x0, height - 18);
  ctx.textAlign = 'right';
  ctx.fillText('Đỉnh ốc tai (120 Hz · Mềm, rộng)', x1, height - 18);

  const safeText = db >= 95 ? 'Nguy cơ hại thính giác!' : db >= 80 ? 'Ồn (hạn chế lâu)' : 'Ngưỡng an toàn';
  drawTag(ctx, `Vị trí cộng hưởng: ${(peakNorm * 35).toFixed(1)} mm`, width / 2, 14, palette.surface, palette.accent, palette.border, 'center');

  return [
    { label: 'Vị trí rung mạnh', value: `${(peakNorm * 35).toFixed(1)}`, unit: 'mm', tone: 'primary' },
    { label: 'Tần số', value: freq >= 1000 ? `${(freq / 1000).toFixed(2)} kHz` : `${freq} Hz` },
    { label: 'An toàn tai', value: safeText, tone: db >= 95 ? 'danger' : db >= 80 ? 'warning' : 'success' },
  ];
}

// 5. PCR DNA Amplification
function simPcrCycle(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const cycles = Math.round(numParam(params, 'cycles', 12));
  const eff = numParam(params, 'eff', 95) / 100;
  const n0 = Math.round(numParam(params, 'n0', 2));

  const copiesAt = (n: number) => n0 * Math.pow(1 + eff, n);
  const totalCopies = copiesAt(cycles);

  // Left: Animated 3-stage thermal cycler
  const stepPhase = (time * 0.75) % 3;
  const stage = Math.floor(stepPhase);
  const stageMeta = [
    { temp: '95°C', name: '1. Biến tính (Tách mạch)', color: palette.rose },
    { temp: '58°C', name: '2. Bắt cặp mồi (Annealing)', color: palette.blue },
    { temp: '72°C', name: '3. Kéo dài (Taq tổng hợp)', color: palette.teal },
  ][stage];

  const lx = 26;
  const lw = width * 0.44;
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(lx, 42, lw, height - 68, 12);
  ctx.fill();
  ctx.stroke();

  const sep = stage === 0 ? 12 + (stepPhase % 1) * 34 : 46;
  const cy = height * 0.54;
  const sX0 = lx + 26;
  const sX1 = lx + lw - 26;

  // Parent strands
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sX0, cy - sep);
  ctx.lineTo(sX1, cy - sep);
  ctx.moveTo(sX0, cy + sep);
  ctx.lineTo(sX1, cy + sep);
  ctx.stroke();

  // Primers & Newly synthesized strands
  if (stage >= 1) {
    const ext = stage === 1 ? 0.18 : 0.18 + (stepPhase % 1) * 0.82;
    ctx.strokeStyle = palette.amber;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sX0, cy - sep + 12);
    ctx.lineTo(sX0 + (sX1 - sX0) * ext, cy - sep + 12);
    ctx.moveTo(sX1, cy + sep - 12);
    ctx.lineTo(sX1 - (sX1 - sX0) * ext, cy + sep - 12);
    ctx.stroke();

    if (stage === 2) {
      drawGlowDot(ctx, sX0 + (sX1 - sX0) * ext, cy - sep + 12, 6, palette.teal);
      drawGlowDot(ctx, sX1 - (sX1 - sX0) * ext, cy + sep - 12, 6, palette.teal);
    }
  }

  drawTag(ctx, `${stageMeta.temp} · ${stageMeta.name}`, lx + lw / 2, 12, palette.surface, stageMeta.color, palette.border, 'center');

  // Right: Log10 Amplification Curve
  const rect = { x: lx + lw + 34, y: 42, w: width - (lx + lw + 54), h: height - 74 };
  const maxLog = Math.max(4, Math.ceil(Math.log10(copiesAt(30))));
  const m = drawGridAxes(ctx, rect, 0, 30, 0, maxLog + 1, palette, { xLabel: 'Chu kỳ n', yLabel: 'log₁₀(N)' });

  drawPlotCurve(ctx, m, (x) => Math.log10(copiesAt(x)), 0, 30, palette.border, 1.8, true);
  drawPlotCurve(ctx, m, (x) => Math.log10(copiesAt(x)), 0, cycles, palette.accent, 2.8);
  const [px, py] = m.toPx(cycles, Math.log10(totalCopies));
  drawGlowDot(ctx, px, py, 6, palette.teal);

  const fmtCopies =
    totalCopies >= 1e9
      ? `${(totalCopies / 1e9).toFixed(2)} tỷ`
      : totalCopies >= 1e6
      ? `${(totalCopies / 1e6).toFixed(2)} triệu`
      : totalCopies >= 1e3
      ? `${(totalCopies / 1e3).toFixed(1)} nghìn`
      : `${Math.round(totalCopies)}`;

  return [
    { label: 'Số bản sao DNA', value: fmtCopies, tone: 'primary' },
    { label: 'Giai đoạn nhiệt', value: stageMeta.temp, tone: stage === 0 ? 'danger' : stage === 2 ? 'success' : 'primary' },
    { label: 'Hệ số khuếch đại', value: `10^${Math.log10(totalCopies / n0).toFixed(1)}` },
  ];
}

// 6. CRISPR-Cas9 Gene Editing
function simCrisprCas9(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const match = numParam(params, 'match', 95);
  const repair = strParam(params, 'repair', 'hdr');
  const hasPam = boolParam(params, 'hasPam', true);

  const canCut = hasPam && match >= 85;
  const cycle = (time * 0.35) % 1;
  const targetX = width * 0.56;
  const casX = canCut ? Math.min(targetX, width * 0.16 + cycle * width * 0.85) : width * 0.14 + cycle * width * 0.72;
  const isCutting = canCut && casX >= targetX - 2 && cycle > 0.52;
  const isRepaired = canCut && cycle > 0.76;
  const cy = height * 0.54;

  // DNA double strand
  const x0 = 32;
  const x1 = width - 32;
  const bases = ['A', 'T', 'G', 'C', 'C', 'A', 'T', 'G', 'A', 'C', 'T', 'G', 'G', 'G', 'A', 'T'];
  const stepX = (x1 - x0) / bases.length;

  for (let i = 0; i < bases.length; i++) {
    const bx = x0 + (i + 0.5) * stepX;
    const nearCut = Math.abs(bx - targetX) < 38;
    const isPamSite = i >= 11 && i <= 13;
    const bulge = nearCut && isCutting ? 20 : 0;

    // Base pair rung
    if (!(nearCut && isCutting && !isRepaired)) {
      ctx.strokeStyle = isPamSite && hasPam ? palette.amber : isRepaired && nearCut && repair === 'hdr' ? palette.teal : palette.border;
      ctx.lineWidth = isPamSite && hasPam ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(bx, cy - 22 - bulge);
      ctx.lineTo(bx, cy + 22 + bulge);
      ctx.stroke();
    }

    ctx.fillStyle = isPamSite && hasPam ? palette.amber : palette.secondary;
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isPamSite && !hasPam ? 'A' : bases[i], bx, cy - 29 - bulge);
  }

  // Backbone lines
  const drawStrand = (dir: -1 | 1) => {
    ctx.strokeStyle = dir === -1 ? palette.blue : palette.accent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let px = x0; px <= x1; px += 4) {
      const gap = Math.abs(px - targetX) < 12 && isCutting && !isRepaired;
      if (gap) {
        ctx.stroke();
        ctx.beginPath();
        continue;
      }
      const d = (px - targetX) / 48;
      const bulge = isCutting ? Math.exp(-d * d) * 20 : 0;
      const py = cy + dir * (22 + bulge);
      if (px === x0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };
  drawStrand(-1);
  drawStrand(1);

  // Cas9 Protein complex bubble
  ctx.fillStyle = canCut ? palette.teal : palette.rose;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.ellipse(casX, cy, 64, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = canCut ? palette.teal : palette.rose;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // sgRNA guide inside Cas9
  ctx.strokeStyle = palette.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(casX - 42, cy - 4);
  ctx.lineTo(casX + 26, cy - 4);
  ctx.stroke();

  if (isCutting && !isRepaired) {
    drawTag(ctx, '✂ Cắt mạch kép DSB!', targetX, cy + 62, palette.surface, palette.rose, palette.rose, 'center');
  } else if (isRepaired) {
    drawTag(
      ctx,
      repair === 'hdr' ? '✓ Đã chèn đoạn gen sửa HDR' : '✓ NHEJ: Đã tắt gen mục tiêu',
      targetX,
      cy + 62,
      palette.surface,
      palette.teal,
      palette.teal,
      'center'
    );
  }

  drawTag(
    ctx,
    !hasPam ? 'Thiếu PAM (NGG) → Cas9 bỏ qua' : match < 85 ? 'Độ khớp sgRNA thấp → Không cắt' : 'PAM (NGG) khớp đích · Sẵn sàng chỉnh sửa',
    width / 2,
    14,
    palette.surface,
    canCut ? palette.teal : palette.amber,
    palette.border,
    'center'
  );

  return [
    { label: 'Trạng thái Cas9', value: !canCut ? 'Không kích hoạt' : isRepaired ? 'Đã sửa xong' : isCutting ? 'Đang cắt DNA' : 'Đang dò PAM', tone: canCut ? 'success' : 'warning' },
    { label: 'Độ khớp sgRNA', value: `${match}`, unit: '%', tone: match >= 85 ? 'primary' : 'danger' },
    { label: 'Kiểu sửa chữa', value: repair.toUpperCase() },
  ];
}

// 7. Antibiotic Resistance Evolution
function simAntibioticRes(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const drug = numParam(params, 'drug', 45);
  const mutRate = numParam(params, 'mutRate', 6);

  // Analytical 2-strain logistic competition over normalized time tau in [0..10]
  const tau = (time * 0.65) % 10;
  const sensGrow = 1.15 - drug * 0.025; // negative above ~46%
  const resGrow = 0.85 - Math.max(0, drug - 68) * 0.036; // negative above ~91%
  const totalN = 64;

  const evalPop = (tVal: number) => {
    const s0 = 56;
    const r0 = Math.max(1, Math.round((mutRate / 100) * 40));
    const sRaw = s0 * Math.exp(sensGrow * tVal * 0.45);
    const rRaw = r0 * Math.exp(resGrow * tVal * 0.45);
    const cap = 64;
    const sum = sRaw + rRaw;
    if (sum < 0.5) return { s: 0, r: 0 };
    const scale = sum > cap ? cap / sum : 1;
    return { s: Math.round(sRaw * scale), r: Math.round(rRaw * scale) };
  };

  const pop = evalPop(tau);

  // Left: Petri Dish
  const dishR = Math.min(height * 0.36, width * 0.21);
  const dCx = width * 0.25;
  const dCy = height * 0.54;
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(dCx, dCy, dishR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const drawColony = (idx: number, color: string) => {
    const ang = idx * 2.39996 + time * 0.15;
    const rad = Math.sqrt((idx + 0.5) / totalN) * (dishR - 14);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(dCx + Math.cos(ang) * rad, dCy + Math.sin(ang) * rad, 5.2, 2.8, ang, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let i = 0; i < pop.s; i++) drawColony(i, palette.blue);
  for (let i = 0; i < pop.r; i++) drawColony(pop.s + i, palette.rose);

  // Right: Survival curves
  const rect = { x: width * 0.52, y: 40, w: width * 0.44, h: height - 74 };
  const m = drawGridAxes(ctx, rect, 0, 10, 0, 72, palette, { xLabel: 'Thời gian', yLabel: 'Số khuẩn' });
  drawPlotCurve(ctx, m, (x) => evalPop(x).s, 0, 10, palette.blue, 2.4);
  drawPlotCurve(ctx, m, (x) => evalPop(x).r, 0, 10, palette.rose, 2.6);

  const [tx] = m.toPx(tau, 0);
  ctx.strokeStyle = palette.amber;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(tx, rect.y);
  ctx.lineTo(tx, rect.y + rect.h);
  ctx.stroke();
  ctx.setLineDash([]);

  drawTag(ctx, 'Đĩa nuôi cấy (Xanh: Nhạy · Đỏ: Kháng)', dCx, 12, palette.surface, palette.text, palette.border, 'center');
  const resPct = pop.s + pop.r > 0 ? (pop.r / (pop.s + pop.r)) * 100 : 0;

  return [
    { label: 'Chủng nhạy (Xanh)', value: `${pop.s}`, tone: 'primary' },
    { label: 'Chủng kháng (Đỏ)', value: `${pop.r}`, tone: pop.r > 20 ? 'danger' : 'success' },
    { label: 'Tỉ lệ kháng thuốc', value: `${resPct.toFixed(0)}`, unit: '%', tone: resPct > 50 ? 'danger' : 'warning' },
  ];
}

// 8. Material Stress-Strain Curve & Tensile Specimen
function simStressStrain(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params } = sim;
  const mat = strParam(params, 'material', 'steel');
  const strainPct = numParam(params, 'strain', 6);

  const specs: Record<string, { E: number; yieldE: number; utsE: number; fracE: number; peakS: number; label: string }> = {
    steel: { E: 200, yieldE: 2.5, utsE: 14, fracE: 21, peakS: 540, label: 'Thép carbon' },
    aluminum: { E: 70, yieldE: 3.0, utsE: 12, fracE: 18, peakS: 310, label: 'Nhôm' },
    glass: { E: 72, yieldE: 3.8, utsE: 3.8, fracE: 4.0, peakS: 270, label: 'Thủy tinh' },
    rubber: { E: 8, yieldE: 24, utsE: 24, fracE: 25, peakS: 140, label: 'Cao su' },
  };
  const sp = specs[mat] ?? specs.steel;

  const stressAt = (eps: number): number => {
    if (eps > sp.fracE) return 0;
    if (mat === 'rubber') return 3.2 * eps + 0.11 * eps * eps;
    if (eps <= sp.yieldE) return (sp.peakS * 0.72) * (eps / sp.yieldE);
    if (eps <= sp.utsE) {
      const u = (eps - sp.yieldE) / Math.max(0.1, sp.utsE - sp.yieldE);
      return sp.peakS * (0.72 + 0.28 * Math.sin(u * Math.PI * 0.5));
    }
    const u = (eps - sp.utsE) / Math.max(0.1, sp.fracE - sp.utsE);
    return sp.peakS * (1 - 0.24 * u * u);
  };

  const broken = strainPct > sp.fracE;
  const curStress = stressAt(strainPct);

  // Left: Animated Tensile Specimen Bar
  const barCx = width * 0.21;
  const barCy = height * 0.54;
  const baseH = height * 0.42;
  const stretchH = baseH * (1 + clamp(strainPct, 0, sp.fracE) * 0.015);
  const neckFactor = strainPct > sp.utsE && !broken ? clamp(1 - ((strainPct - sp.utsE) / Math.max(1, sp.fracE - sp.utsE)) * 0.45, 0.45, 1) : 1;

  // Grips
  ctx.fillStyle = palette.border;
  ctx.fillRect(barCx - 30, barCy - stretchH / 2 - 22, 60, 22);
  ctx.fillRect(barCx - 30, barCy + stretchH / 2, 60, 22);

  drawArrow(ctx, barCx, barCy - stretchH / 2 - 24, barCx, barCy - stretchH / 2 - 44, palette.rose, 2.2, 7, 'F');
  drawArrow(ctx, barCx, barCy + stretchH / 2 + 24, barCx, barCy + stretchH / 2 + 44, palette.rose, 2.2, 7, 'F');

  ctx.fillStyle = broken ? palette.rose : palette.accent;
  ctx.globalAlpha = 0.85;
  if (!broken) {
    ctx.beginPath();
    ctx.moveTo(barCx - 16, barCy - stretchH / 2);
    ctx.quadraticCurveTo(barCx - 16 * neckFactor, barCy, barCx - 16, barCy + stretchH / 2);
    ctx.lineTo(barCx + 16, barCy + stretchH / 2);
    ctx.quadraticCurveTo(barCx + 16 * neckFactor, barCy, barCx + 16, barCy - stretchH / 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(barCx - 14, barCy - stretchH / 2, 28, stretchH * 0.42);
    ctx.fillRect(barCx - 14, barCy + stretchH * 0.08, 28, stretchH * 0.42);
    drawTag(ctx, 'ĐỨT GÃY!', barCx, barCy - 11, palette.surface, palette.rose, palette.rose, 'center');
  }
  ctx.globalAlpha = 1;

  // Right: Stress-Strain Curve
  const rect = { x: width * 0.42, y: 34, w: width * 0.53, h: height - 68 };
  const m = drawGridAxes(ctx, rect, 0, 25, 0, 620, palette, { xLabel: 'Biến dạng ε (%)', yLabel: 'σ (MPa)' });
  drawPlotCurve(ctx, m, stressAt, 0, sp.fracE, palette.accent, 2.8);

  const [px, py] = m.toPx(Math.min(strainPct, sp.fracE), broken ? 0 : curStress);
  drawGlowDot(ctx, px, py, 6, broken ? palette.rose : palette.amber);

  const zone = broken ? 'Đã đứt gãy' : strainPct <= sp.yieldE ? 'Đàn hồi (Hooke)' : strainPct <= sp.utsE ? 'Biến dạng dẻo' : 'Thắt cổ chai';
  drawTag(ctx, `${sp.label} · E = ${sp.E} GPa`, rect.x + rect.w - 8, rect.y + 8, palette.surface, palette.accent, palette.border, 'right');

  return [
    { label: 'Ứng suất σ', value: curStress.toFixed(0), unit: 'MPa', tone: broken ? 'danger' : 'primary' },
    { label: 'Trạng thái', value: zone, tone: broken ? 'danger' : zone.includes('Hooke') ? 'success' : 'warning' },
    { label: 'Mô-đun Young E', value: `${sp.E}`, unit: 'GPa' },
  ];
}

// 9. 3D Crystal Lattice (SC, BCC, FCC)
function simCrystalLattice(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const lattice = strParam(params, 'lattice', 'fcc');
  const rScale = numParam(params, 'radiusScale', 0.55);
  const tiltDeg = numParam(params, 'tilt', 22);

  const yaw = time * 0.55 + 0.5;
  const pitch = (tiltDeg * Math.PI) / 180;
  const size = Math.min(width, height) * 0.34;
  const cx = width * 0.5;
  const cy = height * 0.54;

  const project = (x: number, y: number, z: number) => {
    const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
    const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
    const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
    const persp = 3.6 / (3.6 - z2 * 0.55);
    return { px: cx + x1 * size * persp, py: cy - y2 * size * persp, z: z2, persp };
  };

  // Cube corners
  const corners: Array<[number, number, number]> = [];
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push([x, y, z]);

  // Draw cube edges
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < corners.length; i++) {
    for (let j = i + 1; j < corners.length; j++) {
      const dist = Math.hypot(corners[i][0] - corners[j][0], corners[i][1] - corners[j][1], corners[i][2] - corners[j][2]);
      if (Math.abs(dist - 1) < 0.05) {
        const a = project(...corners[i]);
        const b = project(...corners[j]);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
    }
  }

  // Atoms
  const atoms: Array<{ pos: [number, number, number]; role: 'corner' | 'center' | 'face' }> = corners.map((c) => ({
    pos: c,
    role: 'corner',
  }));
  if (lattice === 'bcc') atoms.push({ pos: [0, 0, 0], role: 'center' });
  if (lattice === 'fcc') {
    const faces: Array<[number, number, number]> = [
      [0.5, 0, 0], [-0.5, 0, 0], [0, 0.5, 0], [0, -0.5, 0], [0, 0, 0.5], [0, 0, -0.5],
    ];
    for (const f of faces) atoms.push({ pos: f, role: 'face' });
  }

  const projected = atoms
    .map((a) => ({ ...a, ...project(...a.pos) }))
    .sort((a, b) => a.z - b.z);

  const baseR = (lattice === 'sc' ? 0.5 : lattice === 'bcc' ? 0.433 : 0.353) * size * rScale;

  for (const a of projected) {
    const rad = baseR * a.persp;
    const color = a.role === 'center' ? palette.amber : a.role === 'face' ? palette.teal : palette.accent;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(a.px, a.py, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.arc(a.px - rad * 0.28, a.py - rad * 0.28, rad * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  const info =
    lattice === 'sc'
      ? { apf: '52%', atomsPerCell: '1', cn: '6', ex: 'Poloni' }
      : lattice === 'bcc'
      ? { apf: '68%', atomsPerCell: '2', cn: '8', ex: 'Sắt α, Crôm' }
      : { apf: '74%', atomsPerCell: '4', cn: '12', ex: 'Đồng, Vàng, Nhôm' };

  drawTag(ctx, `Ô cơ sở ${lattice.toUpperCase()} · Ví dụ: ${info.ex}`, width / 2, 14, palette.surface, palette.accent, palette.border, 'center');

  return [
    { label: 'Mật độ xếp chặt APF', value: info.apf, tone: 'primary' },
    { label: 'Số phối trí (CN)', value: info.cn, tone: 'success' },
    { label: 'Nguyên tử / ô', value: info.atomsPerCell },
  ];
}

// 10. Semiconductor P-N Junction & LED
function simPnJunction(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const V = numParam(params, 'voltage', 2.1);
  const eg = numParam(params, 'bandgap', 2.2);

  const vTh = eg * 0.78;
  const currentMa = V > vTh ? Math.min(80, 12 * (Math.exp((V - vTh) * 2.2) - 1)) : 0;
  const wavelength = clamp(1240 / eg, 400, 690);
  const ledColor = wavelengthToHex(wavelength);
  const depW = clamp(56 - V * 16, 12, 118);

  const x0 = 42;
  const wBox = width - 84;
  const y0 = height * 0.28;
  const hBox = height * 0.48;
  const midX = x0 + wBox / 2;

  // P-region & N-region
  ctx.fillStyle = palette.rose;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(x0, y0, wBox / 2, hBox);
  ctx.fillStyle = palette.blue;
  ctx.fillRect(midX, y0, wBox / 2, hBox);

  // Depletion zone
  ctx.fillStyle = palette.subtle;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(midX - depW / 2, y0, depW, hBox);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, wBox, hBox);
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = palette.amber;
  ctx.strokeRect(midX - depW / 2, y0, depW, hBox);
  ctx.setLineDash([]);

  // Moving holes (+) and electrons (-)
  const drift = currentMa > 0.5 ? (time * (35 + currentMa * 1.4)) % (wBox * 0.42) : 0;
  for (let i = 0; i < 12; i++) {
    const rowY = y0 + 18 + ((i % 4) / 3) * (hBox - 36);
    const colOff = Math.floor(i / 4) * 52;
    // Hole in P
    const hx = clamp(x0 + 22 + ((colOff + drift) % (wBox / 2 - depW / 2 - 14)), x0 + 14, midX - depW / 2 - 8);
    ctx.strokeStyle = palette.rose;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, rowY, 6, 0, Math.PI * 2);
    ctx.stroke();

    // Electron in N
    const ex = clamp(x0 + wBox - 22 - ((colOff + drift) % (wBox / 2 - depW / 2 - 14)), midX + depW / 2 + 8, x0 + wBox - 14);
    ctx.fillStyle = palette.blue;
    ctx.beginPath();
    ctx.arc(ex, rowY, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Emit photons when LED conducts
  if (currentMa > 1) {
    const nPhotons = clamp(Math.round(currentMa / 8) + 2, 2, 10);
    for (let i = 0; i < nPhotons; i++) {
      const pT = (time * 1.1 + i / nPhotons) % 1;
      const px = midX + (i % 2 === 0 ? -1 : 1) * (pT * 36 + i * 3);
      const py = y0 - pT * 58;
      drawGlowDot(ctx, px, py, 5, ledColor);
    }
  }

  ctx.fillStyle = palette.rose;
  ctx.font = '700 13px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Bán dẫn P (Lỗ trống +)', x0 + 12, y0 + hBox + 22);
  ctx.fillStyle = palette.blue;
  ctx.textAlign = 'right';
  ctx.fillText('Bán dẫn N (Electron −)', x0 + wBox - 12, y0 + hBox + 22);

  drawTag(
    ctx,
    currentMa > 1 ? `LED phát quang λ ≈ ${wavelength.toFixed(0)} nm` : V < 0 ? 'Phân cực nghịch (Chặn dòng)' : 'Chưa đạt điện áp ngưỡng V_th',
    width / 2,
    14,
    palette.surface,
    currentMa > 1 ? ledColor : palette.secondary,
    palette.border,
    'center'
  );

  return [
    { label: 'Dòng thuận I', value: currentMa.toFixed(1), unit: 'mA', tone: currentMa > 1 ? 'success' : 'neutral' },
    { label: 'Vùng nghèo', value: `${(depW * 12).toFixed(0)}`, unit: 'nm', tone: 'primary' },
    { label: 'Bước sóng LED', value: `${wavelength.toFixed(0)}`, unit: 'nm', tone: currentMa > 1 ? 'warning' : 'neutral' },
  ];
}

// 11. Superconductor & Meissner Effect
function simSuperconductor(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const T = numParam(params, 'temp', 74);
  const Tc = numParam(params, 'tc', 92);
  const B = numParam(params, 'field', 0.9);

  const bcAtT = T < Tc ? 2.2 * (1 - (T / Tc) ** 2) : 0;
  const isSuper = T < Tc && B < bcAtT;

  // Left: Levitating Magnet + YBCO Superconductor disk
  const cx = width * 0.28;
  const diskY = height * 0.72;
  const floatH = isSuper ? 42 + Math.sin(time * 3.5) * 4 + clamp((bcAtT - B) * 14, 0, 18) : 4;
  const magY = diskY - 26 - floatH;

  // Magnetic field lines
  ctx.strokeStyle = isSuper ? palette.teal : palette.blue;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.65;
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      const xStart = cx + side * k * 14;
      ctx.moveTo(xStart, magY - 12);
      if (isSuper) {
        // Expelled cleanly around superconductor disk (Meissner)
        ctx.bezierCurveTo(
          cx + side * (55 + k * 28),
          magY - 24,
          cx + side * (72 + k * 24),
          diskY - 24,
          xStart,
          magY + 26
        );
      } else {
        // Penetrates right through normal ceramic
        ctx.bezierCurveTo(
          cx + side * (24 + k * 18),
          magY + 15,
          cx + side * (26 + k * 16),
          diskY + 26,
          xStart,
          diskY + 34
        );
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Superconductor YBCO disk
  ctx.fillStyle = isSuper ? palette.accent : palette.border;
  ctx.beginPath();
  ctx.roundRect(cx - 56, diskY - 12, 112, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isSuper ? 'SIÊU DẪN (B=0)' : 'Gốm thường', cx, diskY + 5);

  // Magnet N/S
  ctx.fillStyle = palette.rose;
  ctx.fillRect(cx - 34, magY - 12, 34, 24);
  ctx.fillStyle = palette.blue;
  ctx.fillRect(cx, magY - 12, 34, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px Inter, sans-serif';
  ctx.fillText('N', cx - 17, magY + 4);
  ctx.fillText('S', cx + 17, magY + 4);

  // Right: Resistance vs Temperature graph R(T)
  const rect = { x: width * 0.54, y: 36, w: width * 0.42, h: height - 72 };
  const m = drawGridAxes(ctx, rect, 20, 145, -5, 115, palette, { xLabel: 'T (K)', yLabel: 'R (mΩ)' });
  const rAt = (tempVal: number) => (tempVal < Tc && B < 2.2 * (1 - (tempVal / Tc) ** 2) ? 0 : 28 + tempVal * 0.55);
  drawPlotCurve(ctx, m, rAt, 20, 142, palette.accent, 2.8);

  const curR = rAt(T);
  const [px, py] = m.toPx(T, curR);
  drawGlowDot(ctx, px, py, 6, isSuper ? palette.teal : palette.rose);

  drawTag(
    ctx,
    isSuper ? 'Hiệu ứng Meissner: Đẩy từ trường · Lơ lửng!' : 'Trạng thái dẫn thường (R > 0)',
    width / 2,
    12,
    palette.surface,
    isSuper ? palette.teal : palette.amber,
    palette.border,
    'center'
  );

  return [
    { label: 'Điện trở R', value: curR.toFixed(1), unit: 'mΩ', tone: isSuper ? 'success' : 'warning' },
    { label: 'Từ trường tới hạn B_c', value: bcAtT.toFixed(2), unit: 'T', tone: 'primary' },
    { label: 'Trạng thái', value: isSuper ? 'Siêu dẫn (R=0)' : 'Bình thường', tone: isSuper ? 'success' : 'danger' },
  ];
}

// 12. Polymer Cross-linking & Vulcanized Rubber
function simPolymerCrosslink(sim: SimContext): LabReadout[] {
  const { ctx, width, height, palette, params, time } = sim;
  const cross = numParam(params, 'crosslink', 55);
  const stretch = numParam(params, 'stretch', 45);
  const temp = numParam(params, 'temp', 35);

  const chains = 5;
  const xStart = 58 - stretch * 0.25;
  const xEnd = width - 58 + stretch * 0.25;
  const wobbleAmp = clamp(24 - stretch * 0.19, 3, 24) * (1 + (temp - 20) * 0.004);
  const slip = cross < 20 ? (stretch * 0.65) * (1 - cross / 20) : 0;

  const chainYs: number[] = [];
  for (let c = 0; c < chains; c++) {
    const baseY = height * 0.24 + (c / (chains - 1)) * (height * 0.54);
    chainYs.push(baseY);
    const cSlip = (c % 2 === 0 ? 1 : -1) * slip;

    ctx.strokeStyle = c % 2 === 0 ? palette.accent : palette.blue;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const px = xStart + cSlip + u * (xEnd - xStart);
      const wave =
        Math.sin(u * Math.PI * 5 + c * 1.4 + time * (1.2 + temp * 0.02)) * wobbleAmp +
        Math.cos(u * Math.PI * 9 - c) * wobbleAmp * 0.32;
      const py = baseY + wave;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Sulfur cross-link bridges between adjacent chains
  const nLinks = Math.round((cross / 100) * 18);
  for (let k = 0; k < nLinks; k++) {
    const c = k % (chains - 1);
    const u = 0.12 + ((k * 0.37) % 0.76);
    const px = xStart + u * (xEnd - xStart);
    const y1 = chainYs[c];
    const y2 = chainYs[c + 1];

    ctx.strokeStyle = palette.amber;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px, y1);
    ctx.lineTo(px, y2);
    ctx.stroke();
    drawGlowDot(ctx, px, (y1 + y2) / 2, 4, palette.amber);
  }

  // Force arrows
  if (stretch > 5) {
    drawArrow(ctx, 42, height * 0.5, 14, height * 0.5, palette.rose, 2.4, 8);
    drawArrow(ctx, width - 42, height * 0.5, width - 14, height * 0.5, palette.rose, 2.4, 8);
  }

  const modulus = (0.4 + cross * 0.085) * ((temp + 273) / 300);
  const recovery = clamp(cross * 1.45, 5, 99);
  const materialClass = cross < 18 ? 'Nhựa dẻo (Trượt mạch)' : cross < 78 ? 'Cao su đàn hồi (Lưu hóa)' : 'Nhựa nhiệt rắn (Cứng)';

  drawTag(ctx, `${materialClass} · ${nLinks} cầu nối ngang (-S-S-)`, width / 2, 14, palette.surface, palette.amber, palette.border, 'center');

  return [
    { label: 'Mô-đun đàn hồi G', value: modulus.toFixed(2), unit: 'MPa', tone: 'primary' },
    { label: 'Độ đàn hồi hồi phục', value: `${recovery.toFixed(0)}`, unit: '%', tone: recovery > 70 ? 'success' : 'warning' },
    { label: 'Phân loại polyme', value: cross < 18 ? 'Nhựa dẻo' : cross < 78 ? 'Cao su' : 'Nhiệt rắn' },
  ];
}

export function renderBiomedSim(labId: string, sim: SimContext): LabReadout[] {
  switch (labId) {
    case 'bm-eye-optics':
      return simEyeOptics(sim);
    case 'bm-blood-flow':
      return simBloodFlow(sim);
    case 'bm-pharmacokinetics':
      return simPharmacokinetics(sim);
    case 'bm-cochlea':
      return simCochlea(sim);
    case 'bm-pcr-cycle':
      return simPcrCycle(sim);
    case 'bm-crispr-cas9':
      return simCrisprCas9(sim);
    case 'bm-antibiotic-res':
      return simAntibioticRes(sim);
    case 'bm-stress-strain':
      return simStressStrain(sim);
    case 'bm-crystal-lattice':
      return simCrystalLattice(sim);
    case 'bm-pn-junction':
      return simPnJunction(sim);
    case 'bm-superconductor':
      return simSuperconductor(sim);
    case 'bm-polymer-crosslink':
      return simPolymerCrosslink(sim);
    default:
      return [];
  }
}
