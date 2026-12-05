import { LabDefinition, LabParamValues, LabSubjectId } from '../types';
import { LAB_SUBJECTS } from './subjects';
import { CALCULUS_LABS } from './calculusLabs';
import { PHYSICS_LABS } from './physicsLabs';
import { CHEMISTRY_LABS } from './chemistryLabs';
import { BIOLOGY_LABS } from './biologyLabs';
import { PROBGEO_LABS } from './probGeoLabs';
import { ASTRO_LABS } from './astroLabs';
import { CS_LABS } from './csLabs';
import { ENGINEERING_LABS } from './engineeringLabs';
import { QUANTUM_LABS } from './quantumLabs';
import { FINANCE_LABS } from './financeLabs';
import { AI_LABS } from './aiLabs';
import { BIOMED_LABS } from './biomedLabs';

export { LAB_SUBJECTS };

export const LABS_BY_SUBJECT: Record<LabSubjectId, LabDefinition[]> = {
  calculus: CALCULUS_LABS,
  physics: PHYSICS_LABS,
  chemistry: CHEMISTRY_LABS,
  biology: BIOLOGY_LABS,
  probgeo: PROBGEO_LABS,
  astro: ASTRO_LABS,
  cs: CS_LABS,
  engineering: ENGINEERING_LABS,
  quantum: QUANTUM_LABS,
  finance: FINANCE_LABS,
  ai: AI_LABS,
  biomed: BIOMED_LABS,
};

export const ALL_LABS: LabDefinition[] = [
  ...CALCULUS_LABS,
  ...PHYSICS_LABS,
  ...CHEMISTRY_LABS,
  ...BIOLOGY_LABS,
  ...PROBGEO_LABS,
  ...ASTRO_LABS,
  ...CS_LABS,
  ...ENGINEERING_LABS,
  ...QUANTUM_LABS,
  ...FINANCE_LABS,
  ...AI_LABS,
  ...BIOMED_LABS,
];

export function getLabById(id: string): LabDefinition | undefined {
  return ALL_LABS.find((lab) => lab.id === id);
}

export function getDefaultParams(lab: LabDefinition): LabParamValues {
  const values: LabParamValues = {};
  for (const param of lab.params) {
    values[param.key] = param.defaultValue;
  }
  return values;
}
