import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  FlaskConical,
  LockKeyhole,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { CourseItem, NeuronEdge, NeuronNode } from '../types';
import {
  buildNeuronMapModel,
  getNeuronLabel,
  neuronStatusMeta,
  NeuronRole,
} from './neuron/neuronMapModel';

interface NeuronGraphViewProps {
  course: CourseItem;
  nodes: NeuronNode[];
  edges: NeuronEdge[];
  onSelectNode: (node: NeuronNode) => void;
  onStartLesson: (node: NeuronNode) => void;
  onStartQuiz: (node: NeuronNode) => void;
}

const roleLabel: Record<NeuronRole, string> = {
  GOAL: 'Level 3 · Course goal',
  PHASE: 'Level 2 · Skill cluster',
  SKILL: 'Level 1 · Learning neuron',
  ATOM: 'Level 0 · Supporting concept',
  CHECKPOINT: 'Mastery checkpoint',
  RESOURCE: 'Supporting resource',
};

const NodeGlyph = ({ role, completed }: { role: NeuronRole; completed: boolean }) => {
  if (completed) return <Check className="h-4 w-4" strokeWidth={3} />;
  if (role === 'GOAL') return <Target className="h-6 w-6" />;
  if (role === 'PHASE') return <Brain className="h-5 w-5" />;
  if (role === 'CHECKPOINT') return <Trophy className="h-4 w-4" />;
  if (role === 'RESOURCE') return <FileText className="h-4 w-4" />;
  return <BookOpen className="h-4 w-4" />;
};

export const NeuronGraphView: React.FC<NeuronGraphViewProps> = ({
  course,
  nodes,
  edges: _edges,
  onSelectNode,
  onStartLesson,
  onStartQuiz,
}) => {
  const model = useMemo(() => buildNeuronMapModel(course, nodes), [course, nodes]);
  const [selectedNodeId, setSelectedNodeId] = useState(model.nextNeuron?.id || model.center.node.id);
  const fitZoom = () => typeof window !== 'undefined' && window.innerWidth < 640 ? 0.36 : 0.9;
  const [zoom, setZoom] = useState(fitZoom);
  const selected = model.neurons.find((item) => item.node.id === selectedNodeId) || model.center;
  const recommendation = model.nextNeuron || model.center.node;
  const collectionPercent = model.totalCollectible > 0
    ? Math.round((model.collectedCount / model.totalCollectible) * 100)
    : 0;
  const formatScheduledStart = (value?: string) => value
    ? new Intl.DateTimeFormat('en-US', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
    : null;

  const activateNode = (node: NeuronNode, role: NeuronRole) => {
    if (node.status === 'LOCKED' || role === 'GOAL' || role === 'PHASE') return;
    if (role === 'CHECKPOINT') onStartQuiz(node);
    else onStartLesson(node);
  };

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-xl border border-indigo-400/25 bg-[radial-gradient(circle_at_15%_20%,rgba(79,70,229,0.28),transparent_38%),#080d1b] ">
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/35 bg-amber-400/10 text-amber-300">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wide text-indigo-200">Recommended next neuron</p>
              <h2 className="mt-1 truncate text-lg font-black text-white">{getNeuronLabel(recommendation)}</h2>
              <p className="mt-1 text-sm text-slate-400">
                {recommendation.status === 'IN_PROGRESS'
                  ? 'Continue the active lesson while the context is fresh.'
                  : 'This is the closest available step on your learning path.'}
              </p>
              {formatScheduledStart(recommendation.scheduledStart) && <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-cyan-300"><CalendarClock className="h-3.5 w-3.5" />{formatScheduledStart(recommendation.scheduledStart)}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const positioned = model.neurons.find((item) => item.node.id === recommendation.id);
              if (positioned) activateNode(recommendation, positioned.role);
            }}
            disabled={recommendation.id === model.center.node.id || recommendation.status === 'LOCKED'}
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            Study this neuron
          </button>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 ">
          <header className="flex flex-col gap-4 border-b border-slate-800 px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-indigo-300" />
                <h2 className="font-black text-white">Neuron map</h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">Select a neuron to inspect its learning evidence and next action.</p>
              <p className="mt-2 text-[11px] font-semibold text-cyan-300 sm:hidden">Overview mode · zoom in to read each branch</p>
            </div>
            <div className="flex flex-wrap items-center gap-2" aria-label="Neuron status legend">
              {(['COMPLETED', 'IN_PROGRESS', 'AVAILABLE', 'FAILED', 'LOCKED'] as const).map((status) => (
                <span key={status} className="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: neuronStatusMeta[status].color }} />
                  {neuronStatusMeta[status].label}
                </span>
              ))}
            </div>
          </header>

          <div className="relative h-[420px] overflow-auto bg-[linear-gradient(rgba(99,102,241,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.06)_1px,transparent_1px)] bg-[size:28px_28px] sm:h-[610px]">
            <div
              className="relative origin-top-left transition-transform duration-200"
              style={{ width: model.width, height: model.height, transform: `scale(${zoom})` }}
            >
              <svg width={model.width} height={model.height} className="absolute inset-0" aria-hidden="true">
                <defs>
                  <filter id="neuron-glow" x="-100%" y="-100%" width="300%" height="300%">
                    <feGaussianBlur stdDeviation="7" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                  <marker id="neuron-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--replan-action)" />
                  </marker>
                </defs>
                {model.connections.map((connection) => {
                  const meta = neuronStatusMeta[connection.target.node.status];
                  const midX = (connection.source.x + connection.target.x) / 2;
                  const midY = (connection.source.y + connection.target.y) / 2;
                  return (
                    <path
                      key={connection.id}
                      d={`M ${connection.source.x} ${connection.source.y} Q ${midX} ${midY} ${connection.target.x} ${connection.target.y}`}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth={connection.target.role === 'PHASE' ? 3 : 2}
                      strokeOpacity={connection.target.node.status === 'LOCKED' ? 0.25 : 0.65}
                      strokeDasharray={connection.target.node.status === 'LOCKED' ? '7 8' : undefined}
                      markerEnd="url(#neuron-arrow)"
                    />
                  );
                })}
              </svg>

              {model.neurons.map((positioned) => {
                const { node, role } = positioned;
                const meta = neuronStatusMeta[node.status];
                const isSelected = selected.node.id === node.id;
                const isGoal = role === 'GOAL';
                const size = isGoal ? 112 : role === 'PHASE' ? 72 : 48;
                const canStart = node.status !== 'LOCKED' && role !== 'GOAL' && role !== 'PHASE';
                return (
                  <button
                    type="button"
                    key={node.id}
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      onSelectNode(node);
                    }}
                    onDoubleClick={() => activateNode(node, role)}
                    className="focus-ring group absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
                    style={{ left: positioned.x, top: positioned.y, width: isGoal ? 190 : role === 'PHASE' ? 150 : 116 }}
                    aria-label={`${roleLabel[role]}: ${getNeuronLabel(node)}. ${meta.label}${canStart ? '. Double click to start.' : ''}`}
                  >
                    <span
                      className={`relative flex items-center justify-center rounded-full border text-white transition duration-200 group-hover:scale-110 ${isSelected ? 'ring-4 ring-white/25 ring-offset-4 ring-offset-slate-950' : ''}`}
                      style={{
                        width: size,
                        height: size,
                        borderColor: isGoal ? '#fbbf24' : meta.color,
                        borderWidth: isGoal ? 5 : role === 'PHASE' ? 3 : 2,
                        background: isGoal ? 'radial-gradient(circle at 35% 30%, #4338ca, #111827 72%)' : meta.soft,
                        boxShadow: node.status === 'LOCKED' ? undefined : `0 0 ${isGoal ? 34 : 20}px ${meta.color}55`,
                        filter: isGoal || node.status === 'IN_PROGRESS' ? 'url(#neuron-glow)' : undefined,
                      }}
                    >
                      {node.status === 'LOCKED' ? <LockKeyhole className="h-4 w-4 text-slate-400" /> : <NodeGlyph role={role} completed={node.status === 'COMPLETED'} />}
                      {node.status === 'IN_PROGRESS' && <span className="absolute inset-[-9px] animate-pulse rounded-full border border-sky-300/60" />}
                    </span>
                    <span className={`mt-2 rounded-lg border px-2 py-1 text-[10px] font-bold leading-tight backdrop-blur ${
                      isSelected ? 'border-indigo-300/60 bg-indigo-950/95 text-white' : 'border-slate-700/80 bg-slate-950/90 text-slate-300'
                    }`}>
                      {isGoal ? getNeuronLabel(node) : role === 'PHASE' ? `Cluster ${positioned.branchIndex + 1}` : getNeuronLabel(node)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="sticky bottom-4 ml-auto mr-4 flex w-fit items-center gap-1 rounded-2xl border border-slate-700 bg-slate-950/90 p-1 shadow-xl backdrop-blur">
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.32, value - 0.1))} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"><Minus className="h-4 w-4" /></button>
              <span className="w-12 text-center text-xs font-bold text-slate-400">{Math.round(zoom * 100)}%</span>
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.15, value + 0.1))} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"><Plus className="h-4 w-4" /></button>
              <button type="button" aria-label="Reset zoom" onClick={() => setZoom(fitZoom())} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"><RotateCcw className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-amber-300/25 bg-gradient-to-br from-amber-400/10 to-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-200">Course mastery</p>
                <p className="mt-1 text-3xl font-black text-white">{model.collectedCount}<span className="text-base text-slate-500">/{model.totalCollectible}</span></p>
              </div>
              <Trophy className="h-8 w-8 text-amber-300" />
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-950">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400" style={{ width: `${collectionPercent}%` }} />
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-400">Green neurons have verified completion evidence.</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold" style={{ color: neuronStatusMeta[selected.node.status].color }}>{roleLabel[selected.role]}</span>
                <h3 className="mt-1 text-base font-black text-white">{getNeuronLabel(selected.node)}</h3>
              </div>
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: neuronStatusMeta[selected.node.status].color }} />
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-400">{selected.node.summaryText || 'Complete this neuron to expand your skill map.'}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
              {selected.node.estimatedMinutes > 0 && <span className="flex items-center gap-1 rounded-full bg-slate-950 px-2.5 py-1"><Clock3 className="h-3 w-3" />{selected.node.estimatedMinutes} min</span>}
              <span className="rounded-full bg-slate-950 px-2.5 py-1">{neuronStatusMeta[selected.node.status].label}</span>
            </div>
            {formatScheduledStart(selected.node.scheduledStart) && <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-xs leading-5 text-cyan-100"><CalendarClock className="mr-1.5 inline h-4 w-4" />Scheduled: {formatScheduledStart(selected.node.scheduledStart)}</div>}
            {selected.role !== 'GOAL' && selected.role !== 'PHASE' && (
              <button
                type="button"
                onClick={() => activateNode(selected.node, selected.role)}
                disabled={selected.node.status === 'LOCKED'}
                className="focus-ring mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-4 py-3 text-sm font-black text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
              >
                {selected.node.status === 'LOCKED' ? <LockKeyhole className="h-4 w-4" /> : selected.role === 'CHECKPOINT' ? <FlaskConical className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                {selected.node.status === 'LOCKED' ? 'Complete the previous neuron' : selected.role === 'CHECKPOINT' ? 'Take the checkpoint' : 'Start learning'}
                {selected.node.status !== 'LOCKED' && <ArrowRight className="h-4 w-4" />}
              </button>
            )}
          </div>

          <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/20 p-4 text-sm text-emerald-100">
            <div className="flex items-center gap-2 font-bold"><CheckCircle2 className="h-4 w-4" /> How to read the map</div>
            <p className="mt-2 text-xs leading-5 text-emerald-100/70">Level 0 supports a lesson. Level 1 lessons unlock a Level 2 cluster quiz. Completing every cluster unlocks the Level 3 final test.</p>
          </div>
        </aside>
      </section>
    </div>
  );
};
