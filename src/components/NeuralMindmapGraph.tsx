import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  Brain,
  Zap,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  Info,
  X,
  Play,
  Share2,
} from 'lucide-react';
import { CertificationPathwayResponse } from '../types';

interface NeuralMindmapGraphProps {
  pathway: CertificationPathwayResponse;
  onSelectTask?: (taskTitle: string) => void;
}

export interface NeuralNode extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  type: 'core' | 'domain' | 'milestone' | 'task' | 'topic';
  category?: string;
  val: number; // Size/radius weight
  color: string;
  details?: {
    description?: string;
    weightPercent?: number;
    estimatedMinutes?: number;
    priority?: string;
    isLab?: boolean;
    courseCode?: string;
  };
}

export interface NeuralLink extends d3.SimulationLinkDatum<NeuralNode> {
  source: string | NeuralNode;
  target: string | NeuralNode;
  strength?: number;
}

export const NeuralMindmapGraph: React.FC<NeuralMindmapGraphProps> = ({
  pathway,
  onSelectTask,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [selectedNode, setSelectedNode] = useState<NeuralNode | null>(null);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [pulsesActive, setPulsesActive] = useState<boolean>(true);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const zoomTransformRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Convert Pathway into Brain Neural Network Data
  const graphData = useMemo(() => {
    const nodes: NeuralNode[] = [];
    const links: NeuralLink[] = [];

    // 1. Root Central Core Neuron
    const coreId = `core-${pathway.certificationCode}`;
    nodes.push({
      id: coreId,
      label: `${pathway.certificationTitle} (${pathway.certificationCode})`,
      type: 'core',
      val: 28,
      color: '#6366F1', // Indigo glow
      details: {
        description: pathway.overview,
      },
    });

    // Color palettes for domains
    const domainColors = ['#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6'];

    // 2. Exam Domain Neurons
    pathway.examDomains.forEach((dom, idx) => {
      const domId = `domain-${idx}`;
      const color = domainColors[idx % domainColors.length];

      nodes.push({
        id: domId,
        label: dom.domainName,
        type: 'domain',
        val: 20,
        color: color,
        details: {
          description: dom.description,
          weightPercent: dom.weightPercent,
        },
      });

      links.push({
        source: coreId,
        target: domId,
        strength: 0.8,
      });
    });

    // 3. Milestone & Task Neurons
    pathway.milestones.forEach((m, mIdx) => {
      const milestoneId = `milestone-${m.phase}`;
      const parentDomainIdx = mIdx % Math.max(1, pathway.examDomains.length);
      const parentDomainId = `domain-${parentDomainIdx}`;

      nodes.push({
        id: milestoneId,
        label: `Phase ${m.phase}: ${m.title}`,
        type: 'milestone',
        val: 16,
        color: '#A855F7', // Purple
        details: {
          description: m.description,
          estimatedMinutes: m.targetDurationDays * 60,
        },
      });

      // Link Milestone to Domain and Core
      links.push({
        source: parentDomainId,
        target: milestoneId,
        strength: 0.6,
      });

      // Key Topics as Topic Neurons
      m.keyTopics.forEach((topic, tIdx) => {
        const topicId = `topic-${m.phase}-${tIdx}`;
        nodes.push({
          id: topicId,
          label: topic,
          type: 'topic',
          val: 10,
          color: '#38BDF8', // Sky blue
          details: {
            description: `Core concept in Phase ${m.phase}`,
          },
        });

        links.push({
          source: milestoneId,
          target: topicId,
          strength: 0.4,
        });
      });

      // Tasks as Neural Terminals
      m.tasks.forEach((t, tIdx) => {
        const taskId = `task-${m.phase}-${tIdx}`;
        nodes.push({
          id: taskId,
          label: t.title,
          type: 'task',
          val: t.isLab ? 14 : 11,
          color: t.isLab ? '#F59E0B' : '#10B981', // Amber for lab, Emerald for standard task
          details: {
            description: t.description,
            estimatedMinutes: t.estimatedMinutes,
            priority: t.priority,
            isLab: t.isLab,
            courseCode: t.courseCode,
          },
        });

        links.push({
          source: milestoneId,
          target: taskId,
          strength: 0.5,
        });
      });
    });

    return { nodes, links };
  }, [pathway]);

  // Set up D3 Force Simulation & Canvas Rendering
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 900;
    const height = 550;

    // Filter nodes if user specified filter
    let activeNodes = [...graphData.nodes];
    if (filterType !== 'ALL') {
      if (filterType === 'LABS') {
        activeNodes = activeNodes.filter(
          (n) => n.type === 'core' || n.type === 'domain' || (n.type === 'task' && n.details?.isLab)
        );
      } else if (filterType === 'TASKS') {
        activeNodes = activeNodes.filter((n) => n.type !== 'topic');
      } else if (filterType === 'DOMAINS') {
        activeNodes = activeNodes.filter(
          (n) => n.type === 'core' || n.type === 'domain' || n.type === 'milestone'
        );
      }
    }

    const activeNodeIds = new Set(activeNodes.map((n) => n.id));
    const activeLinks = graphData.links.filter((l) => {
      const sId = typeof l.source === 'object' ? (l.source as NeuralNode).id : (l.source as string);
      const tId = typeof l.target === 'object' ? (l.target as NeuralNode).id : (l.target as string);
      return activeNodeIds.has(sId) && activeNodeIds.has(tId);
    });

    // Clear SVG
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    // Definitions for Glowing Neural Filters
    const defs = svg.append('defs');

    // Glow Filter
    const filter = defs.append('filter').attr('id', 'neural-glow');
    filter
      .append('feGaussianBlur')
      .attr('stdDeviation', '4.5')
      .attr('result', 'coloredBlur');
    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Electric Pulse Gradient along Axons
    const pulseGradient = defs.append('linearGradient').attr('id', 'axon-pulse-grad');
    pulseGradient.append('stop').attr('offset', '0%').attr('stop-color', '#818CF8').attr('stop-opacity', '0.2');
    pulseGradient.append('stop').attr('offset', '50%').attr('stop-color', '#38BDF8').attr('stop-opacity', '1');
    pulseGradient.append('stop').attr('offset', '100%').attr('stop-color', '#C084FC').attr('stop-opacity', '0.2');

    // Container Group for Zooming & Panning
    const g = svg.append('g').attr('class', 'neural-network-canvas');

    // Zoom behavior setup
    const zoomBehavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomLevel(event.transform.k);
      });

    svg.call(zoomBehavior);
    zoomTransformRef.current = zoomBehavior;

    // D3 Force Simulation
    const simulation = d3
      .forceSimulation<NeuralNode>(activeNodes)
      .force(
        'link',
        d3
          .forceLink<NeuralNode, NeuralLink>(activeLinks)
          .id((d) => d.id)
          .distance((d) => {
            const sType = typeof d.source === 'object' ? (d.source as NeuralNode).type : 'task';
            if (sType === 'core') return 120;
            if (sType === 'domain') return 90;
            return 70;
          })
      )
      .force('charge', d3.forceManyBody().strength(-240))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide<NeuralNode>().radius((d) => d.val + 14));

    // Draw Neural Axons (Links)
    const linkGroup = g.append('g').attr('class', 'axons');

    const linkLines = linkGroup
      .selectAll('line')
      .data(activeLinks)
      .enter()
      .append('line')
      .attr('stroke', '#334155')
      .attr('stroke-width', (d: any) => {
        const sType = typeof d.source === 'object' ? (d.source as NeuralNode).type : 'task';
        return sType === 'core' ? 2.5 : 1.5;
      })
      .attr('stroke-opacity', 0.6)
      .attr('stroke-dasharray', (d: any) => {
        const tType = typeof d.target === 'object' ? (d.target as NeuralNode).type : 'task';
        return tType === 'topic' ? '3,3' : 'none';
      });

    // Animated Neural Synapse Pulses along link paths
    const pulseGroup = g.append('g').attr('class', 'synapse-pulses');

    const pulseCircles = pulseGroup
      .selectAll('circle')
      .data(activeLinks)
      .enter()
      .append('circle')
      .attr('r', 3)
      .attr('fill', '#38BDF8')
      .attr('filter', 'url(#neural-glow)')
      .style('display', pulsesActive ? 'block' : 'none');

    // Draw Neural Dendrite Nodes
    const nodeGroup = g.append('g').attr('class', 'neurons');

    const nodeNodes = nodeGroup
      .selectAll('g')
      .data(activeNodes)
      .enter()
      .append('g')
      .attr('class', 'neuron-node')
      .style('cursor', 'pointer')
      .call(
        d3
          .drag<SVGGElement, NeuralNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      )
      .on('click', (event, d) => {
        event.stopPropagation();
        setSelectedNode(d);
        if (d.type === 'task' && onSelectTask) {
          onSelectTask(d.label);
        }
      });

    // Outer Glowing Aura Rings for Nodes
    nodeNodes
      .append('circle')
      .attr('r', (d) => d.val + 6)
      .attr('fill', (d) => d.color)
      .attr('opacity', 0.18)
      .attr('filter', 'url(#neural-glow)');

    // Core Node Circle
    nodeNodes
      .append('circle')
      .attr('r', (d) => d.val)
      .attr('fill', (d) => d.color)
      .attr('stroke', '#0F172A')
      .attr('stroke-width', 2)
      .attr('filter', 'url(#neural-glow)');

    // Inner Icon or Pulse Dot
    nodeNodes
      .append('circle')
      .attr('r', (d) => Math.max(2, d.val - 8))
      .attr('fill', '#FFFFFF')
      .attr('opacity', 0.7);

    // Node Labels
    nodeNodes
      .append('text')
      .text((d) => (d.label.length > 22 ? d.label.slice(0, 20) + '...' : d.label))
      .attr('x', 0)
      .attr('y', (d) => d.val + 14)
      .attr('text-anchor', 'middle')
      .attr('fill', '#E2E8F0')
      .attr('font-size', (d) => (d.type === 'core' ? '12px' : d.type === 'domain' ? '11px' : '9px'))
      .attr('font-weight', (d) => (d.type === 'core' || d.type === 'domain' ? 'bold' : 'normal'))
      .attr('font-family', 'sans-serif')
      .attr('pointer-events', 'none')
      .style('text-shadow', '0 2px 4px rgba(0,0,0,0.8)');

    // Click background to deselect
    svg.on('click', () => {
      setSelectedNode(null);
    });

    // Animation Ticker
    let pulseProgress = 0;
    simulation.on('tick', () => {
      linkLines
        .attr('x1', (d: any) => (d.source as NeuralNode).x || 0)
        .attr('y1', (d: any) => (d.source as NeuralNode).y || 0)
        .attr('x2', (d: any) => (d.target as NeuralNode).x || 0)
        .attr('y2', (d: any) => (d.target as NeuralNode).y || 0);

      nodeNodes.attr('transform', (d) => `translate(${d.x || 0},${d.y || 0})`);

      // Animate electric synaptic pulses moving along links
      if (pulsesActive) {
        pulseProgress = (pulseProgress + 0.008) % 1;
        pulseCircles
          .attr('cx', (d: any) => {
            const sx = (d.source as NeuralNode).x || 0;
            const tx = (d.target as NeuralNode).x || 0;
            return sx + (tx - sx) * pulseProgress;
          })
          .attr('cy', (d: any) => {
            const sy = (d.source as NeuralNode).y || 0;
            const ty = (d.target as NeuralNode).y || 0;
            return sy + (ty - sy) * pulseProgress;
          });
      }
    });

    return () => {
      simulation.stop();
    };
  }, [graphData, filterType, pulsesActive]);

  // Zoom control helpers
  const handleZoomIn = () => {
    if (svgRef.current && zoomTransformRef.current) {
      d3.select(svgRef.current).transition().duration(300).call(zoomTransformRef.current.scaleBy, 1.3);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomTransformRef.current) {
      d3.select(svgRef.current).transition().duration(300).call(zoomTransformRef.current.scaleBy, 0.7);
    }
  };

  const handleResetZoom = () => {
    if (svgRef.current && zoomTransformRef.current) {
      d3.select(svgRef.current).transition().duration(400).call(zoomTransformRef.current.transform, d3.zoomIdentity);
    }
  };

  return (
    <div className="bg-slate-900 border border-indigo-900/40 rounded-2xl p-6 shadow-2xl space-y-4 relative overflow-hidden">
      {/* Mindmap Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4 relative z-10">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 font-bold text-xs border border-purple-500/30 flex items-center space-x-1.5">
              <Brain className="w-3.5 h-3.5 text-purple-400" />
              <span>Neural Knowledge Graph</span>
            </span>
            <span className="text-xs text-slate-400 font-mono">Brain Synapse Mindmap</span>
          </div>
          <h2 className="text-xl font-extrabold text-white">
            {pathway.certificationCode} Neural Curriculum Mindmap
          </h2>
        </div>

        {/* Filter Controls & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Node Filter Selector */}
          <div className="flex items-center space-x-1 bg-slate-800/80 border border-slate-700/80 p-1 rounded-xl">
            {(['ALL', 'DOMAINS', 'TASKS', 'LABS'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  filterType === type
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Toggle Synapse Pulses */}
          <button
            onClick={() => setPulsesActive(!pulsesActive)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center space-x-1.5 transition-all ${
              pulsesActive
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 ring-1 ring-amber-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${pulsesActive ? 'text-amber-400 animate-pulse' : ''}`} />
            <span>{pulsesActive ? 'Synapses Firing' : 'Paused'}</span>
          </button>

          {/* Zoom Buttons */}
          <div className="flex items-center space-x-1 bg-slate-800/80 border border-slate-700/80 p-1 rounded-xl">
            <button
              onClick={handleZoomIn}
              className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg"
              title="Reset View"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Neural Canvas */}
      <div
        ref={containerRef}
        className="relative bg-slate-950/90 border border-slate-800/90 rounded-2xl overflow-hidden min-h-[550px] shadow-inner flex items-center justify-center cursor-grab active:cursor-grabbing"
      >
        {/* Subtle Background Radial Grid */}
        <div className="absolute inset-0 bg-[radial-gradient(#1e1b4b_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

        <svg ref={svgRef} className="w-full h-[550px] relative z-10" />

        {/* Legend Overlay */}
        <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-3 rounded-xl space-y-2 z-20 text-[11px]">
          <span className="font-bold text-slate-300 block border-b border-slate-800 pb-1">
            Neuron Legend
          </span>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500" />
              <span className="text-slate-300">Certification Core</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm shadow-amber-500" />
              <span className="text-slate-300">Exam Domains</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow-sm shadow-purple-500" />
              <span className="text-slate-300">Study Phases</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500" />
              <span className="text-slate-300">Actionable Tasks</span>
            </div>
          </div>
        </div>

        {/* Selected Neuron Detail Card Overlay */}
        {selectedNode && (
          <div className="absolute top-4 right-4 max-w-sm w-full bg-slate-900/95 backdrop-blur-md border border-indigo-500/50 rounded-2xl p-4 shadow-2xl space-y-3 z-30 animate-fade-in">
            <div className="flex items-start justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center space-x-2">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: selectedNode.color }}
                />
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 font-mono">
                  {selectedNode.type} Neuron
                </span>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="text-sm font-bold text-white leading-snug">{selectedNode.label}</h3>

            {selectedNode.details?.description && (
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedNode.details.description}
              </p>
            )}

            {/* Metadata Badges */}
            <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-800/80">
              {selectedNode.details?.weightPercent !== undefined && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Exam Weight: {selectedNode.details.weightPercent}%
                </span>
              )}

              {selectedNode.details?.estimatedMinutes !== undefined && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center space-x-1">
                  <Clock className="w-3 h-3 text-indigo-400" />
                  <span>{selectedNode.details.estimatedMinutes} Mins</span>
                </span>
              )}

              {selectedNode.details?.isLab && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span>Hands-on AWS Sandbox Lab</span>
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
