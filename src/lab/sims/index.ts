import { LabReadout, LabSubjectId, SimContext } from '../types';
import { renderCalculusSim } from './calculusSims';
import { renderPhysicsSim } from './physicsSims';
import { renderChemistrySim } from './chemistrySims';
import { renderBiologySim } from './biologySims';
import { renderProbGeoSim } from './probGeoSims';
import { renderAstroSim } from './astroSims';
import { renderCsSim } from './csSims';
import { renderEngineeringSim } from './engineeringSims';
import { renderQuantumSim } from './quantumSims';
import { renderFinanceSim } from './financeSims';
import { renderAiSim } from './aiSims';
import { renderBiomedSim } from './biomedSims';

export function runLabSimulation(
  subject: LabSubjectId,
  labId: string,
  sim: SimContext
): LabReadout[] {
  switch (subject) {
    case 'calculus':
      return renderCalculusSim(labId, sim);
    case 'physics':
      return renderPhysicsSim(labId, sim);
    case 'chemistry':
      return renderChemistrySim(labId, sim);
    case 'biology':
      return renderBiologySim(labId, sim);
    case 'probgeo':
      return renderProbGeoSim(labId, sim);
    case 'astro':
      return renderAstroSim(labId, sim);
    case 'cs':
      return renderCsSim(labId, sim);
    case 'engineering':
      return renderEngineeringSim(labId, sim);
    case 'quantum':
      return renderQuantumSim(labId, sim);
    case 'finance':
      return renderFinanceSim(labId, sim);
    case 'ai':
      return renderAiSim(labId, sim);
    case 'biomed':
      return renderBiomedSim(labId, sim);
    default:
      return [];
  }
}
