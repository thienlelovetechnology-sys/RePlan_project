import { LabReadout, SimContext } from '../types';
import {
  boolParam,
  clamp,
  drawArrow,
  drawGlowDot,
  drawGridAxes,
  drawTag,
  numParam,
  strParam,
  wavelengthToHex,
} from './drawUtils';

function drawQuantumBg(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.fillStyle = '#0A0F1E';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 40; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 40; y < height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function renderDoubleSlit(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const detector = boolParam(params, 'detector', false);
  const slitSep = numParam(params, 'slitSep', 1.8);
  const wavelength = numParam(params, 'wavelength', 520);

  drawQuantumBg(ctx, width, height);
  const beamCol = wavelengthToHex(wavelength);
  const srcX = 56;
  const barrierX = width * 0.34;
  const screenX = width * 0.72;
  const cy = height * 0.52;
  const gapPx = slitSep * 18;

  ctx.save();
  // Source emitter
  drawGlowDot(ctx, srcX, cy, 8, beamCol);
  // Expanding wavefronts or particles to barrier
  for (let r = 18; r < barrierX - srcX; r += 26) {
    const rr = ((r + time * 55) % (barrierX - srcX));
    ctx.strokeStyle = beamCol;
    ctx.globalAlpha = 0.28 * (1 - rr / (barrierX - srcX));
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(srcX, cy, rr, -0.55, 0.55);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Barrier with 2 slits
  ctx.fillStyle = '#475569';
  ctx.fillRect(barrierX - 4, 24, 8, cy - gapPx / 2 - 30);
  ctx.fillRect(barrierX - 4, cy - gapPx / 2 + 8, 8, gapPx - 16);
  ctx.fillRect(barrierX - 4, cy + gapPx / 2 + 6, 8, height - 24 - (cy + gapPx / 2 + 6));

  if (detector) {
    drawGlowDot(ctx, barrierX + 12, cy - gapPx / 2, 6, '#F43F5E');
    drawTag(ctx, 'Đầu dò khe: BẬT', barrierX + 20, 24, '#141B2D', '#FB7185', '#FB7185');
  } else {
    drawTag(ctx, 'Chế độ sóng lượng tử', barrierX + 20, 24, '#141B2D', '#60A5FA', '#334155');
  }

  // Secondary waves or particle trajectories
  const slits = [cy - gapPx / 2, cy + gapPx / 2];
  if (!detector) {
    for (const sy of slits) {
      for (let r = 16; r < screenX - barrierX; r += 28) {
        const rr = ((r + time * 60) % (screenX - barrierX));
        ctx.strokeStyle = beamCol;
        ctx.globalAlpha = 0.26 * (1 - rr / (screenX - barrierX));
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(barrierX, sy, rr, -0.75, 0.75);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.strokeStyle = beamCol;
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([5, 5]);
    slits.forEach((sy) => {
      ctx.beginPath();
      ctx.moveTo(barrierX, sy);
      ctx.lineTo(screenX, sy);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // Screen intensity curve + accumulated photon dots
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(screenX, 24, 6, height - 48);

  const probAtY = (y: number) => {
    const dy = y - cy;
    const env = Math.exp(-(dy * dy) / 7200);
    if (detector) {
      const g1 = Math.exp(-Math.pow((y - slits[0]) / 20, 2));
      const g2 = Math.exp(-Math.pow((y - slits[1]) / 20, 2));
      return clamp((g1 + g2) * 0.85, 0, 1);
    }
    const phase = (dy * slitSep * 14) / wavelength;
    return clamp(env * Math.pow(Math.cos(phase * Math.PI), 2), 0, 1);
  };

  const graphW = width - screenX - 32;
  ctx.strokeStyle = beamCol;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let y = 26; y <= height - 26; y += 2) {
    const p = probAtY(y);
    const gx = screenX + 12 + p * graphW;
    if (y === 26) ctx.moveTo(gx, y);
    else ctx.lineTo(gx, y);
  }
  ctx.stroke();

  // Photon dots landing on detector screen
  const count = Math.min(260, 40 + Math.floor(time * 42));
  ctx.fillStyle = beamCol;
  for (let i = 0; i < count; i++) {
    const yCand = 30 + (((i * 97 + 13) % 997) / 997) * (height - 60);
    const u = (((i * 313 + 71) % 991) / 991);
    if (u < probAtY(yCand)) {
      ctx.globalAlpha = 0.85;
      ctx.fillRect(screenX - 4 + (i % 9), yCand, 2.5, 2.5);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const fringeMm = (wavelength * 0.001) / slitSep;
  return [
    { label: 'Hình ảnh trên màn', value: detector ? '2 vạch hạt cổ điển' : 'Vân giao thoa lượng tử', tone: detector ? 'warning' : 'success' },
    { label: 'Khoảng vân Δy (tỉ lệ)', value: `${fringeMm.toFixed(2)} mm`, tone: 'primary' },
    { label: 'Số photon ghi nhận', value: `${count} hạt`, tone: 'neutral' },
  ];
}

function renderPhotoelectric(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const metal = strParam(params, 'metal', 'na');
  const lambda = numParam(params, 'lambda', 410);
  const intensity = numParam(params, 'intensity', 60);

  drawQuantumBg(ctx, width, height);
  const workFn = metal === 'na' ? 2.28 : metal === 'zn' ? 4.3 : 4.7;
  const photonE = 1240 / lambda; // eV
  const keMax = Math.max(0, photonE - workFn);
  const emitted = keMax > 0.01;
  const beamCol = lambda < 380 ? '#A855F7' : wavelengthToHex(lambda);

  const plateX = width * 0.22;
  const anodeX = width * 0.78;
  const cy = height * 0.54;

  ctx.save();
  // Cathode & Anode plates
  ctx.fillStyle = metal === 'cu' ? '#B45309' : '#64748B';
  ctx.fillRect(plateX - 10, cy - 88, 18, 176);
  ctx.fillStyle = '#475569';
  ctx.fillRect(anodeX - 6, cy - 88, 14, 176);

  // Incoming light beam from top-right angled onto cathode
  ctx.strokeStyle = beamCol;
  ctx.lineWidth = clamp(intensity * 0.35, 6, 36);
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.moveTo(width * 0.56, 22);
  ctx.lineTo(plateX + 8, cy);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Photons traveling down beam
  const nPhotons = Math.max(3, Math.round(intensity / 15));
  for (let i = 0; i < nPhotons; i++) {
    const f = ((time * 1.1 + i / nPhotons) % 1);
    const px = width * 0.56 + (plateX + 8 - width * 0.56) * f;
    const py = 22 + (cy - 22) * f;
    drawGlowDot(ctx, px, py, 4.5, beamCol);
  }

  // Emitted electrons flying to anode
  if (emitted) {
    const speed = Math.sqrt(keMax) * 140;
    const nElec = Math.max(4, Math.round(intensity / 10));
    for (let i = 0; i < nElec; i++) {
      const f = ((time * (speed / 240) + i * 0.17) % 1);
      const ex = plateX + 12 + f * (anodeX - plateX - 20);
      const ey = cy - 62 + ((i * 37) % 124);
      drawGlowDot(ctx, ex, ey, 4.5, '#38BDF8');
    }
    drawTag(ctx, `e⁻ bật ra! K_max = ${keMax.toFixed(2)} eV`, width * 0.5, height - 38, '#141B2D', '#34D399', '#34D399', 'center');
  } else {
    drawTag(ctx, `Năng lượng photon (${photonE.toFixed(2)} eV) < Công thoát (${workFn} eV)`, width * 0.5, height - 38, '#141B2D', '#FB7185', '#FB7185', 'center');
  }

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Catot (${metal.toUpperCase()})`, plateX, cy + 106);
  ctx.fillText('Anot (+)', anodeX, cy + 106);
  ctx.restore();

  return [
    { label: 'Năng lượng photon hf', value: `${photonE.toFixed(2)} eV`, tone: 'primary' },
    { label: 'Động năng e⁻ (K_max)', value: emitted ? `${keMax.toFixed(2)} eV` : '0.00 eV (Không bật)', tone: emitted ? 'success' : 'danger' },
    { label: 'Công thoát φ', value: `${workFn.toFixed(2)} eV`, tone: 'neutral' },
  ];
}

function renderWaveWell(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const n = Math.round(numParam(params, 'nLevel', 2));
  const L = numParam(params, 'wellW', 1.0);
  const superpos = boolParam(params, 'superpos', false);

  drawQuantumBg(ctx, width, height);
  const wellPxW = clamp(width * 0.45 * L, 180, width - 110);
  const x0 = (width - wellPxW) / 2;
  const x1 = x0 + wellPxW;
  const topY = 44;
  const botY = height - 42;
  const midPsiY = topY + (botY - topY) * 0.34;
  const baseProbY = botY - 12;

  ctx.save();
  // Infinite potential walls
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.fillRect(0, topY, x0, botY - topY);
  ctx.fillRect(x1, topY, width - x1, botY - topY);
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, topY);
  ctx.lineTo(x0, botY);
  ctx.lineTo(x1, botY);
  ctx.lineTo(x1, topY);
  ctx.stroke();

  const evalPsi = (u: number) => {
    if (superpos) {
      const psi1 = Math.sin(Math.PI * u);
      const psi2 = Math.sin(2 * Math.PI * u);
      const re = 0.707 * (psi1 * Math.cos(time * 2.2) + psi2 * Math.cos(time * 8.8));
      const im = 0.707 * (-psi1 * Math.sin(time * 2.2) - psi2 * Math.sin(time * 8.8));
      return { re, prob: re * re + im * im };
    }
    const spatial = Math.sin(n * Math.PI * u);
    const omega = n * n * 1.4;
    return { re: spatial * Math.cos(omega * time), prob: spatial * spatial };
  };

  // Probability density |ψ|² filled area
  ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x0, baseProbY);
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const { prob } = evalPsi(u);
    ctx.lineTo(x0 + u * wellPxW, baseProbY - prob * 78);
  }
  ctx.lineTo(x1, baseProbY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wavefunction Re(ψ)
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const { re } = evalPsi(u);
    const px = x0 + u * wellPxW;
    const py = midPsiY - re * 56;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  drawTag(ctx, superpos ? 'Trạng thái chồng chập (|1⟩ + |2⟩)/√2' : `Hàm sóng ψ_${n}(x) · Mật độ |ψ|²`, width / 2, 14, '#141B2D', '#93C5FD', '#334155', 'center');
  ctx.restore();

  const eLevel = (0.376 * (superpos ? 2.5 : n * n)) / (L * L);
  return [
    { label: 'Năng lượng Eₙ', value: `${eLevel.toFixed(2)} eV`, tone: 'primary' },
    { label: 'Số nút trong giếng', value: superpos ? 'Dao động liên tục' : `${n - 1} nút`, tone: 'success' },
  ];
}

function renderTunneling(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const E = numParam(params, 'energy', 5.0);
  const V0 = numParam(params, 'barrierV', 7.5);
  const d = numParam(params, 'thickness', 1.0);

  drawQuantumBg(ctx, width, height);
  const barCenter = width * 0.52;
  const barW = clamp(d * 68, 28, 165);
  const bx0 = barCenter - barW / 2;
  const bx1 = barCenter + barW / 2;
  const baseLine = height * 0.62;
  const barrierH = clamp(V0 * 20, 60, 210);
  const energyY = baseLine - clamp(E * 20, 30, 195);

  const kappa = V0 > E ? Math.sqrt(V0 - E) * 1.15 : 0;
  const transAmp = V0 > E ? Math.exp(-kappa * d) : 0.94;
  const transProb = transAmp * transAmp;

  ctx.save();
  // Potential barrier rectangle
  ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 2;
  ctx.fillRect(bx0, baseLine - barrierH, barW, barrierH);
  ctx.strokeRect(bx0, baseLine - barrierH, barW, barrierH);

  // Energy horizontal dashed line
  ctx.strokeStyle = '#FBBF24';
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(24, energyY);
  ctx.lineTo(width - 24, energyY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Continuous quantum wave across 3 regions
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  const k = Math.sqrt(E) * 0.055;
  for (let x = 24; x <= width - 24; x += 2) {
    let val = 0;
    if (x < bx0) {
      const inc = Math.sin(k * x - time * 5.2);
      const refl = (1 - transAmp) * 0.6 * Math.sin(-k * x - time * 5.2);
      val = (inc + refl) * 34;
    } else if (x <= bx1) {
      const frac = (x - bx0) / barW;
      const decay = V0 > E ? Math.exp(-kappa * d * frac) : 1;
      val = decay * Math.sin(k * bx0 - time * 5.2 + (V0 > E ? 0 : (x - bx0) * k * 0.5)) * 34;
    } else {
      val = transAmp * Math.sin(k * x - time * 5.2) * 34;
    }
    const py = energyY - val;
    if (x === 24) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.stroke();

  drawTag(ctx, `Rào thế V₀=${V0.toFixed(1)} eV`, barCenter, baseLine - barrierH - 26, '#141B2D', '#FB7185', '#FB7185', 'center');
  drawTag(ctx, `Xác suất xuyên hầm T = ${(transProb * 100).toFixed(1)}%`, 24, 18, '#141B2D', '#34D399', '#334155');
  ctx.restore();

  return [
    { label: 'Xác suất xuyên hầm T', value: `${(transProb * 100).toFixed(1)}%`, tone: transProb > 0.15 ? 'success' : 'warning' },
    { label: 'Chế độ vượt rào', value: E >= V0 ? 'Vượt đỉnh (E ≥ V₀)' : 'Đường hầm (E < V₀)', tone: 'primary' },
  ];
}

function renderHeisenberg(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const sigmaX = numParam(params, 'sigmaX', 0.8);
  const k0 = numParam(params, 'k0', 1.0);
  const sigmaP = 0.5 / sigmaX; // Δx * Δp = ħ/2 = 0.5

  drawQuantumBg(ctx, width, height);
  const padX = 36;
  const halfH = (height - 76) / 2;

  const drawPanel = (
    top: number,
    title: string,
    sigma: number,
    center: number,
    color: string,
    showWave: boolean
  ) => {
    const rect = { x: padX, y: top, w: width - padX * 2, h: halfH };
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.stroke();

    const baseY = rect.y + rect.h - 22;
    const peakH = rect.h - 44;

    ctx.fillStyle = color === '#38BDF8' ? 'rgba(56,189,248,0.22)' : 'rgba(244,114,182,0.22)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rect.x + 8, baseY);
    for (let i = 0; i <= 140; i++) {
      const u = (i / 140) * 10 - 5;
      const g = Math.exp(-Math.pow(u - center, 2) / (2 * sigma * sigma));
      const py = baseY - g * peakH;
      ctx.lineTo(rect.x + 8 + (i / 140) * (rect.w - 16), py);
    }
    ctx.lineTo(rect.x + rect.w - 8, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (showWave) {
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const u = (i / 140) * 10 - 5;
        const g = Math.exp(-Math.pow(u - center, 2) / (2 * sigma * sigma));
        const px = rect.x + 8 + (i / 140) * (rect.w - 16);
        const py = baseY - peakH * 0.5 - g * Math.cos(u * k0 * 3 - time * 4) * peakH * 0.45;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    drawTag(ctx, title, rect.x + 10, rect.y + 8, '#0F172A', color, '#334155');
    ctx.restore();
  };

  drawPanel(22, `Không gian vị trí |ψ(x)|² · Δx = ${sigmaX.toFixed(2)}`, sigmaX, 0, '#38BDF8', true);
  drawPanel(38 + halfH, `Không gian động lượng |φ(p)|² · Δp = ${sigmaP.toFixed(2)}`, sigmaP, k0 * 0.8, '#F472B6', false);

  return [
    { label: 'Bất định vị trí Δx', value: sigmaX.toFixed(2), tone: 'primary' },
    { label: 'Bất định động lượng Δp', value: sigmaP.toFixed(2), tone: 'warning' },
    { label: 'Tích Δx · Δp', value: `${(sigmaX * sigmaP).toFixed(2)} ħ (≥ 0.50)`, tone: 'success' },
  ];
}

function renderBlochSphere(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params } = sim;
  const thetaDeg = numParam(params, 'theta', 60);
  const phiDeg = numParam(params, 'phi', 45);

  drawQuantumBg(ctx, width, height);
  const th = (thetaDeg * Math.PI) / 180;
  const ph = (phiDeg * Math.PI) / 180;

  const cx = width * 0.36;
  const cy = height * 0.52;
  const R = Math.min(width * 0.25, height * 0.36);

  ctx.save();
  // Sphere outline + equator
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.38)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, R, R * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Axes |0>, |1>, |+>, |i>
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - R - 14);
  ctx.lineTo(cx, cy + R + 14);
  ctx.moveTo(cx - R - 14, cy);
  ctx.lineTo(cx + R + 14, cy);
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('|0⟩', cx, cy - R - 18);
  ctx.fillText('|1⟩', cx, cy + R + 28);
  ctx.fillText('|+⟩', cx + R + 24, cy + 4);

  // Qubit Bloch vector (x = sinθ cosφ, y = sinθ sinφ, z = cosθ)
  const bx = Math.sin(th) * Math.cos(ph);
  const by = Math.sin(th) * Math.sin(ph);
  const bz = Math.cos(th);
  const vx = cx + (bx * 0.92 + by * 0.35) * R;
  const vy = cy - bz * R + by * 0.28 * R;

  drawArrow(ctx, cx, cy, vx, vy, '#38BDF8', 3.2, 10);
  drawGlowDot(ctx, vx, vy, 7, '#FBBF24');

  // Probability bars on the right
  const p0 = Math.pow(Math.cos(th / 2), 2);
  const p1 = Math.pow(Math.sin(th / 2), 2);
  const barX = width * 0.66;
  const barW = Math.min(180, width * 0.26);

  const drawBar = (y: number, label: string, prob: number, color: string) => {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(barX, y, barW, 28, 6);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(barX, y, Math.max(4, barW * prob), 28, 6);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${label}: ${(prob * 100).toFixed(1)}%`, barX, y - 8);
  };

  drawBar(height * 0.38, 'Xác suất đo |0⟩', p0, '#3B82F6');
  drawBar(height * 0.6, 'Xác suất đo |1⟩', p1, '#EC4899');
  ctx.restore();

  return [
    { label: 'P(|0⟩) = cos²(θ/2)', value: `${(p0 * 100).toFixed(1)}%`, tone: 'primary' },
    { label: 'P(|1⟩) = sin²(θ/2)', value: `${(p1 * 100).toFixed(1)}%`, tone: 'warning' },
    { label: 'Pha lượng tử φ', value: `${phiDeg}°`, tone: 'success' },
  ];
}

function renderTimeDilation(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const beta = clamp(numParam(params, 'beta', 0.72), 0, 0.98);
  const gamma = 1 / Math.sqrt(1 - beta * beta);

  drawQuantumBg(ctx, width, height);
  const topY = 66;
  const botY = height - 66;
  const mirrorGap = botY - topY;

  // Left: Rest clock bouncing straight up/down
  const restX = width * 0.22;
  const restPhase = ((time * 1.4) % 2);
  const restPy = restPhase < 1 ? topY + restPhase * mirrorGap : botY - (restPhase - 1) * mirrorGap;

  ctx.save();
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(restX - 30, topY - 6, 60, 6);
  ctx.fillRect(restX - 30, botY, 60, 6);
  ctx.strokeStyle = 'rgba(56,189,248,0.45)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(restX, topY);
  ctx.lineTo(restX, botY);
  ctx.stroke();
  ctx.setLineDash([]);
  drawGlowDot(ctx, restX, restPy, 7, '#38BDF8');

  // Right: Moving ship clock zigzag path (slowed by 1/gamma)
  const shipAreaX = width * 0.44;
  const shipAreaW = width * 0.48;
  const shipPhase = (((time * 1.4) / gamma) % 2);
  const shipPy = shipPhase < 1 ? topY + shipPhase * mirrorGap : botY - (shipPhase - 1) * mirrorGap;
  const shipX = shipAreaX + 36 + (shipPhase / 2) * (shipAreaW - 72);

  // Zigzag light path
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(shipAreaX + 36, topY);
  ctx.lineTo(shipAreaX + shipAreaW * 0.5, botY);
  ctx.lineTo(shipAreaX + shipAreaW - 36, topY);
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(shipX - 28, topY - 6, 56, 6);
  ctx.fillRect(shipX - 28, botY, 56, 6);
  drawGlowDot(ctx, shipX, shipPy, 7, '#FBBF24');

  drawTag(ctx, `Trái Đất: ${(time).toFixed(1)}s`, restX, 20, '#141B2D', '#38BDF8', '#334155', 'center');
  drawTag(ctx, `Trên tàu (${beta.toFixed(2)}c): ${(time / gamma).toFixed(1)}s`, shipAreaX + shipAreaW * 0.5, 20, '#141B2D', '#FBBF24', '#334155', 'center');
  ctx.restore();

  return [
    { label: 'Hệ số Lorentz γ', value: `${gamma.toFixed(2)}×`, tone: 'warning' },
    { label: 'Thời gian tàu / Trái Đất', value: `${(time / gamma).toFixed(1)}s / ${time.toFixed(1)}s`, tone: 'primary' },
  ];
}

function renderLengthContraction(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const beta = clamp(numParam(params, 'beta', 0.8), 0, 0.98);
  const restLen = numParam(params, 'restLen', 100);
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const contractedLen = restLen / gamma;

  drawQuantumBg(ctx, width, height);
  const scale = Math.min(2.6, (width - 140) / 140);
  const restPx = restLen * scale;
  const movePx = contractedLen * scale;
  const cx = width * 0.5;

  ctx.save();
  // Top: Rest reference train
  const y1 = height * 0.34;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(cx - restPx / 2, y1 - 24, restPx, 48, 10);
  ctx.fill();
  ctx.stroke();
  drawTag(ctx, `Đứng yên: L₀ = ${restLen} m`, cx, y1 - 54, '#141B2D', '#38BDF8', '#334155', 'center');

  // Bottom: Relativistic moving train
  const y2 = height * 0.68;
  const shiftX = ((time * (25 + beta * 180)) % (width + movePx)) - movePx;
  ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(shiftX, y2 - 24, movePx, 48, 10);
  ctx.fill();
  ctx.stroke();
  drawTag(ctx, `Bay ở ${beta.toFixed(2)}c: L = ${contractedLen.toFixed(1)} m (${((1 / gamma) * 100).toFixed(0)}%)`, cx, y2 - 54, '#141B2D', '#FB7185', '#FB7185', 'center');
  ctx.restore();

  return [
    { label: 'Chiều dài quan sát L', value: `${contractedLen.toFixed(1)} m`, tone: 'danger' },
    { label: 'Tỉ lệ co rút L / L₀', value: `${((1 / gamma) * 100).toFixed(1)}%`, tone: 'primary' },
  ];
}

function renderNuclearFission(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const rods = numParam(params, 'rods', 35);
  const enrichment = numParam(params, 'enrichment', 65);

  drawQuantumBg(ctx, width, height);
  const kEff = clamp((enrichment / 50) * (1 - rods / 100) * 1.45, 0.15, 2.2);
  const stateLabel = kEff > 1.12 ? 'Siêu tới hạn (Bùng phát)' : kEff < 0.88 ? 'Dưới tới hạn (Tắt dần)' : 'Tới hạn (Ổn định k≈1)';

  const cols = 7;
  const rows = 4;
  const startX = width * 0.16;
  const stepX = (width * 0.68) / (cols - 1);
  const startY = height * 0.24;
  const stepY = (height * 0.56) / (rows - 1);

  ctx.save();
  // Control rods descending from top
  const rodH = (rods / 100) * (height * 0.72);
  [1.5, 3.5, 5.5].forEach((ci) => {
    const rx = startX + ci * stepX - 6;
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#94A3B8';
    ctx.fillRect(rx, 16, 12, rodH);
    ctx.strokeRect(rx, 16, 12, rodH);
  });

  // U-235 vs U-238 nuclei
  let splitCount = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const isU235 = ((idx * 37) % 100) < enrichment;
      const nx = startX + c * stepX;
      const ny = startY + r * stepY;
      const splitThreshold = (idx % 6) * 0.4;
      const hasSplit = isU235 && ((time * kEff) % 4) > splitThreshold && kEff > 0.4;
      if (hasSplit) splitCount++;

      if (hasSplit) {
        drawGlowDot(ctx, nx - 10, ny - 6, 6, '#F59E0B');
        drawGlowDot(ctx, nx + 10, ny + 6, 6, '#34D399');
      } else {
        drawGlowDot(ctx, nx, ny, isU235 ? 10 : 8, isU235 ? '#38BDF8' : '#475569');
      }
    }
  }

  // Animated flying neutrons proportional to kEff
  const nNeutrons = Math.round(clamp(kEff * 12, 3, 28));
  for (let i = 0; i < nNeutrons; i++) {
    const ang = i * 2.39;
    const dist = ((time * 95 + i * 29) % (width * 0.45));
    const px = width * 0.5 + Math.cos(ang) * dist;
    const py = height * 0.5 + Math.sin(ang) * dist * 0.6;
    drawGlowDot(ctx, px, py, 3.5, '#F8FAFC');
  }

  drawTag(ctx, `Hệ số nhân k = ${kEff.toFixed(2)} · ${stateLabel}`, 20, height - 34, '#141B2D', kEff > 1.12 ? '#FB7185' : '#34D399', '#334155');
  ctx.restore();

  return [
    { label: 'Hệ số nhân neutron k', value: kEff.toFixed(2), tone: kEff > 1.12 ? 'danger' : kEff < 0.88 ? 'warning' : 'success' },
    { label: 'Trạng thái lò phản ứng', value: stateLabel, tone: 'primary' },
    { label: 'Hạt nhân đang phân hạch', value: `${splitCount} hạt`, tone: 'neutral' },
  ];
}

function renderBlackbody(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const T = numParam(params, 'temp', 5800);
  const showClassical = boolParam(params, 'showClassical', true);

  drawQuantumBg(ctx, width, height);
  const rect = { x: 42, y: 36, w: width - 72, h: height - 74 };
  const map = drawGridAxes(ctx, rect, 100, 2200, 0, 1.15, { ...palette, grid: 'rgba(148,163,184,0.14)', axis: '#64748B', secondary: '#94A3B8' }, {
    xLabel: 'Bước sóng λ (nm)',
    yLabel: 'Cường độ chuẩn hóa',
  });

  // Visible spectrum band 380-740nm
  const [v0] = map.toPx(380, 0);
  const [v1] = map.toPx(740, 0);
  const grad = ctx.createLinearGradient(v0, 0, v1, 0);
  grad.addColorStop(0, 'rgba(139,92,246,0.22)');
  grad.addColorStop(0.25, 'rgba(59,130,246,0.22)');
  grad.addColorStop(0.5, 'rgba(34,197,94,0.22)');
  grad.addColorStop(0.75, 'rgba(234,179,8,0.22)');
  grad.addColorStop(1, 'rgba(239,68,68,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(v0, rect.y, v1 - v0, rect.h);

  const planck = (nm: number, temp: number) => {
    const lm = nm * 1e-9;
    const x = 1.4388e-2 / (lm * temp);
    if (x > 60) return 0;
    return 1 / (Math.pow(lm * 1e6, 5) * (Math.exp(x) - 1));
  };
  const peakNm = 2.898e6 / T;
  const peakVal = Math.max(1e-9, planck(peakNm, T));

  ctx.save();
  if (showClassical) {
    ctx.strokeStyle = '#FB7185';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    let started = false;
    for (let nm = 220; nm <= 2200; nm += 18) {
      const rj = (T / 5800) * Math.pow(650 / nm, 4) * 0.45;
      if (rj > 1.15) continue;
      const [px, py] = map.toPx(nm, rj);
      if (!started) { ctx.moveTo(px, py); started = true; }
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const starCol = peakNm < 450 ? '#93C5FD' : peakNm < 560 ? '#FEF08A' : peakNm < 680 ? '#FDBA74' : '#FB7185';
  ctx.strokeStyle = starCol;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let nm = 120; nm <= 2200; nm += 12) {
    const val = clamp(planck(nm, T) / peakVal, 0, 1.05);
    const [px, py] = map.toPx(nm, val);
    if (nm === 120) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  const [pkX, pkY] = map.toPx(clamp(peakNm, 120, 2150), 1.0);
  drawGlowDot(ctx, pkX, pkY, 6, starCol);
  drawTag(ctx, `Đỉnh Wien λ_max = ${Math.round(peakNm)} nm`, width - 38, 44, '#141B2D', starCol, '#334155', 'right');
  ctx.restore();

  return [
    { label: 'Đỉnh bức xạ λ_max', value: `${Math.round(peakNm)} nm`, tone: 'primary' },
    { label: 'Công suất tương đối T⁴', value: `${Math.pow(T / 5800, 4).toFixed(2)}× Mặt Trời`, tone: 'warning' },
  ];
}

function renderSternGerlach(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const mode = strParam(params, 'physics', 'quantum');
  const gradB = numParam(params, 'gradB', 1.2);

  drawQuantumBg(ctx, width, height);
  const cy = height * 0.52;
  const ovenX = 52;
  const magX = width * 0.36;
  const screenX = width * 0.78;
  const split = gradB * 48;

  ctx.save();
  // Oven & Magnet poles
  ctx.fillStyle = '#475569';
  ctx.fillRect(ovenX - 18, cy - 22, 36, 44);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(magX - 30, cy - 72, 60, 28);
  ctx.fillStyle = '#3B82F6';
  ctx.fillRect(magX - 30, cy + 44, 60, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', magX, cy - 54);
  ctx.fillText('S', magX, cy + 62);

  // Flying silver atoms
  for (let i = 0; i < 18; i++) {
    const f = ((time * 0.8 + i / 18) % 1);
    const px = ovenX + 18 + f * (screenX - ovenX - 22);
    const spinSign = i % 2 === 0 ? -1 : 1;
    const classicalOff = (((i * 23) % 21) / 10 - 1) * split;
    const tMag = clamp((px - magX) / (screenX - magX), 0, 1);
    const dy = mode === 'quantum' ? spinSign * split * tMag * tMag : classicalOff * tMag * tMag;
    drawGlowDot(ctx, px, cy + dy, 4, mode === 'quantum' ? (spinSign < 0 ? '#38BDF8' : '#F472B6') : '#FBBF24');
  }

  // Detector plate on right
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(screenX, 34, 46, height - 68);
  if (mode === 'quantum') {
    drawGlowDot(ctx, screenX + 23, cy - split, 11, '#38BDF8');
    drawGlowDot(ctx, screenX + 23, cy + split, 11, '#F472B6');
    drawTag(ctx, 'Đúng 2 cụm rời rạc: Spin ↑ và Spin ↓', width / 2, 18, '#141B2D', '#34D399', '#334155', 'center');
  } else {
    const g = ctx.createLinearGradient(0, cy - split, 0, cy + split);
    g.addColorStop(0, 'rgba(251,191,36,0.2)');
    g.addColorStop(0.5, 'rgba(251,191,36,0.9)');
    g.addColorStop(1, 'rgba(251,191,36,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(screenX + 14, cy - split, 18, split * 2);
    drawTag(ctx, 'Cổ điển dự đoán: Dải liên tục (Sai thực tế)', width / 2, 18, '#141B2D', '#FBBF24', '#334155', 'center');
  }
  ctx.restore();

  return [
    { label: 'Kết quả màn hứng', value: mode === 'quantum' ? '2 chùm rời rạc (±ħ/2)' : '1 dải bệt liên tục', tone: mode === 'quantum' ? 'success' : 'warning' },
    { label: 'Khoảng tách chùm', value: `${(split * 0.25).toFixed(1)} mm`, tone: 'primary' },
  ];
}

function renderLaserCavity(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const pump = numParam(params, 'pump', 75);
  const refl = numParam(params, 'reflectivity', 90);

  drawQuantumBg(ctx, width, height);
  const leftM = width * 0.14;
  const rightM = width * 0.72;
  const cy = height * 0.52;
  const cavH = 140;

  const gain = (pump / 100) * (refl / 100);
  const lasing = gain > 0.45;
  const beamPower = lasing ? clamp((gain - 0.45) * 220, 5, 100) : 0;

  ctx.save();
  // Active crystal cavity
  ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
  ctx.strokeStyle = '#334155';
  ctx.fillRect(leftM, cy - cavH / 2, rightM - leftM, cavH);
  ctx.strokeRect(leftM, cy - cavH / 2, rightM - leftM, cavH);

  // Full mirror left, partial mirror right
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(leftM - 8, cy - cavH / 2 - 8, 8, cavH + 16);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(rightM, cy - cavH / 2 - 8, 6, cavH + 16);

  // Excited atoms inside crystal
  for (let i = 0; i < 16; i++) {
    const ax = leftM + 34 + ((i % 4) / 3) * (rightM - leftM - 68);
    const ay = cy - 42 + Math.floor(i / 4) * 28;
    const excited = ((i * 29 + Math.floor(time * 3)) % 100) < pump;
    drawGlowDot(ctx, ax, ay, 6, excited ? '#FB7185' : '#475569');
  }

  // Coherent bouncing photons + output beam
  if (lasing) {
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = clamp(beamPower * 0.12, 3, 12);
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(leftM, cy);
    ctx.lineTo(width - 12, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;

    for (let i = 0; i < 10; i++) {
      const f = ((time * 2.2 + i * 0.1) % 1);
      drawGlowDot(ctx, leftM + f * (width - leftM - 16), cy + (i % 3 - 1) * 4, 4, '#FDA4AF');
    }
  }

  drawTag(ctx, lasing ? `PHÁT LASER! Công suất ${beamPower.toFixed(0)} mW` : 'Chưa đạt nghịch đảo độ cư trú', width / 2, 18, '#141B2D', lasing ? '#34D399' : '#FBBF24', '#334155', 'center');
  ctx.restore();

  return [
    { label: 'Trạng thái buồng', value: lasing ? 'Phát xạ kích thích (Laser)' : 'Dưới ngưỡng', tone: lasing ? 'success' : 'warning' },
    { label: 'Công suất chùm ra', value: `${beamPower.toFixed(0)} mW`, tone: 'primary' },
  ];
}

export function renderQuantumSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'qm-double-slit':
      return renderDoubleSlit(sim);
    case 'qm-photoelectric':
      return renderPhotoelectric(sim);
    case 'qm-wave-well':
      return renderWaveWell(sim);
    case 'qm-tunneling':
      return renderTunneling(sim);
    case 'qm-heisenberg':
      return renderHeisenberg(sim);
    case 'qm-bloch-sphere':
      return renderBlochSphere(sim);
    case 'qm-time-dilation':
      return renderTimeDilation(sim);
    case 'qm-length-contraction':
      return renderLengthContraction(sim);
    case 'qm-nuclear-fission':
      return renderNuclearFission(sim);
    case 'qm-blackbody':
      return renderBlackbody(sim);
    case 'qm-spin-stern-gerlach':
      return renderSternGerlach(sim);
    case 'qm-laser-cavity':
      return renderLaserCavity(sim);
    default:
      return [];
  }
}
