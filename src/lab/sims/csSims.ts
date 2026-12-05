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

type SortSnapshot = { arr: number[]; compare: [number, number]; sorted: number[] };

function buildSortHistory(algo: string, size: number): { snapshots: SortSnapshot[]; comparisons: number; swaps: number } {
  const arr = Array.from({ length: size }, (_, i) => {
    const val = ((i * 17 + 7) % size) + 1;
    return val;
  });
  // Ensure deterministic scrambled array
  for (let i = 0; i < size; i++) {
    const j = (i * 7 + 3) % size;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  const snapshots: SortSnapshot[] = [{ arr: [...arr], compare: [-1, -1], sorted: [] }];
  let comparisons = 0;
  let swaps = 0;
  const sortedSet = new Set<number>();

  const push = (a: number, b: number) => {
    if (snapshots.length < 350) {
      snapshots.push({ arr: [...arr], compare: [a, b], sorted: [...sortedSet] });
    }
  };

  if (algo === 'bubble') {
    for (let i = 0; i < size - 1; i++) {
      for (let j = 0; j < size - 1 - i; j++) {
        comparisons++;
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps++;
        }
        push(j, j + 1);
      }
      sortedSet.add(size - 1 - i);
    }
    sortedSet.add(0);
  } else if (algo === 'selection') {
    for (let i = 0; i < size - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < size; j++) {
        comparisons++;
        if (arr[j] < arr[minIdx]) minIdx = j;
        push(minIdx, j);
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        swaps++;
      }
      sortedSet.add(i);
      push(i, minIdx);
    }
    sortedSet.add(size - 1);
  } else if (algo === 'insertion') {
    sortedSet.add(0);
    for (let i = 1; i < size; i++) {
      let j = i;
      while (j > 0) {
        comparisons++;
        if (arr[j - 1] > arr[j]) {
          [arr[j - 1], arr[j]] = [arr[j], arr[j - 1]];
          swaps++;
          push(j - 1, j);
          j--;
        } else {
          push(j - 1, j);
          break;
        }
      }
      sortedSet.add(i);
    }
  } else {
    const quick = (lo: number, hi: number) => {
      if (lo > hi) return;
      if (lo === hi) {
        sortedSet.add(lo);
        return;
      }
      const pivot = arr[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        comparisons++;
        if (arr[j] < pivot) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
          swaps++;
          push(i, j);
          i++;
        } else {
          push(j, hi);
        }
      }
      [arr[i], arr[hi]] = [arr[hi], arr[i]];
      swaps++;
      sortedSet.add(i);
      push(i, hi);
      quick(lo, i - 1);
      quick(i + 1, hi);
    };
    quick(0, size - 1);
  }
  snapshots.push({ arr: [...arr], compare: [-1, -1], sorted: Array.from({ length: size }, (_, i) => i) });
  return { snapshots, comparisons, swaps };
}

function renderSortingRace(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, time } = sim;
  const algo = strParam(params, 'algo', 'quick');
  const size = Math.round(numParam(params, 'size', 18));
  const speed = numParam(params, 'speed', 5);

  const key = `${algo}-${size}`;
  if (state.sortKey !== key) {
    state.sortKey = key;
    state.sortData = buildSortHistory(algo, size);
    state.sortStart = time;
  }

  const data = state.sortData as ReturnType<typeof buildSortHistory>;
  const elapsed = Math.max(0, time - (Number(state.sortStart) || 0));
  const frameIdx = Math.min(data.snapshots.length - 1, Math.floor(elapsed * speed * 2.8));
  const snap = data.snapshots[frameIdx];
  const done = frameIdx === data.snapshots.length - 1;

  const padX = 36;
  const baseY = height - 42;
  const maxBarH = height - 96;
  const slotW = (width - padX * 2) / size;
  const barW = Math.max(6, slotW - 4);
  const sortedSet = new Set(snap.sorted);

  ctx.save();
  snap.arr.forEach((val, idx) => {
    const h = (val / size) * maxBarH;
    const x = padX + idx * slotW + (slotW - barW) / 2;
    const y = baseY - h;
    let color = palette.blue;
    if (snap.compare[0] === idx || snap.compare[1] === idx) color = palette.rose;
    else if (sortedSet.has(idx) || done) color = palette.teal;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, h, [4, 4, 0, 0]);
    ctx.fill();

    if (size <= 22) {
      ctx.fillStyle = palette.secondary;
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(val), x + barW / 2, baseY + 14);
    }
  });

  drawTag(
    ctx,
    done ? 'Hoàn thành sắp xếp!' : `Bước ${frameIdx + 1}/${data.snapshots.length}`,
    padX,
    18,
    palette.surface,
    done ? palette.teal : palette.accent,
    done ? palette.teal : palette.accent
  );
  ctx.restore();

  return [
    { label: 'Tiến độ', value: `${Math.round(((frameIdx + 1) / data.snapshots.length) * 100)}%`, tone: done ? 'success' : 'primary' },
    { label: 'Tổng phép so sánh', value: `${data.comparisons}`, tone: 'warning' },
    { label: 'Số lần hoán đổi', value: `${data.swaps}`, tone: 'neutral' },
  ];
}

function renderBinarySearch(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const targetIdxRaw = Math.round(numParam(params, 'targetIdx', 21));
  const count = Math.round(numParam(params, 'count', 24));
  const maxStep = Math.round(numParam(params, 'step', 3));

  const targetIdx = clamp(targetIdxRaw, 0, count - 1);
  const vals = Array.from({ length: count }, (_, i) => i * 4 + 3);
  const targetVal = vals[targetIdx];

  let lo = 0;
  let hi = count - 1;
  let mid = Math.floor((lo + hi) / 2);
  let foundAt = -1;
  let stepsTaken = 0;

  for (let s = 1; s <= maxStep; s++) {
    stepsTaken = s;
    mid = Math.floor((lo + hi) / 2);
    if (mid === targetIdx) {
      foundAt = mid;
      break;
    }
    if (s < maxStep) {
      if (mid < targetIdx) lo = mid + 1;
      else hi = mid - 1;
    }
  }

  const padX = 26;
  const cardW = (width - padX * 2) / count;
  const boxY = height * 0.42;
  const boxH = 54;

  ctx.save();
  vals.forEach((v, idx) => {
    const x = padX + idx * cardW + 2;
    const w = Math.max(8, cardW - 4);
    const inWindow = idx >= lo && idx <= hi;
    const isMid = idx === mid;
    const isTarget = idx === targetIdx;

    let fill = inWindow ? palette.surface : palette.subtle;
    let stroke = inWindow ? palette.border : 'transparent';
    let textCol = inWindow ? palette.text : palette.secondary;

    if (isMid && foundAt === idx) {
      fill = palette.teal;
      stroke = palette.teal;
      textCol = '#FFFFFF';
    } else if (isMid) {
      fill = palette.amber;
      stroke = palette.amber;
      textCol = '#111827';
    } else if (isTarget) {
      stroke = palette.rose;
    }

    ctx.globalAlpha = inWindow ? 1 : 0.35;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = isTarget || isMid ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.roundRect(x, boxY, w, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textCol;
    ctx.font = '700 10.5px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(v), x + w / 2, boxY + boxH / 2 + 4);
    ctx.globalAlpha = 1;
  });

  // L, Mid, R markers
  const mark = (idx: number, label: string, color: string, yOff: number) => {
    const mx = padX + (idx + 0.5) * cardW;
    drawArrow(ctx, mx, boxY - 26 + yOff, mx, boxY - 4, color, 2, 7);
    drawTag(ctx, label, mx, boxY - 48 + yOff, palette.surface, color, color, 'center');
  };
  mark(lo, `L=${lo}`, palette.blue, 0);
  mark(hi, `R=${hi}`, palette.purple, 0);
  mark(mid, `Mid=${mid}`, foundAt >= 0 ? palette.teal : palette.amber, -24);

  // Target marker at bottom
  const tx = padX + (targetIdx + 0.5) * cardW;
  drawTag(ctx, `Khóa cần tìm: ${targetVal}`, tx, boxY + boxH + 18, palette.surface, palette.rose, palette.rose, 'center');
  ctx.restore();

  const remaining = Math.max(1, hi - lo + 1);
  return [
    { label: 'Khoảng còn lại [L..R]', value: `${remaining} / ${count} phần tử`, tone: 'primary' },
    { label: 'Kiểm tra Mid', value: `A[${mid}] = ${vals[mid]}`, tone: foundAt >= 0 ? 'success' : 'warning' },
    { label: 'Số bước tối đa O(log₂ n)', value: `${Math.ceil(Math.log2(count))} bước`, tone: 'neutral' },
  ];
}

function renderPathfindingBfs(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, pointer, time } = sim;
  const method = strParam(params, 'method', 'astar');
  const maze = strParam(params, 'maze', 'wall');
  const diag = boolParam(params, 'diag', false);

  const cols = 16;
  const rows = 9;
  const startKey = 4 * cols + 2;
  const goalKey = 4 * cols + 13;

  if (!state.pfWalls || state.pfMaze !== maze) {
    state.pfMaze = maze;
    const walls = new Set<number>();
    if (maze === 'wall') {
      for (let r = 1; r <= 7; r++) walls.add(r * cols + 8);
      walls.add(1 * cols + 7);
      walls.add(7 * cols + 7);
      walls.add(1 * cols + 6);
      walls.add(7 * cols + 6);
    } else {
      for (let r = 0; r < rows; r++) {
        if (r % 2 === 1) walls.add(r * cols + 5);
        if (r % 2 === 0 && r !== 4) walls.add(r * cols + 10);
      }
    }
    walls.delete(startKey);
    walls.delete(goalKey);
    state.pfWalls = walls;
  }

  const walls = state.pfWalls as Set<number>;
  const padX = 32;
  const padY = 44;
  const cell = Math.min((width - padX * 2) / cols, (height - padY - 22) / rows);
  const gridW = cell * cols;
  const gridH = cell * rows;
  const gx0 = (width - gridW) / 2;
  const gy0 = padY;

  if (pointer.clicked && pointer.inside) {
    const c = Math.floor((pointer.x - gx0) / cell);
    const r = Math.floor((pointer.y - gy0) / cell);
    const idx = r * cols + c;
    if (c >= 0 && c < cols && r >= 0 && r < rows && idx !== startKey && idx !== goalKey) {
      if (walls.has(idx)) walls.delete(idx);
      else walls.add(idx);
    }
  }

  // Compute full search order & path
  const dist = new Map<number, number>([[startKey, 0]]);
  const parent = new Map<number, number>();
  const visitedOrder: number[] = [];
  const open: Array<{ idx: number; f: number }> = [{ idx: startKey, f: 0 }];
  let found = false;

  const hScore = (idx: number) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const gr = Math.floor(goalKey / cols);
    const gc = goalKey % cols;
    return method === 'astar' ? Math.hypot(r - gr, c - gc) * 1.15 : 0;
  };

  const dirs = diag
    ? [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]
    : [[-1, 0], [1, 0], [0, -1], [0, 1]];

  const closed = new Set<number>();
  while (open.length > 0) {
    if (method === 'astar') open.sort((a, b) => a.f - b.f);
    const cur = open.shift()!;
    if (closed.has(cur.idx)) continue;
    closed.add(cur.idx);
    visitedOrder.push(cur.idx);
    if (cur.idx === goalKey) {
      found = true;
      break;
    }
    const r = Math.floor(cur.idx / cols);
    const c = cur.idx % cols;
    const curG = dist.get(cur.idx) ?? 0;

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nIdx = nr * cols + nc;
      if (walls.has(nIdx) || closed.has(nIdx)) continue;
      const stepCost = dr !== 0 && dc !== 0 ? 1.414 : 1;
      const nextG = curG + stepCost;
      if (nextG < (dist.get(nIdx) ?? Infinity)) {
        dist.set(nIdx, nextG);
        parent.set(nIdx, cur.idx);
        open.push({ idx: nIdx, f: nextG + hScore(nIdx) });
      }
    }
  }

  const shownVisited = Math.min(visitedOrder.length, 4 + Math.floor(time * 26));
  const visitedSet = new Set(visitedOrder.slice(0, shownVisited));
  const path = new Set<number>();
  if (found && shownVisited >= visitedOrder.length) {
    let cur: number | undefined = goalKey;
    while (cur !== undefined) {
      path.add(cur);
      cur = parent.get(cur);
    }
  }

  ctx.save();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = gx0 + c * cell;
      const y = gy0 + r * cell;
      let fill = palette.surface;
      if (idx === startKey) fill = palette.teal;
      else if (idx === goalKey) fill = palette.rose;
      else if (walls.has(idx)) fill = palette.isDark ? '#475569' : '#334155';
      else if (path.has(idx)) fill = palette.amber;
      else if (visitedSet.has(idx)) fill = palette.isDark ? 'rgba(56,189,248,0.28)' : 'rgba(15,118,110,0.18)';

      ctx.fillStyle = fill;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeRect(x, y, cell, cell);
    }
  }
  drawTag(ctx, 'Nhấp ô lưới để đặt/xóa tường · Xanh: Start · Đỏ: Đích', gx0, 12, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Số ô đã duyệt', value: `${visitedOrder.length} ô`, tone: 'primary' },
    { label: 'Độ dài đường đi', value: found ? `${Math.max(0, path.size - 1 || Math.round(dist.get(goalKey) ?? 0))} bước` : 'Bị chặn!', tone: found ? 'success' : 'danger' },
    { label: 'Chế độ', value: method === 'astar' ? 'A* (Heuristic)' : 'BFS (Lan đều)', tone: 'neutral' },
  ];
}

function renderBstTraversal(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const order = strParam(params, 'order', 'inorder');
  const manualStep = Math.round(numParam(params, 'step', 4));
  const autoPlay = boolParam(params, 'autoPlay', true);

  // Balanced 7-node BST
  const tree = [
    { val: 8, x: 0.5, y: 0.2, l: 1, r: 2 },
    { val: 4, x: 0.28, y: 0.44, l: 3, r: 4 },
    { val: 12, x: 0.72, y: 0.44, l: 5, r: 6 },
    { val: 2, x: 0.17, y: 0.68, l: -1, r: -1 },
    { val: 6, x: 0.39, y: 0.68, l: -1, r: -1 },
    { val: 10, x: 0.61, y: 0.68, l: -1, r: -1 },
    { val: 14, x: 0.83, y: 0.68, l: -1, r: -1 },
  ];

  const seq: number[] = [];
  const walk = (i: number) => {
    if (i < 0) return;
    if (order === 'preorder') seq.push(i);
    walk(tree[i].l);
    if (order === 'inorder') seq.push(i);
    walk(tree[i].r);
    if (order === 'postorder') seq.push(i);
  };
  walk(0);

  const step = autoPlay ? (Math.floor(time * 1.4) % 7) + 1 : manualStep;
  const visited = seq.slice(0, step);
  const visitedSet = new Set(visited);
  const curIdx = visited[visited.length - 1];

  ctx.save();
  // Draw edges
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2.2;
  tree.forEach((n) => {
    [n.l, n.r].forEach((cIdx) => {
      if (cIdx < 0) return;
      const child = tree[cIdx];
      ctx.beginPath();
      ctx.moveTo(n.x * width, n.y * height);
      ctx.lineTo(child.x * width, child.y * height);
      ctx.stroke();
    });
  });

  // Draw nodes
  tree.forEach((n, idx) => {
    const px = n.x * width;
    const py = n.y * height;
    const isCur = idx === curIdx;
    const isDone = visitedSet.has(idx);

    ctx.fillStyle = isCur ? palette.amber : isDone ? palette.accent : palette.surface;
    ctx.strokeStyle = isCur ? palette.rose : palette.accent;
    ctx.lineWidth = isCur ? 3.2 : 2;
    ctx.beginPath();
    ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isCur ? '#111827' : isDone ? '#FFFFFF' : palette.text;
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n.val), px, py);
  });

  const outText = visited.map((i) => tree[i].val).join(' → ');
  drawTag(ctx, `Thứ tự thăm: ${outText}`, width * 0.5, height * 0.86, palette.surface, palette.accent, palette.accent, 'center');
  ctx.restore();

  return [
    { label: 'Kết quả duyệt', value: outText, tone: 'primary' },
    { label: 'Nút hiện tại', value: `${tree[curIdx].val}`, tone: 'warning' },
    { label: 'Đã thăm', value: `${step}/7 nút`, tone: 'success' },
  ];
}

function renderLogicGates(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const gate = strParam(params, 'gate', 'adder');
  const inA = boolParam(params, 'inA', true);
  const inB = boolParam(params, 'inB', true);

  const a = inA ? 1 : 0;
  const b = inB ? 1 : 0;
  let out1 = 0;
  let out2 = 0;
  let formula = '';

  if (gate === 'adder') {
    out1 = a ^ b; // Sum
    out2 = a & b; // Carry
    formula = `Sum = ${a}⊕${b} = ${out1}  |  Carry = ${a}·${b} = ${out2}`;
  } else if (gate === 'xor') {
    out1 = a ^ b;
    formula = `${a} XOR ${b} = ${out1}`;
  } else if (gate === 'and') {
    out1 = a & b;
    formula = `${a} AND ${b} = ${out1}`;
  } else if (gate === 'or') {
    out1 = a | b;
    formula = `${a} OR ${b} = ${out1}`;
  } else {
    out1 = (a & b) ^ 1;
    formula = `${a} NAND ${b} = ${out1}`;
  }

  const wireCol = (bit: number) => (bit ? palette.teal : palette.secondary);
  const leftX = width * 0.16;
  const gateX = width * 0.44;
  const rightX = width * 0.78;
  const yA = height * 0.36;
  const yB = height * 0.64;
  const yM = height * 0.5;

  ctx.save();
  // Input wires
  [
    { y: yA, val: a, name: 'A' },
    { y: yB, val: b, name: 'B' },
  ].forEach((inp) => {
    ctx.strokeStyle = wireCol(inp.val);
    ctx.lineWidth = inp.val ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(leftX, inp.y);
    ctx.lineTo(gateX - 44, inp.y);
    ctx.stroke();
    drawGlowDot(ctx, leftX, inp.y, 18, inp.val ? palette.teal : palette.subtle);
    ctx.fillStyle = inp.val ? '#FFFFFF' : palette.text;
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${inp.name}=${inp.val}`, leftX, inp.y);
  });

  // Gate box
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(gateX - 44, yM - 56, 118, 112, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = '700 15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gate === 'adder' ? 'HALF ADDER' : gate.toUpperCase(), gateX + 15, yM);

  // Output wires
  const outs = gate === 'adder'
    ? [{ y: yA, val: out1, label: `S=${out1}` }, { y: yB, val: out2, label: `C=${out2}` }]
    : [{ y: yM, val: out1, label: `Q=${out1}` }];

  outs.forEach((out) => {
    ctx.strokeStyle = wireCol(out.val);
    ctx.lineWidth = out.val ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(gateX + 74, out.y);
    ctx.lineTo(rightX, out.y);
    ctx.stroke();
    drawGlowDot(ctx, rightX, out.y, 20, out.val ? palette.amber : palette.subtle);
    ctx.fillStyle = out.val ? '#111827' : palette.text;
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(out.label, rightX, out.y);
  });

  drawTag(ctx, formula, width * 0.5, 22, palette.surface, palette.accent, palette.accent, 'center');
  ctx.restore();

  return [
    { label: gate === 'adder' ? 'Tổng S & Nhớ C' : 'Ngõ ra Logic Q', value: gate === 'adder' ? `S=${out1}, C=${out2} (${out2}${out1}₂)` : `${out1} (${out1 ? 'BẬT' : 'TẮT'})`, tone: out1 || out2 ? 'success' : 'neutral' },
    { label: 'Đầu vào (A, B)', value: `(${a}, ${b})`, tone: 'primary' },
  ];
}

function renderPerceptron(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const w1 = numParam(params, 'w1', 1.1);
  const w2 = numParam(params, 'w2', -0.9);
  const bias = numParam(params, 'bias', 0.1);

  const pts = [
    { x: -2.2, y: -1.4, cls: 0 }, { x: -1.6, y: -0.6, cls: 0 }, { x: -1.0, y: -1.8, cls: 0 },
    { x: -0.4, y: -0.9, cls: 0 }, { x: -2.0, y: 0.4, cls: 0 }, { x: -0.8, y: 0.5, cls: 0 },
    { x: 0.9, y: -1.2, cls: 1 }, { x: 1.5, y: -0.4, cls: 1 }, { x: 2.1, y: 0.6, cls: 1 },
    { x: 1.2, y: 1.1, cls: 1 }, { x: 2.3, y: -1.6, cls: 1 }, { x: 0.5, y: 1.5, cls: 1 },
  ];

  const rect = { x: 32, y: 26, w: width - 64, h: height - 54 };
  const map = drawGridAxes(ctx, rect, -3, 3, -2.5, 2.5, palette, { xLabel: 'x₁', yLabel: 'x₂' });

  // Draw decision boundary w1*x + w2*y + bias = 0
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  const safeW2 = Math.abs(w2) < 0.05 ? (w2 >= 0 ? 0.05 : -0.05) : w2;
  const [x1p, y1p] = map.toPx(-3, (-bias - w1 * -3) / safeW2);
  const [x2p, y2p] = map.toPx(3, (-bias - w1 * 3) / safeW2);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(x1p, y1p);
  ctx.lineTo(x2p, y2p);
  ctx.stroke();
  ctx.restore();

  let correct = 0;
  pts.forEach((p) => {
    const score = w1 * p.x + w2 * p.y + bias;
    const pred = score >= 0 ? 1 : 0;
    if (pred === p.cls) correct++;
    const [px, py] = map.toPx(p.x, p.y);
    drawGlowDot(ctx, px, py, 6.5, p.cls === 1 ? palette.rose : palette.blue);
    if (pred !== p.cls) {
      ctx.strokeStyle = palette.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  const acc = Math.round((correct / pts.length) * 100);
  drawTag(ctx, `${w1.toFixed(1)}x₁ + (${w2.toFixed(1)})x₂ + (${bias.toFixed(1)}) = 0`, rect.x + 12, rect.y + 10, palette.surface, palette.accent, palette.accent);

  return [
    { label: 'Độ chính xác', value: `${acc}% (${correct}/${pts.length})`, tone: acc >= 90 ? 'success' : 'warning' },
    { label: 'Số điểm phân sai', value: `${pts.length - correct} điểm`, tone: pts.length === correct ? 'success' : 'danger' },
  ];
}

function renderKmeansCluster(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const k = Math.round(numParam(params, 'k', 3));
  const iter = Math.round(numParam(params, 'iter', 5));
  const spread = numParam(params, 'spread', 0.7);

  // Deterministic 3-cluster synthetic data
  const anchors = [
    { x: -1.8, y: -0.9 },
    { x: 0.2, y: 1.5 },
    { x: 1.8, y: -0.7 },
  ];
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 36; i++) {
    const a = anchors[i % 3];
    const ang = i * 2.1;
    const r = ((i % 7) / 7) * 0.95 * spread;
    points.push({ x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r });
  }

  let centroids = [
    { x: -0.3, y: 0.1 },
    { x: 0.3, y: -0.1 },
    { x: 0.0, y: 0.3 },
    { x: -0.4, y: -0.3 },
  ].slice(0, k);

  let assign = new Array<number>(points.length).fill(0);
  let inertia = 0;

  for (let step = 0; step < iter; step++) {
    inertia = 0;
    assign = points.map((p) => {
      let best = 0;
      let bestD = Infinity;
      centroids.forEach((c, idx) => {
        const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = idx;
        }
      });
      inertia += bestD;
      return best;
    });

    const sums = Array.from({ length: k }, () => ({ x: 0, y: 0, n: 0 }));
    points.forEach((p, idx) => {
      const s = sums[assign[idx]];
      s.x += p.x;
      s.y += p.y;
      s.n++;
    });
    centroids = centroids.map((c, idx) =>
      sums[idx].n > 0 ? { x: sums[idx].x / sums[idx].n, y: sums[idx].y / sums[idx].n } : c
    );
  }

  const colors = [palette.blue, palette.teal, palette.rose, palette.amber];
  const rect = { x: 28, y: 26, w: width - 56, h: height - 52 };
  const map = drawGridAxes(ctx, rect, -3.2, 3.2, -2.5, 2.8, palette, { xLabel: 'x', yLabel: 'y' });

  points.forEach((p, idx) => {
    const col = colors[assign[idx] % colors.length];
    const [px, py] = map.toPx(p.x, p.y);
    const [cx, cy] = map.toPx(centroids[assign[idx]].x, centroids[assign[idx]].y);
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawGlowDot(ctx, px, py, 4.5, col);
  });

  centroids.forEach((c, idx) => {
    const [cx, cy] = map.toPx(c.x, c.y);
    const col = colors[idx % colors.length];
    ctx.fillStyle = col;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  drawTag(ctx, `K = ${k} · Vòng lặp #${iter}`, rect.x + 10, rect.y + 10, palette.surface, palette.accent, palette.accent);

  return [
    { label: 'Tổng bình phương sai số', value: inertia.toFixed(2), tone: 'primary' },
    { label: 'Số cụm K', value: `${k} cụm`, tone: 'success' },
  ];
}

function renderGameOfLife(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, pointer, time } = sim;
  const seed = strParam(params, 'seed', 'glider');
  const tickRate = numParam(params, 'tickRate', 7);

  const cols = 30;
  const rows = 18;

  if (!Array.isArray(state.golGrid) || state.golSeed !== seed) {
    state.golSeed = seed;
    state.golGen = 0;
    state.golLastT = time;
    const grid = new Array<number>(cols * rows).fill(0);
    const set = (r: number, c: number) => {
      if (r >= 0 && r < rows && c >= 0 && c < cols) grid[r * cols + c] = 1;
    };
    if (seed === 'glider') {
      [[2, 3], [3, 4], [4, 2], [4, 3], [4, 4]].forEach(([r, c]) => set(r, c));
      [[8, 10], [9, 11], [10, 9], [10, 10], [10, 11]].forEach(([r, c]) => set(r, c));
    } else if (seed === 'oscillator') {
      const r0 = 8, c0 = 14;
      [[0, 0], [0, 1], [0, -1], [0, 2], [0, -2], [-2, 0], [2, 0]].forEach(([dr, dc]) => set(r0 + dr, c0 + dc));
    } else {
      for (let i = 0; i < cols * rows; i++) {
        grid[i] = ((i * 73 + 17) % 10) < 3 ? 1 : 0;
      }
    }
    state.golGrid = grid;
  }

  let grid = state.golGrid as number[];
  const cell = Math.min((width - 48) / cols, (height - 62) / rows);
  const ox = (width - cell * cols) / 2;
  const oy = 42;

  if (pointer.clicked && pointer.inside) {
    const c = Math.floor((pointer.x - ox) / cell);
    const r = Math.floor((pointer.y - oy) / cell);
    if (c >= 0 && c < cols && r >= 0 && r < rows) {
      grid[r * cols + c] = grid[r * cols + c] ? 0 : 1;
    }
  }

  const lastT = Number(state.golLastT) || 0;
  if (playing && time - lastT >= 1 / Math.max(1, tickRate)) {
    state.golLastT = time;
    state.golGen = (Number(state.golGen) || 0) + 1;
    const next = new Array<number>(cols * rows).fill(0);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let live = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = (r + dr + rows) % rows;
            const nc = (c + dc + cols) % cols;
            live += grid[nr * cols + nc];
          }
        }
        const cur = grid[r * cols + c];
        next[r * cols + c] = cur ? (live === 2 || live === 3 ? 1 : 0) : (live === 3 ? 1 : 0);
      }
    }
    grid = next;
    state.golGrid = next;
  }

  let aliveCount = 0;
  ctx.save();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const alive = grid[r * cols + c] === 1;
      if (alive) aliveCount++;
      ctx.fillStyle = alive ? palette.accent : palette.surface;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 0.8;
      ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
      ctx.strokeRect(ox + c * cell, oy + r * cell, cell, cell);
    }
  }
  drawTag(ctx, `Thế hệ #${state.golGen || 0} · Nhấp ô để thêm tế bào`, ox, 12, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Thế hệ', value: `#${Number(state.golGen) || 0}`, tone: 'primary' },
    { label: 'Tế bào đang sống', value: `${aliveCount} ô`, tone: 'success' },
  ];
}

function renderHashTable(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const mode = strParam(params, 'collision', 'probing');
  const m = Math.round(numParam(params, 'buckets', 11));
  const nKeys = Math.round(numParam(params, 'keysCount', 8));

  const sampleKeys = [15, 26, 37, 19, 41, 8, 52, 63, 22, 33, 44, 55].slice(0, clamp(nKeys, 1, 12));
  const buckets: number[][] = Array.from({ length: m }, () => []);
  const slots: Array<{ key: number; origin: number } | null> = new Array(m).fill(null);
  let collisions = 0;

  if (mode === 'chaining') {
    sampleKeys.forEach((k) => {
      const h = k % m;
      if (buckets[h].length > 0) collisions++;
      buckets[h].push(k);
    });
  } else {
    sampleKeys.forEach((k) => {
      const h = k % m;
      let idx = h;
      let step = 0;
      while (slots[idx] !== null && step < m) {
        if (step === 0) collisions++;
        step++;
        idx = (h + step) % m;
      }
      if (step < m) slots[idx] = { key: k, origin: h };
    });
  }

  const padX = 28;
  const colW = (width - padX * 2) / m;
  const topY = 66;

  ctx.save();
  for (let i = 0; i < m; i++) {
    const x = padX + i * colW + 3;
    const w = colW - 6;

    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.beginPath();
    ctx.roundRect(x, topY, w, 34, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.secondary;
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`[${i}]`, x + w / 2, topY + 21);

    if (mode === 'probing') {
      const item = slots[i];
      if (item) {
        const shifted = item.origin !== i;
        ctx.fillStyle = shifted ? palette.amber : palette.accent;
        ctx.beginPath();
        ctx.roundRect(x, topY + 46, w, 44, 6);
        ctx.fill();
        ctx.fillStyle = shifted ? '#111827' : '#FFFFFF';
        ctx.font = '700 13px Inter, system-ui, sans-serif';
        ctx.fillText(String(item.key), x + w / 2, topY + 72);
      }
    } else {
      buckets[i].forEach((k, pos) => {
        const by = topY + 46 + pos * 40;
        const isHit = pos > 0;
        ctx.fillStyle = isHit ? palette.rose : palette.accent;
        ctx.beginPath();
        ctx.roundRect(x, by, w, 32, 6);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 12px Inter, system-ui, sans-serif';
        ctx.fillText(String(k), x + w / 2, by + 20);
      });
    }
  }

  drawTag(ctx, `Khóa đầu vào: ${sampleKeys.join(', ')}`, padX, 20, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  const loadFactor = sampleKeys.length / m;
  return [
    { label: 'Hệ số tải α = N/M', value: loadFactor.toFixed(2), tone: loadFactor > 0.75 ? 'warning' : 'success' },
    { label: 'Số lần va chạm', value: `${collisions} lần`, tone: collisions > 2 ? 'danger' : 'primary' },
  ];
}

type HuffNode = { ch?: string; freq: number; left?: HuffNode; right?: HuffNode };

function renderHuffmanCoding(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const fA = numParam(params, 'freqA', 50);
  const fB = numParam(params, 'freqB', 25);
  const fC = numParam(params, 'freqC', 15);
  const fD = 10;

  let nodes: HuffNode[] = [
    { ch: 'A', freq: fA },
    { ch: 'B', freq: fB },
    { ch: 'C', freq: fC },
    { ch: 'D', freq: fD },
  ];
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.freq - b.freq);
    const left = nodes.shift()!;
    const right = nodes.shift()!;
    nodes.push({ freq: left.freq + right.freq, left, right });
  }
  const root = nodes[0];
  const codes: Record<string, string> = {};
  const collectCodes = (n: HuffNode, prefix: string) => {
    if (n.ch) codes[n.ch] = prefix || '0';
    if (n.left) collectCodes(n.left, prefix + '0');
    if (n.right) collectCodes(n.right, prefix + '1');
  };
  collectCodes(root, '');

  ctx.save();
  const drawTree = (n: HuffNode, x: number, y: number, span: number) => {
    if (n.left) {
      const lx = x - span;
      const ly = y + 66;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.fillStyle = palette.teal;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText('0', (x + lx) / 2 - 10, (y + ly) / 2);
      drawTree(n.left, lx, ly, span * 0.56);
    }
    if (n.right) {
      const rx = x + span;
      const ry = y + 66;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.fillStyle = palette.rose;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText('1', (x + rx) / 2 + 10, (y + ry) / 2);
      drawTree(n.right, rx, ry, span * 0.56);
    }

    ctx.fillStyle = n.ch ? palette.accent : palette.surface;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, n.ch ? 21 : 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = n.ch ? '#FFFFFF' : palette.text;
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.ch ? `${n.ch}:${n.freq}` : String(n.freq), x, y);
  };

  drawTree(root, width * 0.45, 58, Math.min(130, width * 0.22));

  // Code table on the right
  const items = [
    { ch: 'A', f: fA },
    { ch: 'B', f: fB },
    { ch: 'C', f: fC },
    { ch: 'D', f: fD },
  ];
  const tx = width - 175;
  items.forEach((it, idx) => {
    const ty = 48 + idx * 36;
    drawTag(ctx, `${it.ch} (${it.f}) → ${codes[it.ch]}`, tx, ty, palette.surface, palette.accent, palette.border);
  });
  ctx.restore();

  const totalF = fA + fB + fC + fD;
  const avgBits = items.reduce((sum, it) => sum + (it.f / totalF) * codes[it.ch].length, 0);
  const savedPct = ((2 - avgBits) / 2) * 100;

  return [
    { label: 'Số bit trung bình', value: `${avgBits.toFixed(2)} bit/ký tự`, tone: 'primary' },
    { label: 'Tiết kiệm so với 2 bit', value: `${Math.max(0, savedPct).toFixed(1)}%`, tone: savedPct > 15 ? 'success' : 'neutral' },
    { label: 'Mã A', value: `"${codes.A}" (${codes.A.length} bit)`, tone: 'warning' },
  ];
}

function renderRecursionFractal(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const depth = Math.round(numParam(params, 'depth', 7));
  const angleDeg = numParam(params, 'angle', 28);
  const ratio = numParam(params, 'ratio', 0.7);

  const angleRad = (angleDeg * Math.PI) / 180;
  let calls = 0;

  ctx.save();
  const drawBranch = (x: number, y: number, len: number, dir: number, d: number) => {
    calls++;
    const x2 = x + Math.cos(dir) * len;
    const y2 = y + Math.sin(dir) * len;
    ctx.strokeStyle = d <= 2 ? palette.teal : palette.accent;
    ctx.lineWidth = clamp(d * 0.9, 1, 8);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (d > 1) {
      drawBranch(x2, y2, len * ratio, dir - angleRad, d - 1);
      drawBranch(x2, y2, len * ratio, dir + angleRad, d - 1);
    }
  };

  drawBranch(width * 0.5, height - 26, Math.min(height * 0.25, 92), -Math.PI / 2, depth);
  drawTag(ctx, `Độ sâu N=${depth} · Góc ±${angleDeg}°`, 20, 18, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Tổng lời gọi đệ quy', value: `${calls} lần`, tone: 'primary' },
    { label: 'Số lá ở tầng cuối', value: `${Math.pow(2, depth - 1)} lá`, tone: 'success' },
  ];
}

function renderFsmTraffic(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const greenSec = numParam(params, 'greenSec', 4);
  const ped = boolParam(params, 'pedRequest', false);

  const gDur = ped ? Math.max(1.5, greenSec * 0.6) : greenSec;
  const yDur = 1.6;
  const rDur = 3.5;
  const cycle = gDur + yDur + rDur;
  const ph = ((time % cycle) + cycle) % cycle;

  let active = 0; // 0=GREEN, 1=YELLOW, 2=RED
  let rem = gDur - ph;
  if (ph >= gDur && ph < gDur + yDur) {
    active = 1;
    rem = gDur + yDur - ph;
  } else if (ph >= gDur + yDur) {
    active = 2;
    rem = cycle - ph;
  }

  const states = [
    { name: 'XANH (Đi)', x: width * 0.34, y: height * 0.32, color: '#10B981' },
    { name: 'VÀNG (Chậm)', x: width * 0.68, y: height * 0.32, color: '#F59E0B' },
    { name: 'ĐỎ (Dừng)', x: width * 0.51, y: height * 0.72, color: '#EF4444' },
  ];

  ctx.save();
  // Directed state transitions
  const edges: Array<[number, number, string]> = [
    [0, 1, 'Hết giờ / Nút bấm'],
    [1, 2, '1.6s'],
    [2, 0, '3.5s'],
  ];
  edges.forEach(([u, v, lbl]) => {
    const a = states[u];
    const b = states[v];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const isHot = u === active;
    drawArrow(
      ctx,
      a.x + Math.cos(ang) * 44,
      a.y + Math.sin(ang) * 44,
      b.x - Math.cos(ang) * 46,
      b.y - Math.sin(ang) * 46,
      isHot ? palette.accent : palette.border,
      isHot ? 2.8 : 1.6,
      8
    );
    ctx.fillStyle = palette.secondary;
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, (a.x + b.x) / 2, (a.y + b.y) / 2 - 8);
  });

  states.forEach((st, idx) => {
    const isAct = idx === active;
    ctx.fillStyle = isAct ? st.color : palette.surface;
    ctx.strokeStyle = st.color;
    ctx.lineWidth = isAct ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isAct ? '#FFFFFF' : palette.text;
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.name, st.x, st.y);
  });

  drawTag(ctx, `Còn lại: ${Math.max(0.1, rem).toFixed(1)}s`, 20, 18, palette.surface, states[active].color, states[active].color);
  ctx.restore();

  return [
    { label: 'Trạng thái FSM', value: states[active].name, tone: active === 0 ? 'success' : active === 1 ? 'warning' : 'danger' },
    { label: 'Đếm ngược pha', value: `${Math.max(0.1, rem).toFixed(1)} s`, tone: 'primary' },
  ];
}

export function renderCsSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'cs-sorting-race':
      return renderSortingRace(sim);
    case 'cs-binary-search':
      return renderBinarySearch(sim);
    case 'cs-pathfinding-bfs':
      return renderPathfindingBfs(sim);
    case 'cs-bst-traversal':
      return renderBstTraversal(sim);
    case 'cs-logic-gates':
      return renderLogicGates(sim);
    case 'cs-perceptron':
      return renderPerceptron(sim);
    case 'cs-kmeans-cluster':
      return renderKmeansCluster(sim);
    case 'cs-game-of-life':
      return renderGameOfLife(sim);
    case 'cs-hash-table':
      return renderHashTable(sim);
    case 'cs-huffman-coding':
      return renderHuffmanCoding(sim);
    case 'cs-recursion-fractal':
      return renderRecursionFractal(sim);
    case 'cs-fsm-traffic':
      return renderFsmTraffic(sim);
    default:
      return [];
  }
}
