import type { Track, TrackArtwork } from "@/types/music";

const itunesCache = new Map<string, TrackArtwork | null>();

function cleanTrackQuery(title: string, artistHint?: string): string {
  let q = title
    .replace(/\(official[^)]*\)/gi, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*dj[^)]*\)/gi, " ")
    .replace(/\b(official\s*(video|audio|lyric|music)|latest\s*punjabi\s*songs?\s*\d*|music\s*video|full\s*song|extended\s*mix|bootleg|remix|rmx|cover|fingerstyle|mashup)\b/gi, " ")
    .replace(/[|_•]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Keep query focused (first ~7 words max) so iTunes matches cleanly
  const words = q.split(" ").filter(Boolean).slice(0, 7);
  q = words.join(" ");

  if (artistHint && !q.toLowerCase().includes(artistHint.toLowerCase())) {
    q = `${q} ${artistHint}`.trim();
  }
  return q;
}

async function fetchItunesArtwork(query: string): Promise<TrackArtwork | null> {
  const cacheKey = query.toLowerCase();
  if (itunesCache.has(cacheKey)) {
    return itunesCache.get(cacheKey) ?? null;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timer);

    if (!res.ok) {
      itunesCache.set(cacheKey, null);
      return null;
    }

    const json = (await res.json()) as {
      results?: Array<{ artworkUrl100?: string }>;
    };
    const art100 = json.results?.[0]?.artworkUrl100;
    if (!art100) {
      itunesCache.set(cacheKey, null);
      return null;
    }

    const art: TrackArtwork = {
      small: art100.replace("100x100bb", "150x150bb"),
      medium: art100.replace("100x100bb", "480x480bb"),
      large: art100.replace("100x100bb", "600x600bb"),
    };
    itunesCache.set(cacheKey, art);
    return art;
  } catch {
    return null;
  }
}

export async function enrichTracksWithRealArt(
  tracks: Track[],
  artistHint?: string
): Promise<Track[]> {
  return Promise.all(
    tracks.map(async (track) => {
      const query = cleanTrackQuery(track.title, artistHint);
      if (!query) return track;

      const official = await fetchItunesArtwork(query);
      if (!official) return track;

      return {
        ...track,
        artwork: {
          small: official.small,
          medium: official.medium,
          large: official.large,
          mirrors: [track.artwork.medium, ...(track.artwork.mirrors || [])],
        },
      };
    })
  );
}
