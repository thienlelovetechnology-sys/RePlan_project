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

function renderOsmosis(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const extConc = numParam(params, 'extConc', 0.9);
  const cellType = strParam(params, 'cellType', 'animal');

  const internalConc = 0.9;
  const diff = internalConc - extConc; // >0 means water enters (hypotonic), <0 means water leaves (hypertonic)
  const tonicity = Math.abs(diff) < 0.15 ? 'Đẳng trương' : diff > 0 ? 'Nhược trương' : 'Ưu trương';

  const cx = width * 0.45;
  const cy = height * 0.52;

  ctx.save();
  // Surrounding solution tint
  ctx.fillStyle = palette.isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(56, 189, 248, 0.12)';
  ctx.fillRect(20, 20, width - 40, height - 40);
  ctx.strokeStyle = palette.border;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Solute particles outside
  const soluteCount = Math.round(extConc * 22);
  ctx.fillStyle = palette.amber;
  for (let i = 0; i < soluteCount; i++) {
    const ang = i * 1.9 + time * 0.4;
    const rad = 118 + ((i * 37) % 130);
    const sx = cx + Math.cos(ang) * rad * 1.35;
    const sy = cy + Math.sin(ang) * rad * 0.72;
    if (sx > 28 && sx < width - 28 && sy > 28 && sy < height - 28) {
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Water flow arrows across membrane
  const flowCount = Math.max(1, Math.round(Math.abs(diff) * 4));
  const netDir = diff > 0.1 ? 'in' : diff < -0.1 ? 'out' : 'bal';
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI * 2 * i) / 6;
    const rOuter = 114;
    const rInner = 64;
    const pulse = ((time * 1.2 + i * 0.2) % 1);
    if (netDir === 'in' || (netDir === 'bal' && i % 2 === 0)) {
      const r1 = rOuter - pulse * 26;
      drawArrow(
        ctx,
        cx + Math.cos(ang) * r1,
        cy + Math.sin(ang) * r1,
        cx + Math.cos(ang) * (r1 - 24),
        cy + Math.sin(ang) * (r1 - 24),
        palette.blue,
        2,
        7
      );
    } else {
      const r1 = rInner + pulse * 26;
      drawArrow(
        ctx,
        cx + Math.cos(ang) * r1,
        cy + Math.sin(ang) * r1,
        cx + Math.cos(ang) * (r1 + 24),
        cy + Math.sin(ang) * (r1 + 24),
        palette.blue,
        2,
        7
      );
    }
    if (i >= flowCount && netDir !== 'bal') continue;
  }

  if (cellType === 'plant') {
    // Rigid rectangular cellulose wall
    ctx.strokeStyle = palette.teal;
    ctx.lineWidth = 6;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.beginPath();
    ctx.roundRect(cx - 85, cy - 65, 170, 130, 18);
    ctx.fill();
    ctx.stroke();

    // Inner plasma membrane shrinks if hypertonic (plasmolysis)
    const shrink = clamp(-diff * 18, -6, 30);
    ctx.fillStyle = palette.isDark ? 'rgba(52, 211, 153, 0.35)' : 'rgba(16, 185, 129, 0.28)';
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - 78 + shrink, cy - 58 + shrink * 0.7, 156 - shrink * 2, 116 - shrink * 1.4, 24);
    ctx.fill();
    ctx.stroke();
  } else {
    // Animal red blood cell
    const scale = clamp(1 + diff * 0.26, 0.62, 1.38);
    const rx = 74 * scale;
    const ry = 66 * scale;
    const isCrenated = extConc > 1.35;
    const isLysed = extConc < 0.2;

    ctx.fillStyle = palette.isDark ? 'rgba(244, 63, 94, 0.35)' : 'rgba(225, 29, 72, 0.24)';
    ctx.strokeStyle = palette.rose;
    ctx.lineWidth = 2.6;
    if (isLysed) ctx.setLineDash([7, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (Math.PI * 2 * i) / 60;
      const wobble = isCrenated ? 1 + 0.14 * Math.sin(a * 12) : 1;
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const stateMsg =
    cellType === 'plant'
      ? extConc > 1.3
        ? 'Co nguyên sinh (Màng co rút khỏi thành)'
        : extConc < 0.6
        ? 'Trương nước tối đa (Thành giữ vững)'
        : 'Trạng thái bình thường'
      : extConc < 0.2
      ? 'Có nguy cơ vỡ hồng cầu (Tan máu)!'
      : extConc > 1.35
      ? 'Hồng cầu teo nhăn do mất nước'
      : 'Hồng cầu đĩa lõm bình thường';

  drawTag(ctx, stateMsg, cx, 34, palette.surface, palette.text, palette.border, 'center');
  ctx.restore();

  return [
    { label: 'Môi trường ngoài', value: tonicity, tone: tonicity === 'Đẳng trương' ? 'success' : 'warning' },
    { label: 'Chiều nước ròng', value: netDir === 'in' ? 'Đi vào tế bào' : netDir === 'out' ? 'Đi ra ngoài' : 'Cân bằng', tone: 'primary' },
    { label: 'Nồng độ nội bào', value: `${internalConc.toFixed(1)}%`, tone: 'neutral' },
  ];
}

function renderEnzymeKinetics(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const sub = numParam(params, 'substrate', 45);
  const temp = numParam(params, 'temp', 37);
  const ph = numParam(params, 'ph', 7.0);

  // Activity factor from T and pH
  const tempFactor = temp <= 37 ? Math.exp(-Math.pow((temp - 37) / 18, 2)) : Math.max(0, 1 - Math.pow((temp - 37) / 17, 2));
  const phFactor = Math.exp(-Math.pow((ph - 7.0) / 2.3, 2));
  const activity = clamp(tempFactor * phFactor, 0, 1);
  const km = 25;
  const vmax = 100 * activity;
  const rate = (vmax * sub) / (km + sub);
  const isDenatured = activity < 0.18;

  // Left: Lock-and-key animation
  const boxX = 24;
  const boxY = 30;
  const boxW = Math.min(width * 0.48, 320);
  const boxH = height - 60;

  ctx.save();
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  // Enzyme Pac-Man shape at center
  const ecx = boxX + boxW * 0.5;
  const ecy = boxY + boxH * 0.55;
  const warp = isDenatured ? 0.48 : (1 - activity) * 0.25;
  ctx.fillStyle = isDenatured ? palette.secondary : palette.accent;
  ctx.beginPath();
  ctx.arc(ecx, ecy, 38, 0.45 + warp, Math.PI * 2 - 0.45 - warp);
  ctx.lineTo(ecx, ecy);
  ctx.closePath();
  ctx.fill();

  // Moving substrates and products
  const nSub = Math.round(sub / 5);
  for (let i = 0; i < nSub; i++) {
    const prog = (time * (0.35 + activity * 0.85) + i * 0.37) % 2;
    const angle = i * 1.7;
    if (prog < 1 && !isDenatured) {
      const sx = boxX + 30 + prog * (ecx - boxX - 35);
      const sy = ecy + Math.sin(angle + time) * (1 - prog) * (boxH * 0.32);
      ctx.fillStyle = palette.amber;
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const px = ecx + (prog - (isDenatured ? 0 : 1)) * (boxW * 0.42);
      const py = ecy + Math.cos(angle + time) * (boxH * 0.28);
      ctx.fillStyle = isDenatured ? palette.amber : palette.teal;
      ctx.beginPath();
      ctx.arc(clamp(px, boxX + 14, boxX + boxW - 14), clamp(py, boxY + 24, boxY + boxH - 14), 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawTag(ctx, isDenatured ? 'Enzyme bị biến tính!' : 'Trung tâm hoạt động bình thường', ecx, boxY + 12, palette.surface, isDenatured ? palette.rose : palette.teal, palette.border, 'center');
  ctx.restore();

  // Right: Michaelis-Menten curve
  const plotX = boxX + boxW + 32;
  const rect = { x: plotX, y: 30, w: Math.max(130, width - plotX - 24), h: boxH };
  const map = drawGridAxes(ctx, rect, 0, 105, 0, 105, palette, { xLabel: 'Cơ chất [S] (mM)', yLabel: 'Tốc độ V (%)' });
  drawPlotCurve(ctx, map, (s) => (100 * s) / (km + s), 0, 105, palette.border, 1.8, true);
  drawPlotCurve(ctx, map, (s) => (vmax * s) / (km + s), 0, 105, palette.accent, 2.8);
  const [cpx, cpy] = map.toPx(sub, rate);
  drawGlowDot(ctx, cpx, cpy, 6, isDenatured ? palette.rose : palette.teal);

  return [
    { label: 'Tốc độ phản ứng V', value: `${rate.toFixed(1)}%`, tone: isDenatured ? 'danger' : 'success' },
    { label: 'Hoạt tính Enzyme', value: `${Math.round(activity * 100)}%`, tone: 'primary' },
    { label: 'Trạng thái', value: isDenatured ? 'Biến tính' : 'Hoạt động tốt', tone: isDenatured ? 'danger' : 'neutral' },
  ];
}

function renderPhotosynthesis(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const light = numParam(params, 'light', 65);
  const co2 = numParam(params, 'co2', 0.05);
  const spectrum = strParam(params, 'spectrum', 'white');

  const specFactor = spectrum === 'redblue' ? 1.15 : spectrum === 'green' ? 0.22 : 1.0;
  const lightRate = (100 * light) / (25 + light);
  const co2Rate = (100 * co2) / (0.03 + co2);
  const rate = Math.min(lightRate, co2Rate) * specFactor;

  const limitFactor =
    spectrum === 'green'
      ? 'Phổ xanh lục bị diệp lục phản xạ'
      : lightRate < co2Rate - 4
      ? 'Giới hạn bởi Ánh sáng'
      : co2Rate < lightRate - 4
      ? 'Giới hạn bởi nồng độ CO₂'
      : 'Cân bằng tốt';

  // Left: Aquatic leaf + light rays + O2 bubbles
  const tankX = 28;
  const tankY = 34;
  const tankW = Math.min(width * 0.45, 300);
  const tankH = height - 68;

  ctx.save();
  ctx.fillStyle = palette.isDark ? 'rgba(14, 116, 144, 0.18)' : 'rgba(186, 230, 253, 0.35)';
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(tankX, tankY, tankW, tankH, 10);
  ctx.fill();
  ctx.stroke();

  // Light beam from top left
  if (light > 2) {
    const beamCol = spectrum === 'green' ? 'rgba(34, 197, 94, 0.26)' : spectrum === 'redblue' ? 'rgba(217, 70, 239, 0.24)' : 'rgba(250, 204, 21, 0.24)';
    ctx.fillStyle = beamCol;
    ctx.globalAlpha = clamp(light / 100, 0.15, 0.9);
    ctx.beginPath();
    ctx.moveTo(tankX + 20, tankY);
    ctx.lineTo(tankX + 90, tankY);
    ctx.lineTo(tankX + tankW - 20, tankY + tankH - 30);
    ctx.lineTo(tankX + 35, tankY + tankH - 30);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Leaf stem
  const leafX = tankX + tankW * 0.5;
  const leafY = tankY + tankH * 0.72;
  ctx.fillStyle = palette.teal;
  ctx.beginPath();
  ctx.ellipse(leafX, leafY, 44, 18, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Rising O2 bubbles proportional to rate
  const nBubbles = Math.round((rate / 100) * 18);
  for (let i = 0; i < nBubbles; i++) {
    const progress = ((time * (0.4 + rate * 0.008) + i * 0.23) % 1);
    const bx = leafX + Math.sin(progress * 8 + i) * 14;
    const by = leafY - 12 - progress * (tankH * 0.58);
    ctx.strokeStyle = palette.isDark ? '#E0F2FE' : '#0284C7';
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, 3.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  drawTag(ctx, 'Bọt khí O₂ thoát ra', leafX, tankY + 14, palette.surface, palette.teal, palette.border, 'center');
  ctx.restore();

  // Right: Limiting curve vs light
  const plotX = tankX + tankW + 30;
  const rect = { x: plotX, y: 34, w: Math.max(130, width - plotX - 24), h: tankH };
  const map = drawGridAxes(ctx, rect, 0, 105, 0, 105, palette, { xLabel: 'Ánh sáng (%)', yLabel: 'Cường độ O₂' });
  drawPlotCurve(ctx, map, (l) => Math.min((100 * l) / (25 + l), co2Rate) * specFactor, 0, 100, palette.teal, 2.8);
  const [cpx, cpy] = map.toPx(light, rate);
  drawGlowDot(ctx, cpx, cpy, 6, palette.amber);

  return [
    { label: 'Tốc độ giải phóng O₂', value: `${Math.round(rate * 0.6)} bọt/phút`, tone: 'success' },
    { label: 'Yếu tố giới hạn', value: limitFactor, tone: limitFactor === 'Cân bằng tốt' ? 'primary' : 'warning' },
  ];
}

function evalApVoltage(tRel: number, supra: boolean, blocked: boolean): number {
  if (blocked) return -70 + 8 * Math.exp(-Math.pow((tRel - 0.15) / 0.12, 2));
  if (!supra) return -70 + 11 * Math.exp(-Math.pow((tRel - 0.15) / 0.12, 2));
  if (tRel < 0.08) return -70;
  if (tRel < 0.25) return -70 + 110 * Math.pow((tRel - 0.08) / 0.17, 2);
  if (tRel < 0.45) return 40 - 122 * ((tRel - 0.25) / 0.2);
  if (tRel < 0.8) return -82 + 12 * ((tRel - 0.45) / 0.35);
  return -70;
}

function renderActionPotential(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const stim = numParam(params, 'stimulus', 24);
  const myelin = boolParam(params, 'myelin', true);
  const naBlock = boolParam(params, 'naBlock', false);

  const vStim = -70 + stim;
  const supra = vStim >= -55 && !naBlock;
  const speed = myelin ? 1.85 : 0.72;
  const pulsePos = (time * speed * 0.45) % 1.15;

  // Top: Axon diagram
  const axY = height * 0.25;
  const axLeft = 40;
  const axRight = width - 40;
  const axLen = axRight - axLeft;

  ctx.save();
  ctx.fillStyle = palette.subtle;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(axLeft, axY - 22, axLen, 44, 12);
  ctx.fill();
  ctx.stroke();

  if (myelin) {
    for (let i = 0; i < 4; i++) {
      const segW = axLen * 0.19;
      const sx = axLeft + 18 + i * (segW + 18);
      if (sx + segW < axRight - 10) {
        ctx.fillStyle = palette.isDark ? 'rgba(129, 140, 248, 0.35)' : 'rgba(79, 95, 168, 0.22)';
        ctx.strokeStyle = palette.accent;
        ctx.beginPath();
        ctx.roundRect(sx, axY - 30, segW, 60, 10);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  if (supra) {
    const px = axLeft + clamp(pulsePos, 0, 1) * axLen;
    drawGlowDot(ctx, px, axY, 13, palette.amber);
    drawTag(ctx, 'Xung điện thế (+40 mV)', clamp(px, axLeft + 75, axRight - 75), axY - 58, palette.surface, palette.amber, palette.border, 'center');
  } else {
    drawTag(
      ctx,
      naBlock ? 'Kênh Na⁺ bị khóa: Xung tắt!' : 'Chưa vượt ngưỡng -55 mV: Không phóng xung',
      width * 0.5,
      axY - 58,
      palette.surface,
      palette.rose,
      palette.rose,
      'center'
    );
  }
  ctx.restore();

  // Bottom: Voltage trace V_m(t)
  const rect = { x: 42, y: height * 0.46, w: width - 74, h: height * 0.47 };
  const map = drawGridAxes(ctx, rect, 0, 1.4, -95, 55, palette, { xLabel: 'Thời gian (ms)', yLabel: 'V_m (mV)' });

  // Threshold -55 mV line
  const [, threshY] = map.toPx(0, -55);
  ctx.save();
  ctx.strokeStyle = palette.rose;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(rect.x, threshY);
  ctx.lineTo(rect.x + rect.w, threshY);
  ctx.stroke();
  ctx.restore();

  drawPlotCurve(ctx, map, (t) => evalApVoltage(t, vStim >= -55, naBlock), 0, 1.4, palette.accent, 2.8);
  const curVm = evalApVoltage(pulsePos, vStim >= -55, naBlock);
  const [vx, vy] = map.toPx(clamp(pulsePos, 0, 1.4), curVm);
  drawGlowDot(ctx, vx, vy, 5.5, palette.teal);

  return [
    { label: 'Điện thế kích thích', value: `${vStim.toFixed(0)} mV`, tone: vStim >= -55 ? 'success' : 'warning' },
    { label: 'Đáp ứng màng', value: supra ? 'Phóng xung (+40 mV)' : 'Tắt ngấm', tone: supra ? 'primary' : 'danger' },
    { label: 'Tốc độ dẫn truyền', value: myelin ? 'Nhanh (Nhảy cóc)' : 'Chậm (Liên tục)', tone: 'neutral' },
  ];
}

function renderPredatorPrey(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const alpha = numParam(params, 'preyGrowth', 0.9);
  const beta = numParam(params, 'predRate', 0.022);
  const gamma = numParam(params, 'predDeath', 0.65);
  const delta = 0.015;

  if (state.ppA !== alpha || state.ppB !== beta || state.ppG !== gamma || !Array.isArray(state.ppHist)) {
    state.ppA = alpha;
    state.ppB = beta;
    state.ppG = gamma;
    state.ppPrey = 45;
    state.ppPred = 18;
    state.ppHist = [[45, 18]];
    state.ppTimer = 0;
  }

  let prey = state.ppPrey as number;
  let pred = state.ppPred as number;
  const hist = state.ppHist as Array<[number, number]>;

  if (playing) {
    const h = dt * 1.4;
    const dPrey = alpha * prey - beta * prey * pred;
    const dPred = delta * prey * pred - gamma * pred;
    prey = clamp(prey + dPrey * h, 2, 160);
    pred = clamp(pred + dPred * h, 2, 120);
    state.ppPrey = prey;
    state.ppPred = pred;

    state.ppTimer = ((state.ppTimer as number) || 0) + dt;
    if ((state.ppTimer as number) >= 0.08) {
      state.ppTimer = 0;
      hist.push([prey, pred]);
      if (hist.length > 150) hist.shift();
    }
  }

  // Left: Meadow with rabbits and foxes
  const boxX = 24;
  const boxY = 30;
  const boxW = Math.min(width * 0.42, 280);
  const boxH = height - 60;

  ctx.save();
  ctx.fillStyle = palette.isDark ? 'rgba(16, 185, 129, 0.10)' : 'rgba(16, 185, 129, 0.12)';
  ctx.strokeStyle = palette.border;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  const nRabbits = Math.min(60, Math.round(prey * 0.65));
  const nFoxes = Math.min(35, Math.round(pred * 0.65));
  for (let i = 0; i < nRabbits; i++) {
    const x = boxX + 16 + ((Math.sin(sim.time * 0.9 + i * 2.1) * 0.5 + 0.5) * (boxW - 32));
    const y = boxY + 26 + ((Math.cos(sim.time * 1.1 + i * 1.7) * 0.5 + 0.5) * (boxH - 42));
    ctx.fillStyle = palette.teal;
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < nFoxes; i++) {
    const x = boxX + 18 + ((Math.cos(sim.time * 1.3 + i * 2.9) * 0.5 + 0.5) * (boxW - 36));
    const y = boxY + 28 + ((Math.sin(sim.time * 1.2 + i * 1.4) * 0.5 + 0.5) * (boxH - 44));
    ctx.fillStyle = palette.rose;
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTag(ctx, 'Xanh: Thỏ | Đỏ: Cáo', boxX + 10, boxY + 10, palette.surface, palette.text, palette.border);
  ctx.restore();

  // Right: Coupled time-series chart
  const plotX = boxX + boxW + 28;
  const rect = { x: plotX, y: 30, w: Math.max(130, width - plotX - 24), h: boxH };
  const map = drawGridAxes(ctx, rect, 0, 150, 0, 165, palette, { xLabel: 'Thời gian', yLabel: 'Cá thể' });

  const drawSeries = (idx: 0 | 1, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    hist.forEach((pt, i) => {
      const [px, py] = map.toPx(i, pt[idx]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  };
  drawSeries(0, palette.teal);
  drawSeries(1, palette.rose);

  return [
    { label: 'Số lượng Thỏ (Con mồi)', value: String(Math.round(prey)), tone: 'success' },
    { label: 'Số lượng Cáo (Ăn thịt)', value: String(Math.round(pred)), tone: 'danger' },
    { label: 'Tỉ lệ Thỏ / Cáo', value: (prey / Math.max(1, pred)).toFixed(2), tone: 'primary' },
  ];
}

function renderMendelPunnett(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const cross = strParam(params, 'cross', 'mono-het');
  const birthRate = numParam(params, 'birthRate', 4);

  if (state.mendCross !== cross) {
    state.mendCross = cross;
    state.mendCounts = [0, 0, 0, 0];
    state.mendDots = [];
    state.mendTimer = 0;
  }

  const counts = state.mendCounts as number[];
  const dots = state.mendDots as Array<{ type: number; x: number; y: number }>;

  if (playing) {
    state.mendTimer = ((state.mendTimer as number) || 0) + dt * birthRate;
    while ((state.mendTimer as number) >= 1) {
      state.mendTimer = (state.mendTimer as number) - 1;
      const r = Math.random();
      let type = 0;
      if (cross === 'mono-het') {
        type = r < 0.75 ? 0 : 1; // 3:1
      } else if (cross === 'test-cross') {
        type = r < 0.5 ? 0 : 1; // 1:1
      } else {
        type = r < 9 / 16 ? 0 : r < 12 / 16 ? 1 : r < 15 / 16 ? 2 : 3; // 9:3:3:1
      }
      counts[type]++;
      if (dots.length < 80) {
        dots.push({ type, x: Math.random(), y: Math.random() });
      }
    }
  }

  // Left: Punnett Square
  const isDi = cross === 'dihybrid';
  const dim = isDi ? 4 : 2;
  const gridS = Math.min(width * 0.44, height - 96);
  const cellS = gridS / dim;
  const gx = 54;
  const gy = 54;

  const topGametes = isDi ? ['AB', 'Ab', 'aB', 'ab'] : ['A', 'a'];
  const leftGametes = isDi ? ['AB', 'Ab', 'aB', 'ab'] : cross === 'test-cross' ? ['a', 'a'] : ['A', 'a'];
  const colors = [palette.purple, palette.amber, palette.teal, palette.secondary];

  ctx.save();
  ctx.font = `600 ${isDi ? 10.5 : 13}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let c = 0; c < dim; c++) {
    ctx.fillStyle = palette.secondary;
    ctx.fillText(topGametes[c], gx + (c + 0.5) * cellS, gy - 14);
  }
  for (let r = 0; r < dim; r++) {
    ctx.fillStyle = palette.secondary;
    ctx.fillText(leftGametes[r], gx - 18, gy + (r + 0.5) * cellS);
    for (let c = 0; c < dim; c++) {
      const gA = topGametes[c];
      const gB = leftGametes[r];
      const hasA = gA.includes('A') || gB.includes('A');
      const hasB = isDi ? gA.includes('B') || gB.includes('B') : true;
      const phenoIdx = isDi ? (hasA && hasB ? 0 : hasA ? 1 : hasB ? 2 : 3) : hasA ? 0 : 1;

      ctx.fillStyle = palette.surface;
      ctx.strokeStyle = palette.border;
      ctx.fillRect(gx + c * cellS, gy + r * cellS, cellS, cellS);
      ctx.strokeRect(gx + c * cellS, gy + r * cellS, cellS, cellS);

      ctx.fillStyle = colors[phenoIdx];
      ctx.beginPath();
      ctx.arc(gx + (c + 0.5) * cellS, gy + (r + 0.35) * cellS, isDi ? 6 : 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.text;
      const genoText = isDi
        ? `${gA[0]}${gB[0]}${gA[1]}${gB[1]}`
        : `${gA <= gB ? gA + gB : gB + gA}`;
      ctx.fillText(genoText, gx + (c + 0.5) * cellS, gy + (r + 0.72) * cellS);
    }
  }

  // Right: Observed pea offspring distribution
  const rx = gx + gridS + 34;
  const rw = Math.max(130, width - rx - 24);
  const total = counts.reduce((a, b) => a + b, 0);
  const labels = isDi
    ? ['A-B- (Vàng trơn)', 'A-bb (Vàng nhăn)', 'aaB- (Xanh trơn)', 'aabb (Xanh nhăn)']
    : ['Hoa Tím (A-)', 'Hoa Trắng (aa)'];

  if (rw > 110) {
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.beginPath();
    ctx.roundRect(rx, 36, rw, height - 72, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.text;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillText(`Thống kê đời con (${total} cây)`, rx + 16, 62);

    labels.forEach((lbl, idx) => {
      const y = 92 + idx * 52;
      const pct = total > 0 ? (counts[idx] / total) * 100 : 0;
      ctx.fillStyle = palette.secondary;
      ctx.font = '500 11.5px Inter, system-ui, sans-serif';
      ctx.fillText(`${lbl}: ${counts[idx]} (${pct.toFixed(1)}%)`, rx + 16, y);
      ctx.fillStyle = palette.subtle;
      ctx.fillRect(rx + 16, y + 10, rw - 32, 16);
      ctx.fillStyle = colors[idx];
      ctx.beginPath();
      ctx.roundRect(rx + 16, y + 10, ((rw - 32) * pct) / 100, 16, 4);
      ctx.fill();
    });
  }
  ctx.restore();

  const ratioStr =
    total === 0
      ? '—'
      : isDi
      ? counts.map((c) => ((c / Math.max(1, counts[3])) || 0).toFixed(1)).join(' : ')
      : `${((counts[0] / Math.max(1, counts[1])) || 0).toFixed(2)} : 1`;

  return [
    { label: 'Tổng số cây con', value: String(total), tone: 'primary' },
    { label: 'Tỉ lệ thực nghiệm', value: ratioStr, tone: 'success' },
    { label: 'Tỉ lệ lý thuyết', value: cross === 'mono-het' ? '3 : 1' : cross === 'test-cross' ? '1 : 1' : '9 : 3 : 3 : 1', tone: 'neutral' },
  ];
}

function renderDnaTranscription(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const mutation = strParam(params, 'mutation', 'none');
  const speed = numParam(params, 'speed', 1.0);

  // Codons: AUG (Met) - UUC (Phe) - GGA (Gly) - UAC (Tyr) - GCU (Ala)
  const mrnaCodons = ['AUG', 'UUC', 'GGA', 'UAC', 'GCU'];
  let aminoAcids = ['Met', 'Phe', 'Gly', 'Tyr', 'Ala'];
  let mutIdx = 2; // Mutate codon #3 (GGA) or #4 (UAC)
  let mutDetail = 'Không có đột biến';

  if (mutation === 'silent') {
    mrnaCodons[2] = 'GGG';
    mutDetail = 'GGA → GGG (Vẫn mã hóa Gly)';
  } else if (mutation === 'missense') {
    mrnaCodons[2] = 'AGA';
    aminoAcids[2] = 'Arg';
    mutDetail = 'GGA → AGA (Đổi Gly thành Arg)';
  } else if (mutation === 'nonsense') {
    mrnaCodons[2] = 'UGA';
    aminoAcids = ['Met', 'Phe', 'STOP', '—', '—'];
    mutDetail = 'UAC/GGA → UGA (Dừng dịch mã sớm!)';
  }

  const riboProg = ((time * speed * 0.55) % 5.5);
  const activeCodon = Math.min(4, Math.floor(riboProg));

  const startX = 48;
  const laneW = width - 96;
  const dnaY = height * 0.24;
  const mrnaY = height * 0.53;
  const aaY = height * 0.80;

  ctx.save();
  // DNA Backbone
  ctx.strokeStyle = palette.blue;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(startX, dnaY);
  ctx.lineTo(startX + laneW, dnaY);
  ctx.stroke();
  drawTag(ctx, "Mạch khuôn DNA (3' → 5')", startX, dnaY - 36, palette.surface, palette.blue, palette.border);

  // mRNA Strand
  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(startX, mrnaY);
  ctx.lineTo(startX + laneW, mrnaY);
  ctx.stroke();
  drawTag(ctx, "Bản sao mRNA (5' → 3')", startX, mrnaY - 36, palette.surface, palette.teal, palette.border);

  // Draw codons along mRNA and corresponding Amino Acids
  const step = laneW / 5;
  const aaCols = [palette.accent, palette.teal, palette.amber, palette.purple, palette.blue];

  mrnaCodons.forEach((codon, idx) => {
    const cx = startX + (idx + 0.5) * step;
    const isMut = mutation !== 'none' && idx === mutIdx;

    // Highlight active ribosome box
    if (idx === activeCodon) {
      ctx.fillStyle = palette.isDark ? 'rgba(244, 114, 182, 0.16)' : 'rgba(200, 62, 107, 0.12)';
      ctx.strokeStyle = palette.rose;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - step * 0.42, mrnaY - 22, step * 0.84, 72, 14);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = isMut ? palette.rose : palette.text;
    ctx.font = '700 14px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(codon, cx, mrnaY + 22);

    // DNA complement above
    const comp = codon
      .split('')
      .map((b) => (b === 'A' ? 'T' : b === 'U' ? 'A' : b === 'G' ? 'C' : 'G'))
      .join('');
    ctx.fillStyle = palette.secondary;
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillText(comp, cx, dnaY + 18);

    // Synthesized amino acid
    const aa = aminoAcids[idx];
    if (aa !== '—' && idx <= activeCodon) {
      const col = aa === 'STOP' ? palette.rose : isMut && mutation === 'missense' ? palette.rose : aaCols[idx];
      drawGlowDot(ctx, cx, aaY, 17, col);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11.5px Inter, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(aa, cx, aaY);
      ctx.textBaseline = 'alphabetic';
    }
  });
  ctx.restore();

  return [
    { label: 'Codon đang dịch mã', value: mrnaCodons[activeCodon], tone: 'primary' },
    { label: 'Axit amin tương ứng', value: aminoAcids[activeCodon], tone: aminoAcids[activeCodon] === 'STOP' ? 'danger' : 'success' },
    { label: 'Ảnh hưởng đột biến', value: mutDetail, tone: mutation === 'none' ? 'neutral' : 'warning' },
  ];
}

function renderEpidemicSir(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const transProb = numParam(params, 'transProb', 0.55);
  const vaxPct = numParam(params, 'vaxPct', 15);
  const mobility = numParam(params, 'mobility', 1.0);
  const popN = 160;

  const boxX = 24;
  const boxY = 30;
  const boxW = Math.min(width * 0.54, 380);
  const boxH = height - 60;

  if (state.sirVax !== vaxPct || !Array.isArray(state.sirAgents)) {
    state.sirVax = vaxPct;
    const vaxCount = Math.round((vaxPct / 100) * popN);
    const agents: Array<{ x: number; y: number; vx: number; vy: number; status: 'S' | 'I' | 'R'; tInf: number }> = [];
    for (let i = 0; i < popN; i++) {
      const ang = i * 2.39996;
      const spd = 48;
      const st = i < 4 ? 'I' : i < 4 + vaxCount ? 'R' : 'S';
      agents.push({
        x: 12 + ((i * 67) % Math.max(20, boxW - 24)),
        y: 12 + ((i * 113) % Math.max(20, boxH - 24)),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        status: st,
        tInf: 0,
      });
    }
    state.sirAgents = agents;
    state.sirHistory = [];
    state.sirTick = 0;
  }

  const agents = state.sirAgents as Array<{ x: number; y: number; vx: number; vy: number; status: 'S' | 'I' | 'R'; tInf: number }>;
  const hist = state.sirHistory as Array<[number, number, number]>;

  if (playing) {
    for (const a of agents) {
      a.x += a.vx * mobility * dt;
      a.y += a.vy * mobility * dt;
      if (a.x < 6) { a.x = 6; a.vx = Math.abs(a.vx); }
      if (a.x > boxW - 6) { a.x = boxW - 6; a.vx = -Math.abs(a.vx); }
      if (a.y < 6) { a.y = 6; a.vy = Math.abs(a.vy); }
      if (a.y > boxH - 6) { a.y = boxH - 6; a.vy = -Math.abs(a.vy); }
      if (a.status === 'I') {
        a.tInf += dt;
        if (a.tInf > 6.5) a.status = 'R';
      }
    }

    for (let i = 0; i < agents.length; i++) {
      if (agents[i].status !== 'I') continue;
      for (let j = 0; j < agents.length; j++) {
        if (agents[j].status !== 'S') continue;
        if (Math.hypot(agents[i].x - agents[j].x, agents[i].y - agents[j].y) < 12) {
          if (Math.random() < transProb * dt * 8) {
            agents[j].status = 'I';
          }
        }
      }
    }
  }

  let sCount = 0, iCount = 0, rCount = 0;
  ctx.save();
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  for (const a of agents) {
    if (a.status === 'S') sCount++;
    else if (a.status === 'I') iCount++;
    else rCount++;
    ctx.fillStyle = a.status === 'S' ? palette.blue : a.status === 'I' ? palette.rose : palette.teal;
    ctx.beginPath();
    ctx.arc(boxX + a.x, boxY + a.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (playing) {
    state.sirTick = ((state.sirTick as number) || 0) + dt;
    if ((state.sirTick as number) >= 0.14 || hist.length === 0) {
      state.sirTick = 0;
      hist.push([sCount, iCount, rCount]);
      if (hist.length > 140) hist.shift();
    }
  }

  // Right: Stacked SIR chart
  const plotX = boxX + boxW + 28;
  const rect = { x: plotX, y: boxY, w: Math.max(120, width - plotX - 24), h: boxH };
  const map = drawGridAxes(ctx, rect, 0, 140, 0, popN, palette, { xLabel: 'Thời gian', yLabel: 'Số người' });

  const drawSirLine = (idx: 0 | 1 | 2, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    hist.forEach((pt, i) => {
      const [px, py] = map.toPx(i, pt[idx]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  };
  drawSirLine(0, palette.blue);
  drawSirLine(1, palette.rose);
  drawSirLine(2, palette.teal);

  return [
    { label: 'Chưa nhiễm (S)', value: String(sCount), tone: 'primary' },
    { label: 'Đang nhiễm (I)', value: String(iCount), tone: iCount > 25 ? 'danger' : 'warning' },
    { label: 'Miễn dịch (R)', value: String(rCount), tone: 'success' },
  ];
}

function renderNaturalSelection(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const soot = numParam(params, 'soot', 15);
  const predation = numParam(params, 'predation', 1.1);

  if (!Array.isArray(state.moths)) {
    const moths: Array<{ x: number; y: number; dark: boolean }> = [];
    for (let i = 0; i < 40; i++) {
      moths.push({
        x: 0.1 + Math.random() * 0.8,
        y: 0.12 + Math.random() * 0.78,
        dark: i < 8,
      });
    }
    state.moths = moths;
    state.mothHist = [[80, 20]];
    state.mothTimer = 0;
  }

  const moths = state.moths as Array<{ x: number; y: number; dark: boolean }>;
  const hist = state.mothHist as Array<[number, number]>;
  const envDarkness = soot / 100;

  if (playing) {
    state.mothTimer = ((state.mothTimer as number) || 0) + dt * predation;
    if ((state.mothTimer as number) >= 0.45) {
      state.mothTimer = 0;
      // Predation probability proportional to contrast with bark
      const targetIdx = Math.floor(Math.random() * moths.length);
      const target = moths[targetIdx];
      const mothShade = target.dark ? 0.9 : 0.1;
      const contrast = Math.abs(mothShade - envDarkness);
      if (Math.random() < 0.25 + contrast * 0.75) {
        // Eaten -> replaced by offspring from surviving pool (biased by fitness)
        const survivor = moths[Math.floor(Math.random() * moths.length)];
        const childDark = Math.random() < 0.04 ? !survivor.dark : survivor.dark;
        moths[targetIdx] = {
          x: 0.1 + Math.random() * 0.8,
          y: 0.12 + Math.random() * 0.78,
          dark: childDark,
        };
      }
      const nDark = moths.filter((m) => m.dark).length;
      const pctDark = (nDark / moths.length) * 100;
      hist.push([100 - pctDark, pctDark]);
      if (hist.length > 90) hist.shift();
    }
  }

  // Left: Birch tree bark habitat
  const barkX = 24;
  const barkY = 30;
  const barkW = Math.min(width * 0.46, 300);
  const barkH = height - 60;

  const barkL = Math.round(92 - envDarkness * 74);
  ctx.save();
  ctx.fillStyle = `hsl(35, 14%, ${barkL}%)`;
  ctx.strokeStyle = palette.border;
  ctx.beginPath();
  ctx.roundRect(barkX, barkY, barkW, barkH, 10);
  ctx.fill();
  ctx.stroke();

  // Moths perched
  let lightCount = 0;
  let darkCount = 0;
  for (const m of moths) {
    if (m.dark) darkCount++;
    else lightCount++;
    const mx = barkX + m.x * barkW;
    const my = barkY + m.y * barkH;
    ctx.fillStyle = m.dark ? '#1F2937' : '#F8FAFC';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(mx - 4, my, 6, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(mx + 4, my, 6, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Right: Allele frequency history
  const plotX = barkX + barkW + 28;
  const rect = { x: plotX, y: 30, w: Math.max(130, width - plotX - 24), h: barkH };
  const map = drawGridAxes(ctx, rect, 0, 90, 0, 105, palette, { xLabel: 'Thế hệ', yLabel: 'Tỉ lệ (%)' });

  const drawCurve = (idx: 0 | 1, col: string) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    hist.forEach((pt, i) => {
      const [px, py] = map.toPx(i, pt[idx]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  };
  drawCurve(0, palette.amber);
  drawCurve(1, palette.accent);

  drawTag(ctx, 'Cam: Bướm sáng | Tím: Bướm đen', rect.x + 12, rect.y + 10, palette.surface, palette.text, palette.border);

  return [
    { label: 'Bướm sáng màu', value: `${Math.round((lightCount / moths.length) * 100)}%`, tone: 'warning' },
    { label: 'Bướm đen thích nghi', value: `${Math.round((darkCount / moths.length) * 100)}%`, tone: 'primary' },
    { label: 'Màu thân cây', value: soot > 55 ? 'Rừng sẫm muội than' : 'Rừng bạch dương sáng', tone: 'neutral' },
  ];
}

function renderCardiacCirculation(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const bpm = numParam(params, 'bpm', 72);
  const sv = numParam(params, 'strokeVol', 70);
  const showLabels = boolParam(params, 'showLabels', true);

  const cycleSec = 60 / bpm;
  const beatPhase = (time % cycleSec) / cycleSec; // 0..1
  const pulse = beatPhase < 0.25 ? Math.sin((beatPhase / 0.25) * Math.PI) : 0;

  // Heart diagram on left half
  const hx = width * 0.31;
  const hy = height * 0.48;
  const scale = 1 + pulse * 0.08;

  ctx.save();
  // Systemic & Pulmonary loop vessels
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
  ctx.beginPath();
  ctx.ellipse(hx - 62, hy - 54, 52, 32, -0.3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(225, 29, 72, 0.35)';
  ctx.beginPath();
  ctx.ellipse(hx + 66, hy + 46, 58, 38, -0.2, 0, Math.PI * 2);
  ctx.stroke();

  // Animated blood cells along loops
  for (let i = 0; i < 6; i++) {
    const a = (time * (bpm / 35) + (i * Math.PI * 2) / 6) % (Math.PI * 2);
    const bx1 = hx - 62 + Math.cos(a) * 52;
    const by1 = hy - 54 + Math.sin(a) * 32;
    drawGlowDot(ctx, bx1, by1, 4, palette.blue);

    const bx2 = hx + 66 + Math.cos(a) * 58;
    const by2 = hy + 46 + Math.sin(a) * 38;
    drawGlowDot(ctx, bx2, by2, 4, palette.rose);
  }

  // 4 Heart chambers
  ctx.translate(hx, hy);
  ctx.scale(scale, scale);

  const drawChamber = (x: number, y: number, w: number, h: number, col: string, lbl: string) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = palette.surface;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    if (showLabels) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, x + w * 0.5, y + h * 0.5);
    }
  };
  drawChamber(-66, -44, 62, 38, '#2563EB', 'Tâm nhĩ P');
  drawChamber(-66, -2, 62, 46, '#1D4ED8', 'Tâm thất P');
  drawChamber(4, -44, 62, 38, '#E11D48', 'Tâm nhĩ T');
  drawChamber(4, -2, 62, 46, '#BE123C', 'Tâm thất T');
  ctx.restore();

  // Right / bottom ECG waveform
  const ecgX = width * 0.60;
  const ecgW = width - ecgX - 24;
  const ecgY = height * 0.25;
  const ecgH = height * 0.52;
  if (ecgW > 110) {
    ctx.save();
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = palette.border;
    ctx.beginPath();
    ctx.roundRect(ecgX, ecgY, ecgW, ecgH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillText(`ECG · ${bpm} bpm`, ecgX + 12, ecgY + 20);

    const ecgVal = (p: number) => {
      // P-QRS-T synthetic wave on phase p in [0,1]
      const pWave = 0.14 * Math.exp(-Math.pow((p - 0.12) / 0.035, 2));
      const qWave = -0.15 * Math.exp(-Math.pow((p - 0.22) / 0.014, 2));
      const rWave = 0.92 * Math.exp(-Math.pow((p - 0.25) / 0.016, 2));
      const sWave = -0.25 * Math.exp(-Math.pow((p - 0.28) / 0.015, 2));
      const tWave = 0.28 * Math.exp(-Math.pow((p - 0.46) / 0.055, 2));
      return pWave + qWave + rWave + sWave + tWave;
    };

    const baseLine = ecgY + ecgH * 0.68;
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const samples = 140;
    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const tPt = time - (1 - frac) * 2.2;
      const ph = (((tPt % cycleSec) + cycleSec) % cycleSec) / cycleSec;
      const vx = ecgX + 12 + frac * (ecgW - 24);
      const vy = baseLine - ecgVal(ph) * (ecgH * 0.45);
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.stroke();
    ctx.restore();
  }

  const coLiters = (bpm * sv) / 1000;
  return [
    { label: 'Nhịp tim (HR)', value: `${bpm} bpm`, tone: bpm > 130 ? 'warning' : 'primary' },
    { label: 'Cung lượng tim (CO)', value: `${coLiters.toFixed(2)} L/phút`, tone: 'success' },
    { label: 'Pha chu kỳ', value: beatPhase < 0.3 ? 'Tâm thu (Bơm máu)' : 'Tâm trương (Hút máu)', tone: 'neutral' },
  ];
}

function renderMitosisCycle(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const autoCycle = boolParam(params, 'autoCycle', true);
  const manualPhase = numParam(params, 'phase', 48);
  const chromCount = Math.round(numParam(params, 'chromCount', 3));

  const pct = autoCycle ? ((time * 12) % 100) : manualPhase;
  const cx = width * 0.5;
  const cy = height * 0.54;
  const baseR = Math.min(width, height) * 0.3;

  let stage = 'Kỳ trung gian';
  if (pct >= 18 && pct < 38) stage = 'Kỳ đầu (Phân rã màng nhân)';
  else if (pct >= 38 && pct < 56) stage = 'Kỳ giữa (Xếp hàng xích đạo)';
  else if (pct >= 56 && pct < 78) stage = 'Kỳ sau (Phân ly 2 cực)';
  else if (pct >= 78) stage = 'Kỳ cuối & Tách tế bào';

  ctx.save();
  // Cell membrane(s)
  const sep = pct < 58 ? 0 : clamp((pct - 58) / 42, 0, 1);
  const pinch = sep > 0.4 ? (sep - 0.4) / 0.6 : 0;

  ctx.fillStyle = 'rgba(200, 62, 107, 0.08)';
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;

  if (pinch > 0.65) {
    const shift = baseR * 0.72 * sep;
    const rChild = baseR * 0.78;
    [cx - shift, cx + shift].forEach((nx) => {
      ctx.beginPath();
      ctx.arc(nx, cy, rChild, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else {
    const stretch = 1 + sep * 0.55;
    const rx = baseR * stretch;
    const ry = baseR * (1 - pinch * 0.25);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Centrosomes / poles
  const poleOffset = pct < 20 ? baseR * 0.35 : baseR * (0.7 + sep * 0.48);
  const leftPole = cx - poleOffset;
  const rightPole = cx + poleOffset;
  drawGlowDot(ctx, leftPole, cy, 5, palette.amber);
  drawGlowDot(ctx, rightPole, cy, 5, palette.amber);

  // Chromosomes / chromatids
  for (let i = 0; i < chromCount; i++) {
    const rowY = cy + (i - (chromCount - 1) / 2) * 32;
    const color = i % 2 === 0 ? palette.blue : palette.rose;

    if (pct < 18) {
      // Interphase chromatin inside nucleus
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx - 10 + i * 10, rowY, 10, 0, Math.PI * 1.4);
      ctx.stroke();
    } else if (pct < 56) {
      // Condensed X chromatid moving to metaphase equator
      const align = clamp((pct - 18) / 26, 0, 1);
      const xPos = cx + (1 - align) * Math.sin(i * 2.1) * 32;
      if (pct >= 28) {
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(leftPole, cy);
        ctx.lineTo(xPos, rowY);
        ctx.lineTo(rightPole, cy);
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(xPos - 8, rowY - 8);
      ctx.lineTo(xPos + 8, rowY + 8);
      ctx.moveTo(xPos + 8, rowY - 8);
      ctx.lineTo(xPos - 8, rowY + 8);
      ctx.stroke();
    } else {
      // Separating sister chromatids toward poles
      const pull = clamp((pct - 56) / 34, 0, 1);
      const lx = cx - pull * (poleOffset - 22);
      const rx = cx + pull * (poleOffset - 22);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(leftPole, cy);
      ctx.lineTo(lx, rowY);
      ctx.moveTo(rightPole, cy);
      ctx.lineTo(rx, rowY);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx + 6, rowY - 7);
      ctx.lineTo(lx - 5, rowY);
      ctx.lineTo(lx + 6, rowY + 7);
      ctx.moveTo(rx - 6, rowY - 7);
      ctx.lineTo(rx + 5, rowY);
      ctx.lineTo(rx - 6, rowY + 7);
      ctx.stroke();
    }
  }

  drawTag(ctx, `${stage} (${pct.toFixed(0)}%)`, 20, 18, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Giai đoạn', value: stage, tone: 'primary' },
    { label: 'Số NST mỗi tế bào con', value: `${chromCount * 2} NST (2n)`, tone: 'success' },
    { label: 'Tiến độ chu kỳ', value: `${pct.toFixed(0)}%`, tone: 'neutral' },
  ];
}

function renderHardyWeinberg(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const p0 = numParam(params, 'pInit', 0.6);
  const s = numParam(params, 'selection', 0.0);
  const gens = Math.round(numParam(params, 'gens', 20));

  const history: Array<{ g: number; p: number; aa: number; Aa: number; rec: number }> = [];
  let p = p0;
  for (let g = 0; g <= gens; g++) {
    const q = 1 - p;
    const wBar = Math.max(0.01, p * p + 2 * p * q + q * q * (1 - s));
    history.push({
      g,
      p,
      aa: (p * p) / wBar,
      Aa: (2 * p * q) / wBar,
      rec: (q * q * (1 - s)) / wBar,
    });
    p = clamp((p * p + p * q) / wBar, 0, 1);
  }

  const barW = Math.max(120, width * 0.28);
  const plotRect = { x: 40, y: 34, w: width - barW - 76, h: height - 74 };
  const map = drawGridAxes(ctx, plotRect, 0, gens, 0, 1.05, palette, {
    xLabel: 'Thế hệ',
    yLabel: 'Tỉ lệ',
  });

  // Plot genotype curves
  const drawSeries = (getter: (pt: typeof history[number]) => number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    history.forEach((pt, idx) => {
      const [px, py] = map.toPx(pt.g, getter(pt));
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  };

  drawSeries((pt) => pt.aa, palette.blue);
  drawSeries((pt) => pt.Aa, palette.teal);
  drawSeries((pt) => pt.rec, palette.rose);

  // Stacked bar chart of final generation
  const last = history[history.length - 1];
  const bx = width - barW - 22;
  const by = 46;
  const bh = height - 92;
  const bw = 64;

  const segments = [
    { label: 'AA', frac: last.aa, color: palette.blue },
    { label: 'Aa', frac: last.Aa, color: palette.teal },
    { label: 'aa', frac: last.rec, color: palette.rose },
  ];

  ctx.save();
  let curY = by;
  for (const seg of segments) {
    const sh = seg.frac * bh;
    ctx.fillStyle = seg.color;
    ctx.fillRect(bx, curY, bw, sh);
    if (sh > 16) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${seg.label} ${(seg.frac * 100).toFixed(0)}%`, bx + bw / 2, curY + sh / 2 + 4);
    }
    curY += sh;
  }
  ctx.strokeStyle = palette.border;
  ctx.strokeRect(bx, by, bw, bh);

  drawTag(ctx, `p=${last.p.toFixed(2)} · q=${(1 - last.p).toFixed(2)}`, bx, 18, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: `Alen A ở G${gens}`, value: `p = ${last.p.toFixed(3)}`, tone: 'primary' },
    { label: 'Thể dị hợp Aa', value: `${(last.Aa * 100).toFixed(1)}%`, tone: 'success' },
    { label: 'Đồng hợp lặn aa', value: `${(last.rec * 100).toFixed(1)}%`, tone: s > 0.2 ? 'warning' : 'neutral' },
  ];
}

export function renderBiologySim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'bio-osmosis':
      return renderOsmosis(sim);
    case 'bio-enzyme-kinetics':
      return renderEnzymeKinetics(sim);
    case 'bio-photosynthesis':
      return renderPhotosynthesis(sim);
    case 'bio-action-potential':
      return renderActionPotential(sim);
    case 'bio-predator-prey':
      return renderPredatorPrey(sim);
    case 'bio-mendel-punnett':
      return renderMendelPunnett(sim);
    case 'bio-dna-transcription':
      return renderDnaTranscription(sim);
    case 'bio-epidemic-sir':
      return renderEpidemicSir(sim);
    case 'bio-natural-selection':
      return renderNaturalSelection(sim);
    case 'bio-cardiac-circulation':
      return renderCardiacCirculation(sim);
    case 'bio-mitosis-cycle':
      return renderMitosisCycle(sim);
    case 'bio-hardy-weinberg':
      return renderHardyWeinberg(sim);
    default:
      return [];
  }
}
