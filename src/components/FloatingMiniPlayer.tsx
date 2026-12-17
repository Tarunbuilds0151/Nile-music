"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Loader2,
  Maximize2,
  MessageSquareQuote,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { ArtworkImage } from "@/components/ArtworkImage";
import { SpectrumVisualizer } from "@/components/SpectrumVisualizer";
import { usePlayer } from "@/context/PlayerContext";
import { formatDuration } from "@/lib/format";
import { OBSIDIAN_SPRING, SNAPPY_SPRING } from "@/lib/motion";

export function FloatingMiniPlayer() {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    isFullScreen,
    lyrics,
    activeLyricIndex,
    togglePlay,
    playNext,
    playPrev,
    setFullScreen,
    openLyrics,
    toggleLike,
    isLiked,
  } = usePlayer();

  if (!currentTrack || isFullScreen) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isLiked(currentTrack.id);
  const currentLyricText =
    activeLyricIndex >= 0 && lyrics?.synced[activeLyricIndex]
      ? lyrics.synced[activeLyricIndex].text
      : null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 80, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 80, opacity: 0, scale: 0.96 }}
        transition={OBSIDIAN_SPRING}
        className="fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-3xl md:bottom-5 md:left-64 md:right-6"
      >
        <motion.div
          whileHover={{ y: -2, transition: SNAPPY_SPRING }}
          onClick={() => setFullScreen(true)}
          className="glass-pill group relative cursor-pointer overflow-hidden rounded-[26px] px-3.5 py-2.5 transition-colors hover:border-white/30"
        >
          {/* Thin monochrome progress bar along bottom edge */}
          <div className="absolute bottom-0 left-4 right-4 h-[2px] overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-zinc-400 via-white to-zinc-300 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            {/* Artwork & Metadata + Live Lyric Line */}
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <motion.div
                layoutId="player-artwork"
                transition={OBSIDIAN_SPRING}
                className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-zinc-900 border border-white/15 shadow-md"
              >
                <ArtworkImage
                  artwork={currentTrack.artwork}
                  size="small"
                  alt={currentTrack.title}
                  className={`h-full w-full object-cover transition-transform duration-700 ${
                    isPlaying ? "scale-105" : "scale-100"
                  }`}
                />
              </motion.div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {currentTrack.title}
                </p>
                {currentLyricText && isPlaying ? (
                  <p className="truncate text-xs font-medium text-zinc-200">
                    ♪ {currentLyricText}
                  </p>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="truncate">{currentTrack.artist}</span>
                    <span className="hidden sm:inline text-zinc-600">•</span>
                    <span className="hidden sm:inline tabular-nums text-zinc-500">
                      {formatDuration(currentTime)} / {formatDuration(duration)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Live mini visualizer on desktop */}
            <div className="hidden w-20 lg:block">
              <SpectrumVisualizer isPlaying={isPlaying} bars={12} height={26} />
            </div>

            {/* Controls */}
            <div
              className="flex items-center gap-1 sm:gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.button
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={openLyrics}
                aria-label="Open synced lyrics"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 text-[11px] font-medium text-zinc-200 transition hover:bg-white hover:text-black"
              >
                <MessageSquareQuote className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lyrics</span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.85 }}
                type="button"
                onClick={() => toggleLike(currentTrack)}
                aria-label="Like track"
                className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-full transition ${
                  liked ? "text-white" : "text-zinc-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.88 }}
                type="button"
                onClick={playPrev}
                aria-label="Previous track"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.88 }}
                transition={SNAPPY_SPRING}
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg"
              >
                {isBuffering ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current translate-x-0.5" />
                )}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.88 }}
                type="button"
                onClick={playNext}
                aria-label="Next track"
                className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.88 }}
                type="button"
                onClick={() => setFullScreen(true)}
                aria-label="Expand player"
                className="hidden md:flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
