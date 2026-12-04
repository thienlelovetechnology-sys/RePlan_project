import React, { useMemo } from 'react';
import { CourseItem } from '../types';
import { buildNeuronMapModel, neuronStatusMeta } from './neuron/neuronMapModel';

interface MiniCourseGraphCoverProps {
  course: CourseItem;
}

export const MiniCourseGraphCover: React.FC<MiniCourseGraphCoverProps> = ({ course }) => {
  const model = useMemo(() => buildNeuronMapModel(course, course.nodes || []), [course]);
  const isCompleted = course.status === 'COMPLETED' || course.progress >= 1;
  const collectionProgress = model.totalCollectible > 0
    ? Math.round((model.collectedCount / model.totalCollectible) * 100)
    : Math.round(course.progress * 100);

  return (
    <div
      className="relative h-16 min-w-0 overflow-hidden bg-slate-900"
      role="img"
      aria-label={`Neuron map: ${model.neurons.length} nodes, ${model.collectedCount}/${model.totalCollectible} unlocked, ${collectionProgress}% collected`}
    >
      <svg viewBox={`0 0 ${model.width} ${model.height}`} className="h-full w-full" aria-hidden="true">
        {model.connections.map((connection) => {
          const status = neuronStatusMeta[connection.target.node.status];
          const midX = (connection.source.x + connection.target.x) / 2;
          const midY = (connection.source.y + connection.target.y) / 2;
          return (
            <path
              key={connection.id}
              d={`M ${connection.source.x} ${connection.source.y} Q ${midX} ${midY} ${connection.target.x} ${connection.target.y}`}
              fill="none"
              stroke={status.color}
              strokeWidth={connection.target.role === 'PHASE' ? 6 : 4}
              strokeOpacity={connection.target.node.status === 'LOCKED' ? 0.24 : 0.72}
              strokeDasharray={connection.target.node.status === 'LOCKED' ? '10 10' : undefined}
            />
          );
        })}

        {model.neurons.map((positioned) => {
          const meta = neuronStatusMeta[positioned.node.status];
          const isGoal = positioned.role === 'GOAL';
          const radius = isGoal ? 48 : positioned.role === 'PHASE' ? 30 : 18;
          const isActive = positioned.node.status === 'IN_PROGRESS' || positioned.node.id === course.currentNodeId;
          return (
            <g key={positioned.node.id} transform={`translate(${positioned.x} ${positioned.y})`}>
              {isActive && <circle r={radius + 15} fill="none" stroke={meta.color} strokeWidth="5" opacity="0.35" />}
              <circle
                r={radius}
                fill={isGoal ? 'var(--rp-active)' : meta.soft}
                stroke={isGoal ? (isCompleted ? 'var(--rp-success)' : 'var(--rp-primary)') : meta.color}
                strokeWidth={isGoal ? 10 : positioned.role === 'PHASE' ? 7 : 5}
              />
              <text y={isGoal ? 8 : 5} textAnchor="middle" fill="var(--rp-text)" fontSize={isGoal ? 28 : 14} fontWeight="600">
                {isGoal ? '✦' : positioned.role === 'PHASE' ? `P${positioned.branchIndex + 1}` : positioned.node.status === 'COMPLETED' ? '✓' : '•'}
              </text>
            </g>
          );
        })}
      </svg>

    </div>
  );
};
