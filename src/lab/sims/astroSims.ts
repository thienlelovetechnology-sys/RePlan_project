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
} from './drawUtils';

function drawSpaceBg(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.fillStyle = '#0B1020';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 40; i++) {
    const sx = ((i * 197 + 41) % 997) / 997 * width;
    const sy = ((i * 313 + 73) % 991) / 991 * height;
    ctx.fillRect(sx, sy, (i % 2) + 1, (i % 2) + 1);
  }
  ctx.restore();
}

function renderMoonPhases(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const degParam = numParam(params, 'orbitDeg', 135);
  const autoOrbit = boolParam(params, 'autoOrbit', true);

  const deg = autoOrbit ? (time * 38) % 360 : degParam;
  const rad = (deg * Math.PI) / 180;
  drawSpaceBg(ctx, width, height);

  // Sun rays from left
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const ry = 40 + i * ((height - 80) / 5);
    drawArrow(ctx, 16, ry, 72, ry, '#FBBF24', 1.8, 7);
  }

  // Earth center-left
  const ex = width * 0.36;
  const ey = height * 0.5;
  const orbR = Math.min(ex - 64, height * 0.36);

  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(ex, ey, orbR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Earth (half lit left)
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(ex, ey, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(ex, ey, 22, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.fill();

  // Moon on orbit (lit on left side facing Sun)
  const mx = ex - orbR * Math.cos(rad);
  const my = ey - orbR * Math.sin(rad);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(mx, my, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(mx, my, 12, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.fill();

  // Right Inset: View from Earth
  const vx = width * 0.77;
  const vy = height * 0.5;
  const vr = Math.min(72, width * 0.14);
  ctx.fillStyle = '#141B2D';
  ctx.strokeStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(vx - vr - 22, vy - vr - 34, (vr + 22) * 2, (vr + 28) * 2, 14);
  ctx.fill();
  ctx.stroke();

  const illum = (1 - Math.cos(rad)) * 0.5; // 0 at new, 1 at full
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(vx, vy, vr, 0, Math.PI * 2);
  ctx.fill();

  // Draw lit portion using ellipse sweep
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  const waxing = deg <= 180;
  ctx.arc(vx, vy, vr, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? Math.PI / 2 : (Math.PI * 3) / 2);
  const ellX = Math.abs(Math.cos(rad)) * vr;
  const fillDarkMid = illum < 0.5;
  ctx.ellipse(vx, vy, ellX, vr, 0, waxing ? Math.PI / 2 : -Math.PI / 2, waxing ? -Math.PI / 2 : Math.PI / 2, fillDarkMid !== waxing);
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Nhìn từ Trái Đất', vx, vy - vr - 14);
  ctx.restore();

  const phaseName =
    deg < 20 || deg > 340
      ? 'Trăng non'
      : deg < 75
      ? 'Lưỡi liềm đầu'
      : deg < 110
      ? 'Bán nguyệt đầu'
      : deg < 160
      ? 'Trăng khuyết tròn dần'
      : deg < 200
      ? 'Trăng tròn (Rằm)'
      : deg < 255
      ? 'Trăng khuyết cuối'
      : deg < 290
      ? 'Bán nguyệt cuối'
      : 'Lưỡi liềm cuối';

  return [
    { label: 'Pha hiện tại', value: phaseName, tone: 'primary' },
    { label: 'Độ sáng bề mặt', value: `${Math.round(illum * 100)}%`, tone: 'success' },
    { label: 'Góc quỹ đạo', value: `${Math.round(deg)}°`, tone: 'neutral' },
  ];
}

function renderEclipse(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params } = sim;
  const mode = strParam(params, 'mode', 'solar');
  const tilt = numParam(params, 'tiltOffset', 0);

  drawSpaceBg(ctx, width, height);
  const sunX = 56;
  const cy = height * 0.5;
  const sunR = 32;

  ctx.save();
  drawGlowDot(ctx, sunX, cy, sunR, '#FBBF24');

  const midX = width * 0.42;
  const endX = width * 0.68;
  const shiftY = tilt * 4.5;

  if (mode === 'solar') {
    const moonY = cy + shiftY;
    // Umbra cone from Moon toward Earth
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.moveTo(midX, moonY - 12);
    ctx.lineTo(endX + 45, moonY);
    ctx.lineTo(midX, moonY + 12);
    ctx.closePath();
    ctx.fill();

    // Earth & Moon
    drawGlowDot(ctx, endX, cy, 24, '#38BDF8');
    drawGlowDot(ctx, midX, moonY, 11, '#E2E8F0');
  } else {
    const moonY = cy + shiftY;
    // Earth shadow cone
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.moveTo(midX, cy - 24);
    ctx.lineTo(endX + 80, cy - 8);
    ctx.lineTo(endX + 80, cy + 8);
    ctx.lineTo(midX, cy + 24);
    ctx.closePath();
    ctx.fill();

    drawGlowDot(ctx, midX, cy, 24, '#38BDF8');
    const inShadow = Math.abs(shiftY) < 18;
    drawGlowDot(ctx, endX, moonY, 11, inShadow ? '#EF4444' : '#E2E8F0');
  }

  // Right inset: Sky appearance
  const ix = width * 0.85;
  const iy = cy;
  ctx.fillStyle = '#141B2D';
  ctx.strokeStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(ix - 56, iy - 68, 112, 136, 12);
  ctx.fill();
  ctx.stroke();

  if (mode === 'solar') {
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(ix, iy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B1020';
    ctx.beginPath();
    ctx.arc(ix, iy + clamp(tilt * 4.5, -52, 52), 27, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const inCore = Math.abs(tilt) < 3.5;
    ctx.fillStyle = inCore ? '#B91C1C' : '#F8FAFC';
    ctx.beginPath();
    ctx.arc(ix, iy, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 11.5px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(mode === 'solar' ? 'Đĩa Mặt Trời' : 'Đĩa Mặt Trăng', ix, iy + 48);
  ctx.restore();

  const status = Math.abs(tilt) < 2 ? 'Toàn phần' : Math.abs(tilt) < 5.5 ? 'Một phần' : 'Trượt vùng bóng';
  return [
    { label: 'Loại hiện tượng', value: mode === 'solar' ? 'Nhật thực' : 'Nguyệt thực', tone: 'primary' },
    { label: 'Trạng thái', value: status, tone: status === 'Toàn phần' ? 'warning' : 'neutral' },
  ];
}

function renderSeasonsTilt(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const tiltDeg = numParam(params, 'tiltDeg', 23.5);
  const month = numParam(params, 'month', 6);

  drawSpaceBg(ctx, width, height);
  // Orbital angle: month 6 (Summer Solstice N) -> angle = 0 (tilted toward sun on left)
  const orbAngle = ((month - 6) / 12) * Math.PI * 2;
  const effTilt = ((tiltDeg * Math.PI) / 180) * Math.cos(orbAngle);

  const sunX = 72;
  const cy = height * 0.5;
  const earthX = width * 0.44;

  ctx.save();
  drawGlowDot(ctx, sunX, cy, 34, '#FBBF24');
  for (let i = -2; i <= 2; i++) {
    drawArrow(ctx, sunX + 46, cy + i * 24, earthX - 64, cy + i * 24, '#FDE047', 1.8, 7);
  }

  // Earth tilted
  const r = 46;
  ctx.save();
  ctx.translate(earthX, cy);
  ctx.rotate(effTilt);

  // Day/Night hemispheres
  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Equator & Axis
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -r - 18);
  ctx.lineTo(0, r + 18);
  ctx.stroke();

  ctx.strokeStyle = '#34D399';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.stroke();
  ctx.restore();

  // Right: North vs South insolation bars
  const nInsol = clamp(0.65 + Math.sin(effTilt) * 0.55, 0.15, 1);
  const sInsol = clamp(0.65 - Math.sin(effTilt) * 0.55, 0.15, 1);
  const bx = width * 0.68;
  const bw = width - bx - 28;
  if (bw > 100) {
    ctx.fillStyle = '#141B2D';
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(bx, 48, bw, height - 96, 10);
    ctx.fill();
    ctx.stroke();

    const drawBar = (y: number, lbl: string, val: number, col: string) => {
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.fillText(`${lbl} (${Math.round(val * 100)}%)`, bx + 16, y);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx + 16, y + 10, bw - 32, 16);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(bx + 16, y + 10, (bw - 32) * val, 16, 4);
      ctx.fill();
    };
    drawBar(92, 'Nắng Bán cầu Bắc', nInsol, '#FBBF24');
    drawBar(160, 'Nắng Bán cầu Nam', sInsol, '#38BDF8');
  }
  ctx.restore();

  const seasonN =
    nInsol > 0.78 ? 'Mùa Hạ' : nInsol < 0.52 ? 'Mùa Đông' : month < 6 ? 'Mùa Xuân' : 'Mùa Thu';
  return [
    { label: 'Bán cầu Bắc', value: seasonN, tone: 'warning' },
    { label: 'Bán cầu Nam', value: nInsol > 0.78 ? 'Mùa Đông' : nInsol < 0.52 ? 'Mùa Hạ' : 'Chuyển mùa', tone: 'primary' },
    { label: 'Độ nghiêng trục', value: `${tiltDeg.toFixed(1)}°`, tone: 'neutral' },
  ];
}

function renderTides(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const degParam = numParam(params, 'moonAngle', 20);
  const autoSpin = boolParam(params, 'autoSpin', true);
  const deg = autoSpin ? (time * 32) % 360 : degParam;
  const rad = (deg * Math.PI) / 180;

  drawSpaceBg(ctx, width, height);
  const cx = width * 0.44;
  const cy = height * 0.5;
  const orbR = Math.min(cx - 48, height * 0.36);

  // Sun far right indicator
  drawGlowDot(ctx, width - 38, cy, 24, '#FBBF24');

  // Tidal bulge magnitude (Spring at 0/180, Neap at 90/270)
  const align = Math.abs(Math.cos(rad));
  const bulgeX = 56 + align * 26;
  const bulgeY = 56 - align * 10;

  ctx.save();
  // Water bulge ellipsoid oriented toward Moon
  ctx.translate(cx, cy);
  ctx.rotate(rad);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, bulgeX, bulgeY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Earth core
  ctx.fillStyle = '#0F766E';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Moon
  const mx = cx + orbR * Math.cos(rad);
  const my = cy + orbR * Math.sin(rad);
  drawGlowDot(ctx, mx, my, 12, '#E2E8F0');

  const isSpring = align > 0.85;
  const isNeap = align < 0.3;
  return [
    { label: 'Chế độ thủy triều', value: isSpring ? 'Triều cường' : isNeap ? 'Triều kém' : 'Trung bình', tone: isSpring ? 'warning' : 'primary' },
    { label: 'Biên độ nước dâng', value: `${Math.round(50 + align * 50)}%`, tone: 'success' },
  ];
}

function renderGreenhouse(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const co2 = numParam(params, 'co2ppm', 420);
  const albedo = numParam(params, 'albedo', 0.3);

  const trapRatio = clamp((co2 - 180) / 850, 0.1, 0.85);
  const surfTemp = -18 + 33 * (1 - albedo) * (0.7 + trapRatio * 0.72);

  // Sky -> Atmosphere -> Surface
  ctx.save();
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#0B1120');
  skyGrad.addColorStop(0.65, '#1E3A5F');
  skyGrad.addColorStop(1, '#334155');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // CO2 Atmosphere band
  ctx.fillStyle = `rgba(167, 139, 250, ${0.12 + trapRatio * 0.25})`;
  ctx.fillRect(0, height * 0.28, width, height * 0.24);
  drawTag(ctx, `Tầng khí nhà kính (${co2} ppm CO₂)`, 18, height * 0.31, '#1E293B', '#C4B5FD', '#6D28D9');

  // Earth Surface & Ice Cap
  const iceW = width * albedo;
  ctx.fillStyle = '#065F46';
  ctx.fillRect(0, height * 0.8, width, height * 0.2);
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(0, height * 0.8, iceW, height * 0.2);

  // Incoming yellow sunlight rays
  for (let i = 0; i < 4; i++) {
    const prog = ((time * 0.55 + i * 0.25) % 1);
    const sx = width * (0.14 + i * 0.22);
    const sy = prog * height * 0.78;
    drawGlowDot(ctx, sx, sy, 4.5, '#FACC15');
  }

  // Trapped red IR rays bouncing back
  const irCount = Math.round(2 + trapRatio * 8);
  for (let i = 0; i < irCount; i++) {
    const p = ((time * 0.48 + i * 0.19) % 1);
    const rx = width * (0.18 + (i / irCount) * 0.68);
    const ry = p < 0.5 ? height * 0.78 - p * height : height * 0.28 + (p - 0.5) * height;
    drawGlowDot(ctx, rx, clamp(ry, 30, height * 0.78), 4.2, '#FB7185');
  }
  ctx.restore();

  return [
    { label: 'Nhiệt độ Trái Đất TB', value: `${surfTemp.toFixed(1)}°C`, tone: surfTemp > 17 ? 'danger' : surfTemp < 10 ? 'primary' : 'success' },
    { label: 'Tia hồng ngoại giữ lại', value: `${Math.round(trapRatio * 100)}%`, tone: 'warning' },
    { label: 'Phản xạ băng (Albedo)', value: `${Math.round(albedo * 100)}%`, tone: 'neutral' },
  ];
}

function renderCoriolis(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const omega = numParam(params, 'omega', 1.0);
  const hemi = strParam(params, 'hemi', 'north');
  const dir = hemi === 'north' ? 1 : -1;

  const r = Math.min(width * 0.22, height * 0.38);
  const leftCx = width * 0.28;
  const rightCx = width * 0.72;
  const cy = height * 0.52;

  const prog = (time * 0.55) % 1.15;
  const u = clamp(prog, 0, 1);

  const drawDisk = (cx: number, title: string, curved: boolean) => {
    ctx.save();
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Path
    ctx.strokeStyle = curved ? palette.rose : palette.teal;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const s = (u * i) / 40;
      const dist = r * 0.9 * s;
      const ang = curved ? dir * omega * 1.45 * s * s : 0;
      const px = cx + dist * Math.sin(ang);
      const py = cy + r * 0.85 - dist * Math.cos(ang);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const endAng = curved ? dir * omega * 1.45 * u * u : 0;
    const bx = cx + r * 0.9 * u * Math.sin(endAng);
    const by = cy + r * 0.85 - r * 0.9 * u * Math.cos(endAng);
    drawGlowDot(ctx, bx, by, 5.5, curved ? palette.rose : palette.teal);
    drawTag(ctx, title, cx, cy - r - 30, palette.surface, palette.text, palette.border, 'center');
    ctx.restore();
  };

  drawDisk(leftCx, 'Góc nhìn vũ trụ (Đi thẳng)', false);
  drawDisk(rightCx, `Mặt đất quay (${hemi === 'north' ? 'Lệch phải' : 'Lệch trái'})`, true);

  return [
    { label: 'Chiều lệch Coriolis', value: omega < 0.05 ? 'Không lệch' : hemi === 'north' ? 'Lệch phải (Xoáy ngược)' : 'Lệch trái (Xoáy thuận)', tone: 'primary' },
    { label: 'Tốc độ góc Trái Đất', value: `${omega.toFixed(1)}×`, tone: 'neutral' },
  ];
}

function renderBlackHole(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params } = sim;
  const mass = numParam(params, 'mass', 1.2);
  const nRays = Math.round(numParam(params, 'nRays', 12));

  drawSpaceBg(ctx, width, height);
  const cx = width * 0.56;
  const cy = height * 0.5;
  const rs = 22 * mass;

  ctx.save();
  // Accretion glow
  drawGlowDot(ctx, cx, cy, rs * 1.65, '#EA580C');
  // Event horizon
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#FDBA74';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, rs, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  let captured = 0;
  for (let i = 0; i < nRays; i++) {
    const y0 = 26 + (i / (nRays - 1)) * (height - 52);
    let x = 20;
    let y = y0;
    let vx = 7;
    let vy = 0;
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    let fellIn = false;
    for (let s = 0; s < 140; s++) {
      const dx = cx - x;
      const dy = cy - y;
      const rSq = Math.max(40, dx * dx + dy * dy);
      const r = Math.sqrt(rSq);
      if (r < rs) {
        fellIn = true;
        captured++;
        break;
      }
      const force = (1600 * mass * mass) / (rSq * r);
      vx += dx * force * 0.08;
      vy += dy * force * 0.08;
      const sp = Math.hypot(vx, vy);
      vx = (vx / sp) * 7;
      vy = (vy / sp) * 7;
      x += vx;
      y += vy;
      ctx.lineTo(x, y);
      if (x > width || y < 0 || y > height) break;
    }
    ctx.strokeStyle = fellIn ? '#FB7185' : '#38BDF8';
    ctx.stroke();
  }
  ctx.restore();

  return [
    { label: 'Bán kính Schwarzschild', value: `${rs.toFixed(0)} đv`, tone: 'warning' },
    { label: 'Tia sáng bị nuốt', value: `${captured} / ${nRays}`, tone: 'danger' },
    { label: 'Tia bẻ cong thấu kính', value: `${nRays - captured}`, tone: 'success' },
  ];
}

function renderHrDiagram(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params } = sim;
  const mass = numParam(params, 'starMass', 1.0);
  const stage = strParam(params, 'stage', 'main');

  drawSpaceBg(ctx, width, height);
  const rect = { x: 46, y: 24, w: width - 72, h: height - 54 };
  const paletteDark = {
    isDark: true,
    bg: '#0B1020',
    surface: '#161B2E',
    subtle: '#1E253D',
    grid: 'rgba(148,163,184,0.14)',
    axis: 'rgba(203,213,225,0.45)',
    text: '#E6EAF2',
    secondary: '#94A3B8',
    border: '#334155',
    accent: '#A78BFA',
    blue: '#60A5FA',
    teal: '#34D399',
    amber: '#FBBF24',
    rose: '#FB7185',
    purple: '#A78BFA',
  };
  const map = drawGridAxes(ctx, rect, 0, 10, -3, 5, paletteDark, {
    xLabel: 'Nóng (O)  ←  Nhiệt độ  →  Nguội (M)',
    yLabel: 'Độ sáng log(L/L☉)',
    showNumbers: false,
  });

  // Main sequence background stars
  for (let i = 0; i < 80; i++) {
    const tNorm = i / 80;
    const x = 1 + tNorm * 8.2 + Math.sin(i * 5.1) * 0.3;
    const y = 3.8 - tNorm * 6.2 + Math.cos(i * 3.7) * 0.45;
    const [px, py] = map.toPx(x, y);
    ctx.fillStyle = tNorm < 0.3 ? '#93C5FD' : tNorm < 0.65 ? '#FDE047' : '#FCA5A5';
    ctx.beginPath();
    ctx.arc(px, py, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // User star position
  let sx = clamp(6.3 - Math.log10(mass) * 3.2, 1.0, 9.2);
  let sy = clamp(Math.log10(mass) * 3.5, -2.5, 4.5);
  let starCol = mass > 2.2 ? '#60A5FA' : mass > 0.8 ? '#FACC15' : '#FB7185';
  let starR = clamp(7 + Math.log10(mass + 1) * 8, 6, 18);

  if (stage === 'giant') {
    sx = 8.0;
    sy = 2.6;
    starCol = '#EF4444';
    starR = 22;
  } else if (stage === 'dwarf') {
    sx = 2.4;
    sy = -2.2;
    starCol = '#E0F2FE';
    starR = 5.5;
  }

  const [ux, uy] = map.toPx(sx, sy);
  drawGlowDot(ctx, ux, uy, starR, starCol);

  const lum = Math.pow(mass, 3.5);
  const lifeByr = 10 / Math.pow(mass, 2.5);
  return [
    { label: 'Độ sáng L', value: stage === 'giant' ? '~400 L☉' : stage === 'dwarf' ? '0.006 L☉' : `${lum.toFixed(1)} L☉`, tone: 'warning' },
    { label: 'Tuổi thọ ước tính', value: `${lifeByr.toFixed(1)} tỉ năm`, tone: 'primary' },
    { label: 'Phân loại', value: stage === 'giant' ? 'Khổng lồ Đỏ' : stage === 'dwarf' ? 'Lùn Trắng' : 'Dãy chính', tone: 'success' },
  ];
}

function renderSolarSystem(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const speedMul = numParam(params, 'speedMul', 1.0);
  const showSight = boolParam(params, 'showSight', true);

  drawSpaceBg(ctx, width, height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = Math.min(width, height) * 0.42;

  const planets = [
    { name: 'Thủy', r: maxR * 0.24, w: 3.4, col: '#94A3B8', size: 4 },
    { name: 'Kim', r: maxR * 0.42, w: 1.9, col: '#FCD34D', size: 6 },
    { name: 'Trái Đất', r: maxR * 0.64, w: 1.2, col: '#38BDF8', size: 7 },
    { name: 'Hỏa', r: maxR * 0.90, w: 0.64, col: '#EF4444', size: 6 },
  ];

  drawGlowDot(ctx, cx, cy, 14, '#FBBF24');

  const coords: Array<[number, number]> = [];
  ctx.save();
  for (const p of planets) {
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, p.r, 0, Math.PI * 2);
    ctx.stroke();

    const ang = time * p.w * speedMul;
    const px = cx + p.r * Math.cos(ang);
    const py = cy + p.r * Math.sin(ang);
    coords.push([px, py]);
    drawGlowDot(ctx, px, py, p.size, p.col);
  }

  const [ex, ey] = coords[2];
  const [mx, my] = coords[3];
  const sightAng = Math.atan2(my - ey, mx - ex);

  if (showSight) {
    ctx.strokeStyle = '#F472B6';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(sightAng) * maxR * 1.4, ey + Math.sin(sightAng) * maxR * 1.4);
    ctx.stroke();
  }
  ctx.restore();

  const earthAng = (time * 1.2 * speedMul) % (Math.PI * 2);
  const marsAng = (time * 0.64 * speedMul) % (Math.PI * 2);
  const diff = Math.abs(((earthAng - marsAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const isRetro = diff < 0.55;

  return [
    { label: 'Chuyển động Sao Hỏa', value: isRetro ? 'Đang Nghịch hành!' : 'Thuận hành', tone: isRetro ? 'warning' : 'success' },
    { label: 'Tốc độ Trái Đất / Hỏa', value: '1.88× nhanh hơn', tone: 'primary' },
  ];
}

function renderSeismicWaves(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const coreRatio = numParam(params, 'coreRatio', 0.54);
  const showS = boolParam(params, 'showS', true);

  drawSpaceBg(ctx, width, height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const R = Math.min(width, height) * 0.41;
  const coreR = R * coreRatio;

  ctx.save();
  // Mantle
  ctx.fillStyle = '#9A3412';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  // Outer Liquid Core
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
  ctx.fill();

  // Epicenter at top
  const epiX = cx;
  const epiY = cy - R;
  drawGlowDot(ctx, epiX, epiY, 6, '#EF4444');

  // Ray fan from top
  const rays = 18;
  const prog = (time * 0.45) % 1;
  for (let i = 1; i < rays; i++) {
    const ang = (i / rays) * Math.PI; // 0 (right) to PI (left)
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);

    // Ray from top (0, -R) along (dx, dy)
    // Check intersection with core circle x^2 + y^2 = coreR^2
    const b = -2 * R * dy;
    const c = R * R - coreR * coreR;
    const disc = b * b - 4 * c;
    const hitsCore = disc > 0;

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(epiX, epiY);
    const tMax = 2 * R * dy;
    const curT = tMax * prog;
    ctx.lineTo(epiX + dx * curT, epiY + dy * curT);
    ctx.stroke();

    if (showS && !hitsCore) {
      ctx.strokeStyle = '#34D399';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(epiX, epiY);
      const curS = tMax * prog * 0.72;
      ctx.lineTo(epiX + dx * curS, epiY + dy * curS);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawTag(ctx, 'Xanh dương: Sóng P (Xuyên lõi)', 18, 16, '#141B2D', '#38BDF8', '#334155');
  if (showS) {
    drawTag(ctx, 'Xanh lá: Sóng S (Bị lõi lỏng chặn)', 18, 44, '#141B2D', '#34D399', '#334155');
  }
  ctx.restore();

  const shadowDeg = Math.round((Math.acos(coreRatio) * 180) / Math.PI * 1.8);
  return [
    { label: 'Bán kính lõi lỏng', value: `${Math.round(coreRatio * 6371)} km`, tone: 'warning' },
    { label: 'Vùng bóng sóng S', value: `> ${180 - shadowDeg}°`, tone: 'primary' },
  ];
}

function circleOverlapArea(r1: number, r2: number, d: number): number {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) {
    const minR = Math.min(r1, r2);
    return Math.PI * minR * minR;
  }
  const d1 = clamp((d * d + r1 * r1 - r2 * r2) / (2 * d * r1), -1, 1);
  const d2 = clamp((d * d + r2 * r2 - r1 * r1) / (2 * d * r2), -1, 1);
  const term = Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  return r1 * r1 * Math.acos(d1) + r2 * r2 * Math.acos(d2) - 0.5 * Math.sqrt(term);
}

function renderExoplanetTransit(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, time } = sim;
  const rpRatio = numParam(params, 'planetR', 0.2);
  const speed = numParam(params, 'speed', 1.0);
  const impact = numParam(params, 'impact', 0.15);

  drawSpaceBg(ctx, width, height);

  const starCx = width * 0.5;
  const starCy = height * 0.34;
  const starR = Math.min(width, height) * 0.18;
  const rp = starR * rpRatio;

  const phase = ((time * speed * 0.32) % 1) * 2 - 1; // -1 to 1 across foreground
  const px = starCx + phase * (starR * 2.2);
  const py = starCy + impact * starR;
  const distNorm = Math.hypot((px - starCx) / starR, (py - starCy) / starR);
  const blockedNow = circleOverlapArea(1, rpRatio, distNorm) / Math.PI;
  const curFlux = 1 - blockedNow;

  ctx.save();
  // Glowing star
  const glow = ctx.createRadialGradient(starCx, starCy, starR * 0.2, starCx, starCy, starR * 1.6);
  glow.addColorStop(0, '#FEF08A');
  glow.addColorStop(0.55, '#F59E0B');
  glow.addColorStop(1, 'rgba(245,158,11,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(starCx, starCy, starR * 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(starCx, starCy, starR, 0, Math.PI * 2);
  ctx.fill();

  // Planet transit path line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(starCx - starR * 2.3, py);
  ctx.lineTo(starCx + starR * 2.3, py);
  ctx.stroke();
  ctx.setLineDash([]);

  // Transiting dark planet
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(px, py, rp, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bottom brightness light curve panel
  const chartX = 48;
  const chartY = height * 0.62;
  const chartW = width - 96;
  const chartH = height * 0.3;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(chartX, chartY, chartW, chartH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const minFlux = 1 - Math.max(0.02, rpRatio * rpRatio * 1.15);
  for (let i = 0; i <= 120; i++) {
    const f = (i / 120) * 2 - 1;
    const dN = Math.hypot(f * 2.2, impact);
    const fl = 1 - circleOverlapArea(1, rpRatio, dN) / Math.PI;
    const gx = chartX + 12 + (i / 120) * (chartW - 24);
    const gy = chartY + 14 + ((1 - fl) / (1 - minFlux)) * (chartH - 28);
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.stroke();

  const curGx = chartX + 12 + ((phase + 1) / 2) * (chartW - 24);
  const curGy = chartY + 14 + ((1 - curFlux) / (1 - minFlux)) * (chartH - 28);
  drawGlowDot(ctx, curGx, curGy, 5.5, '#FBBF24');

  drawTag(ctx, 'Độ sáng sao mẹ F(t)', chartX + 10, chartY + 8, '#141B2D', '#E2E8F0', '#334155');
  ctx.restore();

  const dropPct = rpRatio * rpRatio * 100;
  return [
    { label: 'Độ sáng hiện tại', value: `${(curFlux * 100).toFixed(2)}%`, tone: blockedNow > 0.001 ? 'warning' : 'success' },
    { label: 'Độ sâu cực đại (Rₚ/R*)²', value: `${dropPct.toFixed(2)}%`, tone: 'primary' },
    { label: 'Trạng thái', value: blockedNow > 0.001 ? 'Đang quá cảnh!' : 'Ngoài đĩa sao', tone: 'neutral' },
  ];
}

function renderHubbleExpansion(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params } = sim;
  const h0 = numParam(params, 'h0', 70);
  const epoch = numParam(params, 'epoch', 1.2);
  const centerIdx = Math.round(numParam(params, 'centerIdx', 0));

  drawSpaceBg(ctx, width, height);

  const baseCoords: Array<[number, number, string]> = [
    [0, 0, 'Ngân Hà (M0)'],
    [1.1, -0.5, 'Virgo'],
    [-1.2, 0.7, 'Coma'],
    [0.5, 1.35, 'Fornax'],
    [-1.4, -1.1, 'Hydra'],
  ];

  const ref = baseCoords[clamp(centerIdx, 0, baseCoords.length - 1)];
  const cx = width * 0.5;
  const cy = height * 0.52;
  const unitPx = Math.min(width, height) * 0.13 * epoch;

  ctx.save();
  // Reference grid lines expanding with epoch
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
  ctx.lineWidth = 1;
  for (let g = -3; g <= 3; g++) {
    ctx.beginPath();
    ctx.moveTo(cx + g * unitPx, 24);
    ctx.lineTo(cx + g * unitPx, height - 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, cy + g * unitPx);
    ctx.lineTo(width - 24, cy + g * unitPx);
    ctx.stroke();
  }

  let maxD = 0;
  let maxV = 0;
  baseCoords.forEach(([bx, by, name], idx) => {
    const dx = bx - ref[0];
    const dy = by - ref[1];
    const distMpc = Math.hypot(dx, dy) * 35 * epoch;
    const vel = h0 * distMpc;
    if (distMpc > maxD) {
      maxD = distMpc;
      maxV = vel;
    }

    const gx = cx + dx * unitPx;
    const gy = cy + dy * unitPx;
    const isRef = idx === centerIdx;
    const redShiftColor = distMpc > 90 ? '#FB7185' : distMpc > 45 ? '#FBBF24' : '#38BDF8';

    if (!isRef && Math.hypot(dx, dy) > 0.05) {
      const len = Math.hypot(dx, dy);
      drawArrow(
        ctx,
        gx,
        gy,
        gx + (dx / len) * (16 + vel * 0.0025),
        gy + (dy / len) * (16 + vel * 0.0025),
        redShiftColor,
        2,
        7
      );
    }

    // Spiral galaxy glyph
    ctx.fillStyle = isRef ? '#34D399' : redShiftColor;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 13, 6, idx * 0.6, 0, Math.PI * 2);
    ctx.fill();
    drawGlowDot(ctx, gx, gy, 4, '#FFFFFF');

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isRef ? `${name} (Tâm đặt máy)` : `${name} (${Math.round(vel)} km/s)`, gx, gy + 20);
  });

  drawTag(ctx, `Định luật Hubble: v = ${h0}·d · Tỉ lệ giãn a=${epoch.toFixed(2)}`, 18, 16, '#141B2D', '#C4B5FD', '#334155');
  ctx.restore();

  return [
    { label: 'Tốc độ lùi xa nhất', value: `${Math.round(maxV).toLocaleString('en-US')} km/s`, tone: 'danger' },
    { label: 'Khoảng cách xa nhất', value: `${maxD.toFixed(0)} Mpc`, tone: 'primary' },
    { label: 'Tỉ lệ không gian a(t)', value: `${epoch.toFixed(2)}×`, tone: 'success' },
  ];
}

export function renderAstroSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'as-moon-phases':
      return renderMoonPhases(sim);
    case 'as-eclipse':
      return renderEclipse(sim);
    case 'as-seasons-tilt':
      return renderSeasonsTilt(sim);
    case 'as-tides':
      return renderTides(sim);
    case 'as-greenhouse':
      return renderGreenhouse(sim);
    case 'as-coriolis':
      return renderCoriolis(sim);
    case 'as-black-hole':
      return renderBlackHole(sim);
    case 'as-hr-diagram':
      return renderHrDiagram(sim);
    case 'as-solar-system':
      return renderSolarSystem(sim);
    case 'as-seismic-waves':
      return renderSeismicWaves(sim);
    case 'as-exoplanet-transit':
      return renderExoplanetTransit(sim);
    case 'as-hubble-expansion':
      return renderHubbleExpansion(sim);
    default:
      return [];
  }
}
