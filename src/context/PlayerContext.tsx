"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { DEFAULT_EQ_BANDS, dspEngine, EQ_PRESETS } from "@/lib/audioEngine";
import {
  DEFAULT_PALETTE,
  extractAmbientPalette,
  type AmbientPalette,
} from "@/lib/colorExtract";
import type { EqBand, LyricsPayload, RepeatMode, Track } from "@/types/music";

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isFullScreen: boolean;
  fullScreenTab: "lyrics" | "queue";
  isQueueOpen: boolean;
  likedTracks: Track[];
  history: Track[];
  localTracks: Track[];
  lyrics: LyricsPayload | null;
  lyricsLoading: boolean;
  activeLyricIndex: number;
  eqBands: EqBand[];
  bassBoost: number;
  activePreset: string;
  palette: AmbientPalette;
  errorMessage: string | null;
  playTrack: (track: Track, newQueue?: Track[]) => Promise<void>;
  togglePlay: () => void;
  playNext: () => void;
  playPrev: () => void;
  seek: (seconds: number) => void;
  setVolume: (val: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setFullScreen: (open: boolean) => void;
  setFullScreenTab: (tab: "lyrics" | "queue") => void;
  openLyrics: () => void;
  searchLyricsManual: (query: string) => Promise<void>;
  setQueueOpen: (open: boolean) => void;
  addToQueue: (track: Track) => void;
  toggleLike: (track: Track) => void;
  isLiked: (trackId: string) => boolean;
  updateEqBand: (index: number, gain: number) => void;
  setBassBoost: (gain: number) => void;
  applyEqPreset: (presetKey: string) => void;
  importLocalFiles: (files: FileList | File[]) => void;
  prefetchTrack: (track: Track) => void;
  clearError: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const STORAGE_LIKED = "obsidian_web_liked_v1";
const STORAGE_HISTORY = "obsidian_web_history_v1";
const STORAGE_EQ = "obsidian_web_eq_v1";

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const streamCacheRef = useRef<Map<string, string>>(new Map());
  const inFlightStreamRef = useRef<Map<string, Promise<string>>>(new Map());
  const activeLoadIdRef = useRef<number>(0);

  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.88);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [isFullScreen, setFullScreen] = useState(false);
  const [fullScreenTab, setFullScreenTab] = useState<"lyrics" | "queue">("lyrics");
  const [isQueueOpen, setQueueOpen] = useState(false);

  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [history, setHistory] = useState<Track[]>([]);
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [lyrics, setLyrics] = useState<LyricsPayload | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);

  const [eqBands, setEqBands] = useState<EqBand[]>(DEFAULT_EQ_BANDS);
  const [bassBoost, setBassBoostState] = useState<number>(0);
  const [activePreset, setActivePreset] = useState<string>("flat");
  const [palette, setPalette] = useState<AmbientPalette>(DEFAULT_PALETTE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentTrack =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  // Hydrate liked tracks, history & EQ from localStorage asynchronously after mount
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const rawLiked = localStorage.getItem(STORAGE_LIKED);
        if (rawLiked) setLikedTracks(JSON.parse(rawLiked) as Track[]);

        const rawHistory = localStorage.getItem(STORAGE_HISTORY);
        if (rawHistory) setHistory(JSON.parse(rawHistory) as Track[]);

        const rawEq = localStorage.getItem(STORAGE_EQ);
        if (rawEq) {
          const parsed = JSON.parse(rawEq) as {
            gains?: number[];
            bassBoost?: number;
            preset?: string;
          };
          if (parsed.gains && parsed.gains.length === DEFAULT_EQ_BANDS.length) {
            setEqBands(
              DEFAULT_EQ_BANDS.map((b, i) => ({ ...b, gain: parsed.gains![i] ?? 0 }))
            );
          }
          if (typeof parsed.bassBoost === "number") setBassBoostState(parsed.bassBoost);
          if (parsed.preset) setActivePreset(parsed.preset);
        }
      } catch {
        // ignore corrupted storage
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const persistEq = useCallback((bands: EqBand[], bass: number, preset: string) => {
    try {
      localStorage.setItem(
        STORAGE_EQ,
        JSON.stringify({
          gains: bands.map((b) => b.gain),
          bassBoost: bass,
          preset,
        })
      );
    } catch {
      // ignore
    }
  }, []);

  const pushHistory = useCallback((track: Track) => {
    if (track.source === "local") return;
    setHistory((prev) => {
      const next = [track, ...prev.filter((t) => t.id !== track.id)].slice(0, 40);
      try {
        localStorage.setItem(STORAGE_HISTORY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const resolveStreamUrlClient = useCallback(async (trackId: string): Promise<string> => {
    const cached = streamCacheRef.current.get(trackId);
    if (cached) return cached;

    const existing = inFlightStreamRef.current.get(trackId);
    if (existing) return existing;

    const req = fetch(`/api/music/stream/${encodeURIComponent(trackId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Stream unavailable");
        const data = (await res.json()) as { url?: string; error?: string };
        if (!data.url) throw new Error(data.error || "Missing stream URL");
        streamCacheRef.current.set(trackId, data.url);
        return data.url;
      })
      .finally(() => {
        inFlightStreamRef.current.delete(trackId);
      });

    inFlightStreamRef.current.set(trackId, req);
    return req;
  }, []);

  const prefetchTrack = useCallback(
    (track: Track) => {
      if (track.source === "local") return;
      const direct = streamCacheRef.current.get(track.id) || track.streamUrl;
      if (direct) {
        streamCacheRef.current.set(track.id, direct);
        if (typeof window !== "undefined") {
          if (!preloadAudioRef.current) {
            const pre = new Audio();
            pre.crossOrigin = "anonymous";
            pre.preload = "auto";
            preloadAudioRef.current = pre;
          }
          if (preloadAudioRef.current.src !== direct) {
            preloadAudioRef.current.src = direct;
          }
        }
        return;
      }
      void resolveStreamUrlClient(track.id).catch(() => {});
    },
    [resolveStreamUrlClient]
  );

  const loadTrackAudio = useCallback(
    async (track: Track) => {
      const audio = audioRef.current;
      if (!audio) return;

      const loadId = ++activeLoadIdRef.current;
      setIsBuffering(true);
      setErrorMessage(null);
      setCurrentTime(0);
      setDuration(track.duration || 0);

      try {
        dspEngine.attach(audio, eqBands, bassBoost, isMuted ? 0 : volume);
        dspEngine.resume();

        if (track.source === "local" && track.localUrl) {
          audio.src = track.localUrl;
          await audio.play();
          if (activeLoadIdRef.current !== loadId) return;
          setIsPlaying(true);
          setIsBuffering(false);
          pushHistory(track);
          return;
        }

        const cached = streamCacheRef.current.get(track.id);
        const candidates = [
          cached,
          track.streamUrl,
          ...(track.streamMirrors || []),
        ].filter((u): u is string => Boolean(u));

        const uniqueCandidates = [...new Set(candidates)];
        let started = false;

        for (const candidateUrl of uniqueCandidates) {
          if (activeLoadIdRef.current !== loadId) return;
          try {
            audio.src = candidateUrl;
            await audio.play();
            if (activeLoadIdRef.current !== loadId) return;
            streamCacheRef.current.set(track.id, candidateUrl);
            started = true;
            break;
          } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") {
              return;
            }
            // Try next fast mirror
          }
        }

        if (!started) {
          if (activeLoadIdRef.current !== loadId) return;
          const freshUrl = await resolveStreamUrlClient(track.id);
          if (activeLoadIdRef.current !== loadId) return;
          audio.src = freshUrl;
          await audio.play();
        }

        if (activeLoadIdRef.current !== loadId) return;
        setIsPlaying(true);
        setIsBuffering(false);
        pushHistory(track);
      } catch (err) {
        if (activeLoadIdRef.current !== loadId) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setIsBuffering(false);
        setIsPlaying(false);
        const msg = err instanceof Error ? err.message : "Could not play this track";
        setErrorMessage(msg);
      }
    },
    [bassBoost, eqBands, isMuted, pushHistory, resolveStreamUrlClient, volume]
  );

  const playTrack = useCallback(
    async (track: Track, newQueue?: Track[]) => {
      if (newQueue && newQueue.length > 0) {
        const idx = newQueue.findIndex((t) => t.id === track.id);
        setQueue(newQueue);
        setCurrentIndex(idx >= 0 ? idx : 0);
      } else {
        const existingIdx = queue.findIndex((t) => t.id === track.id);
        if (existingIdx >= 0) {
          setCurrentIndex(existingIdx);
        } else {
          const nextQueue = [...queue, track];
          setQueue(nextQueue);
          setCurrentIndex(nextQueue.length - 1);
        }
      }
      await loadTrackAudio(track);
    },
    [loadTrackAudio, queue]
  );

  const playNext = useCallback(() => {
    if (queue.length === 0) return;

    if (repeat === "one" && currentTrack) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        void audio.play();
      }
      return;
    }

    let nextIdx = currentIndex + 1;
    if (shuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === currentIndex);
    } else if (nextIdx >= queue.length) {
      if (repeat === "all") {
        nextIdx = 0;
      } else {
        setIsPlaying(false);
        return;
      }
    }

    setCurrentIndex(nextIdx);
    void loadTrackAudio(queue[nextIdx]);
  }, [currentIndex, currentTrack, loadTrackAudio, queue, repeat, shuffle]);

  const playPrev = useCallback(() => {
    if (queue.length === 0) return;
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
    setCurrentIndex(prevIdx);
    void loadTrackAudio(queue[prevIdx]);
  }, [currentIndex, loadTrackAudio, queue]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    dspEngine.attach(audio, eqBands, bassBoost, isMuted ? 0 : volume);
    dspEngine.resume();

    if (audio.paused) {
      void audio.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [bassBoost, currentTrack, eqBands, isMuted, volume]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setCurrentTime(seconds);
  }, []);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    dspEngine.setVolume(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      const target = next ? 0 : volume || 0.8;
      dspEngine.setVolume(target);
      if (audioRef.current) audioRef.current.volume = target;
      return next;
    });
  }, [volume]);

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"));
  }, []);

  const addToQueue = useCallback((track: Track) => {
    setQueue((prev) => {
      if (prev.some((t) => t.id === track.id)) return prev;
      return [...prev, track];
    });
  }, []);

  const toggleLike = useCallback((track: Track) => {
    setLikedTracks((prev) => {
      const exists = prev.some((t) => t.id === track.id);
      const next = exists ? prev.filter((t) => t.id !== track.id) : [track, ...prev];
      try {
        localStorage.setItem(STORAGE_LIKED, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const isLiked = useCallback(
    (trackId: string) => likedTracks.some((t) => t.id === trackId),
    [likedTracks]
  );

  const updateEqBand = useCallback(
    (index: number, gain: number) => {
      setEqBands((prev) => {
        const next = prev.map((b, i) => (i === index ? { ...b, gain } : b));
        dspEngine.setBandGain(index, gain);
        persistEq(next, bassBoost, "custom");
        return next;
      });
      setActivePreset("custom");
    },
    [bassBoost, persistEq]
  );

  const setBassBoost = useCallback(
    (gain: number) => {
      setBassBoostState(gain);
      dspEngine.setBassBoost(gain);
      setActivePreset("custom");
      persistEq(eqBands, gain, "custom");
    },
    [eqBands, persistEq]
  );

  const applyEqPreset = useCallback(
    (presetKey: string) => {
      const preset = EQ_PRESETS[presetKey];
      if (!preset) return;
      const nextBands = DEFAULT_EQ_BANDS.map((b, idx) => ({
        ...b,
        gain: preset.gains[idx] ?? 0,
      }));
      setEqBands(nextBands);
      setBassBoostState(preset.bassBoost);
      setActivePreset(presetKey);
      dspEngine.setAllBands(nextBands);
      dspEngine.setBassBoost(preset.bassBoost);
      persistEq(nextBands, preset.bassBoost, presetKey);
    },
    [persistEq]
  );

  const importLocalFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).filter(
      (f) => f.type.startsWith("audio/") || /\.(mp3|flac|wav|ogg|m4a|aac)$/i.test(f.name)
    );
    if (arr.length === 0) return;

    const created: Track[] = arr.map((file, idx) => {
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      const parts = cleanName.split(" - ");
      const artist = parts.length > 1 ? parts[0].trim() : "Local File";
      const title = parts.length > 1 ? parts.slice(1).join(" - ").trim() : cleanName;
      const fallbackSvg =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#18181b"/><stop offset="100%" stop-color="#09090b"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="200" y="215" font-size="64" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-family="sans-serif">♪</text></svg>`
        );

      return {
        id: `local-${Date.now()}-${idx}-${file.name}`,
        title,
        artist,
        artistHandle: "local",
        artistVerified: false,
        genre: "Local Hi-Res",
        duration: 0,
        playCount: 0,
        favoriteCount: 0,
        artwork: {
          small: fallbackSvg,
          medium: fallbackSvg,
          large: fallbackSvg,
        },
        source: "local",
        localUrl: URL.createObjectURL(file),
      };
    });

    setLocalTracks((prev) => [...created, ...prev]);
  }, []);

  // Create singleton HTMLAudioElement
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.preload = "auto";
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setErrorMessage("Audio stream interrupted. Try another track.");
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMeta);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMeta);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
    };
  }, []);

  // Bind ended handler cleanly to latest playNext
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => playNext();
    audio.addEventListener("ended", onEnded);
    return () => audio.removeEventListener("ended", onEnded);
  }, [playNext]);

  // Fetch synced lyrics & extract ambient palette whenever currentTrack changes
  useEffect(() => {
    if (!currentTrack) return;

    let cancelled = false;
    void extractAmbientPalette(currentTrack.artwork.medium).then((p) => {
      if (!cancelled) setPalette(p);
    });

    const params = new URLSearchParams({
      title: currentTrack.title,
      artist: currentTrack.artist,
      duration: String(currentTrack.duration || 0),
    });

    Promise.resolve()
      .then(() => {
        if (!cancelled) setLyricsLoading(true);
        return fetch(`/api/lyrics?${params.toString()}`);
      })
      .then((r) => r.json())
      .then((data: LyricsPayload) => {
        if (!cancelled) setLyrics(data);
      })
      .catch(() => {
        if (!cancelled) {
          setLyrics({ synced: [], plain: null, instrumental: false, source: "none" });
        }
      })
      .finally(() => {
        if (!cancelled) setLyricsLoading(false);
      });

    // Browser Media Session integration (lock-screen / OS media keys)
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.genre,
        artwork: [
          { src: currentTrack.artwork.small, sizes: "150x150", type: "image/jpeg" },
          { src: currentTrack.artwork.medium, sizes: "480x480", type: "image/jpeg" },
          { src: currentTrack.artwork.large, sizes: "1000x1000", type: "image/jpeg" },
        ],
      });
      navigator.mediaSession.setActionHandler("play", () => togglePlay());
      navigator.mediaSession.setActionHandler("pause", () => togglePlay());
      navigator.mediaSession.setActionHandler("previoustrack", () => playPrev());
      navigator.mediaSession.setActionHandler("nexttrack", () => playNext());
      navigator.mediaSession.setActionHandler("seekto", (d) => {
        if (typeof d.seekTime === "number") seek(d.seekTime);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [currentTrack, playNext, playPrev, seek, togglePlay]);

  const openLyrics = useCallback(() => {
    setFullScreenTab("lyrics");
    setFullScreen(true);
  }, []);

  const searchLyricsManual = useCallback(async (query: string) => {
    const q = query.trim();
    if (!q) return;
    setLyricsLoading(true);
    try {
      const res = await fetch(`/api/lyrics?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as LyricsPayload;
      setLyrics(data);
    } catch {
      setLyrics({ synced: [], plain: null, instrumental: false, source: "none" });
    } finally {
      setLyricsLoading(false);
    }
  }, []);

  let activeLyricIndex = -1;
  if (lyrics?.synced.length) {
    for (let i = 0; i < lyrics.synced.length; i++) {
      if (lyrics.synced[i].time <= currentTime + 0.15) {
        activeLyricIndex = i;
      } else {
        break;
      }
    }
  }

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        currentIndex,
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
        isQueueOpen,
        likedTracks,
        history,
        localTracks,
        lyrics,
        lyricsLoading,
        activeLyricIndex,
        eqBands,
        bassBoost,
        activePreset,
        palette,
        errorMessage,
        playTrack,
        togglePlay,
        playNext,
        playPrev,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        cycleRepeat,
        setFullScreen,
        setFullScreenTab,
        openLyrics,
        searchLyricsManual,
        setQueueOpen,
        addToQueue,
        toggleLike,
        isLiked,
        updateEqBand,
        setBassBoost,
        applyEqPreset,
        importLocalFiles,
        prefetchTrack,
        clearError: () => setErrorMessage(null),
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
