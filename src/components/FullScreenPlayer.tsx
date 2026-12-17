"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  ListMusic,
  Loader2,
  MessageSquareQuote,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ArtworkImage } from "@/components/ArtworkImage";
import { SpectrumVisualizer } from "@/components/SpectrumVisualizer";
import { SyncedLyricsView } from "@/components/SyncedLyricsView";
import { usePlayer } from "@/context/PlayerContext";
import { formatDuration } from "@/lib/format";
import { OBSIDIAN_SPRING, SNAPPY_SPRING, SOFT_SPRING } from "@/lib/motion";

export function FullScreenPlayer() {
  const {
    currentTrack,
    queue,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    isFullScreen,
    fullScreenTab,
    palette,
    setFullScreen,
    setFullScreenTab,
    togglePlay,
    playNext,
    playPrev,
    playTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    isLiked,
  } = usePlayer();

  if (!currentTrack) return null;

  const liked = isLiked(currentTrack.id);

  return (
    <AnimatePresence>
      {isFullScreen && (
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 36 }}
          transition={OBSIDIAN_SPRING}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#050505]"
        >
          {/* Monochrome Blurred Artwork & Drifting Silver Smoke Orbs */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <ArtworkImage
              artwork={currentTrack.artwork}
              size="large"
              alt=""
              className="h-full w-full scale-125 object-cover opacity-25 grayscale contrast-125 blur-[96px] transition-all duration-1000"
            />
            <div
              className="animate-ambient-slow absolute -left-24 top-1/4 h-96 w-96 rounded-full blur-[130px] transition-colors duration-1000"
              style={{ background: palette.primary }}
            />
            <div
              className="animate-ambient-slower absolute -right-24 bottom-1/4 h-96 w-96 rounded-full blur-[130px] transition-colors duration-1000"
              style={{ background: palette.secondary }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/65 to-black/90" />
          </div>

          {/* Top Bar */}
          <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-10">
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={SNAPPY_SPRING}
              type="button"
              onClick={() => setFullScreen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-xl transition hover:bg-white/20"
              aria-label="Minimize player"
            >
              <ChevronDown className="h-5 w-5" />
            </motion.button>

            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-400">
                Now Playing
              </p>
              <p className="text-xs text-zinc-300">
                {currentTrack.source === "local" ? "Local Hi-Res File" : currentTrack.genre}
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] p-1 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => setFullScreenTab("lyrics")}
                className={`relative flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                  fullScreenTab === "lyrics" ? "text-black" : "text-zinc-300 hover:text-white"
                }`}
              >
                {fullScreenTab === "lyrics" && (
                  <motion.span
                    layoutId="player-right-tab"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <MessageSquareQuote className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10 hidden sm:inline">Lyrics</span>
              </button>
              <button
                type="button"
                onClick={() => setFullScreenTab("queue")}
                className={`relative flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors ${
                  fullScreenTab === "queue" ? "text-black" : "text-zinc-300 hover:text-white"
                }`}
              >
                {fullScreenTab === "queue" && (
                  <motion.span
                    layoutId="player-right-tab"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <ListMusic className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10 hidden sm:inline">Queue ({queue.length})</span>
              </button>
            </div>
          </header>

          {/* Main Split Stage */}
          <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 overflow-y-auto px-5 pb-8 pt-2 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-10">
            {/* Left: Artwork + Controls */}
            <div className="flex flex-col items-center lg:col-span-6">
              <motion.div
                layoutId="player-artwork"
                animate={{ scale: isPlaying ? 1 : 0.93 }}
                transition={SOFT_SPRING}
                className="relative aspect-square w-full max-w-[360px] overflow-hidden rounded-[34px] border border-white/20 shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
              >
                <ArtworkImage
                  artwork={currentTrack.artwork}
                  size="large"
                  alt={currentTrack.title}
                  priority
                  className="h-full w-full object-cover"
                />
              </motion.div>

              {/* Title + Like */}
              <div className="mt-6 flex w-full max-w-[400px] items-center justify-between gap-4">
                <motion.div
                  key={currentTrack.id}
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={OBSIDIAN_SPRING}
                  className="min-w-0"
                >
                  <h1 className="truncate text-2xl font-bold tracking-tight text-white">
                    {currentTrack.title}
                  </h1>
                  <p className="mt-0.5 truncate text-sm text-zinc-400">
                    {currentTrack.artist}
                  </p>
                </motion.div>
                <motion.button
                  whileTap={{ scale: 0.84 }}
                  transition={SNAPPY_SPRING}
                  type="button"
                  onClick={() => toggleLike(currentTrack)}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border backdrop-blur-xl transition ${
                    liked
                      ? "bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.25)]"
                      : "bg-white/10 text-zinc-300 border-white/15 hover:bg-white/20"
                  }`}
                >
                  <Heart className={`h-5 w-5 ${liked ? "fill-current" : ""}`} />
                </motion.button>
              </div>

              {/* 60fps Live Spectrum */}
              <div className="mt-4 w-full max-w-[400px]">
                <SpectrumVisualizer isPlaying={isPlaying} bars={40} height={34} />
              </div>

              {/* Scrubber */}
              <div className="mt-3 w-full max-w-[400px]">
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.25}
                  value={Math.min(currentTime, duration || 1)}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Seek position"
                  className="mono-range h-1.5 w-full cursor-pointer"
                />
                <div className="mt-1.5 flex justify-between text-xs font-mono text-zinc-400">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
              </div>

              {/* Transport */}
              <div className="mt-4 flex w-full max-w-[400px] items-center justify-between">
                <motion.button
                  whileTap={{ scale: 0.88 }}
                  type="button"
                  onClick={toggleShuffle}
                  aria-label="Toggle shuffle"
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
                    shuffle ? "text-white bg-white/15" : "text-zinc-500 hover:text-white"
                  }`}
                >
                  <Shuffle className="h-4 w-4" />
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.88 }}
                  type="button"
                  onClick={playPrev}
                  aria-label="Previous"
                  className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10"
                >
                  <SkipBack className="h-6 w-6 fill-current" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.9 }}
                  transition={SNAPPY_SPRING}
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-black shadow-[0_12px_36px_rgba(255,255,255,0.28)]"
                >
                  {isBuffering ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-6 w-6 fill-current" />
                  ) : (
                    <Play className="h-6 w-6 fill-current translate-x-0.5" />
                  )}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.88 }}
                  type="button"
                  onClick={playNext}
                  aria-label="Next"
                  className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10"
                >
                  <SkipForward className="h-6 w-6 fill-current" />
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.88 }}
                  type="button"
                  onClick={cycleRepeat}
                  aria-label="Cycle repeat"
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
                    repeat !== "off"
                      ? "text-white bg-white/15"
                      : "text-zinc-500 hover:text-white"
                  }`}
                >
                  {repeat === "one" ? (
                    <Repeat1 className="h-4 w-4" />
                  ) : (
                    <Repeat className="h-4 w-4" />
                  )}
                </motion.button>
              </div>

              {/* Volume */}
              <div className="mt-5 flex w-full max-w-[300px] items-center gap-3">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="text-zinc-400 hover:text-white"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="mono-range h-1 w-full cursor-pointer"
                />
              </div>
            </div>

            {/* Right: Synced Lyrics or Queue */}
            <div className="glass-panel flex h-[420px] flex-col overflow-hidden rounded-[30px] p-6 lg:col-span-6 lg:h-[560px]">
              <AnimatePresence mode="wait">
                {fullScreenTab === "lyrics" ? (
                  <motion.div
                    key="lyrics-tab"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={OBSIDIAN_SPRING}
                    className="h-full"
                  >
                    <SyncedLyricsView compact />
                  </motion.div>
                ) : (
                  <motion.div
                    key="queue-tab"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={OBSIDIAN_SPRING}
                    className="flex h-full flex-col"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                        Up Next ({queue.length})
                      </span>
                    </div>
                    <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto pr-1">
                      {queue.map((item, idx) => {
                        const active = item.id === currentTrack.id;
                        return (
                          <motion.button
                            key={`${item.id}-${idx}`}
                            whileHover={{ x: 3 }}
                            whileTap={{ scale: 0.98 }}
                            type="button"
                            onClick={() => void playTrack(item, queue)}
                            className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${
                              active
                                ? "bg-white/15 text-white border border-white/20"
                                : "hover:bg-white/[0.07] text-zinc-300"
                            }`}
                          >
                            <ArtworkImage
                              artwork={item.artwork}
                              size="small"
                              alt={item.title}
                              className="h-10 w-10 rounded-xl object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{item.title}</p>
                              <p className="truncate text-xs text-zinc-400">{item.artist}</p>
                            </div>
                            <span className="text-xs tabular-nums text-zinc-500">
                              {formatDuration(item.duration)}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
