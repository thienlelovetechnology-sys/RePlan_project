import React, { useEffect, useRef } from 'react';
import { LabDefinition, LabParamValues, LabReadout, SimPointer } from './types';
import { getSimPalette } from './sims/drawUtils';
import { runLabSimulation } from './sims';

interface LabCanvasProps {
  lab: LabDefinition;
  accentLight: string;
  accentDark: string;
  params: LabParamValues;
  playing: boolean;
  speed: number;
  resetSignal: number;
  stepSignal?: number;
  compact?: boolean;
  onReadouts: (readouts: LabReadout[]) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

export const LabCanvas: React.FC<LabCanvasProps> = ({
  lab,
  accentLight,
  accentDark,
  params,
  playing,
  speed,
  resetSignal,
  stepSignal = 0,
  compact = false,
  onReadouts,
  onCanvasReady,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const onReadoutsRef = useRef(onReadouts);
  onReadoutsRef.current = onReadouts;

  const simStateRef = useRef<Record<string, unknown>>({});
  const simTimeRef = useRef(0);
  const pendingStepRef = useRef(false);
  const pointerRef = useRef<SimPointer>({
    x: 0,
    y: 0,
    normX: 0.5,
    normY: 0.5,
    down: false,
    inside: false,
    clicked: false,
  });

  // Expose canvas ref for PNG snapshots
  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady, lab.id]);

  // Reset sim state when switching lab or pressing Reset
  useEffect(() => {
    simStateRef.current = {};
    simTimeRef.current = 0;
  }, [lab.id, resetSignal]);

  // Single-frame step forward when paused
  useEffect(() => {
    if (stepSignal > 0) {
      pendingStepRef.current = true;
    }
  }, [stepSignal]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let width = Math.max(280, wrap.clientWidth);
    let height = Math.max(220, wrap.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!wrap || !canvas) return;
      width = Math.max(240, wrap.clientWidth);
      height = Math.max(200, wrap.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let lastTs = performance.now();
    let lastReadoutTs = 0;
    let rafId = 0;

    const frame = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      let dt = Math.min(Math.max(rawDt, 0), 0.05) * speedRef.current;
      let isAdvancing = playingRef.current;

      if (!isAdvancing && pendingStepRef.current) {
        pendingStepRef.current = false;
        dt = 0.05 * speedRef.current;
        isAdvancing = true;
      }

      if (isAdvancing) {
        simTimeRef.current += dt;
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const isDark = document.documentElement.dataset.theme === 'dark';
        const palette = getSimPalette(isDark, isDark ? accentDark : accentLight);

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, width, height);

        const readouts = runLabSimulation(lab.subject, lab.id, {
          ctx,
          width,
          height,
          time: simTimeRef.current,
          dt,
          playing: isAdvancing,
          params: paramsRef.current,
          palette,
          pointer: pointerRef.current,
          state: simStateRef.current,
        });

        pointerRef.current.clicked = false;
        ctx.restore();

        if (now - lastReadoutTs >= 85) {
          lastReadoutTs = now;
          onReadoutsRef.current(readouts);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [lab.id, lab.subject, accentLight, accentDark]);

  const updatePointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerRef.current.x = x;
    pointerRef.current.y = y;
    pointerRef.current.normX = rect.width > 0 ? x / rect.width : 0.5;
    pointerRef.current.normY = rect.height > 0 ? y / rect.height : 0.5;
  };

  return (
    <div ref={wrapRef} className="sl-canvas-wrap" data-compact={compact ? 'true' : undefined}>
      <canvas
        ref={canvasRef}
        aria-label={`Mô phỏng tương tác: ${lab.title}`}
        onPointerEnter={(e) => {
          pointerRef.current.inside = true;
          updatePointerPos(e);
        }}
        onPointerLeave={() => {
          pointerRef.current.inside = false;
          pointerRef.current.down = false;
        }}
        onPointerMove={(e) => {
          pointerRef.current.inside = true;
          updatePointerPos(e);
        }}
        onPointerDown={(e) => {
          pointerRef.current.inside = true;
          pointerRef.current.down = true;
          pointerRef.current.clicked = true;
          updatePointerPos(e);
        }}
        onPointerUp={() => {
          pointerRef.current.down = false;
        }}
      />
    </div>
  );
};
