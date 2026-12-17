"use client";

import { motion } from "framer-motion";
import { BadgeCheck, Heart, Pause, Play, Plus } from "lucide-react";
import { ArtworkImage } from "@/components/ArtworkImage";
import { usePlayer } from "@/context/PlayerContext";
import { formatCompactCount, formatDuration } from "@/lib/format";
import { OBSIDIAN_SPRING, SNAPPY_SPRING } from "@/lib/motion";
import type { Track } from "@/types/music";

interface TrackRowProps {
  track: Track;
  index: number;
  queueSource: Track[];
}

export function TrackRow({ track, index, queueSource }: TrackRowProps) {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    toggleLike,
    isLiked,
    addToQueue,
    prefetchTrack,
  } = usePlayer();

  const isCurrent = currentTrack?.id === track.id;
  const liked = isLiked(track.id);

  const handlePlay = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      void playTrack(track, queueSource);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        ...OBSIDIAN_SPRING,
        delay: Math.min(index, 14) * 0.02,
      }}
      whileHover={{ x: 3, transition: SNAPPY_SPRING }}
      whileTap={{ scale: 0.99, transition: SNAPPY_SPRING }}
      onMouseEnter={() => prefetchTrack(track)}
      onClick={handlePlay}
      className={`group flex cursor-pointer items-center gap-3.5 rounded-2xl px-3 py-2.5 transition-colors ${
        isCurrent
          ? "bg-white/[0.11] border border-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
          : "hover:bg-white/[0.06] border border-transparent"
      }`}
    >
      <div className="w-6 text-center text-xs font-medium text-zinc-500">
        {isCurrent && isPlaying ? (
          <span className="inline-flex h-3.5 items-end gap-0.5">
            <motion.span
              animate={{ height: ["6px", "14px", "8px"] }}
              transition={{ repeat: Infinity, duration: 0.75, ease: "easeInOut" }}
              className="w-0.5 bg-white rounded-full"
            />
            <motion.span
              animate={{ height: ["12px", "5px", "13px"] }}
              transition={{ repeat: Infinity, duration: 0.65, ease: "easeInOut" }}
              className="w-0.5 bg-zinc-300 rounded-full"
            />
            <motion.span
              animate={{ height: ["7px", "13px", "6px"] }}
              transition={{ repeat: Infinity, duration: 0.85, ease: "easeInOut" }}
              className="w-0.5 bg-white rounded-full"
            />
          </span>
        ) : (
          <span className="group-hover:hidden">{index + 1}</span>
        )}
        <span className="hidden group-hover:inline-flex text-white">
          {isCurrent && isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current" />
          )}
        </span>
      </div>

      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-zinc-900 border border-white/10">
        <ArtworkImage
          artwork={track.artwork}
          size="small"
          alt={track.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-medium ${
            isCurrent ? "text-white" : "text-zinc-200"
          }`}
        >
          {track.title}
        </p>
        <div className="flex items-center gap-1 text-xs text-zinc-400">
          <span className="truncate">{track.artist}</span>
          {track.artistVerified && (
            <BadgeCheck className="h-3 w-3 shrink-0 text-zinc-200" />
          )}
          <span className="hidden sm:inline text-zinc-600">•</span>
          <span className="hidden sm:inline truncate text-zinc-500">{track.genre}</span>
        </div>
      </div>

      {track.playCount > 0 && (
        <span className="hidden md:inline-block text-xs text-zinc-500 tabular-nums">
          {formatCompactCount(track.playCount)} plays
        </span>
      )}

      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <motion.button
          whileTap={{ scale: 0.85 }}
          type="button"
          onClick={() => addToQueue(track)}
          title="Add to queue"
          className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 opacity-0 transition group-hover:opacity-100 hover:bg-white/10 hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.85 }}
          type="button"
          onClick={() => toggleLike(track)}
          title={liked ? "Unlike" : "Like"}
          className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
            liked
              ? "text-white opacity-100"
              : "text-zinc-400 opacity-0 group-hover:opacity-100 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
        </motion.button>
      </div>

      <span className="w-11 text-right text-xs text-zinc-400 tabular-nums">
        {formatDuration(track.duration)}
      </span>
    </motion.div>
  );
}
