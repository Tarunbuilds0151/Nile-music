"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  Disc3,
  Flame,
  FolderUp,
  Heart,
  Home,
  Library,
  Loader2,
  MessageSquareQuote,
  Play,
  Search,
  Sliders,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ArtworkImage } from "@/components/ArtworkImage";
import { DspStudioPanel } from "@/components/DspStudioPanel";
import { FloatingMiniPlayer } from "@/components/FloatingMiniPlayer";
import { FullScreenPlayer } from "@/components/FullScreenPlayer";
import { SpectrumVisualizer } from "@/components/SpectrumVisualizer";
import { TrackCard } from "@/components/TrackCard";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/context/PlayerContext";
import { formatCompactCount } from "@/lib/format";
import { OBSIDIAN_SPRING, SNAPPY_SPRING } from "@/lib/motion";
import type { HomeFeedData, NavTab, Playlist, Track } from "@/types/music";

const GENRES = [
  "All",
  "Karan Aujla",
  "Punjabi",
  "Hindi",
  "Electronic",
  "Hip-Hop/Rap",
  "Pop",
  "Lo-Fi",
  "Rock",
];

const QUICK_SEARCHES = [
  "Karan Aujla",
  "Diljit Dosanjh",
  "AP Dhillon",
  "Shubh",
  "Talwiinder",
  "Arijit Singh",
  "Sidhu Moose Wala",
  "Synthwave",
];

export function MusicApp({
  initialHomeData,
}: {
  initialHomeData?: HomeFeedData;
}) {
  const {
    currentTrack,
    isPlaying,
    palette,
    likedTracks,
    history,
    localTracks,
    errorMessage,
    playTrack,
    openLyrics,
    importLocalFiles,
    clearError,
  } = usePlayer();

  const [tab, setTab] = useState<NavTab>("home");
  const [genre, setGenre] = useState("All");
  const [trendingTracks, setTrendingTracks] = useState<Track[]>(
    initialHomeData?.tracks ?? []
  );
  const [karanAujlaTracks, setKaranAujlaTracks] = useState<Track[]>(
    initialHomeData?.karanAujlaTracks ?? []
  );
  const [punjabiHindiTracks, setPunjabiHindiTracks] = useState<Track[]>(
    initialHomeData?.punjabiHindiTracks ?? []
  );
  const [undergroundTracks, setUndergroundTracks] = useState<Track[]>(
    initialHomeData?.underground ?? []
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(
    initialHomeData?.playlists ?? []
  );
  const [loadingHome, setLoadingHome] = useState(!initialHomeData);
  const skippedInitialFetchRef = useRef(Boolean(initialHomeData));

  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [playlistTracks, setPlaylistTracks] = useState<Track[]>([]);
  const [loadingPlaylist, setLoadingPlaylist] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);

  const [librarySubTab, setLibrarySubTab] = useState<"liked" | "history" | "local">("liked");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (skippedInitialFetchRef.current && genre === "All") {
      skippedInitialFetchRef.current = false;
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams({ genre, limit: "20" });
    fetch(`/api/music/trending?${params.toString()}`)
      .then((r) => r.json())
      .then((data: Partial<HomeFeedData>) => {
        if (cancelled) return;
        setTrendingTracks(data.tracks || []);
        setUndergroundTracks(data.underground || []);
        setPlaylists(data.playlists || []);
        if (data.karanAujlaTracks?.length) {
          setKaranAujlaTracks(data.karanAujlaTracks);
        }
        if (data.punjabiHindiTracks?.length) {
          setPunjabiHindiTracks(data.punjabiHindiTracks);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTrendingTracks([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHome(false);
      });

    return () => {
      cancelled = true;
    };
  }, [genre]);

  const handleSelectGenre = (nextGenre: string) => {
    if (nextGenre === genre) return;
    setLoadingHome(true);
    setGenre(nextGenre);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (!value.trim()) {
      setSearchResults([]);
      setSearching(false);
    } else {
      setSearching(true);
    }
  };

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      fetch(`/api/music/search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((data: { tracks?: Track[] }) => {
          if (!cancelled) setSearchResults(data.tracks || []);
        })
        .catch(() => {
          if (!cancelled) setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const openPlaylist = async (pl: Playlist) => {
    setSelectedPlaylist(pl);
    setLoadingPlaylist(true);
    setPlaylistTracks([]);
    try {
      const res = await fetch(`/api/music/playlist/${encodeURIComponent(pl.id)}`);
      const data = (await res.json()) as { tracks?: Track[] };
      setPlaylistTracks(data.tracks || []);
    } catch {
      setPlaylistTracks([]);
    } finally {
      setLoadingPlaylist(false);
    }
  };

  const heroTrack = currentTrack || karanAujlaTracks[0] || trendingTracks[0] || null;
  const heroQueue = karanAujlaTracks.length > 0 ? karanAujlaTracks : trendingTracks;

  const navItems: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: "home", label: "Discover", icon: Home },
    { id: "search", label: "Search", icon: Search },
    { id: "library", label: "Library", icon: Library },
    { id: "dsp", label: "DSP Studio", icon: Sliders },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#050505] text-zinc-100">
        {/* Monochrome Ambient Silver/Smoke Lighting */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div
            className="animate-ambient-slow absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full blur-[160px] transition-colors duration-1000"
            style={{ background: palette.primary }}
          />
          <div
            className="animate-ambient-slower absolute right-[-10%] top-[18%] h-[480px] w-[480px] rounded-full blur-[160px] transition-colors duration-1000"
            style={{ background: palette.secondary }}
          />
          <div
            className="animate-ambient-slow absolute bottom-[-15%] left-[30%] h-[440px] w-[440px] rounded-full blur-[160px] transition-colors duration-1000"
            style={{ background: palette.glow }}
          />
        </div>

        {/* Desktop Glass Sidebar */}
        <aside className="fixed bottom-4 left-4 top-4 z-30 hidden w-56 flex-col justify-between rounded-[30px] p-4 glass-panel md:flex">
          <div>
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/25 bg-gradient-to-br from-white via-zinc-300 to-zinc-600 shadow-[0_8px_24px_rgba(255,255,255,0.12)]">
                <Disc3 className="h-5 w-5 text-black animate-[spin_9s_linear_infinite]" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-tight text-white">Nile Music</p>
                <p className="text-[11px] text-zinc-400">Monochrome Glass</p>
              </div>
            </div>

            <nav className="mt-6 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id && !selectedPlaylist;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlaylist(null);
                      setTab(item.id);
                    }}
                    className={`relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      active ? "text-black" : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-2xl bg-white shadow-lg"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Mini Library Stats */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Your Vault
            </p>
            <div className="mt-2.5 space-y-1.5 text-xs text-zinc-300">
              <div className="flex justify-between">
                <span className="text-zinc-500">Liked Tracks</span>
                <span className="font-mono text-zinc-200">{likedTracks.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">History</span>
                <span className="font-mono text-zinc-200">{history.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Local Hi-Res</span>
                <span className="font-mono text-zinc-200">{localTracks.length}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="relative z-10 min-h-screen px-4 pb-40 pt-5 sm:px-8 md:ml-64 md:pb-28 md:pt-7">
          {/* Top Mobile Header */}
          <div className="mb-6 flex items-center justify-between md:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-gradient-to-br from-white to-zinc-400">
                <Disc3 className="h-4 w-4 text-black" />
              </div>
              <span className="text-base font-bold tracking-tight text-white">Nile Music</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedPlaylist(null);
                setTab("search");
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full glass-card"
              aria-label="Open search"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>

          {/* Playlist Detail View */}
          {selectedPlaylist ? (
            <motion.section
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={OBSIDIAN_SPRING}
              className="space-y-6"
            >
              <motion.button
                whileHover={{ x: -3 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => setSelectedPlaylist(null)}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.12]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Discover
              </motion.button>

              <div className="glass-panel flex flex-col gap-6 rounded-[32px] p-6 sm:flex-row sm:items-end">
                <div className="h-44 w-44 shrink-0 overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
                  <ArtworkImage
                    artwork={selectedPlaylist.artwork}
                    size="large"
                    alt={selectedPlaylist.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                    Curated Playlist
                  </span>
                  <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
                    {selectedPlaylist.name}
                  </h1>
                  <p className="mt-1 text-sm text-zinc-400">
                    By {selectedPlaylist.creator} •{" "}
                    {playlistTracks.length || selectedPlaylist.trackCount} tracks
                  </p>
                  {playlistTracks.length > 0 && (
                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.95 }}
                      transition={SNAPPY_SPRING}
                      type="button"
                      onClick={() => void playTrack(playlistTracks[0], playlistTracks)}
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black shadow-lg"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Play All
                    </motion.button>
                  )}
                </div>
              </div>

              {loadingPlaylist ? (
                <div className="flex items-center justify-center py-16 text-sm text-zinc-400">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Loading playlist tracks...
                </div>
              ) : (
                <div className="glass-panel rounded-3xl p-3">
                  {playlistTracks.map((t, i) => (
                    <TrackRow key={t.id} track={t} index={i} queueSource={playlistTracks} />
                  ))}
                </div>
              )}
            </motion.section>
          ) : (
            <AnimatePresence mode="wait">
              {tab === "home" && (
                <motion.div
                  key="home"
                  initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={OBSIDIAN_SPRING}
                  className="space-y-9"
                >
                  {/* Hero Spotlight */}
                  {heroTrack && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.985 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={OBSIDIAN_SPRING}
                      className="glass-panel relative overflow-hidden rounded-[34px] p-6 sm:p-8"
                    >
                      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-5">
                          <motion.div
                            whileHover={{ scale: 1.04 }}
                            transition={SNAPPY_SPRING}
                            className="relative h-24 w-24 shrink-0 overflow-hidden rounded-3xl border border-white/20 shadow-2xl sm:h-32 sm:w-32"
                          >
                            <ArtworkImage
                              artwork={heroTrack.artwork}
                              size="medium"
                              alt={heroTrack.title}
                              className="h-full w-full object-cover"
                            />
                          </motion.div>
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11px] font-medium text-zinc-200">
                              <Sparkles className="h-3 w-3 text-white" />
                              {currentTrack ? "Active Stream" : "Trending #1"}
                            </span>
                            <h1 className="mt-2.5 line-clamp-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                              {heroTrack.title}
                            </h1>
                            <p className="mt-1 text-sm text-zinc-400">
                              {heroTrack.artist} • {heroTrack.genre}
                            </p>
                            <div className="mt-4 flex items-center gap-3">
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.94 }}
                                transition={SNAPPY_SPRING}
                                type="button"
                                onClick={() => void playTrack(heroTrack, heroQueue)}
                                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black shadow-lg"
                              >
                                <Play className="h-3.5 w-3.5 fill-current" />
                                {currentTrack?.id === heroTrack.id && isPlaying
                                  ? "Playing"
                                  : "Listen Now"}
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.94 }}
                                transition={SNAPPY_SPRING}
                                type="button"
                                onClick={() => {
                                  if (currentTrack?.id !== heroTrack.id) {
                                    void playTrack(heroTrack, heroQueue);
                                  }
                                  openLyrics();
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/15 hover:text-white"
                              >
                                <MessageSquareQuote className="h-3.5 w-3.5" />
                                Lyrics
                              </motion.button>
                              <span className="hidden sm:inline text-xs text-zinc-500">
                                {formatCompactCount(heroTrack.playCount)} plays
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="w-full sm:w-56">
                          <SpectrumVisualizer
                            isPlaying={Boolean(currentTrack && isPlaying)}
                            bars={28}
                            height={60}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Genre Pills with sliding pill */}
                  <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                    {GENRES.map((g) => {
                      const active = genre === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => handleSelectGenre(g)}
                          className={`relative shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                            active ? "text-black" : "glass-card text-zinc-300 hover:text-white"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="genre-active-pill"
                              transition={SNAPPY_SPRING}
                              className="absolute inset-0 rounded-full bg-white shadow-md"
                            />
                          )}
                          <span className="relative z-10">{g}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Karan Aujla Spotlight */}
                  {karanAujlaTracks.length > 0 && genre !== "Karan Aujla" && (
                    <section>
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-zinc-200" />
                          <h2 className="text-lg font-bold tracking-tight text-white">
                            Karan Aujla Hits
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectGenre("Karan Aujla")}
                          className="text-xs text-zinc-400 hover:text-white transition"
                        >
                          See all
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {karanAujlaTracks.slice(0, 5).map((track, idx) => (
                          <TrackCard
                            key={track.id}
                            track={track}
                            index={idx}
                            queueSource={karanAujlaTracks}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Punjabi & Hindi Artists Mix */}
                  {punjabiHindiTracks.length > 0 &&
                    genre !== "Punjabi" &&
                    genre !== "Hindi" && (
                      <section>
                        <div className="mb-4 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Flame className="h-4 w-4 text-zinc-200" />
                            <h2 className="text-lg font-bold tracking-tight text-white">
                              Punjabi &amp; Hindi Icons
                            </h2>
                          </div>
                          <span className="text-xs text-zinc-500">
                            AP Dhillon • Diljit • Shubh • Talwiinder • Arijit
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                          {punjabiHindiTracks.slice(0, 10).map((track, idx) => (
                            <TrackCard
                              key={track.id}
                              track={track}
                              index={idx}
                              queueSource={punjabiHindiTracks}
                            />
                          ))}
                        </div>
                      </section>
                    )}

                  {/* Trending Playlists */}
                  {playlists.length > 0 && (
                    <section>
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold tracking-tight text-white">
                          Trending Playlists
                        </h2>
                        <span className="text-xs text-zinc-500">Audius Curated</span>
                      </div>
                      <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
                        {playlists.map((pl, idx) => (
                          <motion.button
                            key={pl.id}
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              ...OBSIDIAN_SPRING,
                              delay: Math.min(idx, 8) * 0.035,
                            }}
                            whileHover={{ y: -4, transition: SNAPPY_SPRING }}
                            whileTap={{ scale: 0.97, transition: SNAPPY_SPRING }}
                            type="button"
                            onClick={() => void openPlaylist(pl)}
                            className="glass-card group w-44 shrink-0 rounded-3xl p-3 text-left"
                          >
                            <div className="aspect-square w-full overflow-hidden rounded-2xl bg-zinc-900">
                              <ArtworkImage
                                artwork={pl.artwork}
                                size="medium"
                                alt={pl.name}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                            <p className="mt-2.5 truncate text-sm font-semibold text-white">
                              {pl.name}
                            </p>
                            <p className="truncate text-xs text-zinc-400">
                              {pl.creator} • {pl.trackCount} tracks
                            </p>
                          </motion.button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Trending Tracks Grid */}
                  <section>
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="h-4 w-4 text-zinc-200" />
                        <h2 className="text-lg font-bold tracking-tight text-white">
                          {genre === "All" ? "Top Trending" : `${genre} Trending`}
                        </h2>
                      </div>
                      <span className="text-xs text-zinc-500">Audius Direct Stream</span>
                    </div>

                    {loadingHome ? (
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {Array.from({ length: 10 }).map((_, idx) => (
                          <div
                            key={idx}
                            className="h-60 animate-pulse rounded-3xl bg-white/[0.04]"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {trendingTracks.slice(0, 15).map((track, idx) => (
                          <TrackCard
                            key={track.id}
                            track={track}
                            index={idx}
                            queueSource={trendingTracks}
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Underground Rising */}
                  {undergroundTracks.length > 0 && (
                    <section>
                      <h2 className="mb-4 text-lg font-bold tracking-tight text-white">
                        Underground Rising
                      </h2>
                      <div className="glass-panel rounded-3xl p-2 sm:p-3">
                        {undergroundTracks.slice(0, 8).map((track, idx) => (
                          <TrackRow
                            key={track.id}
                            track={track}
                            index={idx}
                            queueSource={undergroundTracks}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </motion.div>
              )}

              {tab === "search" && (
                <motion.div
                  key="search"
                  initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={OBSIDIAN_SPRING}
                  className="space-y-6"
                >
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                      Search Music
                    </h1>
                    <p className="text-sm text-zinc-400">
                      Search millions of independent tracks, remixes, and artists on Audius.
                    </p>
                  </div>

                  <div className="glass-panel flex items-center gap-3 rounded-2xl px-4 py-3 focus-within:border-white/30 transition-colors">
                    <Search className="h-5 w-5 text-zinc-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Search tracks, genres, artists..."
                      autoFocus
                      className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => handleSearchChange("")}
                        className="text-zinc-400 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {!searchQuery.trim() ? (
                    <div>
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        Try Quick Queries
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {QUICK_SEARCHES.map((term) => (
                          <motion.button
                            key={term}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            type="button"
                            onClick={() => handleSearchChange(term)}
                            className="glass-card rounded-full px-4 py-2 text-xs font-medium text-zinc-200"
                          >
                            {term}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  ) : searching ? (
                    <div className="flex items-center justify-center py-16 text-sm text-zinc-400">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Searching catalog...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="glass-panel rounded-3xl p-10 text-center text-sm text-zinc-400">
                      No streamable tracks found for &ldquo;{searchQuery}&rdquo;.
                    </div>
                  ) : (
                    <div className="glass-panel rounded-3xl p-2 sm:p-3">
                      {searchResults.map((track, idx) => (
                        <TrackRow
                          key={track.id}
                          track={track}
                          index={idx}
                          queueSource={searchResults}
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {tab === "library" && (
                <motion.div
                  key="library"
                  initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={OBSIDIAN_SPRING}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-white">
                        Your Library
                      </h1>
                      <p className="text-sm text-zinc-400">
                        Saved tracks, listening history, and local MP3 / FLAC files.
                      </p>
                    </div>

                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="audio/*,.flac,.mp3,.wav,.m4a,.ogg"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files) {
                            importLocalFiles(e.target.files);
                            setLibrarySubTab("local");
                          }
                        }}
                      />
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.95 }}
                        transition={SNAPPY_SPRING}
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-semibold text-black shadow-lg"
                      >
                        <FolderUp className="h-4 w-4" />
                        Play Local FLAC / MP3
                      </motion.button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {[
                      { id: "liked", label: `Liked (${likedTracks.length})`, icon: Heart },
                      { id: "history", label: `History (${history.length})`, icon: Clock },
                      { id: "local", label: `Local Files (${localTracks.length})`, icon: Disc3 },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = librarySubTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setLibrarySubTab(item.id as "liked" | "history" | "local")
                          }
                          className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                            active ? "text-black" : "glass-card text-zinc-300 hover:text-white"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="library-subtab-pill"
                              transition={SNAPPY_SPRING}
                              className="absolute inset-0 rounded-full bg-white"
                            />
                          )}
                          <Icon className="relative z-10 h-3.5 w-3.5" />
                          <span className="relative z-10">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="glass-panel rounded-3xl p-3">
                    {librarySubTab === "liked" &&
                      (likedTracks.length === 0 ? (
                        <p className="py-12 text-center text-sm text-zinc-400">
                          No liked tracks yet. Tap the heart icon on any song to save it here.
                        </p>
                      ) : (
                        likedTracks.map((t, i) => (
                          <TrackRow key={t.id} track={t} index={i} queueSource={likedTracks} />
                        ))
                      ))}

                    {librarySubTab === "history" &&
                      (history.length === 0 ? (
                        <p className="py-12 text-center text-sm text-zinc-400">
                          Your recently played tracks will appear here.
                        </p>
                      ) : (
                        history.map((t, i) => (
                          <TrackRow key={t.id} track={t} index={i} queueSource={history} />
                        ))
                      ))}

                    {librarySubTab === "local" &&
                      (localTracks.length === 0 ? (
                        <div className="py-12 text-center">
                          <p className="text-sm text-zinc-300">
                            Load your own Lossless FLAC, WAV, or MP3 files directly in the browser.
                          </p>
                          <p className="mt-1 text-xs text-zinc-500">
                            Files stay 100% on your device and route through the 10-band DSP engine.
                          </p>
                        </div>
                      ) : (
                        localTracks.map((t, i) => (
                          <TrackRow key={t.id} track={t} index={i} queueSource={localTracks} />
                        ))
                      ))}
                  </div>
                </motion.div>
              )}

              {tab === "dsp" && (
                <motion.div
                  key="dsp"
                  initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={OBSIDIAN_SPRING}
                >
                  <DspStudioPanel />
                </motion.div>
              )}
            </AnimatePresence>
          )}

          {/* Footer */}
          <footer className="mt-14 border-t border-white/10 pt-6">
            <div className="glass-card flex flex-col items-center justify-between gap-4 rounded-3xl px-6 py-4 sm:flex-row">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-gradient-to-br from-white to-zinc-400">
                  <Disc3 className="h-4 w-4 text-black" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Nile Music</p>
                  <p className="text-xs text-zinc-500">Built by Tarun</p>
                </div>
              </div>

              <motion.a
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SNAPPY_SPRING}
                href="https://github.com/Tarunbuilds0151"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/30 hover:bg-white hover:text-black"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-4 w-4 fill-current"
                >
                  <path d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.09.73-.24.73-.53v-1.85c-3.03.66-3.67-1.45-3.67-1.45-.5-1.29-1.21-1.63-1.21-1.63-.99-.68.07-.67.07-.67 1.1.08 1.68 1.13 1.68 1.13.97 1.67 2.56 1.19 3.18.91.1-.71.38-1.19.69-1.46-2.42-.28-4.96-1.21-4.96-5.38 0-1.19.42-2.16 1.12-2.92-.11-.28-.49-1.39.11-2.9 0 0 .92-.29 3 1.12a10.4 10.4 0 0 1 5.46 0c2.08-1.41 3-1.12 3-1.12.6 1.51.22 2.62.11 2.9.7.76 1.12 1.73 1.12 2.92 0 4.18-2.54 5.1-4.97 5.37.39.34.74 1.01.74 2.04v3.02c0 .29.18.63.74.53A11 11 0 0 0 12 1.27Z" />
                </svg>
                <span>Tarunbuilds0151</span>
              </motion.a>
            </div>
          </footer>
        </main>

        {/* Mobile Bottom Dock */}
        <nav className="glass-pill fixed bottom-3 left-3 right-3 z-30 flex items-center justify-around rounded-full py-2 md:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id && !selectedPlaylist;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedPlaylist(null);
                  setTab(item.id);
                }}
                className={`relative flex flex-col items-center gap-0.5 rounded-full px-4 py-1 text-[10px] font-medium transition ${
                  active ? "text-white" : "text-zinc-500"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Monochrome Floating Error Toast */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.96 }}
              transition={SNAPPY_SPRING}
              className="fixed right-4 top-4 z-50 flex items-center gap-3 rounded-2xl border border-white/20 bg-zinc-900/90 px-4 py-3 text-xs text-zinc-100 backdrop-blur-xl shadow-2xl"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={clearError}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Pill Mini-Player & Full-Screen Player */}
        <FloatingMiniPlayer />
        <FullScreenPlayer />
      </div>
    </MotionConfig>
  );
}
