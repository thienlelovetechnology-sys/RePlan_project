import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  Check,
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
import { HelpTip } from './ui/UiPrimitives';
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
      <section className="replan-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-active text-primary">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-primary">Recommended next</p>
                <HelpTip
                  title="Gợi ý bài tiếp theo"
                  text={
                    recommendation.status === 'IN_PROGRESS'
                      ? 'Tiếp tục bài đang học dở để giữ mạch kiến thức.'
                      : 'Bước gần nhất hiện có trên lộ trình học của bạn.'
                  }
                />
              </div>
              <h2 className="mt-0.5 truncate text-base font-semibold text-ink sm:text-lg">
                {getNeuronLabel(recommendation)}
              </h2>
              {formatScheduledStart(recommendation.scheduledStart) && (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-secondary">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatScheduledStart(recommendation.scheduledStart)}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const positioned = model.neurons.find((item) => item.node.id === recommendation.id);
              if (positioned) activateNode(recommendation, positioned.role);
            }}
            disabled={recommendation.id === model.center.node.id || recommendation.status === 'LOCKED'}
            data-variant="primary"
            className="replan-button shrink-0"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Study this neuron</span>
          </button>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="replan-panel overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-ink">Neuron map</h2>
              <HelpTip
                title="Cách đọc bản đồ"
                text="Chọn 1 điểm để xem chi tiết, nhấp đúp để mở bài."
                items={[
                  'Level 0: Kiến thức nền hỗ trợ',
                  'Level 1: Bài học mở khóa Quiz Level 2',
                  'Level 3: Kiểm tra tổng kết khóa học',
                ]}
                align="left"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Neuron status legend">
              {(['COMPLETED', 'IN_PROGRESS', 'AVAILABLE', 'FAILED', 'LOCKED'] as const).map((status) => (
                <span key={status} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-medium text-secondary">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: neuronStatusMeta[status].color }} />
                  {neuronStatusMeta[status].label}
                </span>
              ))}
            </div>
          </header>

          <div className="neuron-map-scroll relative h-[420px] overflow-auto sm:h-[610px]">
            <div
              className="relative origin-top-left transition-transform duration-200"
              style={{ width: model.width, height: model.height, transform: `scale(${zoom})` }}
            >
              <svg width={model.width} height={model.height} className="absolute inset-0" aria-hidden="true">
                <defs>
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
                      className={`relative flex items-center justify-center rounded-full border text-white transition duration-200 group-hover:scale-105 ${isSelected ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface' : ''}`}
                      style={{
                        width: size,
                        height: size,
                        borderColor: isGoal ? 'var(--rp-primary)' : meta.color,
                        borderWidth: isGoal ? 5 : role === 'PHASE' ? 3 : 2,
                        background: isGoal ? 'var(--rp-active)' : meta.soft,


                      }}
                    >
                      {node.status === 'LOCKED' ? <LockKeyhole className="h-4 w-4 text-slate-400" /> : <NodeGlyph role={role} completed={node.status === 'COMPLETED'} />}
                      {node.status === 'IN_PROGRESS' && <span className="absolute inset-[-9px] rounded-full border border-accent-outline" />}
                    </span>
                    <span className={`mt-2 rounded-lg border px-2 py-1 text-[10px] font-bold leading-tight ${
                      isSelected ? 'border-indigo-300/60 bg-indigo-950/95 text-white' : 'border-line bg-slate-950/90 text-slate-300'
                    }`}>
                      {isGoal ? getNeuronLabel(node) : role === 'PHASE' ? `Cluster ${positioned.branchIndex + 1}` : getNeuronLabel(node)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="sticky bottom-4 ml-auto mr-4 flex w-fit items-center gap-1 rounded-2xl border border-line bg-slate-950/90 p-1">
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.32, value - 0.1))} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"><Minus className="h-4 w-4" /></button>
              <span className="w-12 text-center text-xs font-bold text-slate-400">{Math.round(zoom * 100)}%</span>
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.15, value + 0.1))} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"><Plus className="h-4 w-4" /></button>
              <button type="button" aria-label="Reset zoom" onClick={() => setZoom(fitZoom())} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800"><RotateCcw className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="replan-panel p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold text-secondary">Course mastery</p>
                  <HelpTip
                    title="Điểm thành thạo"
                    text="Các ô xanh lá biểu thị bài học đã có kết quả hoàn thành."
                  />
                </div>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
                  {model.collectedCount}
                  <span className="text-sm text-secondary">/{model.totalCollectible}</span>
                </p>
              </div>
              <Trophy className="h-7 w-7 text-warning" aria-hidden="true" />
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full"
                style={{ width: `${collectionPercent}%`, backgroundColor: 'var(--rp-primary)' }}
              />
            </div>
          </div>

          <div className="replan-panel p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold" style={{ color: neuronStatusMeta[selected.node.status].color }}>
                  {roleLabel[selected.role]}
                </span>
                <h3 className="mt-0.5 text-base font-semibold text-ink">{getNeuronLabel(selected.node)}</h3>
              </div>
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: neuronStatusMeta[selected.node.status].color }} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-secondary">
              {selected.node.summaryText || 'Hoàn thành neuron này để mở khóa bước tiếp theo.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-secondary">
              {selected.node.estimatedMinutes > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5">
                  <Clock3 className="h-3 w-3" aria-hidden="true" />
                  {selected.node.estimatedMinutes} min
                </span>
              )}
              <span className="rounded-full bg-subtle px-2 py-0.5">
                {neuronStatusMeta[selected.node.status].label}
              </span>
            </div>
            {formatScheduledStart(selected.node.scheduledStart) && (
              <div className="mt-3 rounded-lg border border-line bg-subtle p-2.5 text-xs text-ink">
                <CalendarClock className="mr-1.5 inline h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {formatScheduledStart(selected.node.scheduledStart)}
              </div>
            )}
            {selected.role !== 'GOAL' && selected.role !== 'PHASE' && (
              <button
                type="button"
                onClick={() => activateNode(selected.node, selected.role)}
                disabled={selected.node.status === 'LOCKED'}
                data-variant="primary"
                className="replan-button mt-4 w-full"
              >
                {selected.node.status === 'LOCKED' ? (
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                ) : selected.role === 'CHECKPOINT' ? (
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                )}
                <span>
                  {selected.node.status === 'LOCKED'
                    ? 'Complete previous neuron'
                    : selected.role === 'CHECKPOINT'
                    ? 'Take checkpoint'
                    : 'Start learning'}
                </span>
                {selected.node.status !== 'LOCKED' && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
};
