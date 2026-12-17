"use client";

import { useEffect, useRef } from "react";
import { dspEngine } from "@/lib/audioEngine";

interface SpectrumVisualizerProps {
  isPlaying: boolean;
  bars?: number;
  height?: number;
  className?: string;
  accentColor?: string;
}

export function SpectrumVisualizer({
  isPlaying,
  bars = 36,
  height = 44,
  className = "",
  accentColor = "rgba(255, 255, 255, 0.85)",
}: SpectrumVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const smoothed = new Array(bars).fill(0.08);
    let phase = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth || 300;
      const h = height;

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, h);

      const bins = isPlaying ? dspEngine.getFrequencyBins(bars) : [];
      const hasSignal = bins.some((v) => v > 0.02);
      phase += 0.06;

      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (bars - 1)) / bars);

      for (let i = 0; i < bars; i++) {
        let target = 0.07;
        if (isPlaying) {
          if (hasSignal) {
            target = Math.max(0.1, bins[i] ?? 0.1);
          } else {
            // Subtle organic fallback animation when playing cross-origin streams without CORS signal
            target =
              0.22 +
              0.35 * Math.abs(Math.sin(phase + i * 0.42)) * (0.6 + 0.4 * Math.cos(phase * 0.5 + i));
          }
        }

        smoothed[i] = smoothed[i] * 0.72 + target * 0.28;
        const barH = Math.max(3, smoothed[i] * (h - 4));
        const x = i * (barWidth + gap);
        const y = (h - barH) / 2;

        ctx.fillStyle = accentColor;
        ctx.globalAlpha = isPlaying ? 0.45 + smoothed[i] * 0.55 : 0.22;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, barWidth / 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [accentColor, bars, height, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height }}
      className={`w-full block ${className}`}
    />
  );
}
