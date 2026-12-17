import {
  audiusGet,
  normalizePlaylist,
  normalizeTrack,
  type RawAudiusPlaylist,
  type RawAudiusTrack,
} from "@/lib/audius";
import { enrichTracksWithRealArt } from "@/lib/itunesArt";
import type { HomeFeedData, Playlist, Track } from "@/types/music";

const DESI_ARTIST_QUERIES = [
  "AP Dhillon",
  "Diljit Dosanjh",
  "Shubh",
  "Sidhu Moose Wala",
  "Talwiinder",
  "Arijit Singh",
  "Atif Aslam",
  "Anuv Jain",
];

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const REGIONAL_TTL_MS = 15 * 60 * 1000;
const FEED_TTL_MS = 5 * 60 * 1000;

let regionalCache: CacheEntry<{
  karanAujlaTracks: Track[];
  punjabiHindiTracks: Track[];
}> | null = null;
let regionalInFlight: Promise<{
  karanAujlaTracks: Track[];
  punjabiHindiTracks: Track[];
}> | null = null;

const genreFeedCache = new Map<string, CacheEntry<HomeFeedData>>();

async function searchArtistTracks(query: string, limit = 6): Promise<Track[]> {
  try {
    const res = await audiusGet<{ data: RawAudiusTrack[] }>("/tracks/search", {
      query,
      limit,
    });
    const normalized = (res.data || [])
      .map(normalizeTrack)
      .filter((t): t is Track => t !== null && t.duration >= 45);
    return enrichTracksWithRealArt(normalized, query);
  } catch {
    return [];
  }
}

function dedupeTracks(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  return tracks.filter((t) => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
}

async function getRegionalHighlights(): Promise<{
  karanAujlaTracks: Track[];
  punjabiHindiTracks: Track[];
}> {
  if (regionalCache && regionalCache.expiresAt > Date.now()) {
    return regionalCache.data;
  }
  if (regionalInFlight) {
    return regionalInFlight;
  }

  regionalInFlight = (async () => {
    const [karanRaw, ...desiLists] = await Promise.all([
      searchArtistTracks("Karan Aujla", 10),
      ...DESI_ARTIST_QUERIES.map((artist) => searchArtistTracks(artist, 3)),
    ]);

    const karanAujlaTracks = dedupeTracks(karanRaw).slice(0, 10);

    const interleaved: Track[] = [];
    const maxLen = Math.max(...desiLists.map((list) => list.length), 0);
    for (let i = 0; i < maxLen; i++) {
      for (const list of desiLists) {
        if (list[i]) interleaved.push(list[i]);
      }
    }
    const punjabiHindiTracks = dedupeTracks(interleaved).slice(0, 20);

    const payload = { karanAujlaTracks, punjabiHindiTracks };
    regionalCache = {
      data: payload,
      expiresAt: Date.now() + REGIONAL_TTL_MS,
    };
    return payload;
  })().finally(() => {
    regionalInFlight = null;
  });

  return regionalInFlight;
}

export async function getHomeFeed(
  genre = "All",
  limit = 20
): Promise<HomeFeedData> {
  const cacheKey = `${genre}:${limit}`;
  const cached = genreFeedCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const isCustomCategory =
    genre === "Karan Aujla" || genre === "Punjabi" || genre === "Hindi";

  const [regional, tracksRes, undergroundRes, playlistsRes] = await Promise.all([
    getRegionalHighlights(),
    isCustomCategory
      ? Promise.resolve({ data: [] as RawAudiusTrack[] })
      : audiusGet<{ data: RawAudiusTrack[] }>("/tracks/trending", {
          genre: genre && genre !== "All" ? genre : undefined,
          time: "week",
          limit,
        }).catch(() => ({ data: [] as RawAudiusTrack[] })),
    audiusGet<{ data: RawAudiusTrack[] }>("/tracks/trending/underground", {
      limit: 10,
    }).catch(() => ({ data: [] as RawAudiusTrack[] })),
    audiusGet<{ data: RawAudiusPlaylist[] }>("/playlists/trending", {
      time: "week",
      limit: 8,
    }).catch(() => ({ data: [] as RawAudiusPlaylist[] })),
  ]);

  let tracks = (tracksRes.data || [])
    .map(normalizeTrack)
    .filter((t): t is Track => t !== null);

  if (genre === "Karan Aujla") {
    tracks = regional.karanAujlaTracks;
  } else if (genre === "Punjabi") {
    tracks = dedupeTracks([
      ...regional.karanAujlaTracks,
      ...regional.punjabiHindiTracks,
    ]).slice(0, 20);
  } else if (genre === "Hindi") {
    const hindiLists = await Promise.all([
      searchArtistTracks("Arijit Singh", 6),
      searchArtistTracks("Atif Aslam", 6),
      searchArtistTracks("Anuv Jain", 6),
      searchArtistTracks("Jubin Nautiyal", 6),
    ]);
    tracks = dedupeTracks(hindiLists.flat()).slice(0, 20);
  }

  const underground = (undergroundRes.data || [])
    .map(normalizeTrack)
    .filter((t): t is Track => t !== null);

  const playlists: Playlist[] = (playlistsRes.data || [])
    .map(normalizePlaylist)
    .filter((p): p is Playlist => p !== null);

  const feed: HomeFeedData = {
    tracks,
    underground,
    playlists,
    karanAujlaTracks: regional.karanAujlaTracks,
    punjabiHindiTracks: regional.punjabiHindiTracks,
  };

  if (
    feed.tracks.length > 0 ||
    feed.karanAujlaTracks.length > 0 ||
    feed.punjabiHindiTracks.length > 0
  ) {
    genreFeedCache.set(cacheKey, {
      data: feed,
      expiresAt: Date.now() + FEED_TTL_MS,
    });
  }

  return feed;
}
