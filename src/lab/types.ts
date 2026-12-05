export type LabSubjectId =
  | 'calculus'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'probgeo'
  | 'astro'
  | 'cs'
  | 'engineering'
  | 'quantum'
  | 'finance'
  | 'ai'
  | 'biomed';

export type LabDomainId = 'all' | 'math' | 'physics' | 'bio' | 'tech';

export interface CustomLabPreset {
  id: string;
  label: string;
  values: LabParamValues;
  createdAt: string;
}

export interface LabQuizQuestion {
  prompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface LabPathway {
  id: string;
  title: string;
  badge: string;
  summary: string;
  accent: string;
  labIds: string[];
}

export interface LabSubjectMeta {
  id: LabSubjectId;
  name: string;
  englishName: string;
  tagline: string;
  accentLight: string;
  accentDark: string;
  symbols: string[];
  topics: string[];
  domain: Exclude<LabDomainId, 'all'>;
}

export interface LabTrialRow {
  id: string;
  timestamp: string;
  label: string;
  params: Record<string, string>;
  readouts: Array<{ label: string; value: string }>;
}

export interface LabRangeParamDef {
  key: string;
  label: string;
  type: 'range';
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
}

export interface LabSelectOption {
  value: string;
  label: string;
}

export interface LabSelectParamDef {
  key: string;
  label: string;
  type: 'select';
  options: LabSelectOption[];
  defaultValue: string;
}

export interface LabToggleParamDef {
  key: string;
  label: string;
  type: 'toggle';
  defaultValue: boolean;
}

export type LabParamDef = LabRangeParamDef | LabSelectParamDef | LabToggleParamDef;

export type LabParamValues = Record<string, number | string | boolean>;

export interface LabPreset {
  id: string;
  label: string;
  values: LabParamValues;
}

export interface LabReadout {
  label: string;
  value: string;
  unit?: string;
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
}

export interface LabDefinition {
  id: string;
  subject: LabSubjectId;
  index: number;
  title: string;
  concept: string;
  cue: string;
  category: string;
  summary: string;
  formula: string;
  realWorld: string;
  tryPrompts: string[];
  params: LabParamDef[];
  presets: LabPreset[];
}

export interface SimPalette {
  isDark: boolean;
  bg: string;
  surface: string;
  subtle: string;
  grid: string;
  axis: string;
  text: string;
  secondary: string;
  border: string;
  accent: string;
  blue: string;
  teal: string;
  amber: string;
  rose: string;
  purple: string;
}

export interface SimPointer {
  x: number;
  y: number;
  normX: number;
  normY: number;
  down: boolean;
  inside: boolean;
  clicked: boolean;
}

export interface SimContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  dt: number;
  playing: boolean;
  params: LabParamValues;
  palette: SimPalette;
  pointer: SimPointer;
  state: Record<string, unknown>;
}

export type SimRenderer = (sim: SimContext) => LabReadout[];
