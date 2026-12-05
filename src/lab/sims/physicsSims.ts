import { LabReadout, SimContext } from '../types';
import {
  boolParam,
  clamp,
  drawArrow,
  drawGlowDot,
  drawGridAxes,
  drawSpring,
  drawTag,
  numParam,
  strParam,
  wavelengthToHex,
} from './drawUtils';

function renderProjectile(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const v0 = numParam(params, 'v0', 28);
  const angDeg = numParam(params, 'angle', 45);
  const g = numParam(params, 'g', 9.8);
  const drag = numParam(params, 'drag', 0.04);

  const rad = (angDeg * Math.PI) / 180;
  const vx0 = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);

  const idealFlightT = (2 * vy0) / g;
  const idealRange = vx0 * idealFlightT;
  const idealMaxH = (vy0 * vy0) / (2 * g);

  // Pre-integrate drag trajectory
  const dtStep = 0.025;
  const dragPts: Array<{ t: number; x: number; y: number; vx: number; vy: number }> = [
    { t: 0, x: 0, y: 0, vx: vx0, vy: vy0 },
  ];
  let x = 0, y = 0, vx = vx0, vy = vy0, t = 0;
  let dragMaxH = 0;
  for (let i = 0; i < 600; i++) {
    const speed = Math.hypot(vx, vy);
    const ax = -drag * 0.14 * speed * vx;
    const ay = -g - drag * 0.14 * speed * vy;
    vx += ax * dtStep;
    vy += ay * dtStep;
    x += vx * dtStep;
    y += vy * dtStep;
    t += dtStep;
    if (y > dragMaxH) dragMaxH = y;
    if (y < 0) {
      const prev = dragPts[dragPts.length - 1];
      const frac = prev.y / (prev.y - y + 1e-6);
      dragPts.push({
        t: prev.t + dtStep * frac,
        x: prev.x + (x - prev.x) * frac,
        y: 0,
        vx,
        vy,
      });
      break;
    }
    dragPts.push({ t, x, y, vx, vy });
  }
  const actualFlightT = dragPts[dragPts.length - 1].t;
  const actualRange = dragPts[dragPts.length - 1].x;

  const worldXMax = Math.max(40, idealRange * 1.12);
  const worldYMax = Math.max(20, idealMaxH * 1.25);
  const rect = { x: 26, y: 24, w: width - 52, h: height - 48 };
  const map = drawGridAxes(ctx, rect, 0, worldXMax, 0, worldYMax, palette, {
    xLabel: 'Tầm xa x (m)',
    yLabel: 'Độ cao y (m)',
  });

  // Ideal parabola
  ctx.save();
  ctx.strokeStyle = palette.secondary;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const tt = (idealFlightT * i) / 80;
    const [px, py] = map.toPx(vx0 * tt, vy0 * tt - 0.5 * g * tt * tt);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  // Drag trajectory
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  dragPts.forEach((pt, idx) => {
    const [px, py] = map.toPx(pt.x, pt.y);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();

  // Animated ball
  const cycle = actualFlightT + 0.8;
  const curT = Math.min(actualFlightT, time % cycle);
  let curPt = dragPts[dragPts.length - 1];
  for (let i = 1; i < dragPts.length; i++) {
    if (dragPts[i].t >= curT) {
      const p0 = dragPts[i - 1];
      const p1 = dragPts[i];
      const u = (curT - p0.t) / Math.max(1e-5, p1.t - p0.t);
      curPt = {
        t: curT,
        x: p0.x + (p1.x - p0.x) * u,
        y: p0.y + (p1.y - p0.y) * u,
        vx: p0.vx + (p1.vx - p0.vx) * u,
        vy: p0.vy + (p1.vy - p0.vy) * u,
      };
      break;
    }
  }

  const [bpx, bpy] = map.toPx(curPt.x, curPt.y);
  drawArrow(ctx, bpx, bpy, bpx + curPt.vx * 1.4, bpy, palette.teal, 1.8, 7, 'vx');
  drawArrow(ctx, bpx, bpy, bpx, bpy - curPt.vy * 1.4, palette.amber, 1.8, 7, 'vy');
  drawGlowDot(ctx, bpx, bpy, 6.5, palette.rose);

  drawTag(ctx, 'Nét đứt: Lý tưởng (Không cản)', rect.x + 12, rect.y + 10, palette.surface, palette.secondary, palette.border);
  drawTag(ctx, 'Nét liền: Quỹ đạo thực tế', rect.x + 12, rect.y + 38, palette.surface, palette.accent, palette.accent);

  return [
    { label: 'Tầm xa thực tế', value: `${actualRange.toFixed(1)} m`, tone: 'primary' },
    { label: 'Độ cao cực đại', value: `${dragMaxH.toFixed(1)} m`, tone: 'success' },
    { label: 'Thời gian bay', value: `${actualFlightT.toFixed(2)} s`, tone: 'neutral' },
    { label: 'Hao hụt tầm xa', value: `${Math.max(0, idealRange - actualRange).toFixed(1)} m`, tone: drag > 0 ? 'warning' : 'neutral' },
  ];
}

function renderPendulumEnergy(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const L = numParam(params, 'length', 1.4);
  const theta0Deg = numParam(params, 'theta0', 40);
  const mass = numParam(params, 'mass', 2.0);
  const damping = numParam(params, 'damping', 0);
  const g = 9.81;

  const initTheta = (theta0Deg * Math.PI) / 180;
  if (state.pendL !== L || state.pendT0 !== theta0Deg) {
    state.pendL = L;
    state.pendT0 = theta0Deg;
    state.pendTheta = initTheta;
    state.pendOmega = 0;
  }

  let theta = state.pendTheta as number;
  let omega = state.pendOmega as number;

  if (playing) {
    const subSteps = 4;
    const sdt = dt / subSteps;
    for (let i = 0; i < subSteps; i++) {
      const alpha = -(g / L) * Math.sin(theta) - damping * 2.4 * omega;
      omega += alpha * sdt;
      theta += omega * sdt;
    }
    state.pendTheta = theta;
    state.pendOmega = omega;
  }

  // Left area: Pendulum swing
  const pivotX = width * 0.36;
  const pivotY = 52;
  const pxLen = Math.min(height - 100, (L / 2.5) * (height - 115) + 45);
  const bobX = pivotX + pxLen * Math.sin(theta);
  const bobY = pivotY + pxLen * Math.cos(theta);

  // Arc guide
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, pxLen, Math.PI / 2 - initTheta, Math.PI / 2 + initTheta);
  ctx.stroke();

  // Equilibrium line
  ctx.strokeStyle = palette.grid;
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(pivotX, pivotY + pxLen + 18);
  ctx.stroke();
  ctx.restore();

  // Support bar
  ctx.save();
  ctx.fillStyle = palette.axis;
  ctx.fillRect(pivotX - 55, pivotY - 8, 110, 8);

  // Rod
  ctx.strokeStyle = palette.text;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(bobX, bobY);
  ctx.stroke();

  // Bob
  const bobR = 13 + mass * 2.2;
  drawGlowDot(ctx, bobX, bobY, bobR, palette.accent);

  // Velocity tangent vector
  const speed = omega * L;
  drawArrow(
    ctx,
    bobX,
    bobY,
    bobX + Math.cos(theta) * speed * 14,
    bobY - Math.sin(theta) * speed * 14,
    palette.teal,
    2.2,
    8,
    'v'
  );
  ctx.restore();

  // Right panel: Energy Bar Chart
  const maxE = mass * g * L * (1 - Math.cos(initTheta));
  const curH = L * (1 - Math.cos(theta));
  const pe = mass * g * curH;
  const ke = 0.5 * mass * (omega * L) * (omega * L);
  const thermal = Math.max(0, maxE - pe - ke);

  const barAreaX = width * 0.66;
  const barW = Math.min(220, width * 0.28);
  const barTop = 64;
  const barH = height - 130;

  ctx.save();
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(barAreaX - 18, 32, barW + 36, height - 64, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.text;
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('Biểu đồ cơ năng (J)', barAreaX, 52);

  const items = [
    { label: 'Động năng', val: ke, color: palette.teal },
    { label: 'Thế năng', val: pe, color: palette.accent },
    { label: 'Nhiệt hao', val: thermal, color: palette.amber },
    { label: 'Tổng E₀', val: maxE, color: palette.secondary },
  ];

  const colW = (barW - 24) / items.length;
  items.forEach((it, idx) => {
    const bx = barAreaX + idx * (colW + 8);
    const frac = maxE > 1e-4 ? clamp(it.val / maxE, 0, 1) : 0;
    const h = frac * (barH - 25);
    const by = barTop + barH - h;

    ctx.fillStyle = palette.subtle;
    ctx.fillRect(bx, barTop + 20, colW - 4, barH - 20);
    ctx.fillStyle = it.color;
    ctx.beginPath();
    ctx.roundRect(bx, by, colW - 4, h, [4, 4, 0, 0]);
    ctx.fill();

    ctx.fillStyle = palette.secondary;
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(it.label, bx + (colW - 4) / 2, barTop + barH + 16);
  });
  ctx.restore();

  const period = 2 * Math.PI * Math.sqrt(L / g);

  return [
    { label: 'Chu kỳ T', value: `${period.toFixed(2)} s`, tone: 'primary' },
    { label: 'Động năng K', value: `${ke.toFixed(2)} J`, tone: 'success' },
    { label: 'Thế năng U', value: `${pe.toFixed(2)} J`, tone: 'neutral' },
    { label: 'Góc lệch θ', value: `${((theta * 180) / Math.PI).toFixed(1)}°`, tone: 'neutral' },
  ];
}

function renderSpringResonance(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const k = numParam(params, 'k', 25);
  const mass = numParam(params, 'mass', 1.0);
  const wDrive = numParam(params, 'driveFreq', 5.0);
  const c = numParam(params, 'c', 0.28);

  const w0 = Math.sqrt(k / mass);
  const F0 = 12;
  const denom = Math.sqrt(Math.pow(w0 * w0 - wDrive * wDrive, 2) + Math.pow((c / mass) * wDrive, 2));
  const amp = clamp(F0 / mass / Math.max(0.1, denom), 0, 2.4);
  const phase = Math.atan2((c / mass) * wDrive, w0 * w0 - wDrive * wDrive);
  const disp = amp * Math.cos(wDrive * time - phase);

  // Top half: horizontal spring-mass
  const topH = height * 0.44;
  const wallX = 48;
  const centerY = topH * 0.54;
  const eqX = width * 0.52;
  const scalePx = Math.min(85, width * 0.13);
  const blockX = eqX + disp * scalePx;

  ctx.save();
  // Wall & floor
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wallX, 24);
  ctx.lineTo(wallX, topH - 12);
  ctx.lineTo(width - 28, topH - 12);
  ctx.stroke();

  // Equilibrium dashed line
  ctx.strokeStyle = palette.border;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(eqX, 28);
  ctx.lineTo(eqX, topH - 14);
  ctx.stroke();
  ctx.setLineDash([]);

  // Driver motor pulse on wall
  const driverOffset = 10 * Math.cos(wDrive * time);
  drawSpring(ctx, wallX + driverOffset, centerY, blockX - 24, centerY, 11, 12, palette.accent, 2.4);

  // Mass block
  const blockSize = 44 + mass * 4;
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.roundRect(blockX - blockSize / 2, centerY - blockSize / 2, blockSize, blockSize, 8);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${mass.toFixed(1)}kg`, blockX, centerY);

  drawTag(ctx, `Tần số riêng ω₀ = ${w0.toFixed(2)} rad/s`, wallX + 16, 18, palette.surface, palette.accent, palette.border);
  ctx.restore();

  // Bottom half: Resonance curve A(ω)
  const plotRect = { x: 40, y: topH + 12, w: width - 68, h: height - topH - 36 };
  const map = drawGridAxes(ctx, plotRect, 0.5, 10.5, 0, 2.5, palette, {
    xLabel: 'Tần số ngoại lực ω (rad/s)',
    yLabel: 'Biên độ A (m)',
  });

  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const ww = 0.5 + (10 * i) / 160;
    const d = Math.sqrt(Math.pow(w0 * w0 - ww * ww, 2) + Math.pow((c / mass) * ww, 2));
    const a = clamp(F0 / mass / Math.max(0.1, d), 0, 2.45);
    const [px, py] = map.toPx(ww, a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Vertical ω₀ reference
  const [w0x] = map.toPx(w0, 0);
  ctx.strokeStyle = palette.teal;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(w0x, plotRect.y);
  ctx.lineTo(w0x, plotRect.y + plotRect.h);
  ctx.stroke();
  ctx.restore();

  const [curPx, curPy] = map.toPx(wDrive, amp);
  drawGlowDot(ctx, curPx, curPy, 6, palette.rose);

  const isResonance = Math.abs(wDrive - w0) < 0.35;
  return [
    { label: 'Tần số riêng ω₀', value: `${w0.toFixed(2)} rad/s`, tone: 'primary' },
    { label: 'Biên độ ổn định', value: `${amp.toFixed(2)} m`, tone: isResonance ? 'danger' : 'neutral' },
    { label: 'Trạng thái', value: isResonance ? 'Cộng hưởng!' : 'Bình thường', tone: isResonance ? 'warning' : 'success' },
  ];
}

function renderWaveInterference(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time, pointer, state } = sim;
  const sep = numParam(params, 'separation', 85);
  const lambda = numParam(params, 'wavelength', 24);
  const phaseDeg = numParam(params, 'phaseDeg', 0);
  const phaseRad = (phaseDeg * Math.PI) / 180;

  const gridW = 160;
  const gridH = Math.max(90, Math.round((height / width) * gridW));

  let offscreen = state.waveCanvas as HTMLCanvasElement | undefined;
  if (!offscreen) {
    offscreen = document.createElement('canvas');
    state.waveCanvas = offscreen;
  }
  if (offscreen.width !== gridW || offscreen.height !== gridH) {
    offscreen.width = gridW;
    offscreen.height = gridH;
  }
  const octx = offscreen.getContext('2d');
  const s1x = gridW * 0.5 - (sep / width) * gridW * 0.5;
  const s2x = gridW * 0.5 + (sep / width) * gridW * 0.5;
  const sy = gridH * 0.5;
  const lamGrid = (lambda / width) * gridW;
  const k = (2 * Math.PI) / Math.max(3, lamGrid);
  const omega = 5.5;

  if (octx) {
    const img = octx.createImageData(gridW, gridH);
    const data = img.data;
    const baseR = palette.isDark ? 20 : 238;
    const baseG = palette.isDark ? 32 : 246;
    const baseB = palette.isDark ? 52 : 255;

    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        const d1 = Math.hypot(x - s1x, y - sy);
        const d2 = Math.hypot(x - s2x, y - sy);
        const w1 = Math.sin(k * d1 - omega * time);
        const w2 = Math.sin(k * d2 - omega * time + phaseRad);
        const val = (w1 + w2) * 0.5; // -1..1
        const idx = (y * gridW + x) * 4;
        if (val >= 0) {
          data[idx] = Math.round(baseR + val * (palette.isDark ? 45 : -200));
          data[idx + 1] = Math.round(baseG + val * (palette.isDark ? 150 : -90));
          data[idx + 2] = Math.round(baseB + val * (palette.isDark ? 195 : 0));
        } else {
          const n = -val;
          data[idx] = Math.round(baseR + n * (palette.isDark ? 15 : -12));
          data[idx + 1] = Math.round(baseG + n * (palette.isDark ? -15 : -20));
          data[idx + 2] = Math.round(baseB + n * (palette.isDark ? -25 : -10));
        }
        data[idx + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(offscreen, 0, 0, width, height);
    ctx.restore();
  }

  // Draw source markers
  const sx1 = width * 0.5 - sep * 0.5;
  const sx2 = width * 0.5 + sep * 0.5;
  const psy = height * 0.5;
  drawGlowDot(ctx, sx1, psy, 7, palette.amber);
  drawGlowDot(ctx, sx2, psy, 7, palette.amber);

  // Probe point (pointer or default point)
  const probeX = pointer.inside ? pointer.x : width * 0.72;
  const probeY = pointer.inside ? pointer.y : height * 0.28;
  const d1p = Math.hypot(probeX - sx1, probeY - psy);
  const d2p = Math.hypot(probeX - sx2, probeY - psy);
  const pathDiff = Math.abs(d2p - d1p) / lambda;
  const ampNorm = Math.abs(Math.cos(Math.PI * pathDiff - phaseRad * 0.5));

  ctx.save();
  ctx.strokeStyle = palette.rose;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(probeX, probeY, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawTag(ctx, 'Rê chuột trong bể để đo vân giao thoa', 14, 14, palette.surface, palette.text, palette.border);

  return [
    { label: 'Hiệu đường đi Δd/λ', value: pathDiff.toFixed(2), tone: 'primary' },
    { label: 'Biên độ tại đầu dò', value: `${Math.round(ampNorm * 100)}%`, tone: ampNorm > 0.8 ? 'success' : ampNorm < 0.2 ? 'danger' : 'neutral' },
    { label: 'Loại vân', value: ampNorm > 0.75 ? 'Cực đại' : ampNorm < 0.25 ? 'Cực tiểu' : 'Trung gian', tone: 'neutral' },
  ];
}

function renderOpticsRefraction(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const n1 = numParam(params, 'n1', 1.0);
  const n2 = numParam(params, 'n2', 1.5);
  const theta1Deg = numParam(params, 'theta1', 40);
  const nm = numParam(params, 'wavelength', 530);

  const beamColor = wavelengthToHex(nm);
  const cx = width * 0.5;
  const cy = height * 0.5;

  // Media backgrounds
  ctx.save();
  const alpha1 = clamp((n1 - 0.9) * 0.14, 0.02, 0.3);
  const alpha2 = clamp((n2 - 0.9) * 0.14, 0.02, 0.3);
  ctx.fillStyle = `rgba(56, 189, 248, ${alpha1})`;
  ctx.fillRect(0, 0, width, cy);
  ctx.fillStyle = `rgba(56, 189, 248, ${alpha2})`;
  ctx.fillRect(0, cy, width, height - cy);

  // Interface & normal
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(width, cy);
  ctx.stroke();

  ctx.strokeStyle = palette.secondary;
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, 20);
  ctx.lineTo(cx, height - 20);
  ctx.stroke();
  ctx.setLineDash([]);

  const t1 = (theta1Deg * Math.PI) / 180;
  const sinT2 = (n1 / n2) * Math.sin(t1);
  const tir = Math.abs(sinT2) > 1;
  const t2 = tir ? 0 : Math.asin(sinT2);

  const rayLen = Math.min(width, height) * 0.44;
  const inX = cx - rayLen * Math.sin(t1);
  const inY = cy - rayLen * Math.cos(t1);

  // Incident ray
  drawArrow(ctx, inX, inY, cx, cy, beamColor, 3.2, 10);

  // Reflected ray
  const reflAlpha = tir ? 1 : clamp(Math.pow((n1 - n2) / (n1 + n2), 2) + 0.16, 0.16, 0.7);
  ctx.globalAlpha = reflAlpha;
  drawArrow(ctx, cx, cy, cx + rayLen * Math.sin(t1), cy - rayLen * Math.cos(t1), beamColor, tir ? 3.2 : 2.0, 9);
  ctx.globalAlpha = 1;

  // Refracted ray
  if (!tir) {
    drawArrow(ctx, cx, cy, cx + rayLen * Math.sin(t2), cy + rayLen * Math.cos(t2), beamColor, 3.0, 10);
  }

  // Labels
  drawTag(ctx, `Môi trường 1: n₁ = ${n1.toFixed(2)}`, 16, 16, palette.surface, palette.text, palette.border);
  drawTag(ctx, `Môi trường 2: n₂ = ${n2.toFixed(2)}`, 16, cy + 16, palette.surface, palette.text, palette.border);
  if (tir) {
    drawTag(ctx, 'PHẢN XẠ TOÀN PHẦN (TIR)!', width - 16, 16, palette.surface, palette.rose, palette.rose, 'right');
  }
  ctx.restore();

  const critDeg = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;

  return [
    { label: 'Góc tới θ₁', value: `${theta1Deg.toFixed(0)}°`, tone: 'neutral' },
    { label: 'Góc khúc xạ θ₂', value: tir ? 'Phản xạ 100%' : `${((t2 * 180) / Math.PI).toFixed(1)}°`, tone: tir ? 'danger' : 'primary' },
    { label: 'Góc giới hạn θ_gh', value: critDeg ? `${critDeg.toFixed(1)}°` : 'Không có', tone: 'neutral' },
  ];
}

function renderThinLens(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const lensType = strParam(params, 'lensType', 'converging');
  const absF = numParam(params, 'f', 11);
  const f = lensType === 'converging' ? absF : -absF;
  const d = numParam(params, 'd', 22);
  const objH = numParam(params, 'objH', 5);

  const cx = width * 0.5;
  const cy = height * 0.54;
  const pxPerCm = Math.min(width / 76, height / 28);

  const dPrime = Math.abs(d - f) < 0.15 ? 999 : (d * f) / (d - f);
  const mag = -dPrime / d;
  const imgH = objH * mag;

  ctx.save();
  // Optical axis
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(16, cy);
  ctx.lineTo(width - 16, cy);
  ctx.stroke();

  // Lens symbol
  const lensHalfH = height * 0.36;
  ctx.strokeStyle = palette.blue;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - lensHalfH);
  ctx.lineTo(cx, cy + lensHalfH);
  ctx.stroke();

  const arrowDir = lensType === 'converging' ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - lensHalfH + 10 * arrowDir);
  ctx.lineTo(cx, cy - lensHalfH);
  ctx.lineTo(cx + 8, cy - lensHalfH + 10 * arrowDir);
  ctx.moveTo(cx - 8, cy + lensHalfH - 10 * arrowDir);
  ctx.lineTo(cx, cy + lensHalfH);
  ctx.lineTo(cx + 8, cy + lensHalfH - 10 * arrowDir);
  ctx.stroke();

  // Focal markers
  [-2 * absF, -absF, absF, 2 * absF].forEach((fx, idx) => {
    const px = cx + fx * pxPerCm;
    ctx.fillStyle = palette.secondary;
    ctx.beginPath();
    ctx.arc(px, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    const lbl = idx === 0 ? '2F' : idx === 1 ? 'F' : idx === 2 ? "F'" : "2F'";
    ctx.fillText(lbl, px, cy + 16);
  });

  // Object arrow
  const ox = cx - d * pxPerCm;
  const oyTop = cy - objH * pxPerCm;
  drawArrow(ctx, ox, cy, ox, oyTop, palette.teal, 3, 9, 'AB');

  // Image arrow
  const ix = cx + clamp(dPrime, -45, 45) * pxPerCm;
  const iyTop = cy - clamp(imgH, -15, 15) * pxPerCm;
  const isVirtual = dPrime < 0;

  if (Math.abs(dPrime) < 200) {
    if (isVirtual) ctx.setLineDash([5, 4]);
    drawArrow(ctx, ix, cy, ix, iyTop, palette.rose, 3, 9, "A'B'");
    ctx.setLineDash([]);
  }

  // 3 Principal Rays
  const drawRay = (x1: number, y1: number, x2: number, y2: number, color: string, dashed = false) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    if (dashed) ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };

  // Ray 1: Parallel to axis -> passes through F' (or diverges from F)
  drawRay(ox, oyTop, cx, oyTop, palette.amber);
  const fRightPx = cx + f * pxPerCm;
  const slope1 = (cy - oyTop) / (fRightPx - cx);
  drawRay(cx, oyTop, width - 16, oyTop + slope1 * (width - 16 - cx), palette.amber);
  if (isVirtual && Math.abs(dPrime) < 200) {
    drawRay(cx, oyTop, ix, iyTop, palette.amber, true);
  }

  // Ray 2: Through optical center
  const slope2 = (cy - oyTop) / (cx - ox);
  drawRay(ox, oyTop, width - 16, oyTop + slope2 * (width - 16 - ox), palette.purple);
  if (isVirtual && Math.abs(dPrime) < 200) {
    drawRay(ox, oyTop, ix, iyTop, palette.purple, true);
  }

  ctx.restore();

  const nature = Math.abs(dPrime) > 200 ? 'Ở vô cực' : isVirtual ? 'Ảnh ảo (Cùng chiều)' : 'Ảnh thật (Ngược chiều)';
  return [
    { label: "Vị trí ảnh d'", value: Math.abs(dPrime) > 200 ? '∞' : `${dPrime.toFixed(1)} cm`, tone: 'primary' },
    { label: 'Độ phóng đại k', value: Math.abs(dPrime) > 200 ? '∞' : `${mag.toFixed(2)}×`, tone: 'neutral' },
    { label: 'Tính chất ảnh', value: nature, tone: isVirtual ? 'warning' : 'success' },
  ];
}

function renderOhmCircuit(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const topology = strParam(params, 'topology', 'series');
  const U = numParam(params, 'voltage', 12);
  const r1 = numParam(params, 'r1', 6);
  const r2 = numParam(params, 'r2', 12);

  const req = topology === 'series' ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const iTotal = U / req;
  const i1 = topology === 'series' ? iTotal : U / r1;
  const i2 = topology === 'series' ? iTotal : U / r2;
  const p1 = i1 * i1 * r1;
  const p2 = i2 * i2 * r2;

  const left = width * 0.18;
  const right = width * 0.82;
  const top = height * 0.24;
  const bot = height * 0.78;
  const midY = (top + bot) * 0.5;

  const drawResistor = (cx: number, cy: number, label: string, rVal: number, power: number) => {
    const glow = clamp(power / 35, 0, 1);
    ctx.save();
    if (glow > 0.05) {
      ctx.fillStyle = `rgba(244, 63, 94, ${glow * 0.35})`;
      ctx.beginPath();
      ctx.roundRect(cx - 42, cy - 22, 84, 44, 10);
      ctx.fill();
    }
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = glow > 0.45 ? palette.rose : palette.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - 34, cy - 14, 68, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${label}: ${rVal}Ω`, cx, cy);
    ctx.restore();
  };

  ctx.save();
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.6;

  // Battery on left vertical wire
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, midY - 14);
  ctx.moveTo(left, midY + 14);
  ctx.lineTo(left, bot);
  ctx.stroke();

  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(left - 18, midY - 14);
  ctx.lineTo(left + 18, midY - 14);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left - 10, midY + 14);
  ctx.lineTo(left + 10, midY + 14);
  ctx.stroke();
  drawTag(ctx, `${U.toFixed(1)} V`, left - 54, midY - 11, palette.surface, palette.teal, palette.border, 'center');

  const drawDotsOnSegment = (x1: number, y1: number, x2: number, y2: number, current: number) => {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const count = Math.max(2, Math.round(dist / 36));
    const speed = clamp(current * 24, 6, 160);
    for (let i = 0; i < count; i++) {
      const frac = ((i / count) + (time * speed) / dist) % 1;
      const dx = x1 + (x2 - x1) * frac;
      const dy = y1 + (y2 - y1) * frac;
      ctx.fillStyle = palette.amber;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.6;

  if (topology === 'series') {
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bot);
    ctx.lineTo(left, bot);
    ctx.stroke();

    drawDotsOnSegment(left, top, right, top, iTotal);
    drawDotsOnSegment(right, top, right, bot, iTotal);
    drawDotsOnSegment(right, bot, left, bot, iTotal);

    const r1x = left + (right - left) * 0.34;
    const r2x = left + (right - left) * 0.68;
    drawResistor(r1x, top, 'R₁', r1, p1);
    drawResistor(r2x, top, 'R₂', r2, p2);
  } else {
    const branch1Y = top;
    const branch2Y = midY;
    const splitX = left + (right - left) * 0.25;
    const joinX = left + (right - left) * 0.78;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bot);
    ctx.lineTo(left, bot);
    ctx.moveTo(splitX, branch1Y);
    ctx.lineTo(splitX, branch2Y);
    ctx.lineTo(joinX, branch2Y);
    ctx.lineTo(joinX, branch1Y);
    ctx.stroke();

    drawDotsOnSegment(left, top, splitX, top, iTotal);
    drawDotsOnSegment(splitX, branch1Y, joinX, branch1Y, i1);
    drawDotsOnSegment(splitX, branch2Y, joinX, branch2Y, i2);
    drawDotsOnSegment(joinX, top, right, top, iTotal);
    drawDotsOnSegment(right, bot, left, bot, iTotal);

    const midX = (splitX + joinX) * 0.5;
    drawResistor(midX, branch1Y, 'R₁', r1, p1);
    drawResistor(midX, branch2Y, 'R₂', r2, p2);
  }
  ctx.restore();

  return [
    { label: 'Điện trở R_tđ', value: `${req.toFixed(2)} Ω`, tone: 'neutral' },
    { label: 'Dòng chính I', value: `${iTotal.toFixed(2)} A`, tone: 'primary' },
    { label: 'Nhánh I₁ / I₂', value: `${i1.toFixed(2)} / ${i2.toFixed(2)} A`, tone: 'success' },
    { label: 'Tổng công suất P', value: `${(U * iTotal).toFixed(1)} W`, tone: 'warning' },
  ];
}

function renderElectricField(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, pointer, state } = sim;
  const q1 = numParam(params, 'q1', 3.0);
  const q2 = numParam(params, 'q2', -3.0);
  const sep = numParam(params, 'sep', 180);
  const showLines = boolParam(params, 'showLines', true);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const x1 = cx - sep * 0.5;
  const x2 = cx + sep * 0.5;

  const fieldAt = (px: number, py: number): [number, number] => {
    const dx1 = px - x1;
    const dy1 = py - cy;
    const r1Sq = Math.max(220, dx1 * dx1 + dy1 * dy1);
    const r1 = Math.sqrt(r1Sq);

    const dx2 = px - x2;
    const dy2 = py - cy;
    const r2Sq = Math.max(220, dx2 * dx2 + dy2 * dy2);
    const r2 = Math.sqrt(r2Sq);

    const ex = (q1 * dx1) / (r1Sq * r1) + (q2 * dx2) / (r2Sq * r2);
    const ey = (q1 * dy1) / (r1Sq * r1) + (q2 * dy2) / (r2Sq * r2);
    return [ex * 12000, ey * 12000];
  };

  // Vector grid
  const step = 36;
  ctx.save();
  for (let gx = 28; gx < width - 20; gx += step) {
    for (let gy = 28; gy < height - 20; gy += step) {
      if (Math.hypot(gx - x1, gy - cy) < 22 || Math.hypot(gx - x2, gy - cy) < 22) continue;
      const [ex, ey] = fieldAt(gx, gy);
      const mag = Math.hypot(ex, ey);
      if (mag < 1e-4) continue;
      const len = clamp(mag * 4.5, 6, 17);
      const ux = (ex / mag) * len;
      const uy = (ey / mag) * len;
      ctx.globalAlpha = clamp(0.22 + mag * 0.18, 0.22, 0.85);
      drawArrow(ctx, gx - ux * 0.5, gy - uy * 0.5, gx + ux * 0.5, gy + uy * 0.5, palette.secondary, 1.3, 5);
    }
  }
  ctx.restore();

  // Field lines
  if (showLines) {
    const traceFrom = (sx: number, sy: number, q: number) => {
      if (Math.abs(q) < 0.2) return;
      const sign = q > 0 ? 1 : -1;
      const nLines = Math.max(6, Math.round(Math.abs(q) * 3));
      for (let i = 0; i < nLines; i++) {
        const ang = (Math.PI * 2 * i) / nLines;
        let lx = sx + Math.cos(ang) * 18;
        let ly = sy + Math.sin(ang) * 18;
        ctx.save();
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        for (let stepIdx = 0; stepIdx < 70; stepIdx++) {
          const [ex, ey] = fieldAt(lx, ly);
          const mag = Math.hypot(ex, ey);
          if (mag < 1e-4) break;
          lx += (sign * ex * 7) / mag;
          ly += (sign * ey * 7) / mag;
          ctx.lineTo(lx, ly);
          if (lx < 0 || lx > width || ly < 0 || ly > height) break;
          if (Math.hypot(lx - x1, ly - cy) < 14 || Math.hypot(lx - x2, ly - cy) < 14) break;
        }
        ctx.stroke();
        ctx.restore();
      }
    };
    traceFrom(x1, cy, q1);
    traceFrom(x2, cy, q2);
  }

  // Draw charges
  const drawCharge = (px: number, py: number, q: number, lbl: string) => {
    const col = q > 0 ? palette.rose : q < 0 ? palette.blue : palette.secondary;
    drawGlowDot(ctx, px, py, 16, col);
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${q > 0 ? '+' : ''}${q.toFixed(1)}`, px, py);
    ctx.fillStyle = palette.text;
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillText(lbl, px, py + 26);
    ctx.restore();
  };
  drawCharge(x1, cy, q1, 'q₁');
  drawCharge(x2, cy, q2, 'q₂');

  // Test probe
  if (pointer.clicked && pointer.inside) {
    state.probeX = pointer.x;
    state.probeY = pointer.y;
  }
  const px = (state.probeX as number) ?? cx;
  const py = (state.probeY as number) ?? cy - 80;
  const [pex, pey] = fieldAt(px, py);
  const pMag = Math.hypot(pex, pey);
  if (pMag > 1e-4) {
    const len = clamp(pMag * 12, 16, 48);
    drawArrow(ctx, px, py, px + (pex / pMag) * len, py + (pey / pMag) * len, palette.amber, 2.5, 9, 'F');
  }
  drawGlowDot(ctx, px, py, 5.5, palette.amber);
  drawTag(ctx, 'Nhấp bất kỳ để đặt điện tích thử (+1)', 14, 14, palette.surface, palette.text, palette.border);

  return [
    { label: 'Cường độ tại điểm thử', value: pMag.toFixed(2), unit: 'đv', tone: 'primary' },
    { label: 'Tương tác q₁ – q₂', value: q1 * q2 < 0 ? 'Hút nhau' : q1 * q2 > 0 ? 'Đẩy nhau' : 'Trung hòa', tone: q1 * q2 < 0 ? 'success' : 'warning' },
  ];
}

function renderDopplerEffect(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time, state } = sim;
  const mach = numParam(params, 'mach', 0.55);
  const emitRate = numParam(params, 'emitRate', 3.5);
  const showCone = boolParam(params, 'showCone', true);

  const waveSpeed = 115; // px/s
  const srcSpeed = mach * waveSpeed;
  const cycleSpan = width + 180;
  const srcX = ((time * srcSpeed + width * 0.25) % cycleSpan) - 90;
  const srcY = height * 0.5;

  if (state.dopPrevX !== undefined && Math.abs(srcX - (state.dopPrevX as number)) > width * 0.6) {
    state.dopRings = [];
  }
  state.dopPrevX = srcX;

  const rings = (state.dopRings as Array<{ x: number; y: number; t: number }>) || [];
  state.dopRings = rings;

  const period = 1 / emitRate;
  const lastEmit = (state.dopLast as number) ?? -10;
  if (time - lastEmit >= period || rings.length === 0) {
    state.dopLast = time;
    rings.push({ x: srcX, y: srcY, t: time });
    if (rings.length > 48) rings.shift();
  }

  ctx.save();
  for (const r of rings) {
    const age = Math.max(0, time - r.t);
    const radius = age * waveSpeed;
    const alpha = clamp(1 - radius / (width * 0.72), 0, 0.78);
    if (alpha <= 0.02) continue;
    ctx.strokeStyle = palette.blue;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Mach cone
  if (showCone && mach >= 1.0) {
    const sinTheta = 1 / mach;
    const halfAngle = Math.asin(sinTheta);
    const coneLen = width * 0.6;
    ctx.save();
    ctx.strokeStyle = palette.rose;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(srcX, srcY);
    ctx.lineTo(srcX - coneLen * Math.cos(halfAngle), srcY - coneLen * Math.sin(halfAngle));
    ctx.moveTo(srcX, srcY);
    ctx.lineTo(srcX - coneLen * Math.cos(halfAngle), srcY + coneLen * Math.sin(halfAngle));
    ctx.stroke();
    ctx.restore();
  }

  drawGlowDot(ctx, srcX, srcY, 8, palette.rose);
  drawTag(ctx, 'Phía sau: Sóng giãn (f nhỏ)', 16, height - 38, palette.surface, palette.secondary, palette.border);
  drawTag(ctx, 'Phía trước: Sóng nén (f lớn)', width - 16, height - 38, palette.surface, palette.accent, palette.border, 'right');

  const fFront = mach >= 1 ? Infinity : emitRate / (1 - mach);
  const fBack = emitRate / (1 + mach);

  return [
    { label: 'Số Mach (v/c)', value: mach.toFixed(2), tone: mach >= 1 ? 'danger' : 'primary' },
    { label: 'Tần số phía trước', value: Number.isFinite(fFront) ? `${fFront.toFixed(2)} Hz` : 'Xung kích!', tone: 'warning' },
    { label: 'Tần số phía sau', value: `${fBack.toFixed(2)} Hz`, tone: 'neutral' },
  ];
}

function renderKeplerOrbit(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const vRatio = numParam(params, 'vRatio', 0.82);
  const starMass = numParam(params, 'starMass', 1.0);
  const showSectors = boolParam(params, 'showSectors', true);

  const r0 = 135;
  const mu = 260000 * starMass;
  const vCirc = Math.sqrt(mu / r0);

  if (state.kepRatio !== vRatio || state.kepM !== starMass) {
    state.kepRatio = vRatio;
    state.kepM = starMass;
    state.kx = r0;
    state.ky = 0;
    state.kvx = 0;
    state.kvy = -vCirc * vRatio;
    state.kTrail = [];
    state.kSectors = [];
    state.kSecTimer = 0;
    state.kRecording = false;
    state.kCurSec = [];
  }

  let x = state.kx as number;
  let y = state.ky as number;
  let vx = state.kvx as number;
  let vy = state.kvy as number;
  const trail = state.kTrail as Array<[number, number]>;
  const sectors = state.kSectors as Array<Array<[number, number]>>;
  let curSec = state.kCurSec as Array<[number, number]>;

  if (playing) {
    const sub = 6;
    const sdt = (dt * 0.9) / sub;
    for (let i = 0; i < sub; i++) {
      const rSq = Math.max(400, x * x + y * y);
      const r = Math.sqrt(rSq);
      const ax = (-mu * x) / (rSq * r);
      const ay = (-mu * y) / (rSq * r);
      const xNew = x + vx * sdt + 0.5 * ax * sdt * sdt;
      const yNew = y + vy * sdt + 0.5 * ay * sdt * sdt;
      const rSq2 = Math.max(400, xNew * xNew + yNew * yNew);
      const r2 = Math.sqrt(rSq2);
      const ax2 = (-mu * xNew) / (rSq2 * r2);
      const ay2 = (-mu * yNew) / (rSq2 * r2);
      vx += 0.5 * (ax + ax2) * sdt;
      vy += 0.5 * (ay + ay2) * sdt;
      x = xNew;
      y = yNew;
    }
    state.kx = x;
    state.ky = y;
    state.kvx = vx;
    state.kvy = vy;

    trail.push([x, y]);
    if (trail.length > 420) trail.shift();

    state.kSecTimer = ((state.kSecTimer as number) || 0) + dt;
    if ((state.kSecTimer as number) > 0.48) {
      state.kSecTimer = 0;
      if (state.kRecording && curSec.length > 2) {
        sectors.push(curSec);
        if (sectors.length > 4) sectors.shift();
        curSec = [];
        state.kCurSec = curSec;
        state.kRecording = false;
      } else {
        state.kRecording = true;
        curSec = [[x, y]];
        state.kCurSec = curSec;
      }
    } else if (state.kRecording) {
      curSec.push([x, y]);
    }
  }

  const maxExtent = Math.max(160, ...trail.map(([tx, ty]) => Math.max(Math.abs(tx), Math.abs(ty))));
  const scale = Math.min(width, height) * 0.42 / Math.min(340, maxExtent * 1.05);
  const cx = width * 0.5;
  const cy = height * 0.5;

  // Draw swept sectors
  if (showSectors) {
    const allSectors = state.kRecording && curSec.length > 1 ? [...sectors, curSec] : sectors;
    allSectors.forEach((sec, idx) => {
      ctx.save();
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(167, 139, 250, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      sec.forEach(([sx, sy]) => ctx.lineTo(cx + sx * scale, cy + sy * scale));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // Orbit trail
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  trail.forEach(([tx, ty], i) => {
    const px = cx + tx * scale;
    const py = cy + ty * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();

  // Star
  drawGlowDot(ctx, cx, cy, 14 + starMass * 3, palette.amber);
  // Planet
  const px = cx + x * scale;
  const py = cy + y * scale;
  drawGlowDot(ctx, px, py, 7, palette.blue);
  drawArrow(ctx, px, py, px + vx * 0.35 * scale, py + vy * 0.35 * scale, palette.teal, 1.8, 7, 'v');

  const curR = Math.hypot(x, y);
  const curV = Math.hypot(vx, vy);

  return [
    { label: 'Khoảng cách r', value: `${curR.toFixed(0)} đv`, tone: 'primary' },
    { label: 'Tốc độ quỹ đạo', value: `${curV.toFixed(0)} đv/s`, tone: 'success' },
    { label: 'Mặt trời', value: `${starMass.toFixed(1)} M☉`, tone: 'neutral' },
  ];
}

function renderLorentzForce(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const q = numParam(params, 'charge', 1.5);
  const bField = numParam(params, 'bfield', 1.2);
  const speed = numParam(params, 'speed', 70);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const pad = 26;

  // Draw uniform magnetic field markers (crosses into page)
  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1.4;
  for (let gx = 54; gx < width - 44; gx += 54) {
    for (let gy = 48; gy < height - 40; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(gx - 4, gy - 4);
      ctx.lineTo(gx + 4, gy + 4);
      ctx.moveTo(gx + 4, gy - 4);
      ctx.lineTo(gx - 4, gy + 4);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = palette.border;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  const rawR = Math.abs(q) < 0.05 ? 9999 : (speed * 1.15) / (Math.abs(q) * bField);
  const orbitR = clamp(rawR, 26, Math.min(width, height) * 0.36);

  if (Math.abs(q) < 0.05) {
    const px = 44 + ((time * speed * 1.6) % (width - 88));
    ctx.strokeStyle = palette.secondary;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(44, cy);
    ctx.lineTo(width - 44, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    drawGlowDot(ctx, px, cy, 8, palette.amber);
    drawArrow(ctx, px, cy, px + 36, cy, palette.teal, 2, 8, 'v');
  } else {
    const sign = q >= 0 ? 1 : -1;
    const omega = (q * bField) / 1.15;
    const angle = time * omega;

    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = 0.3;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    const px = cx + orbitR * Math.cos(angle);
    const py = cy + orbitR * Math.sin(angle);

    // Velocity tangent vector & centripetal Lorentz force vector
    const tx = -sign * Math.sin(angle);
    const ty = sign * Math.cos(angle);
    const fx = (cx - px) / orbitR;
    const fy = (cy - py) / orbitR;

    drawArrow(ctx, px, py, px + tx * 40, py + ty * 40, palette.teal, 2.2, 8, 'v');
    drawArrow(ctx, px, py, px + fx * 34, py + fy * 34, palette.rose, 2.2, 8, 'F_L');
    drawGlowDot(ctx, px, py, 8, q > 0 ? palette.rose : palette.blue);
  }

  drawTag(ctx, `Từ trường B = ${bField.toFixed(1)} T (⊗ vào mặt phẳng)`, 36, 36, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  const radiusMetric = Math.abs(q) < 0.05 ? Infinity : speed / (Math.abs(q) * bField * 10);
  const forceN = Math.abs(q) * speed * bField * 0.1;

  return [
    { label: 'Bán kính r', value: Number.isFinite(radiusMetric) ? `${radiusMetric.toFixed(2)} m` : '∞ (Đi thẳng)', tone: 'primary' },
    { label: 'Lực Lorentz F', value: `${forceN.toFixed(1)} đv`, tone: 'warning' },
    { label: 'Chiều quay', value: Math.abs(q) < 0.05 ? 'Không lệch' : q > 0 ? 'Ngược kim ĐH (+q)' : 'Cùng kim ĐH (-q)', tone: 'success' },
  ];
}

function renderElasticCollision(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const m1 = numParam(params, 'm1', 2.0);
  const m2 = numParam(params, 'm2', 2.0);
  const e = numParam(params, 'restitution', 1.0);

  const u1 = 4.0;
  const u2 = 0.0;
  const v1After = ((m1 - e * m2) * u1 + (1 + e) * m2 * u2) / (m1 + m2);
  const v2After = ((m2 - e * m1) * u2 + (1 + e) * m1 * u1) / (m1 + m2);

  const trackY = height * 0.56;
  const leftWall = 44;
  const rightWall = width - 44;
  const midX = width * 0.5;
  const w1 = 42 + m1 * 7;
  const w2 = 42 + m2 * 7;
  const hBox = 44;

  const cycle = 4.4;
  const localT = ((time % cycle) + cycle) % cycle;
  const hitTime = 1.65;
  const pxScale = (midX - leftWall - w1 - 40) / (u1 * hitTime);

  let x1: number;
  let x2: number;
  let curV1: number;
  let curV2: number;
  const contactX1 = midX - w1;
  const contactX2 = midX;

  if (localT < hitTime) {
    x1 = contactX1 - u1 * (hitTime - localT) * pxScale;
    x2 = contactX2;
    curV1 = u1;
    curV2 = u2;
  } else {
    const after = localT - hitTime;
    x1 = clamp(contactX1 + v1After * after * pxScale, leftWall + 4, rightWall - w1 - w2);
    x2 = clamp(contactX2 + v2After * after * pxScale, x1 + w1, rightWall - w2 - 4);
    curV1 = v1After;
    curV2 = v2After;
  }

  ctx.save();
  // Ground & walls
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(leftWall, trackY);
  ctx.lineTo(rightWall, trackY);
  ctx.stroke();

  const drawCart = (x: number, w: number, color: string, label: string, vel: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, trackY - hBox - 6, w, hBox, 8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, trackY - hBox / 2 - 2);
    ctx.fillStyle = palette.secondary;
    ctx.beginPath();
    ctx.arc(x + 12, trackY - 3, 5, 0, Math.PI * 2);
    ctx.arc(x + w - 12, trackY - 3, 5, 0, Math.PI * 2);
    ctx.fill();
    if (Math.abs(vel) > 0.08) {
      drawArrow(
        ctx,
        x + w / 2,
        trackY - hBox - 20,
        x + w / 2 + vel * 16,
        trackY - hBox - 20,
        color,
        2.2,
        8,
        `${vel.toFixed(1)} m/s`
      );
    }
  };

  drawCart(x1, w1, palette.blue, `${m1.toFixed(1)}kg`, curV1);
  drawCart(x2, w2, palette.rose, `${m2.toFixed(1)}kg`, curV2);

  if (Math.abs(localT - hitTime) < 0.14) {
    drawGlowDot(ctx, contactX2, trackY - hBox * 0.5, 11, palette.amber);
  }

  const pTotal = m1 * u1 + m2 * u2;
  const keBefore = 0.5 * m1 * u1 * u1;
  const keNow = 0.5 * m1 * curV1 * curV1 + 0.5 * m2 * curV2 * curV2;
  drawTag(ctx, localT < hitTime ? 'Trước va chạm' : 'Sau va chạm', 32, 24, palette.surface, palette.accent, palette.accent);
  drawTag(ctx, `Tổng động lượng p = ${pTotal.toFixed(1)} kg·m/s (Không đổi)`, width - 32, 24, palette.surface, palette.teal, palette.teal, 'right');
  ctx.restore();

  return [
    { label: 'Sau va chạm v₁′ / v₂′', value: `${v1After.toFixed(2)} / ${v2After.toFixed(2)} m/s`, tone: 'primary' },
    { label: 'Động năng bảo toàn', value: `${Math.round((keNow / keBefore) * 100)}%`, tone: e > 0.9 ? 'success' : 'warning' },
    { label: 'Tổng động lượng', value: `${pTotal.toFixed(1)} kg·m/s`, tone: 'neutral' },
  ];
}

export function renderPhysicsSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'phys-projectile':
      return renderProjectile(sim);
    case 'phys-pendulum-energy':
      return renderPendulumEnergy(sim);
    case 'phys-spring-resonance':
      return renderSpringResonance(sim);
    case 'phys-wave-interference':
      return renderWaveInterference(sim);
    case 'phys-optics-refraction':
      return renderOpticsRefraction(sim);
    case 'phys-thin-lens':
      return renderThinLens(sim);
    case 'phys-ohm-circuit':
      return renderOhmCircuit(sim);
    case 'phys-electric-field':
      return renderElectricField(sim);
    case 'phys-doppler-effect':
      return renderDopplerEffect(sim);
    case 'phys-kepler-orbit':
      return renderKeplerOrbit(sim);
    case 'phys-lorentz-force':
      return renderLorentzForce(sim);
    case 'phys-elastic-collision':
      return renderElasticCollision(sim);
    default:
      return [];
  }
}
