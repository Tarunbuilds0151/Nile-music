import type { Playlist, Track, TrackArtwork } from "@/types/music";

const AUDIUS_BASE = "https://api.audius.co/v1";
const APP_NAME = "NileMusicWeb";

const PREFERRED_CDN_HOSTS = [
  "v.monophonic.digital",
  "creatornode.audius.co",
  "audius-01.staked.cloud",
  "audius-figment-1-validator-18.figment.io",
  "audius-content-",
];

function hostScore(urlStr: string): number {
  try {
    const host = new URL(urlStr).hostname;
    const idx = PREFERRED_CDN_HOSTS.findIndex((prefix) => host.includes(prefix));
    if (idx !== -1) return idx;
    if (host.includes("audius-nodes.com") || host.includes("theblueprint.xyz")) return 99;
    return 50;
  } catch {
    return 100;
  }
}

function pickBestHostUrl(primaryUrl: string, mirrors?: string[]): { best: string; orderedMirrors: string[] } {
  try {
    const parsed = new URL(primaryUrl);
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;
    const candidates = [
      primaryUrl,
      ...(mirrors || []).map((m) => {
        try {
          return `${new URL(m).origin}${pathAndQuery}`;
        } catch {
          return "";
        }
      }),
      `https://v.monophonic.digital${pathAndQuery}`,
      `https://creatornode.audius.co${pathAndQuery}`,
    ].filter(Boolean);

    const unique = [...new Set(candidates)].sort((a, b) => hostScore(a) - hostScore(b));
    return {
      best: unique[0] || primaryUrl,
      orderedMirrors: unique.slice(1),
    };
  } catch {
    return { best: primaryUrl, orderedMirrors: mirrors || [] };
  }
}

interface RawArtwork {
  "150x150"?: string;
  "480x480"?: string;
  "1000x1000"?: string;
  mirrors?: string[];
}

interface RawAudiusStream {
  url?: string;
  mirrors?: string[];
}

interface RawAudiusUser {
  name?: string;
  handle?: string;
  is_verified?: boolean;
}

export interface RawAudiusTrack {
  id?: string;
  title?: string;
  genre?: string;
  mood?: string | null;
  duration?: number;
  play_count?: number;
  favorite_count?: number;
  is_streamable?: boolean;
  is_available?: boolean;
  permalink?: string;
  artwork?: RawArtwork | null;
  stream?: RawAudiusStream | null;
  user?: RawAudiusUser;
}

export interface RawAudiusPlaylist {
  id?: string;
  playlist_name?: string;
  description?: string | null;
  track_count?: number;
  artwork?: RawArtwork | null;
  user?: RawAudiusUser;
}

const FALLBACK_ART =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#18181b"/><stop offset="50%" stop-color="#09090b"/><stop offset="100%" stop-color="#27272a"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="200" r="88" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/><circle cx="200" cy="200" r="24" fill="rgba(255,255,255,0.22)"/></svg>`
  );

function normalizeArtwork(raw?: RawArtwork | null): TrackArtwork {
  if (!raw) {
    return {
      small: FALLBACK_ART,
      medium: FALLBACK_ART,
      large: FALLBACK_ART,
    };
  }
  const rawSmall = raw["150x150"] || raw["480x480"] || raw["1000x1000"] || FALLBACK_ART;
  const rawMedium = raw["480x480"] || raw["1000x1000"] || rawSmall;
  const rawLarge = raw["1000x1000"] || rawMedium;

  const smallPick = rawSmall.startsWith("http")
    ? pickBestHostUrl(rawSmall, raw.mirrors)
    : { best: rawSmall, orderedMirrors: [] };
  const mediumPick = rawMedium.startsWith("http")
    ? pickBestHostUrl(rawMedium, raw.mirrors)
    : { best: rawMedium, orderedMirrors: [] };
  const largePick = rawLarge.startsWith("http")
    ? pickBestHostUrl(rawLarge, raw.mirrors)
    : { best: rawLarge, orderedMirrors: [] };

  return {
    small: smallPick.best,
    medium: mediumPick.best,
    large: largePick.best,
    mirrors: mediumPick.orderedMirrors,
  };
}

export function normalizeTrack(raw: RawAudiusTrack): Track | null {
  if (!raw.id || !raw.title || raw.is_streamable === false || raw.is_available === false) {
    return null;
  }

  let streamUrl: string | undefined;
  let streamMirrors: string[] | undefined;

  if (raw.stream?.url) {
    const picked = pickBestHostUrl(raw.stream.url, raw.stream.mirrors);
    streamUrl = picked.best;
    streamMirrors = picked.orderedMirrors;
  }

  return {
    id: raw.id,
    title: raw.title.trim(),
    artist: raw.user?.name?.trim() || "Unknown Artist",
    artistHandle: raw.user?.handle || "",
    artistVerified: Boolean(raw.user?.is_verified),
    genre: raw.genre || "Electronic",
    mood: raw.mood || undefined,
    duration: typeof raw.duration === "number" ? raw.duration : 0,
    playCount: typeof raw.play_count === "number" ? raw.play_count : 0,
    favoriteCount: typeof raw.favorite_count === "number" ? raw.favorite_count : 0,
    artwork: normalizeArtwork(raw.artwork),
    streamUrl,
    streamMirrors,
    permalink: raw.permalink,
    source: "audius",
  };
}

export function normalizePlaylist(raw: RawAudiusPlaylist): Playlist | null {
  if (!raw.id || !raw.playlist_name) return null;
  return {
    id: raw.id,
    name: raw.playlist_name.trim(),
    description: raw.description || undefined,
    creator: raw.user?.name?.trim() || "Audius Curator",
    creatorHandle: raw.user?.handle || "",
    artwork: normalizeArtwork(raw.artwork),
    trackCount: typeof raw.track_count === "number" ? raw.track_count : 0,
  };
}

export async function audiusGet<T>(
  path: string,
  params: Record<string, string | number | undefined> = {}
): Promise<T> {
  const url = new URL(`${AUDIUS_BASE}${path}`);
  url.searchParams.set("app_name", APP_NAME);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 180 },
    });
    if (!res.ok) {
      throw new Error(`Audius request failed (${res.status}) for ${path}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const streamUrlCache = new Map<string, { url: string; expiresAt: number }>();

export async function resolveAudiusStreamUrl(trackId: string): Promise<string> {
  const cached = streamUrlCache.get(trackId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const url = `${AUDIUS_BASE}/tracks/${encodeURIComponent(trackId)}/stream?app_name=${APP_NAME}`;
  const res = await fetch(url, {
    method: "GET",
    redirect: "manual",
  });

  const location = res.headers.get("location");
  const resolved = location || (res.ok && res.url ? res.url : "");
  if (resolved) {
    streamUrlCache.set(trackId, {
      url: resolved,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
    return resolved;
  }

  throw new Error(`Unable to resolve stream URL for track ${trackId} (${res.status})`);
}
