"use client";

import { motion } from "framer-motion";
import { BadgeCheck, Heart, Pause, Play, Plus } from "lucide-react";
import { ArtworkImage } from "@/components/ArtworkImage";
import { usePlayer } from "@/context/PlayerContext";
import { formatDuration } from "@/lib/format";
import { OBSIDIAN_SPRING, SNAPPY_SPRING } from "@/lib/motion";
import type { Track } from "@/types/music";

interface TrackCardProps {
  track: Track;
  queueSource: Track[];
  index?: number;
}

export function TrackCard({ track, queueSource, index = 0 }: TrackCardProps) {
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
      initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        ...OBSIDIAN_SPRING,
        delay: Math.min(index, 12) * 0.03,
      }}
      whileHover={{ y: -5, transition: SNAPPY_SPRING }}
      whileTap={{ scale: 0.97, transition: SNAPPY_SPRING }}
      onMouseEnter={() => prefetchTrack(track)}
      onClick={handlePlay}
      className={`group relative cursor-pointer rounded-3xl p-3 glass-card ${
        isCurrent
          ? "ring-1 ring-white/45 bg-white/[0.09] shadow-[0_12px_40px_rgba(255,255,255,0.08)]"
          : ""
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-zinc-900">
        <ArtworkImage
          artwork={track.artwork}
          size="medium"
          alt={track.title}
          priority={index < 5}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
        />

        {/* Subtle sheen sweep on hover */}
        <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />

        {/* Gradient vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-65 transition-opacity duration-300 group-hover:opacity-90" />

        {/* Duration pill */}
        {track.duration > 0 && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-md border border-white/15">
            {formatDuration(track.duration)}
          </span>
        )}

        {/* Quick Actions */}
        <div
          className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 -translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0"
          onClick={(e) => e.stopPropagation()}
        >
          <motion.button
            whileTap={{ scale: 0.85 }}
            type="button"
            onClick={() => addToQueue(track)}
            title="Add to queue"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-zinc-200 backdrop-blur-md border border-white/15 hover:bg-white hover:text-black transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.85 }}
            type="button"
            onClick={() => toggleLike(track)}
            title={liked ? "Remove from liked" : "Like song"}
            className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md border transition-colors ${
              liked
                ? "bg-white text-black border-white"
                : "bg-black/65 text-zinc-200 border-white/15 hover:bg-white/25"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
          </motion.button>
        </div>

        {/* Floating Play Button */}
        <div
          className={`absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.6)] transition-all duration-300 ease-out ${
            isCurrent
              ? "opacity-100 scale-100"
              : "opacity-0 translate-y-2 scale-90 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100"
          }`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current translate-x-0.5" />
          )}
        </div>
      </div>

      <div className="mt-3 px-0.5">
        <p className="truncate text-sm font-semibold text-zinc-100">{track.title}</p>
        <div className="mt-0.5 flex items-center gap-1 text-xs text-zinc-400">
          <span className="truncate">{track.artist}</span>
          {track.artistVerified && (
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-zinc-200" />
          )}
        </div>
      </div>
    </motion.div>
  );
}
