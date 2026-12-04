import { CourseItem, NeuronNode, NodeStatus } from '../../types';

export type NeuronRole = 'GOAL' | 'PHASE' | 'SKILL' | 'ATOM' | 'CHECKPOINT' | 'RESOURCE';

export interface PositionedNeuron {
  node: NeuronNode;
  role: NeuronRole;
  x: number;
  y: number;
  parentId?: string;
  branchIndex: number;
}

export interface NeuronMapModel {
  width: number;
  height: number;
  center: PositionedNeuron;
  neurons: PositionedNeuron[];
  connections: Array<{
    id: string;
    source: PositionedNeuron;
    target: PositionedNeuron;
  }>;
  totalCollectible: number;
  collectedCount: number;
  nextNeuron?: NeuronNode;
}

export const neuronStatusMeta: Record<NodeStatus, { color: string; soft: string; label: string }> = {
  COMPLETED: { color: 'var(--rp-success)', soft: 'var(--rp-success-bg)', label: 'Mastered' },
  IN_PROGRESS: { color: 'var(--rp-primary)', soft: 'var(--rp-active)', label: 'In progress' },
  AVAILABLE: { color: 'var(--rp-warning)', soft: 'var(--rp-warning-bg)', label: 'Available' },
  FAILED: { color: 'var(--rp-danger)', soft: 'var(--rp-danger-bg)', label: 'Needs review' },
  LOCKED: { color: 'var(--rp-control)', soft: 'var(--rp-subtle)', label: 'Locked' },
};

const cleanTitle = (title: string) =>
  title
    .replace(/^\p{Extended_Pictographic}\ufe0f?\s*/u, '')
    .replace(/^(Mục tiêu|Pillar|Phase|Checkpoint Quiz|Checkpoint)\s*\d*\s*:\s*/i, '')
    .trim();

export const getNeuronLabel = (node: NeuronNode) => cleanTitle(node.title);

export const buildNeuronMapModel = (course: CourseItem, sourceNodes: NeuronNode[]): NeuronMapModel => {
  const width = 1100;
  const height = 800;
  const centerPoint = { x: 550, y: 400 };
  const nodes = sourceNodes.length > 0 ? sourceNodes : course.nodes || [];
  const root =
    nodes.find((node) => node.type === 'GOAL' || node.type === 'OUTCOME') ||
    nodes.find((node) => node.prerequisiteNodeIds.length === 0) ||
    ({
      id: `goal-${course.id}`,
      courseId: course.id,
      title: `Goal: ${course.desiredOutcome || course.title}`,
      type: 'GOAL',
      status: course.status === 'COMPLETED' ? 'COMPLETED' : course.progress > 0 ? 'IN_PROGRESS' : 'AVAILABLE',
      estimatedMinutes: 0,
      required: true,
      prerequisiteNodeIds: [],
    } satisfies NeuronNode);

  const hasExplicitLevels = nodes.some((node) => node.level !== undefined || node.parentNodeId);
  if (hasExplicitLevels) {
    const center: PositionedNeuron = { node: root, role: 'GOAL', ...centerPoint, branchIndex: -1 };
    const neurons: PositionedNeuron[] = [center];
    const connections: NeuronMapModel['connections'] = [];
    const clusters = nodes.filter((node) => node.level === 2 && node.id !== root.id);
    const placed = new Map<string, PositionedNeuron>([[root.id, center]]);
    const radii: Record<number, number> = { 2: 150, 1: 275, 0: 370 };

    clusters.forEach((cluster, branchIndex) => {
      const branchAngle = (Math.PI * 2 * branchIndex) / Math.max(clusters.length, 1) - Math.PI / 2;
      const clusterPosition: PositionedNeuron = { node: cluster, role: 'PHASE', x: centerPoint.x + radii[2] * Math.cos(branchAngle), y: centerPoint.y + radii[2] * Math.sin(branchAngle), parentId: root.id, branchIndex };
      neurons.push(clusterPosition); placed.set(cluster.id, clusterPosition);
      connections.push({ id: `${root.id}-${cluster.id}`, source: center, target: clusterPosition });

      const lessons = nodes.filter((node) => node.level === 1 && node.parentNodeId === cluster.id);
      const checkpoints = nodes.filter((node) => (node.type === 'QUIZ' || node.type === 'ASSESSMENT') && node.parentNodeId === cluster.id);
      const branchNodes = [...lessons, ...checkpoints];
      branchNodes.forEach((node, childIndex) => {
        const spread = 0.9;
        const angle = branchAngle - spread / 2 + (spread * (childIndex + 1)) / (branchNodes.length + 1);
        const role: NeuronRole = node.type === 'QUIZ' || node.type === 'ASSESSMENT' ? 'CHECKPOINT' : 'SKILL';
        const position: PositionedNeuron = { node, role, x: centerPoint.x + radii[1] * Math.cos(angle), y: centerPoint.y + radii[1] * Math.sin(angle), parentId: cluster.id, branchIndex };
        neurons.push(position); placed.set(node.id, position);
        connections.push({ id: `${cluster.id}-${node.id}`, source: clusterPosition, target: position });

        const atoms = nodes.filter((candidate) => candidate.level === 0 && candidate.parentNodeId === node.id);
        atoms.forEach((atom, atomIndex) => {
          const atomSpread = 0.22;
          const atomAngle = angle - atomSpread / 2 + (atomSpread * (atomIndex + 1)) / (atoms.length + 1);
          const atomPosition: PositionedNeuron = { node: atom, role: atom.type === 'RESOURCE' ? 'RESOURCE' : 'ATOM', x: centerPoint.x + radii[0] * Math.cos(atomAngle), y: centerPoint.y + radii[0] * Math.sin(atomAngle), parentId: node.id, branchIndex };
          neurons.push(atomPosition); placed.set(atom.id, atomPosition);
          connections.push({ id: `${node.id}-${atom.id}`, source: position, target: atomPosition });
        });
      });
    });

    nodes.filter((node) => node.id !== root.id && !placed.has(node.id) && (node.type === 'ASSESSMENT' || node.level === 3)).forEach((node, index) => {
      const angle = Math.PI / 2 + index * 0.22;
      const position: PositionedNeuron = { node, role: 'CHECKPOINT', x: centerPoint.x + 225 * Math.cos(angle), y: centerPoint.y + 225 * Math.sin(angle), parentId: root.id, branchIndex: index };
      neurons.push(position); connections.push({ id: `${root.id}-${node.id}`, source: center, target: position });
    });

    const collectibleNodes = nodes.filter((node) => node.id !== root.id && node.type !== 'RESOURCE' && node.type !== 'PHASE');
    const nextNeuron = nodes.find((node) => node.id === course.currentNodeId && node.status !== 'COMPLETED') || nodes.find((node) => node.status === 'IN_PROGRESS') || nodes.find((node) => node.status === 'AVAILABLE' && node.id !== root.id && node.type !== 'PHASE');
    return { width, height, center, neurons, connections, totalCollectible: collectibleNodes.length, collectedCount: collectibleNodes.filter((node) => node.status === 'COMPLETED').length, nextNeuron };
  }

  const phaseCandidates = nodes.filter(
    (node) =>
      node.id !== root.id &&
      (node.type === 'PHASE' || node.id.includes('-p') || node.prerequisiteNodeIds.includes(root.id)),
  );
  const phases = phaseCandidates.slice(0, 4);
  const usedIds = new Set([root.id, ...phases.map((phase) => phase.id)]);
  const remaining = nodes.filter((node) => !usedIds.has(node.id));

  if (phases.length === 0 && remaining.length > 0) {
    phases.push(...remaining.slice(0, Math.min(4, remaining.length)));
    phases.forEach((phase) => usedIds.add(phase.id));
  }

  const center: PositionedNeuron = {
    node: root,
    role: 'GOAL',
    ...centerPoint,
    branchIndex: -1,
  };
  const neurons: PositionedNeuron[] = [center];
  const connections: NeuronMapModel['connections'] = [];
  const phaseRadius = 178;
  const childRadius = 305;
  const hasMappedChildren = remaining.some((node) =>
    phases.some((phase) => node.phaseId === phase.id || node.prerequisiteNodeIds.includes(phase.id)),
  );

  phases.forEach((phase, branchIndex) => {
    const angle = (Math.PI * 2 * branchIndex) / Math.max(phases.length, 1) - Math.PI / 2;
    const positionedPhase: PositionedNeuron = {
      node: phase,
      role: 'PHASE',
      x: centerPoint.x + phaseRadius * Math.cos(angle),
      y: centerPoint.y + phaseRadius * Math.sin(angle),
      parentId: root.id,
      branchIndex,
    };
    neurons.push(positionedPhase);
    connections.push({ id: `${root.id}-${phase.id}`, source: center, target: positionedPhase });

    let children = remaining.filter(
      (node) =>
        !usedIds.has(node.id) &&
        (node.phaseId === phase.id || node.prerequisiteNodeIds.includes(phase.id)),
    );
    if (children.length === 0 && !hasMappedChildren) {
      const unassigned = remaining.filter((node) => !usedIds.has(node.id));
      const chunkSize = Math.max(1, Math.ceil(unassigned.length / Math.max(phases.length - branchIndex, 1)));
      children = unassigned.slice(0, chunkSize);
    }

    children.slice(0, 4).forEach((child, childIndex, branchChildren) => {
      usedIds.add(child.id);
      const spread = branchChildren.length > 1 ? 0.72 : 0;
      const childAngle = angle - spread / 2 + (spread * childIndex) / Math.max(1, branchChildren.length - 1);
      const role: NeuronRole =
        child.type === 'ASSESSMENT' || child.type === 'QUIZ'
          ? 'CHECKPOINT'
          : child.type === 'RESOURCE'
            ? 'RESOURCE'
            : 'SKILL';
      const positionedChild: PositionedNeuron = {
        node: child,
        role,
        x: centerPoint.x + childRadius * Math.cos(childAngle),
        y: centerPoint.y + childRadius * Math.sin(childAngle),
        parentId: phase.id,
        branchIndex,
      };
      neurons.push(positionedChild);
      connections.push({ id: `${phase.id}-${child.id}`, source: positionedPhase, target: positionedChild });
    });
  });

  const unplaced = remaining.filter((node) => !usedIds.has(node.id)).slice(0, 4);
  unplaced.forEach((node, index) => {
    const angle = (Math.PI * 2 * index) / Math.max(unplaced.length, 1) - Math.PI / 2 + Math.PI / 4;
    const positioned: PositionedNeuron = {
      node,
      role: node.type === 'ASSESSMENT' || node.type === 'QUIZ' ? 'CHECKPOINT' : node.type === 'RESOURCE' ? 'RESOURCE' : 'SKILL',
      x: centerPoint.x + 285 * Math.cos(angle),
      y: centerPoint.y + 285 * Math.sin(angle),
      parentId: root.id,
      branchIndex: index,
    };
    neurons.push(positioned);
    connections.push({ id: `${root.id}-extra-${node.id}`, source: center, target: positioned });
  });

  const collectibleNodes = nodes.filter((node) => node.id !== root.id && node.type !== 'RESOURCE');
  const collectedCount = collectibleNodes.filter((node) => node.status === 'COMPLETED').length;
  const nextNeuron =
    nodes.find((node) => node.id === course.currentNodeId && node.status !== 'COMPLETED') ||
    nodes.find((node) => node.status === 'IN_PROGRESS') ||
    nodes.find((node) => node.status === 'AVAILABLE' && node.id !== root.id);

  return {
    width,
    height,
    center,
    neurons,
    connections,
    totalCollectible: collectibleNodes.length,
    collectedCount,
    nextNeuron,
  };
};
