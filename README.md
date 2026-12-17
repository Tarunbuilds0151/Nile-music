# Nile Music

A modern, ad-free music streaming website designed to deliver a seamless and immersive listening experience. Featuring an elegant Apple Liquid Glass-inspired monochrome UI, the platform combines translucent glass elements, spring-physics animations, subtle blur effects, and a minimalist obsidian interface.

---

## Features

- **Monochrome Liquid Glass UI:** Deep `#050505` obsidian canvas, frosted `backdrop-filter` glass panels, silver/smoke ambient glow modulated by artwork luminance, and Framer Motion spring animations (`layoutId` shared-element morphs, staggered blur-in entrances, and sliding active pills).
- **Karan Aujla & Punjabi / Hindi Spotlight:** Dedicated **Karan Aujla Hits** and **Punjabi & Hindi Icons** sections on the Home screen (featuring AP Dhillon, Diljit Dosanjh, Shubh, Sidhu Moose Wala, Talwiinder, Arijit Singh, Atif Aslam, and Anuv Jain) alongside global trending tracks and playlists.
- **Zero-Wait Direct Streaming & Hover Prefetch:** Uses Audius pre-signed CDN stream URLs directly on tracks with automatic mirror failover and hover prefetching.
- **Real High-Resolution Album Art:** Automatically enriches noisy track titles with official artwork via Apple iTunes CDN (`is1-ssl.mzstatic.com`) with fast Audius mirror fallback and a 2.2s stall watchdog.
- **Time-Synced Lyrics:** Multi-stage LRCLIB lyrics matching (handles noisy upload titles and fan uploaders), auto-scrolling lyrics view inside the Full-Screen Player, tap-any-line-to-seek, live current lyric preview in the mini-player, and manual lyric search.
- **10-Band Web Audio DSP Studio:** Real-time browser `BiquadFilterNode` parametric equalizer (`31Hz`–`16kHz`), `85Hz` Sub-Bass Boost shelf, interactive SVG frequency curve, 6 presets (`Flat Studio`, `Nile Deep Bass`, `Vocal & Clarity`, `Electronic`, `Late Night`, `Warm Acoustic`), and a 60fps `AnalyserNode` spectrum visualizer.
- **Library & Local Hi-Res Playback:** Persistent Liked Songs, Listening History, and EQ settings in `localStorage`, Media Session lock-screen/keyboard controls, and local playback for `.flac`, `.mp3`, `.wav`, `.m4a`, and `.ogg` files routed through the DSP engine.

---

## Tech Stack

- **Framework:** Next.js `16.5.2` (App Router + Server-Side Rendering)
- **Language & Styling:** TypeScript, React `19.3.1`, Tailwind CSS v4
- **Animations & Icons:** Framer Motion, Lucide React
- **Audio Processing:** Browser Web Audio API (`AudioContext`, `BiquadFilterNode`, `AnalyserNode`, `GainNode`) & Media Session API

---

## APIs Used (No API Keys Required)

All external APIs used by Nile Music are free public endpoints with zero secrets or `.env` keys required:

| Purpose | Provider | Base Endpoint |
| :--- | :--- | :--- |
| Music Catalog, Search, Playlists & Audio Streams | **Audius REST API** | `https://api.audius.co/v1` |
| Official Album / Single Thumbnails | **Apple iTunes Search API** | `https://itunes.apple.com/search` |
| Time-Synced (`.lrc`) & Plain Lyrics | **LRCLIB** | `https://lrclib.net/api` |

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── lyrics/route.ts                # Multi-stage LRCLIB lyrics resolver + cache
│   │   └── music/
│   │       ├── trending/route.ts          # Cached trending, Karan Aujla & Desi feed
│   │       ├── search/route.ts            # Track search + artwork enrichment
│   │       ├── playlist/[id]/route.ts     # Playlist tracklist loader
│   │       └── stream/[id]/route.ts       # Fallback stream URL resolver
│   ├── globals.css                        # Monochrome Liquid Glass & range styles
│   ├── layout.tsx                         # Root layout + PlayerProvider
│   └── page.tsx                           # SSR Home feed entry
├── components/
│   ├── ArtworkImage.tsx                   # Fast CDN mirror fallback & timeout watchdog
│   ├── DspStudioPanel.tsx                 # 10-band EQ sliders & SVG curve
│   ├── FloatingMiniPlayer.tsx             # Frosted pill player + live lyric ticker
│   ├── FullScreenPlayer.tsx               # Immersive player, queue & synced lyrics
│   ├── MusicApp.tsx                       # App shell, navigation, views & footer
│   ├── SpectrumVisualizer.tsx             # 60fps canvas frequency bar visualizer
│   ├── SyncedLyricsView.tsx               # Auto-scrolling lyrics + manual search
│   ├── TrackCard.tsx                      # Grid track card with hover prefetch
│   └── TrackRow.tsx                       # List track row with live EQ bars
├── context/
│   └── PlayerContext.tsx                  # Playback queue, DSP, lyrics & local files
├── lib/
│   ├── audioEngine.ts                     # Web Audio API 10-band EQ & analyser graph
│   ├── audius.ts                          # Audius client & CDN host prioritization
│   ├── colorExtract.ts                    # Artwork luminance extraction for ambient glow
│   ├── format.ts                          # Duration & compact count formatters
│   ├── homeData.ts                        # Server-side TTL cache & regional feeds
│   ├── itunesArt.ts                       # Title cleaner & iTunes cover art lookup
│   ├── lyrics.ts                          # LRC timestamp parser & metadata cleaner
│   └── motion.ts                          # Shared Framer Motion spring presets
└── types/
    └── music.ts                           # Shared TypeScript interfaces
```

---

## Getting Started

1. **Install dependencies:**

```bash
npm install
```

2. **Run in development mode:**

```bash
npm run dev
```

3. **Or run the production build (recommended for fastest loading):**

```bash
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Author

Built by **Tarun** — [github.com/Tarunbuilds0151](https://github.com/Tarunbuilds0151)

