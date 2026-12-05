import { LabReadout, SimContext } from '../types';
import {
  boolParam,
  clamp,
  drawArrow,
  drawBeaker,
  drawGlowDot,
  drawGridAxes,
  drawPlotCurve,
  drawTag,
  numParam,
  strParam,
  wavelengthToHex,
} from './drawUtils';

function renderIdealGas(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const temp = numParam(params, 'temp', 300);
  const vol = numParam(params, 'volume', 22);
  const moles = numParam(params, 'moles', 1.5);

  const count = Math.round(moles * 24);
  const speedScale = Math.sqrt(temp / 300) * 145;

  const boxX = 36;
  const boxY = 38;
  const maxBoxW = Math.min(width * 0.56, 390);
  const boxH = height - 76;
  const curW = (vol / 40) * maxBoxW;

  if (!Array.isArray(state.gasPts) || (state.gasPts as unknown[]).length !== count) {
    const pts: Array<{ x: number; y: number; ux: number; uy: number }> = [];
    for (let i = 0; i < count; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      pts.push({
        x: 15 + ((i * 73) % Math.max(30, curW - 30)),
        y: 15 + ((i * 137) % Math.max(30, boxH - 30)),
        ux: Math.cos(ang),
        uy: Math.sin(ang),
      });
    }
    state.gasPts = pts;
  }

  const pts = state.gasPts as Array<{ x: number; y: number; ux: number; uy: number }>;
  let wallHits = 0;

  for (const p of pts) {
    if (playing) {
      p.x += p.ux * speedScale * dt;
      p.y += p.uy * speedScale * dt;
    }
    if (p.x < 6) {
      p.x = 6;
      p.ux = Math.abs(p.ux);
      wallHits++;
    } else if (p.x > curW - 6) {
      p.x = curW - 6;
      p.ux = -Math.abs(p.ux);
      wallHits++;
    }
    if (p.y < 6) {
      p.y = 6;
      p.uy = Math.abs(p.uy);
      wallHits++;
    } else if (p.y > boxH - 6) {
      p.y = boxH - 6;
      p.uy = -Math.abs(p.uy);
      wallHits++;
    }
  }

  ctx.save();
  // Chamber background
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.5;
  ctx.fillRect(boxX, boxY, maxBoxW, boxH);
  ctx.strokeRect(boxX, boxY, maxBoxW, boxH);

  // Piston head
  ctx.fillStyle = palette.subtle;
  ctx.fillRect(boxX + curW, boxY, maxBoxW - curW, boxH);
  ctx.fillStyle = palette.secondary;
  ctx.fillRect(boxX + curW - 6, boxY + 2, 12, boxH - 4);

  // Gas molecules colored by temperature
  const molColor = temp < 260 ? palette.blue : temp < 450 ? palette.teal : palette.rose;
  ctx.fillStyle = molColor;
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(boxX + p.x, boxY + p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Right side: P-V Isotherm curve
  const pressure = (moles * 0.0821 * temp) / vol;
  const plotX = boxX + maxBoxW + 32;
  const plotW = Math.max(120, width - plotX - 24);
  if (plotW > 100) {
    const rect = { x: plotX, y: 38, w: plotW, h: boxH };
    const map = drawGridAxes(ctx, rect, 8, 42, 0, 12, palette, { xLabel: 'V (L)', yLabel: 'P (atm)' });
    drawPlotCurve(ctx, map, (v) => (moles * 0.0821 * temp) / v, 9, 41, palette.accent, 2.4);
    const [px, py] = map.toPx(vol, clamp(pressure, 0, 12));
    drawGlowDot(ctx, px, py, 6, molColor);
  }

  return [
    { label: 'Áp suất P = nRT/V', value: `${pressure.toFixed(2)} atm`, tone: pressure > 5 ? 'danger' : 'primary' },
    { label: 'Động năng TB', value: `${(1.5 * 8.314 * temp / 1000).toFixed(2)} kJ/mol`, tone: 'neutral' },
    { label: 'Số phân tử mô phỏng', value: String(count), tone: 'neutral' },
  ];
}

function calcTitrationPh(acidType: string, vBase: number): number {
  const va = 25;
  const ca = 0.1;
  const cb = 0.1;
  const vb = Math.max(0, vBase);
  const totalV = va + vb;
  const na = va * ca;
  const nb = vb * cb;

  if (acidType === 'strong') {
    if (Math.abs(na - nb) < 0.01) return 7.0;
    if (na > nb) {
      const h = (na - nb) / totalV;
      return -Math.log10(Math.max(1e-7, h));
    }
    const oh = (nb - na) / totalV;
    return 14 + Math.log10(Math.max(1e-7, oh));
  }

  // Weak acid CH3COOH pKa = 4.76
  const pKa = 4.76;
  const ka = Math.pow(10, -pKa);
  if (vb < 0.1) {
    const h = Math.sqrt(ka * ca);
    return -Math.log10(h);
  }
  if (nb < na - 0.02) {
    // Buffer Henderson-Hasselbalch
    const ratio = nb / (na - nb);
    return pKa + Math.log10(Math.max(0.01, ratio));
  }
  if (Math.abs(na - nb) <= 0.05) {
    const cSalt = na / totalV;
    const kb = 1e-14 / ka;
    const oh = Math.sqrt(kb * cSalt);
    return 14 + Math.log10(oh);
  }
  const oh = (nb - na) / totalV;
  return 14 + Math.log10(oh);
}

function renderTitration(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const acidType = strParam(params, 'acidType', 'strong');
  const autoDrip = boolParam(params, 'autoDrip', true);
  const manualVol = numParam(params, 'naohVol', 18);
  const vCur = autoDrip ? (time * 3.5) % 48 : manualVol;
  const curPh = calcTitrationPh(acidType, vCur);

  // Left: Burette + Beaker
  const flaskX = 52;
  const flaskW = Math.min(130, width * 0.23);
  const flaskY = height * 0.42;
  const flaskH = height * 0.46;
  const centerFlaskX = flaskX + flaskW * 0.5;

  // Burette top
  ctx.save();
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2;
  ctx.strokeRect(centerFlaskX - 10, 20, 20, flaskY - 46);
  ctx.fillStyle = palette.blue;
  const bFill = clamp(1 - vCur / 50, 0.08, 0.95);
  ctx.fillRect(centerFlaskX - 8, 22 + (flaskY - 50) * (1 - bFill), 16, (flaskY - 50) * bFill);

  // Falling drop when autoDrip
  if (autoDrip) {
    const dropFrac = (time * 3.2) % 1;
    const dropY = flaskY - 22 + dropFrac * 42;
    ctx.fillStyle = palette.blue;
    ctx.beginPath();
    ctx.arc(centerFlaskX, dropY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Indicator color (Phenolphthalein transitions pH 8.2 -> 10.0)
  const pinkIntensity = clamp((curPh - 8.1) / 1.8, 0, 1);
  const liqColor =
    pinkIntensity <= 0.05
      ? palette.isDark
        ? 'rgba(148, 163, 184, 0.25)'
        : 'rgba(186, 230, 253, 0.45)'
      : `rgba(236, 72, 153, ${0.18 + pinkIntensity * 0.55})`;

  drawBeaker(ctx, flaskX, flaskY, flaskW, flaskH, 0.45 + vCur * 0.008, liqColor, palette);
  drawTag(ctx, `pH = ${curPh.toFixed(2)}`, centerFlaskX, flaskY + flaskH + 10, palette.surface, pinkIntensity > 0.4 ? palette.rose : palette.text, palette.border, 'center');

  // Right: Titration curve
  const plotX = flaskX + flaskW + 46;
  const rect = { x: plotX, y: 26, w: Math.max(150, width - plotX - 24), h: height - 56 };
  const map = drawGridAxes(ctx, rect, 0, 50, 0, 14, palette, { xLabel: 'V NaOH (mL)', yLabel: 'pH' });

  // pH = 7 reference line
  const [, y7] = map.toPx(0, 7);
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(rect.x, y7);
  ctx.lineTo(rect.x + rect.w, y7);
  ctx.stroke();
  ctx.restore();

  drawPlotCurve(ctx, map, (v) => calcTitrationPh(acidType, v), 0, 50, palette.accent, 2.8);
  const [cpx, cpy] = map.toPx(vCur, curPh);
  drawGlowDot(ctx, cpx, cpy, 6, pinkIntensity > 0.4 ? palette.rose : palette.teal);

  return [
    { label: 'Thể tích NaOH', value: `${vCur.toFixed(1)} mL`, tone: 'neutral' },
    { label: 'Độ pH hiện tại', value: curPh.toFixed(2), tone: curPh < 6 ? 'warning' : curPh > 8.2 ? 'danger' : 'success' },
    { label: 'Chỉ thị Phenolphtalein', value: pinkIntensity > 0.5 ? 'Hồng cánh sen' : 'Không màu', tone: 'primary' },
  ];
}

function renderCollisionKinetics(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const temp = numParam(params, 'temp', 360);
  const conc = Math.round(numParam(params, 'conc', 28));
  const catalyst = boolParam(params, 'catalyst', false);

  const boxW = Math.min(width * 0.52, 340);
  const boxH = height - 60;
  const boxX = 24;
  const boxY = 30;

  const ea = catalyst ? 280 : 460;
  const speedBase = Math.sqrt(temp / 300) * 115;

  if (state.kinConc !== conc || !Array.isArray(state.kinMols)) {
    state.kinConc = conc;
    state.kinProducts = 0;
    const mols: Array<{ x: number; y: number; vx: number; vy: number; kind: 'A' | 'B' | 'AB' }> = [];
    for (let i = 0; i < conc; i++) {
      const ang = (i * 2.15) % (Math.PI * 2);
      const sp = speedBase * (0.65 + ((i * 37) % 10) * 0.08);
      mols.push({
        x: 15 + ((i * 59) % Math.max(20, boxW - 30)),
        y: 15 + ((i * 97) % Math.max(20, boxH - 30)),
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        kind: i % 2 === 0 ? 'A' : 'B',
      });
    }
    state.kinMols = mols;
  }

  const mols = state.kinMols as Array<{ x: number; y: number; vx: number; vy: number; kind: 'A' | 'B' | 'AB' }>;
  const tempScale = Math.sqrt(temp / 360);

  if (playing) {
    for (const m of mols) {
      m.x += m.vx * tempScale * dt;
      m.y += m.vy * tempScale * dt;
      if (m.x < 8) { m.x = 8; m.vx = Math.abs(m.vx); }
      if (m.x > boxW - 8) { m.x = boxW - 8; m.vx = -Math.abs(m.vx); }
      if (m.y < 8) { m.y = 8; m.vy = Math.abs(m.vy); }
      if (m.y > boxH - 8) { m.y = boxH - 8; m.vy = -Math.abs(m.vy); }
    }
    // Check collisions A + B -> AB
    for (let i = 0; i < mols.length; i++) {
      for (let j = i + 1; j < mols.length; j++) {
        const a = mols[i];
        const b = mols[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 13) {
          const relSpeed = Math.hypot((a.vx - b.vx) * tempScale, (a.vy - b.vy) * tempScale);
          if ((a.kind === 'A' && b.kind === 'B') || (a.kind === 'B' && b.kind === 'A')) {
            if (relSpeed * 1.9 >= ea) {
              a.kind = 'AB';
              b.kind = 'AB';
              state.kinProducts = ((state.kinProducts as number) || 0) + 1;
            }
          }
          const tvx = a.vx; const tvy = a.vy;
          a.vx = b.vx; a.vy = b.vy;
          b.vx = tvx; b.vy = tvy;
        }
      }
    }
  }

  ctx.save();
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  let countAB = 0;
  for (const m of mols) {
    if (m.kind === 'AB') countAB++;
    ctx.fillStyle = m.kind === 'A' ? palette.blue : m.kind === 'B' ? palette.amber : palette.teal;
    ctx.beginPath();
    ctx.arc(boxX + m.x, boxY + m.y, m.kind === 'AB' ? 6 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Right: Maxwell-Boltzmann Energy distribution with Ea threshold
  const plotX = boxX + boxW + 28;
  const plotW = Math.max(120, width - plotX - 24);
  if (plotW > 95) {
    const rect = { x: plotX, y: 30, w: plotW, h: boxH };
    const map = drawGridAxes(ctx, rect, 0, 10, 0, 1.1, palette, { xLabel: 'Năng lượng E', yLabel: 'Số phân tử' });
    const kT = temp / 260;
    const dist = (E: number) => 1.8 * (E / (kT * kT)) * Math.exp(-E / kT);
    const eaWorld = catalyst ? 3.2 : 5.6;

    // Shade reactive tail
    ctx.save();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.beginPath();
    const [ex0, ey0] = map.toPx(eaWorld, 0);
    ctx.moveTo(ex0, ey0);
    for (let i = 0; i <= 40; i++) {
      const e = eaWorld + ((10 - eaWorld) * i) / 40;
      const [px, py] = map.toPx(e, clamp(dist(e), 0, 1.05));
      ctx.lineTo(px, py);
    }
    const [exEnd] = map.toPx(10, 0);
    ctx.lineTo(exEnd, ey0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.rose;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ex0, rect.y);
    ctx.lineTo(ex0, rect.y + rect.h);
    ctx.stroke();
    ctx.restore();

    drawPlotCurve(ctx, map, dist, 0, 10, palette.accent, 2.5);
    drawTag(ctx, catalyst ? 'Eₐ giảm (Có xúc tác)' : 'Ngưỡng Eₐ', ex0 + 6, rect.y + 12, palette.surface, palette.rose, palette.border);
  }

  const effFrac = Math.exp(-(catalyst ? 3.2 : 5.6) / (temp / 260)) * 100;
  return [
    { label: 'Sản phẩm AB tạo thành', value: `${countAB}/${conc}`, tone: 'success' },
    { label: 'Tỉ lệ phân tử vượt Eₐ', value: `${effFrac.toFixed(1)}%`, tone: 'primary' },
    { label: 'Xúc tác', value: catalyst ? 'Đang bật' : 'Không', tone: catalyst ? 'success' : 'neutral' },
  ];
}

function renderEquilibriumLeChatelier(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const temp = numParam(params, 'temp', 310);
  const press = numParam(params, 'pressure', 1.2);

  // Equilibrium Kp(T) grows strongly with T since endothermic (+57.2 kJ)
  const kp = Math.exp((57200 / 8.314) * (1 / 298 - 1 / temp)) * 0.14;
  // Solve P_NO2^2 / (P - P_NO2) = Kp -> x^2 + Kp*x - Kp*P = 0
  const pNo2 = (-kp + Math.sqrt(kp * kp + 4 * kp * press)) / 2;
  const pN2o4 = Math.max(0.01, press - pNo2);
  const no2Frac = clamp(pNo2 / press, 0, 1);

  // Syringe height inversely proportional to pressure
  const syrX = 48;
  const syrW = Math.min(200, width * 0.34);
  const syrY = 42;
  const maxSyrH = height - 84;
  const curH = clamp((1.3 / press) * maxSyrH * 0.55 + 48, 52, maxSyrH);
  const chamberTop = syrY + maxSyrH - curH;

  ctx.save();
  // Syringe frame
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(syrX, syrY, syrW, maxSyrH);

  // Brown NO2 gas tint inside active chamber
  const brownAlpha = clamp(0.12 + no2Frac * 0.68 * Math.min(1.3, press / 1.5), 0.1, 0.85);
  ctx.fillStyle = `rgba(180, 68, 22, ${brownAlpha})`;
  ctx.fillRect(syrX + 2, chamberTop, syrW - 4, curH - 2);

  // Piston plunger
  ctx.fillStyle = palette.secondary;
  ctx.fillRect(syrX + 2, chamberTop - 12, syrW - 4, 12);
  ctx.fillRect(syrX + syrW * 0.5 - 5, syrY - 12, 10, chamberTop - syrY);

  // Molecules inside chamber
  const totalMols = 28;
  const nNo2Dots = Math.round(no2Frac * totalMols);
  for (let i = 0; i < totalMols; i++) {
    const mx = syrX + 14 + ((Math.sin(time * 2.1 + i * 1.7) * 0.5 + 0.5) * (syrW - 28));
    const my = chamberTop + 14 + ((Math.cos(time * 1.9 + i * 2.3) * 0.5 + 0.5) * (curH - 28));
    if (i < nNo2Dots) {
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = palette.blue;
      ctx.beginPath();
      ctx.arc(mx - 3, my, 4, 0, Math.PI * 2);
      ctx.arc(mx + 3, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Right side: Bar comparison
  const barX = syrX + syrW + 44;
  const barW = Math.max(140, width - barX - 32);
  if (barW > 110) {
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.beginPath();
    ctx.roundRect(barX, 42, barW, maxSyrH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillText('Thành phần cân bằng', barX + 16, 68);

    const drawBar = (y: number, lbl: string, frac: number, col: string) => {
      ctx.fillStyle = palette.secondary;
      ctx.font = '500 12px Inter, system-ui, sans-serif';
      ctx.fillText(`${lbl} (${Math.round(frac * 100)}%)`, barX + 16, y);
      ctx.fillStyle = palette.subtle;
      ctx.fillRect(barX + 16, y + 10, barW - 32, 18);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(barX + 16, y + 10, (barW - 32) * frac, 18, 4);
      ctx.fill();
    };

    drawBar(100, 'N₂O₄ (Không màu)', 1 - no2Frac, palette.blue);
    drawBar(160, 'NO₂ (Nâu đỏ)', no2Frac, '#EA580C');
  }
  ctx.restore();

  return [
    { label: 'Phần mol NO₂ (Nâu đỏ)', value: `${(no2Frac * 100).toFixed(1)}%`, tone: no2Frac > 0.5 ? 'warning' : 'primary' },
    { label: 'Hằng số K_p', value: kp.toFixed(2), tone: 'neutral' },
    { label: 'Chiều dịch chuyển', value: temp > 330 ? 'Thuận (→ NO₂)' : 'Nghịch (→ N₂O₄)', tone: 'success' },
  ];
}

function renderBohrAtom(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const nHighRaw = Math.round(numParam(params, 'nHigh', 3));
  const nLowRaw = Math.round(numParam(params, 'nLow', 2));
  const nLow = Math.min(nLowRaw, nHighRaw - 1);
  const nHigh = Math.max(nHighRaw, nLow + 1);

  const eHigh = -13.6 / (nHigh * nHigh);
  const eLow = -13.6 / (nLow * nLow);
  const deltaE = eHigh - eLow; // eV
  const lambdaNm = 1239.84 / deltaE;
  const isVisible = lambdaNm >= 380 && lambdaNm <= 740;
  const photonColor = isVisible ? wavelengthToHex(lambdaNm) : palette.purple;

  const cx = width * 0.34;
  const cy = height * 0.5;
  const maxR = Math.min(cx - 28, height * 0.42);

  ctx.save();
  // Orbits 1..6
  for (let n = 1; n <= 6; n++) {
    const r = (n / 6) * maxR;
    const isTarget = n === nHigh || n === nLow;
    ctx.strokeStyle = isTarget ? palette.accent : palette.border;
    ctx.lineWidth = isTarget ? 1.8 : 1;
    ctx.setLineDash(isTarget ? [] : [3, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Nucleus
  drawGlowDot(ctx, cx, cy, 8, palette.rose);

  // Electron transition animation (cycle every 2.8s)
  const phase = (time % 2.8) / 2.8;
  const rHigh = (nHigh / 6) * maxR;
  const rLow = (nLow / 6) * maxR;
  const eR = phase < 0.4 ? rHigh : phase < 0.55 ? rHigh + (rLow - rHigh) * ((phase - 0.4) / 0.15) : rLow;
  const eAng = time * 2.5;
  const ex = cx + eR * Math.cos(eAng);
  const ey = cy + eR * Math.sin(eAng);
  drawGlowDot(ctx, ex, ey, 5.5, palette.blue);

  // Emitted photon squiggle traveling out
  if (phase >= 0.48) {
    const travel = (phase - 0.48) / 0.52;
    const px = ex + travel * (width * 0.25);
    const py = ey - travel * 20;
    ctx.strokeStyle = photonColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let s = 0; s <= 24; s++) {
      const lx = px - 24 + s;
      const ly = py + Math.sin(s * 0.9) * 5;
      if (s === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }

  // Right side: Energy levels + visible spectrum bar
  const lvlX = width * 0.64;
  const lvlW = width * 0.3;
  ctx.fillStyle = palette.text;
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('Mức năng lượng Eₙ (eV)', lvlX, 34);

  for (let n = 1; n <= 6; n++) {
    const en = -13.6 / (n * n);
    const py = 54 + ((-en) / 13.6) * (height - 140);
    ctx.strokeStyle = n === nHigh || n === nLow ? photonColor : palette.border;
    ctx.lineWidth = n === nHigh || n === nLow ? 2.5 : 1.3;
    ctx.beginPath();
    ctx.moveTo(lvlX, py);
    ctx.lineTo(lvlX + lvlW - 36, py);
    ctx.stroke();

    ctx.fillStyle = palette.secondary;
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText(`n=${n} (${en.toFixed(2)})`, lvlX + lvlW - 32, py + 4);
  }

  // Emission spectrum bar at bottom right
  const specY = height - 48;
  ctx.fillStyle = '#0B0F17';
  ctx.fillRect(lvlX, specY, lvlW, 22);
  if (isVisible) {
    const pos = clamp((lambdaNm - 380) / (740 - 380), 0, 1) * lvlW;
    ctx.fillStyle = photonColor;
    ctx.fillRect(lvlX + pos - 2, specY, 4, 22);
  }
  ctx.restore();

  return [
    { label: 'Chuyển mức', value: `n=${nHigh} → n=${nLow}`, tone: 'primary' },
    { label: 'Năng lượng photon ΔE', value: `${deltaE.toFixed(2)} eV`, tone: 'neutral' },
    { label: 'Bước sóng λ', value: `${lambdaNm.toFixed(0)} nm`, tone: isVisible ? 'success' : 'warning' },
    { label: 'Vùng quang phổ', value: lambdaNm < 380 ? 'Tử ngoại (Lyman)' : isVisible ? 'Ánh sáng nhìn thấy' : 'Hồng ngoại', tone: 'neutral' },
  ];
}

function renderGalvanicCell(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const znC = numParam(params, 'znConc', 1.0);
  const cuC = numParam(params, 'cuConc', 1.0);
  const saltBridge = boolParam(params, 'saltBridge', true);

  const eCell = saltBridge ? 1.10 - (0.0592 / 2) * Math.log10(znC / cuC) : 0;

  const leftBx = width * 0.12;
  const rightBx = width * 0.58;
  const bw = Math.min(170, width * 0.3);
  const by = height * 0.42;
  const bh = height * 0.46;

  drawBeaker(ctx, leftBx, by, bw, bh, 0.72, 'rgba(148, 163, 184, 0.25)', palette);
  drawBeaker(ctx, rightBx, by, bw, bh, 0.72, `rgba(37, 99, 235, ${clamp(0.18 + cuC * 0.24, 0.15, 0.65)})`, palette);

  const znX = leftBx + bw * 0.38;
  const cuX = rightBx + bw * 0.62;
  const elecTop = by - 28;

  ctx.save();
  // Electrodes
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(znX - 12, elecTop, 24, bh * 0.85);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(cuX - 12, elecTop, 24, bh * 0.85);

  // Wire & Voltmeter
  const vmX = (znX + cuX) * 0.5;
  const vmY = 44;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(znX, elecTop);
  ctx.lineTo(znX, vmY);
  ctx.lineTo(vmX - 38, vmY);
  ctx.moveTo(vmX + 38, vmY);
  ctx.lineTo(cuX, vmY);
  ctx.lineTo(cuX, elecTop);
  ctx.stroke();

  // Voltmeter box
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = saltBridge ? palette.teal : palette.rose;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(vmX - 40, vmY - 18, 80, 36, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = saltBridge ? palette.teal : palette.rose;
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${eCell.toFixed(2)} V`, vmX, vmY);

  // Electron flow animation
  if (saltBridge) {
    for (let i = 0; i < 6; i++) {
      const f = ((i / 6) + time * 0.35) % 1;
      const ex = znX + (cuX - znX) * f;
      if (Math.abs(ex - vmX) > 42) {
        drawGlowDot(ctx, ex, vmY, 4, palette.amber);
      }
    }
    // Salt bridge U-tube
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftBx + bw * 0.78, by + bh * 0.38);
    ctx.lineTo(leftBx + bw * 0.78, by - 16);
    ctx.lineTo(rightBx + bw * 0.22, by - 16);
    ctx.lineTo(rightBx + bw * 0.22, by + bh * 0.38);
    ctx.stroke();
    ctx.strokeStyle = palette.subtle;
    ctx.lineWidth = 9;
    ctx.stroke();
  }

  drawTag(ctx, 'Anode Zn (-): Zn → Zn²⁺ + 2e⁻', leftBx + bw * 0.5, by + bh + 8, palette.surface, palette.text, palette.border, 'center');
  drawTag(ctx, 'Cathode Cu (+): Cu²⁺ + 2e⁻ → Cu', rightBx + bw * 0.5, by + bh + 8, palette.surface, palette.amber, palette.border, 'center');
  ctx.restore();

  return [
    { label: 'Suất điện động E_pin', value: `${eCell.toFixed(3)} V`, tone: saltBridge ? 'success' : 'danger' },
    { label: 'Chiều dòng electron', value: saltBridge ? 'Zn → Cu' : 'Ngắt mạch', tone: 'primary' },
    { label: 'Cầu muối', value: saltBridge ? 'Đóng mạch ion' : 'Đã rút', tone: saltBridge ? 'success' : 'warning' },
  ];
}

function renderBondingPolarity(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const chiA = numParam(params, 'chiA', 2.2);
  const chiB = numParam(params, 'chiB', 3.2);
  const diff = Math.abs(chiB - chiA);
  const signedShift = clamp((chiB - chiA) / 3.0, -1, 1);

  const bondType = diff < 0.4 ? 'Cộng hóa trị không cực' : diff <= 1.7 ? 'Cộng hóa trị phân cực' : 'Liên kết Ion';

  const cy = height * 0.5;
  const ax = width * 0.35;
  const bx = width * 0.65;
  const midX = (ax + bx) * 0.5;

  ctx.save();
  // Electron cloud shifted toward higher chi
  const cloudCenter = midX + signedShift * (bx - ax) * 0.44;
  const grad = ctx.createRadialGradient(cloudCenter, cy, 12, midX, cy, width * 0.32);
  grad.addColorStop(0, palette.isDark ? 'rgba(56, 189, 248, 0.55)' : 'rgba(37, 99, 235, 0.42)');
  grad.addColorStop(0.55, palette.isDark ? 'rgba(56, 189, 248, 0.18)' : 'rgba(37, 99, 235, 0.15)');
  grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(midX + signedShift * 26, cy, (bx - ax) * 0.85, 90, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shared / transferred electron pair orbiting
  const eCenter = midX + signedShift * (bx - ax) * 0.45;
  const orbR = diff > 1.7 ? 24 : 42;
  for (let i = 0; i < 2; i++) {
    const ang = time * 3.0 + i * Math.PI;
    const ex = eCenter + Math.cos(ang) * orbR;
    const ey = cy + Math.sin(ang) * 26;
    drawGlowDot(ctx, ex, ey, 5, palette.amber);
  }

  // Nuclei A and B
  drawGlowDot(ctx, ax, cy, 20, palette.teal);
  drawGlowDot(ctx, bx, cy, 20, palette.rose);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 14px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`A`, ax, cy);
  ctx.fillText(`B`, bx, cy);

  // Partial charges
  if (diff >= 0.35) {
    const labelA = diff > 1.7 ? (chiA < chiB ? '+1' : '-1') : (chiA < chiB ? 'δ+' : 'δ-');
    const labelB = diff > 1.7 ? (chiB > chiA ? '-1' : '+1') : (chiB > chiA ? 'δ-' : 'δ+');
    drawTag(ctx, labelA, ax, cy - 48, palette.surface, palette.text, palette.border, 'center');
    drawTag(ctx, labelB, bx, cy - 48, palette.surface, palette.text, palette.border, 'center');

    // Dipole arrow pointing toward more electronegative atom
    const fromX = chiB > chiA ? ax + 24 : bx - 24;
    const toX = chiB > chiA ? bx - 24 : ax + 24;
    drawArrow(ctx, fromX, cy + 56, toX, cy + 56, palette.accent, 2.5, 9, 'Moment lưỡng cực');
  }
  ctx.restore();

  return [
    { label: 'Hiệu độ âm điện Δχ', value: diff.toFixed(2), tone: 'primary' },
    { label: 'Loại liên kết', value: bondType, tone: diff > 1.7 ? 'danger' : diff >= 0.4 ? 'warning' : 'success' },
  ];
}

function renderPhaseDiagram(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time, pointer, state } = sim;
  const tParam = numParam(params, 'temp', 35);
  const pParam = numParam(params, 'press', 1.0);

  if (state.phT !== tParam || state.phP !== pParam) {
    state.phT = tParam;
    state.phP = pParam;
    state.curT = tParam;
    state.curP = pParam;
  }

  const leftRect = { x: 32, y: 28, w: width * 0.56, h: height - 56 };
  const map = drawGridAxes(ctx, leftRect, -50, 230, 0, 4.2, palette, { xLabel: 'T (°C)', yLabel: 'P (atm)' });

  if (pointer.clicked && pointer.inside && pointer.x < leftRect.x + leftRect.w) {
    const [wt, wp] = map.toWorld(pointer.x, pointer.y);
    state.curT = clamp(wt, -45, 225);
    state.curP = clamp(wp, 0.05, 4.0);
  }
  const T = (state.curT as number) ?? tParam;
  const P = (state.curP as number) ?? pParam;

  // Phase boundary curves (Triple point at T=0.01°C, P=0.55 atm scaled for demo clarity)
  const tTriple = 5;
  const pTriple = 0.55;
  const subBoundary = (t: number) => pTriple * Math.exp(0.045 * (t - tTriple));
  const vapBoundary = (t: number) => pTriple * Math.exp(0.0155 * (t - tTriple));
  const meltTemp = (p: number) => tTriple + (p - pTriple) * 3.5;

  drawPlotCurve(ctx, map, subBoundary, -50, tTriple, palette.purple, 2.4);
  drawPlotCurve(ctx, map, vapBoundary, tTriple, 175, palette.blue, 2.4);
  // Fusion curve
  ctx.save();
  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const [m0x, m0y] = map.toPx(tTriple, pTriple);
  const [m1x, m1y] = map.toPx(meltTemp(4.1), 4.1);
  ctx.moveTo(m0x, m0y);
  ctx.lineTo(m1x, m1y);
  ctx.stroke();

  // Region labels
  const [sx, sy] = map.toPx(-22, 2.6);
  const [lx, ly] = map.toPx(65, 2.7);
  const [gx, gy] = map.toPx(135, 0.65);
  drawTag(ctx, 'RẮN', sx, sy, palette.surface, palette.purple, palette.border, 'center');
  drawTag(ctx, 'LỎNG', lx, ly, palette.surface, palette.teal, palette.border, 'center');
  drawTag(ctx, 'KHÍ', gx, gy, palette.surface, palette.blue, palette.border, 'center');
  ctx.restore();

  let phase = 'Khí';
  if (T < tTriple && P >= subBoundary(T)) phase = 'Rắn';
  else if (T >= tTriple && T < meltTemp(P) && P >= pTriple) phase = 'Rắn';
  else if (T >= meltTemp(P) && P >= vapBoundary(T) && T <= 175) phase = 'Lỏng';
  else if (T > 175 && P > 3.2) phase = 'Siêu tới hạn';

  const [ptx, pty] = map.toPx(T, P);
  drawGlowDot(ctx, ptx, pty, 6.5, palette.rose);

  // Right: Microscopic particle box
  const boxX = leftRect.x + leftRect.w + 24;
  const boxW = Math.max(100, width - boxX - 24);
  const boxY = 48;
  const boxH = height - 96;
  if (boxW > 85) {
    ctx.save();
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillText(`Vi mô: Thể ${phase}`, boxX + 12, boxY + 22);

    const n = 24;
    for (let i = 0; i < n; i++) {
      let mx = 0, my = 0;
      if (phase === 'Rắn') {
        const col = i % 6;
        const row = Math.floor(i / 6);
        mx = boxX + 24 + col * ((boxW - 48) / 5) + Math.sin(time * 18 + i) * 1.6;
        my = boxY + boxH - 95 + row * 20 + Math.cos(time * 18 + i * 2) * 1.6;
      } else if (phase === 'Lỏng') {
        mx = boxX + 18 + ((Math.sin(time * 2.5 + i * 1.9) * 0.5 + 0.5) * (boxW - 36));
        my = boxY + boxH - 18 - ((Math.cos(time * 2.1 + i * 2.7) * 0.5 + 0.5) * (boxH * 0.42));
      } else {
        mx = boxX + 16 + ((Math.sin(time * 4.5 + i * 1.3) * 0.5 + 0.5) * (boxW - 32));
        my = boxY + 38 + ((Math.cos(time * 4.2 + i * 2.1) * 0.5 + 0.5) * (boxH - 54));
      }
      ctx.fillStyle = phase === 'Rắn' ? palette.purple : phase === 'Lỏng' ? palette.teal : palette.blue;
      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return [
    { label: 'Trạng thái vật chất', value: `Thể ${phase}`, tone: 'primary' },
    { label: 'Nhiệt độ / Áp suất', value: `${T.toFixed(0)}°C · ${P.toFixed(2)} atm`, tone: 'neutral' },
  ];
}

function renderEnthalpy(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const deltaH = numParam(params, 'deltaH', -50);
  const ea = numParam(params, 'ea', 65);
  const catalyst = boolParam(params, 'catalyst', false);

  const effEa = catalyst ? ea * 0.58 : ea;
  const reactE = 100;
  const prodE = reactE + deltaH;
  const peakE = Math.max(reactE, prodE) + effEa;

  const rect = { x: 32, y: 28, w: width * 0.64, h: height - 56 };
  const map = drawGridAxes(ctx, rect, 0, 10, 0, 240, palette, { xLabel: 'Tiến trình phản ứng', yLabel: 'Thế năng (kJ)' });

  const evalEnergy = (x: number) => {
    if (x < 2) return reactE;
    if (x > 8) return prodE;
    const u = (x - 2) / 6;
    const base = reactE + (prodE - reactE) * (3 * u * u - 2 * u * u * u);
    const bump = (peakE - Math.max(reactE, prodE) * 0.5 - Math.min(reactE, prodE) * 0.5) * Math.pow(Math.sin(Math.PI * u), 2);
    return base + bump;
  };

  if (catalyst) {
    const noCatPeak = Math.max(reactE, prodE) + ea;
    const evalNoCat = (x: number) => {
      if (x < 2) return reactE;
      if (x > 8) return prodE;
      const u = (x - 2) / 6;
      const base = reactE + (prodE - reactE) * (3 * u * u - 2 * u * u * u);
      const bump = (noCatPeak - Math.max(reactE, prodE) * 0.5 - Math.min(reactE, prodE) * 0.5) * Math.pow(Math.sin(Math.PI * u), 2);
      return base + bump;
    };
    drawPlotCurve(ctx, map, evalNoCat, 0, 10, palette.secondary, 1.8, true);
  }

  drawPlotCurve(ctx, map, evalEnergy, 0, 10, palette.accent, 3.0);

  // Moving ball along reaction coordinate
  const prog = (time * 1.8) % 10;
  const [bpx, bpy] = map.toPx(prog, evalEnergy(prog));
  drawGlowDot(ctx, bpx, bpy, 6, deltaH < 0 ? palette.rose : palette.blue);

  // Right side: Calorimeter Thermometer
  const tx = rect.x + rect.w + 46;
  const ty = 52;
  const th = height - 110;
  if (tx + 36 < width) {
    const tempRatio = clamp(0.5 - deltaH / 200, 0.12, 0.92);
    const thermCol = deltaH < 0 ? palette.rose : deltaH > 0 ? palette.blue : palette.teal;
    ctx.save();
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tx, ty, 20, th, 10);
    ctx.fill();
    ctx.stroke();

    const fillH = tempRatio * (th - 12);
    ctx.fillStyle = thermCol;
    ctx.beginPath();
    ctx.roundRect(tx + 3, ty + th - 6 - fillH, 14, fillH, 6);
    ctx.fill();
    drawGlowDot(ctx, tx + 10, ty + th + 6, 14, thermCol);
    drawTag(ctx, deltaH < 0 ? 'Tỏa nhiệt' : 'Thu nhiệt', tx + 10, ty - 24, palette.surface, thermCol, palette.border, 'center');
    ctx.restore();
  }

  return [
    { label: 'Biến thiên ΔH', value: `${deltaH > 0 ? '+' : ''}${deltaH} kJ`, tone: deltaH < 0 ? 'danger' : 'primary' },
    { label: 'Hàng rào Eₐ', value: `${effEa.toFixed(0)} kJ`, tone: catalyst ? 'success' : 'warning' },
    { label: 'Phân loại', value: deltaH < 0 ? 'Tỏa nhiệt (Nóng lên)' : deltaH > 0 ? 'Thu nhiệt (Lạnh đi)' : 'Cân bằng nhiệt', tone: 'neutral' },
  ];
}

function renderRadioactiveDecay(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const halfLife = numParam(params, 'halfLife', 3.5);
  const isotope = strParam(params, 'isotope', 'c14');
  const totalNuclei = 200;

  if (state.radHL !== halfLife || state.radIso !== isotope || !Array.isArray(state.radDecayTimes)) {
    state.radHL = halfLife;
    state.radIso = isotope;
    state.radElapsed = 0;
    const lambda = Math.LN2 / halfLife;
    const decayTimes: number[] = [];
    for (let i = 0; i < totalNuclei; i++) {
      // Deterministic quasi-random seed per nucleus so it behaves consistently
      const u = clamp(((Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1 + 1) % 1, 0.002, 0.998);
      decayTimes.push(-Math.log(u) / lambda);
    }
    state.radDecayTimes = decayTimes;
  }

  if (playing) {
    state.radElapsed = ((state.radElapsed as number) || 0) + dt;
  }
  const elapsed = (state.radElapsed as number) || 0;
  const decayTimes = state.radDecayTimes as number[];

  // Left: 20x10 Grid of nuclei
  const cols = 20;
  const rows = 10;
  const gridX = 24;
  const gridY = 38;
  const gridW = Math.min(width * 0.48, 330);
  const cellS = Math.min(gridW / cols, (height - 80) / rows);
  let remaining = 0;

  ctx.save();
  for (let i = 0; i < totalNuclei; i++) {
    const alive = elapsed < decayTimes[i];
    if (alive) remaining++;
    const c = i % cols;
    const r = Math.floor(i / cols);
    const cx = gridX + c * cellS + cellS * 0.5;
    const cy = gridY + r * cellS + cellS * 0.5;
    ctx.fillStyle = alive ? palette.teal : palette.border;
    ctx.beginPath();
    ctx.arc(cx, cy, cellS * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawTag(ctx, `Còn lại: ${remaining}/${totalNuclei} hạt nhân mẹ`, gridX, gridY + rows * cellS + 10, palette.surface, palette.teal, palette.border);

  // Right: Decay curve N(t)
  const plotX = gridX + cols * cellS + 32;
  const rect = { x: plotX, y: 28, w: Math.max(130, width - plotX - 24), h: height - 60 };
  const maxT = halfLife * 4;
  const map = drawGridAxes(ctx, rect, 0, maxT, 0, 210, palette, { xLabel: 'Thời gian (s)', yLabel: 'Số hạt N(t)' });
  drawPlotCurve(ctx, map, (t) => totalNuclei * Math.pow(0.5, t / halfLife), 0, maxT, palette.accent, 2.6);

  const [cpx, cpy] = map.toPx(Math.min(elapsed, maxT), remaining);
  drawGlowDot(ctx, cpx, cpy, 6, palette.rose);

  return [
    { label: 'Số hạt nhân còn lại', value: `${remaining} (${((remaining / totalNuclei) * 100).toFixed(0)}%)`, tone: 'primary' },
    { label: 'Số chu kỳ đã qua', value: `${(elapsed / halfLife).toFixed(2)} T₁/₂`, tone: 'success' },
    { label: 'Thời gian trôi qua', value: `${elapsed.toFixed(1)} s`, tone: 'neutral' },
  ];
}

function renderMolecularVsepr(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const shape = strParam(params, 'shape', 'ax4');
  const spin = boolParam(params, 'spin', true);
  const showLobes = boolParam(params, 'showLobes', true);

  const yaw = spin ? time * 0.75 : 0.45;
  const pitch = 0.34;
  const cx = width * 0.5;
  const cy = height * 0.52;
  const scale = Math.min(width, height) * 0.25;

  const presets: Record<
    string,
    {
      name: string;
      angle: string;
      bonds: Array<[number, number, number]>;
      lones: Array<[number, number, number]>;
      centerLabel: string;
      ligandLabel: string;
    }
  > = {
    ax2: {
      name: 'Thẳng (CO₂)',
      angle: '180°',
      centerLabel: 'C',
      ligandLabel: 'O',
      bonds: [[-1, 0, 0], [1, 0, 0]],
      lones: [],
    },
    ax3: {
      name: 'Tam giác phẳng (BF₃)',
      angle: '120°',
      centerLabel: 'B',
      ligandLabel: 'F',
      bonds: [
        [0, -1, 0],
        [Math.cos(Math.PI / 6), 0.5, 0],
        [-Math.cos(Math.PI / 6), 0.5, 0],
      ],
      lones: [],
    },
    ax4: {
      name: 'Tứ diện đều (CH₄)',
      angle: '109.5°',
      centerLabel: 'C',
      ligandLabel: 'H',
      bonds: [
        [0, -1, 0],
        [0.94, 0.33, 0],
        [-0.47, 0.33, 0.81],
        [-0.47, 0.33, -0.81],
      ],
      lones: [],
    },
    ax3e: {
      name: 'Chóp tam giác (NH₃)',
      angle: '107°',
      centerLabel: 'N',
      ligandLabel: 'H',
      bonds: [
        [0.93, 0.36, 0],
        [-0.46, 0.36, 0.80],
        [-0.46, 0.36, -0.80],
      ],
      lones: [[0, -0.95, 0]],
    },
    ax2e2: {
      name: 'Gấp khúc (H₂O)',
      angle: '104.5°',
      centerLabel: 'O',
      ligandLabel: 'H',
      bonds: [
        [0.79, 0.61, 0],
        [-0.79, 0.61, 0],
      ],
      lones: [
        [0, -0.68, 0.72],
        [0, -0.68, -0.72],
      ],
    },
  };

  const spec = presets[shape] ?? presets.ax4;
  const project = (v: [number, number, number]) => {
    const x1 = v[0] * Math.cos(yaw) - v[2] * Math.sin(yaw);
    const z1 = v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw);
    const y2 = v[1] * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = v[1] * Math.sin(pitch) + z1 * Math.cos(pitch);
    return { px: cx + x1 * scale, py: cy + y2 * scale, z: z2 };
  };

  type DrawNode = { z: number; kind: 'bond' | 'lone'; x: number; y: number };
  const items: DrawNode[] = [];
  spec.bonds.forEach((v) => {
    const p = project(v);
    items.push({ z: p.z, kind: 'bond', x: p.px, y: p.py });
  });
  if (showLobes) {
    spec.lones.forEach((v) => {
      const p = project(v);
      items.push({ z: p.z, kind: 'lone', x: p.px, y: p.py });
    });
  }
  items.sort((a, b) => a.z - b.z);

  ctx.save();
  const drawHalf = (filterBack: boolean) => {
    for (const item of items) {
      if ((item.z < 0) !== filterBack) continue;
      if (item.kind === 'bond') {
        ctx.strokeStyle = palette.axis;
        ctx.lineWidth = Math.max(4, 7 + item.z * 2);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(item.x, item.y);
        ctx.stroke();

        const r = Math.max(13, 18 + item.z * 4);
        ctx.fillStyle = palette.blue;
        ctx.beginPath();
        ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(spec.ligandLabel, item.x, item.y);
      } else {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
        ctx.strokeStyle = palette.amber;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse((cx + item.x) / 2, (cy + item.y) / 2, 22, 14, Math.atan2(item.y - cy, item.x - cx), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = palette.amber;
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('•• e⁻', item.x, item.y);
      }
    }
  };

  drawHalf(true);
  // Central atom
  ctx.fillStyle = palette.rose;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.centerLabel, cx, cy);
  drawHalf(false);

  drawTag(ctx, `${spec.name} · Góc ${spec.angle}`, 20, 18, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Hình học VSEPR', value: spec.name, tone: 'primary' },
    { label: 'Góc liên kết', value: spec.angle, tone: 'success' },
    { label: 'Cặp e tự do', value: `${spec.lones.length} cặp`, tone: spec.lones.length ? 'warning' : 'neutral' },
  ];
}

function renderElectrolysis(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const electrolyte = strParam(params, 'electrolyte', 'cuso4');
  const current = numParam(params, 'current', 5.0);
  const voltage = numParam(params, 'voltage', 6.0);

  const bx = width * 0.22;
  const by = 64;
  const bw = width * 0.56;
  const bh = height - 102;
  const isCu = electrolyte === 'cuso4';

  ctx.save();
  // Wire & DC power supply at top
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.24, by + 16);
  ctx.lineTo(bx + bw * 0.24, 24);
  ctx.lineTo(bx + bw * 0.76, 24);
  ctx.lineTo(bx + bw * 0.76, by + 16);
  ctx.stroke();

  drawTag(ctx, `Nguồn DC ${voltage.toFixed(1)}V · ${current.toFixed(1)}A`, width / 2, 12, palette.surface, palette.accent, palette.accent, 'center');

  // Solution beaker
  drawBeaker(ctx, bx, by, bw, bh, 0.78, isCu ? 'rgba(59, 130, 246, 0.22)' : 'rgba(52, 211, 153, 0.16)', palette);

  // Cathode (-) left & Anode (+) right
  const cathX = bx + bw * 0.24;
  const anodX = bx + bw * 0.76;
  const elecY = by + 16;
  const elecH = bh * 0.72;
  const coatThickness = isCu ? clamp((time * current) / 35, 1, 7) : 0;

  ctx.fillStyle = '#475569';
  ctx.fillRect(cathX - 8, elecY, 16, elecH);
  if (isCu) {
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = coatThickness;
    ctx.strokeRect(cathX - 8, elecY + elecH * 0.28, 16, elecH * 0.72);
  }
  ctx.fillStyle = '#64748B';
  ctx.fillRect(anodX - 8, elecY, 16, elecH);

  // Migrating ions
  for (let i = 0; i < 10; i++) {
    const phase = ((time * (0.2 + current * 0.04) + i * 0.23) % 1);
    const yIon = by + bh * (0.35 + ((i * 19) % 55) / 100);
    const catX = anodX - 24 - phase * (anodX - cathX - 48);
    drawGlowDot(ctx, catX, yIon, 5, isCu ? palette.blue : palette.amber);
    const anX = cathX + 24 + phase * (anodX - cathX - 48);
    drawGlowDot(ctx, anX, yIon + 10, 4.5, palette.teal);
  }

  // Gas bubbles
  for (let i = 0; i < 8; i++) {
    const rise = ((time * (0.5 + current * 0.08) + i * 0.31) % 1);
    const bubbleY = elecY + elecH - rise * (elecH * 0.85);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(anodX + 10 + (i % 3) * 4, bubbleY, 3.5, 0, Math.PI * 2);
    if (!isCu) {
      ctx.arc(cathX - 10 - (i % 3) * 4, bubbleY, 3.2, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  ctx.fillStyle = palette.text;
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isCu ? 'Catot (-) · Bám Cu' : 'Catot (-) · Khí H₂', cathX, by + bh + 16);
  ctx.fillText(isCu ? 'Anot (+) · Khí O₂' : 'Anot (+) · Khí Cl₂', anodX, by + bh + 16);
  ctx.restore();

  const molarMass = isCu ? 63.5 / 2 : 2.0 / 2;
  const massGrams = (molarMass * current * Math.min(time, 3600)) / 96485;

  return [
    { label: isCu ? 'Đồng kết tủa (m)' : 'Hydro thu được', value: `${(massGrams * 1000).toFixed(2)} mg`, tone: 'primary' },
    { label: 'Điện lượng Q = I·t', value: `${(current * time).toFixed(1)} C`, tone: 'success' },
    { label: 'Sản phẩm 2 cực', value: isCu ? 'Cu (s) + O₂ (g)' : 'H₂ (g) + Cl₂ (g)', tone: 'neutral' },
  ];
}

export function renderChemistrySim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'chem-ideal-gas':
      return renderIdealGas(sim);
    case 'chem-acid-base-titration':
      return renderTitration(sim);
    case 'chem-collision-kinetics':
      return renderCollisionKinetics(sim);
    case 'chem-equilibrium-lechatelier':
      return renderEquilibriumLeChatelier(sim);
    case 'chem-bohr-atom':
      return renderBohrAtom(sim);
    case 'chem-galvanic-cell':
      return renderGalvanicCell(sim);
    case 'chem-bonding-polarity':
      return renderBondingPolarity(sim);
    case 'chem-phase-diagram':
      return renderPhaseDiagram(sim);
    case 'chem-enthalpy-energy':
      return renderEnthalpy(sim);
    case 'chem-radioactive-decay':
      return renderRadioactiveDecay(sim);
    case 'chem-molecular-vsepr':
      return renderMolecularVsepr(sim);
    case 'chem-electrolysis':
      return renderElectrolysis(sim);
    default:
      return [];
  }
}
