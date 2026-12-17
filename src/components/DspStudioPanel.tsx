"use client";

import { motion } from "framer-motion";
import { RotateCcw, Sliders, Sparkles } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { EQ_PRESETS } from "@/lib/audioEngine";
import { OBSIDIAN_SPRING, SNAPPY_SPRING } from "@/lib/motion";

export function DspStudioPanel() {
  const { eqBands, bassBoost, activePreset, updateEqBand, setBassBoost, applyEqPreset } =
    usePlayer();

  const width = 640;
  const height = 110;
  const points = eqBands.map((band, i) => {
    const x = (i / (eqBands.length - 1)) * (width - 32) + 16;
    const normalized = (12 - band.gain) / 24;
    const y = Math.max(10, Math.min(height - 10, normalized * (height - 20) + 10));
    return { x, y };
  });

  const pathD = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = points[idx - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={OBSIDIAN_SPRING}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-medium text-zinc-200">
            <Sparkles className="h-3.5 w-3.5 text-white" />
            Web Audio DSP Engine
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
            10-Band Parametric Studio
          </h2>
          <p className="text-sm text-zinc-400">
            Real-time browser BiquadFilter chain tuned live over your audio stream.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          transition={SNAPPY_SPRING}
          type="button"
          onClick={() => applyEqPreset("flat")}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.14]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Flat
        </motion.button>
      </div>

      {/* Presets with sliding active highlight */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(EQ_PRESETS).map(([key, preset]) => {
          const active = activePreset === key;
          return (
            <motion.button
              key={key}
              whileTap={{ scale: 0.95 }}
              onClick={() => applyEqPreset(key)}
              className={`relative rounded-2xl px-4 py-2 text-xs font-medium transition-colors ${
                active ? "text-black" : "glass-card text-zinc-300 hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="eq-preset-pill"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-2xl bg-white shadow-lg"
                />
              )}
              <span className="relative z-10">{preset.name}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Frequency Curve + Sliders */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-5 overflow-hidden rounded-2xl border border-white/10 bg-black/45 p-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full">
            <defs>
              <linearGradient id="eqStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#a1a1aa" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#a1a1aa" />
              </linearGradient>
            </defs>
            <line
              x1="16"
              y1={height / 2}
              x2={width - 16}
              y2={height / 2}
              stroke="rgba(255,255,255,0.12)"
              strokeDasharray="4 4"
            />
            <motion.path
              animate={{ d: pathD }}
              transition={OBSIDIAN_SPRING}
              fill="none"
              stroke="url(#eqStroke)"
              strokeWidth="2.75"
              strokeLinecap="round"
            />
            {points.map((pt, idx) => (
              <motion.circle
                key={idx}
                animate={{ cx: pt.x, cy: pt.y }}
                transition={OBSIDIAN_SPRING}
                r="4"
                fill="#ffffff"
                className="drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
              />
            ))}
          </svg>
        </div>

        {/* 10 Vertical Sliders */}
        <div className="grid grid-cols-5 gap-3 sm:grid-cols-10 sm:gap-2">
          {eqBands.map((band, idx) => (
            <div
              key={band.freq}
              className="flex flex-col items-center rounded-2xl border border-white/[0.08] bg-white/[0.025] py-3 px-1 transition hover:border-white/20"
            >
              <span className="text-[11px] font-mono text-zinc-200">
                {band.gain > 0 ? `+${band.gain.toFixed(1)}` : band.gain.toFixed(1)}
              </span>

              <div className="relative my-3 flex h-36 w-8 items-center justify-center">
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={band.gain}
                  onChange={(e) => updateEqBand(idx, Number(e.target.value))}
                  aria-label={`${band.label} Hz gain`}
                  className="mono-range h-1.5 w-32 -rotate-90 cursor-pointer"
                />
              </div>

              <span className="text-[11px] font-medium text-zinc-400">{band.label}</span>
            </div>
          ))}
        </div>

        {/* Bass Boost */}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Sub-Bass Boost (85 Hz Shelf)</p>
              <p className="text-xs text-zinc-400">
                Adds warm sub-low punch without muddying vocals
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:w-64">
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={bassBoost}
              onChange={(e) => setBassBoost(Number(e.target.value))}
              className="mono-range h-1.5 w-full cursor-pointer"
            />
            <span className="w-12 text-right font-mono text-xs text-zinc-200">
              +{bassBoost.toFixed(1)}dB
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
