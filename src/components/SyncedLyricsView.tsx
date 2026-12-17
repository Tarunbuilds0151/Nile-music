"use client";

import { motion } from "framer-motion";
import { Loader2, MessageSquareQuote, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePlayer } from "@/context/PlayerContext";
import { SOFT_SPRING } from "@/lib/motion";

interface SyncedLyricsViewProps {
  compact?: boolean;
  showSearch?: boolean;
}

export function SyncedLyricsView({
  compact = false,
  showSearch = true,
}: SyncedLyricsViewProps) {
  const {
    currentTrack,
    lyrics,
    lyricsLoading,
    activeLyricIndex,
    seek,
    searchLyricsManual,
  } = usePlayer();

  const [manualQuery, setManualQuery] = useState("");
  const [showRefine, setShowRefine] = useState(false);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeLyricIndex]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    void searchLyricsManual(manualQuery);
    setShowRefine(false);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
            Synced Lyrics
          </span>
          {lyrics?.synced.length ? (
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] text-zinc-300">
              Time-Synced • Tap line to seek
            </span>
          ) : null}
        </div>

        {showSearch && (
          <button
            type="button"
            onClick={() => setShowRefine((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-zinc-300 transition hover:bg-white/15 hover:text-white"
          >
            <Search className="h-3 w-3" />
            {showRefine ? "Close" : "Search Lyrics"}
          </button>
        )}
      </div>

      {showRefine && (
        <form onSubmit={handleSearch} className="mb-4 flex items-center gap-2">
          <input
            type="text"
            value={manualQuery}
            onChange={(e) => setManualQuery(e.target.value)}
            placeholder="e.g. Wavy Karan Aujla or Excuses AP Dhillon"
            className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/35 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-black"
          >
            Find
          </button>
        </form>
      )}

      {lyricsLoading ? (
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Fetching synced lyrics...
        </div>
      ) : lyrics?.instrumental ? (
        <div className="flex flex-1 items-center justify-center text-center text-zinc-400">
          Instrumental Track — Enjoy the pure soundscape.
        </div>
      ) : lyrics?.synced && lyrics.synced.length > 0 ? (
        <div
          className={`no-scrollbar flex-1 space-y-4 overflow-y-auto pr-2 ${
            compact ? "py-10" : "py-12"
          }`}
        >
          {lyrics.synced.map((line, idx) => {
            const active = idx === activeLyricIndex;
            const distance =
              activeLyricIndex >= 0 ? Math.abs(idx - activeLyricIndex) : 2;
            return (
              <motion.button
                key={`${line.time}-${idx}`}
                ref={active ? activeLineRef : null}
                type="button"
                onClick={() => seek(line.time)}
                animate={{
                  scale: active ? 1.02 : 0.98,
                  opacity: active ? 1 : distance <= 2 ? 0.44 : 0.24,
                  filter: active
                    ? "blur(0px)"
                    : distance >= 4
                    ? "blur(1px)"
                    : "blur(0px)",
                }}
                transition={SOFT_SPRING}
                className={`block w-full origin-left text-left font-bold leading-snug hover:opacity-95 ${
                  compact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"
                } ${
                  active
                    ? "text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.35)]"
                    : "text-zinc-200"
                }`}
              >
                {line.text}
              </motion.button>
            );
          })}
        </div>
      ) : lyrics?.plain ? (
        <div className="no-scrollbar flex-1 overflow-y-auto whitespace-pre-line text-base leading-relaxed text-zinc-300">
          {lyrics.plain}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center text-center py-8">
          <MessageSquareQuote className="mb-3 h-8 w-8 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300">
            {currentTrack
              ? "No synced lyrics matched automatically"
              : "Play a song or search lyrics above"}
          </p>
          <p className="mt-1 max-w-xs text-xs text-zinc-500">
            Click &ldquo;Search Lyrics&rdquo; to look up any Hindi, Punjabi, or English song manually.
          </p>
        </div>
      )}
    </div>
  );
}
