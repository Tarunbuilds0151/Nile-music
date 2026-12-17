import type { EqBand } from "@/types/music";

export const DEFAULT_EQ_BANDS: EqBand[] = [
  { freq: 31, label: "31", gain: 0 },
  { freq: 62, label: "62", gain: 0 },
  { freq: 125, label: "125", gain: 0 },
  { freq: 250, label: "250", gain: 0 },
  { freq: 500, label: "500", gain: 0 },
  { freq: 1000, label: "1K", gain: 0 },
  { freq: 2000, label: "2K", gain: 0 },
  { freq: 4000, label: "4K", gain: 0 },
  { freq: 8000, label: "8K", gain: 0 },
  { freq: 16000, label: "16K", gain: 0 },
];

export const EQ_PRESETS: Record<string, { name: string; gains: number[]; bassBoost: number }> = {
  flat: { name: "Flat Studio", gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bassBoost: 0 },
  obsidian: { name: "Nile Deep Bass", gains: [4.5, 4, 2.5, 0.5, -0.5, 0, 1.5, 2.5, 3, 2.5], bassBoost: 4 },
  clarity: { name: "Vocal & Clarity", gains: [-2, -1, 0, 1.5, 3, 3.5, 3, 2, 1.5, 1], bassBoost: 0 },
  electronic: { name: "Electronic", gains: [4, 3.5, 1.5, 0, -1.5, 1, 2, 3, 4, 3.5], bassBoost: 3 },
  latenight: { name: "Late Night", gains: [2.5, 2, 1, 0.5, 0, 0.5, 1, 1.5, 1, 0.5], bassBoost: 2 },
  acoustic: { name: "Warm Acoustic", gains: [1.5, 2, 1.5, 1, 0.5, 1, 2, 2.5, 2, 1.5], bassBoost: 1 },
};

class WebAudioDspEngine {
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private bassFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private attachedElement: HTMLAudioElement | null = null;
  private dataBuffer: Uint8Array<ArrayBuffer> | null = null;

  attach(audio: HTMLAudioElement, bands: EqBand[], bassBoostDb: number, volume: number) {
    if (typeof window === "undefined") return;
    if (this.attachedElement === audio && this.ctx) {
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = this.ctx ?? new AudioCtx();
      this.ctx = ctx;

      if (ctx.state === "suspended") {
        void ctx.resume();
      }

      if (this.attachedElement !== audio) {
        this.sourceNode = ctx.createMediaElementSource(audio);
        this.attachedElement = audio;

        this.filters = bands.map((band, idx) => {
          const filter = ctx.createBiquadFilter();
          filter.type =
            idx === 0 ? "lowshelf" : idx === bands.length - 1 ? "highshelf" : "peaking";
          filter.frequency.value = band.freq;
          filter.Q.value = 1.4;
          filter.gain.value = band.gain;
          return filter;
        });

        this.bassFilter = ctx.createBiquadFilter();
        this.bassFilter.type = "lowshelf";
        this.bassFilter.frequency.value = 85;
        this.bassFilter.gain.value = bassBoostDb;

        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.82;
        this.dataBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

        this.gainNode = ctx.createGain();
        this.gainNode.gain.value = volume;

        let current: AudioNode = this.sourceNode;
        for (const f of this.filters) {
          current.connect(f);
          current = f;
        }
        current.connect(this.bassFilter);
        this.bassFilter.connect(this.analyser);
        this.analyser.connect(this.gainNode);
        this.gainNode.connect(ctx.destination);
      }
    } catch {
      // Fallback safely: native <audio> playback continues even if Web Audio routing fails
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  setBandGain(index: number, gainDb: number) {
    const node = this.filters[index];
    if (node && this.ctx) {
      node.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.02);
    }
  }

  setAllBands(bands: EqBand[]) {
    bands.forEach((b, idx) => this.setBandGain(idx, b.gain));
  }

  setBassBoost(gainDb: number) {
    if (this.bassFilter && this.ctx) {
      this.bassFilter.gain.setTargetAtTime(gainDb, this.ctx.currentTime, 0.02);
    }
  }

  setVolume(value: number) {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(value, this.ctx.currentTime, 0.015);
    }
  }

  getFrequencyBins(binCount = 32): number[] {
    if (!this.analyser || !this.dataBuffer) {
      return new Array(binCount).fill(0);
    }
    this.analyser.getByteFrequencyData(this.dataBuffer);
    const out: number[] = [];
    const usable = Math.min(this.dataBuffer.length, 48);
    const step = usable / binCount;
    for (let i = 0; i < binCount; i++) {
      const idx = Math.min(usable - 1, Math.floor(i * step));
      out.push(this.dataBuffer[idx] / 255);
    }
    return out;
  }
}

export const dspEngine = new WebAudioDspEngine();
