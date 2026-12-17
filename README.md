# Nile-music

A modern, ad-free music streaming website designed to deliver a seamless and immersive listening experience. Featuring an elegant Apple Liquid Glass-inspired UI, the platform combines translucent glass elements, smooth animations, subtle blur effects, and a premium minimalist interface.

## Features

- **Monochrome Liquid Glass UI:** Deep obsidian surfaces, frosted glass panels, floating pill mini-player, and spring-physics animations with Framer Motion.
- **Karan Aujla & Punjabi / Hindi Spotlight:** Curated Home sections and filter pills alongside global trending charts and playlists via Audius.
- **Real Album Thumbnails:** Official high-resolution artwork lookup with fast CDN mirror fallback.
- **10-Band Web Audio DSP Studio:** Real-time browser `BiquadFilterNode` parametric equalizer (`31Hz`–`16kHz`), sub-bass boost, presets, and 60fps spectrum visualizer.
- **Time-Synced Lyrics:** Auto-scrolling LRCLIB synced lyrics with tap-to-seek and manual lyric search.
- **Local Hi-Res Playback:** Load local `.flac`, `.mp3`, `.wav`, `.m4a`, and `.ogg` files directly through the DSP engine.

## Run Locally

```bash
npm install
npm run dev
```

Or run the production build for fastest performance:

```bash
npm run build
npm run start
```
