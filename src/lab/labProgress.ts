import { createLocalStore } from '../study/localStore';
import type { CustomLabPreset, LabParamValues, LabTrialRow } from './types';

export interface LabProgressState {
  exploredIds: string[];
  favoriteIds: string[];
  recentIds: string[];
  completedMissions: Record<string, string[]>;
  trials: Record<string, LabTrialRow[]>;
  customPresets: Record<string, CustomLabPreset[]>;
  quizPassedIds: string[];
}

const INITIAL_PROGRESS: LabProgressState = {
  exploredIds: [],
  favoriteIds: [],
  recentIds: [],
  completedMissions: {},
  trials: {},
  customPresets: {},
  quizPassedIds: [],
};

const labProgressStore = createLocalStore<LabProgressState>('lab-progress', INITIAL_PROGRESS);

export function useLabProgress(): LabProgressState {
  const raw = labProgressStore.useValue();
  return {
    exploredIds: raw.exploredIds ?? [],
    favoriteIds: raw.favoriteIds ?? [],
    recentIds: raw.recentIds ?? [],
    completedMissions: raw.completedMissions ?? {},
    trials: raw.trials ?? {},
    customPresets: raw.customPresets ?? {},
    quizPassedIds: raw.quizPassedIds ?? [],
  };
}

export function recordLabVisit(labId: string) {
  labProgressStore.update((prev) => ({
    ...INITIAL_PROGRESS,
    ...prev,
    recentIds: [labId, ...(prev.recentIds ?? []).filter((id) => id !== labId)].slice(0, 6),
  }));
}

export function markLabExplored(labId: string) {
  labProgressStore.update((prev) => {
    const explored = prev.exploredIds ?? [];
    if (explored.includes(labId)) return prev;
    return { ...INITIAL_PROGRESS, ...prev, exploredIds: [...explored, labId] };
  });
}

export function toggleFavoriteLab(labId: string) {
  labProgressStore.update((prev) => {
    const favs = prev.favoriteIds ?? [];
    const exists = favs.includes(labId);
    return {
      ...INITIAL_PROGRESS,
      ...prev,
      favoriteIds: exists ? favs.filter((id) => id !== labId) : [labId, ...favs],
    };
  });
}

export function completeMission(labId: string, missionKey: string) {
  labProgressStore.update((prev) => {
    const missionsMap = prev.completedMissions ?? {};
    const current = missionsMap[labId] ?? [];
    if (current.includes(missionKey)) return prev;
    const nextList = [...current, missionKey];
    const explored = prev.exploredIds ?? [];
    const exploredIds = explored.includes(labId) ? explored : [...explored, labId];
    return {
      ...INITIAL_PROGRESS,
      ...prev,
      exploredIds,
      completedMissions: { ...missionsMap, [labId]: nextList },
    };
  });
}

export function markQuizPassed(labId: string) {
  labProgressStore.update((prev) => {
    const passed = prev.quizPassedIds ?? [];
    const explored = prev.exploredIds ?? [];
    return {
      ...INITIAL_PROGRESS,
      ...prev,
      exploredIds: explored.includes(labId) ? explored : [...explored, labId],
      quizPassedIds: passed.includes(labId) ? passed : [...passed, labId],
    };
  });
}

export function saveCustomPreset(labId: string, label: string, values: LabParamValues) {
  const cleanLabel = label.trim().slice(0, 28) || 'Cấu hình riêng';
  labProgressStore.update((prev) => {
    const map = prev.customPresets ?? {};
    const existing = map[labId] ?? [];
    const next: CustomLabPreset = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanLabel,
      values: { ...values },
      createdAt: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    };
    return {
      ...INITIAL_PROGRESS,
      ...prev,
      customPresets: { ...map, [labId]: [...existing, next].slice(-6) },
    };
  });
}

export function deleteCustomPreset(labId: string, presetId: string) {
  labProgressStore.update((prev) => {
    const map = prev.customPresets ?? {};
    const existing = map[labId] ?? [];
    return {
      ...INITIAL_PROGRESS,
      ...prev,
      customPresets: { ...map, [labId]: existing.filter((p) => p.id !== presetId) },
    };
  });
}

export function addLabTrial(labId: string, row: LabTrialRow) {
  labProgressStore.update((prev) => {
    const map = prev.trials ?? {};
    const existing = map[labId] ?? [];
    return {
      ...INITIAL_PROGRESS,
      ...prev,
      trials: { ...map, [labId]: [...existing, row].slice(-30) },
    };
  });
}

export function clearLabTrials(labId: string) {
  labProgressStore.update((prev) => {
    const nextTrials = { ...(prev.trials ?? {}) };
    delete nextTrials[labId];
    return { ...INITIAL_PROGRESS, ...prev, trials: nextTrials };
  });
}

export function computeLabXp(progress: LabProgressState): { xp: number; level: number; rank: string } {
  const exploredXp = progress.exploredIds.length * 10;
  const missionXp = Object.values(progress.completedMissions).reduce((s, arr) => s + arr.length * 5, 0);
  const quizXp = progress.quizPassedIds.length * 20;
  const trialXp = Object.values(progress.trials).reduce((s, arr) => s + arr.length * 2, 0);
  const xp = exploredXp + missionXp + quizXp + trialXp;
  const level = Math.floor(xp / 100) + 1;
  const rank =
    level >= 10
      ? 'Giáo sư STEM'
      : level >= 6
      ? 'Nhà nghiên cứu'
      : level >= 3
      ? 'Kỹ thuật viên'
      : 'Khám phá viên';
  return { xp, level, rank };
}

export function extractFirstNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '');
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

export function trialsToCsv(rows: LabTrialRow[]): string {
  if (!rows.length) return '';
  const paramKeys = Array.from(new Set(rows.flatMap((r) => Object.keys(r.params))));
  const readoutKeys = Array.from(new Set(rows.flatMap((r) => r.readouts.map((ro) => ro.label))));
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const headers = ['Lần đo', 'Thời gian', ...paramKeys, ...readoutKeys];
  const lines = [headers.map(esc).join(',')];
  for (const row of rows) {
    const roMap = new Map(row.readouts.map((ro) => [ro.label, ro.value]));
    const cols = [
      row.label,
      row.timestamp,
      ...paramKeys.map((k) => row.params[k] ?? ''),
      ...readoutKeys.map((k) => roMap.get(k) ?? ''),
    ];
    lines.push(cols.map(esc).join(','));
  }
  return lines.join('\n');
}

export function trialsToMarkdown(rows: LabTrialRow[]): string {
  if (!rows.length) return '';
  const paramKeys = Array.from(new Set(rows.flatMap((r) => Object.keys(r.params))));
  const readoutKeys = Array.from(new Set(rows.flatMap((r) => r.readouts.map((ro) => ro.label))));
  const headers = ['Lần đo', ...paramKeys, ...readoutKeys];
  const sep = headers.map(() => '---');
  const lines = [`| ${headers.join(' | ')} |`, `| ${sep.join(' | ')} |`];
  for (const row of rows) {
    const roMap = new Map(row.readouts.map((ro) => [ro.label, ro.value]));
    const cols = [
      row.label,
      ...paramKeys.map((k) => row.params[k] ?? '—'),
      ...readoutKeys.map((k) => roMap.get(k) ?? '—'),
    ];
    lines.push(`| ${cols.join(' | ')} |`);
  }
  return lines.join('\n');
}
