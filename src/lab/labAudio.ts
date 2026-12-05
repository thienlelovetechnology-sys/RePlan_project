import { extractFirstNumber } from './labProgress';
import type { LabReadout } from './types';

/**
 * Lightweight, zero-asset Web Audio API sonification engine for STEM Labs.
 * Muted by default; starts only after explicit user interaction and cleans up on stop/unmount.
 */
export class LabSonifier {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private active = false;

  start(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.osc || !this.gain) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.value = 261.63; // C4
        filter.type = 'lowpass';
        filter.frequency.value = 1100;
        gain.gain.value = 0.0001;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();

        this.osc = osc;
        this.gain = gain;
      }
      this.active = true;
      this.gain.gain.setTargetAtTime(0.032, this.ctx.currentTime, 0.08);
      return true;
    } catch {
      return false;
    }
  }

  updateFromReadouts(readouts: LabReadout[], playing: boolean) {
    if (!this.active || !this.ctx || !this.osc || !this.gain) return;
    const now = this.ctx.currentTime;
    if (!playing || readouts.length === 0) {
      this.gain.gain.setTargetAtTime(0.0001, now, 0.06);
      return;
    }

    // Extract first finite number and map smoothly into pleasant musical range 180..760 Hz
    let num: number | null = null;
    for (const r of readouts) {
      const parsed = extractFirstNumber(r.value);
      if (parsed !== null) {
        num = parsed;
        break;
      }
    }
    if (num === null) return;

    const absVal = Math.abs(num);
    const norm = Math.tanh(Math.log10(absVal + 1) * 0.45);
    const freq = 185 + norm * 540;
    this.osc.frequency.setTargetAtTime(freq, now, 0.09);
    this.gain.gain.setTargetAtTime(0.032, now, 0.08);
  }

  stop() {
    this.active = false;
    if (this.gain && this.ctx) {
      try {
        this.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      } catch {
        // ignore audio context already closed
      }
    }
  }

  dispose() {
    this.active = false;
    try {
      this.osc?.stop();
      this.osc?.disconnect();
      this.gain?.disconnect();
      if (this.ctx && this.ctx.state !== 'closed') {
        void this.ctx.close();
      }
    } catch {
      // ignore cleanup failures
    }
    this.osc = null;
    this.gain = null;
    this.ctx = null;
  }
}
