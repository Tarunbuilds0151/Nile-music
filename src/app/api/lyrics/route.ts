import { NextRequest, NextResponse } from "next/server";
import { cleanMetadataTerm, parseLrc } from "@/lib/lyrics";
import type { LyricsPayload } from "@/types/music";

interface LrclibRecord {
  trackName?: string;
  artistName?: string;
  duration?: number;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
  instrumental?: boolean;
}

const LRCLIB_BASE = "https://lrclib.net/api";
const lyricsCache = new Map<string, { payload: LyricsPayload; expiresAt: number }>();

async function queryLrclibSearch(query: string, targetDuration?: number): Promise<LrclibRecord | null> {
  if (!query.trim()) return null;
  const searchUrl = new URL(`${LRCLIB_BASE}/search`);
  searchUrl.searchParams.set("q", query.trim());

  const res = await fetch(searchUrl.toString(), {
    headers: { "User-Agent": "NileMusicWeb/1.0" },
  });
  if (!res.ok) return null;

  const list = (await res.json()) as LrclibRecord[];
  if (!Array.isArray(list) || list.length === 0) return null;

  const withSynced = list.filter((item) => Boolean(item.syncedLyrics));
  const pool = withSynced.length > 0 ? withSynced : list;

  if (targetDuration && targetDuration > 0) {
    return [...pool].sort((a, b) => {
      const da = Math.abs((a.duration ?? targetDuration) - targetDuration);
      const db = Math.abs((b.duration ?? targetDuration) - targetDuration);
      return da - db;
    })[0];
  }

  return pool[0] || null;
}

export async function GET(req: NextRequest) {
  const titleRaw = req.nextUrl.searchParams.get("title") || "";
  const artistRaw = req.nextUrl.searchParams.get("artist") || "";
  const durationRaw = req.nextUrl.searchParams.get("duration") || "";
  const customQuery = req.nextUrl.searchParams.get("q")?.trim() || "";

  const targetDuration = durationRaw ? Math.round(Number(durationRaw)) : 0;
  const cleanTitle = cleanMetadataTerm(titleRaw);
  const cleanArtist = cleanMetadataTerm(artistRaw.replace(/^@/, ""));

  const cacheKey = (customQuery || `${cleanTitle}::${cleanArtist}::${targetDuration}`).toLowerCase();
  const cached = lyricsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.payload);
  }

  if (!customQuery && !cleanTitle) {
    return NextResponse.json<LyricsPayload>({
      synced: [],
      plain: null,
      instrumental: false,
      source: "none",
    });
  }

  try {
    let record: LrclibRecord | null = null;

    if (customQuery) {
      record = await queryLrclibSearch(customQuery, targetDuration);
    } else {
      // 1. Exact /get match
      const getUrl = new URL(`${LRCLIB_BASE}/get`);
      getUrl.searchParams.set("track_name", cleanTitle);
      if (cleanArtist) getUrl.searchParams.set("artist_name", cleanArtist);
      if (targetDuration > 0) {
        getUrl.searchParams.set("duration", String(targetDuration));
      }

      const exactRes = await fetch(getUrl.toString(), {
        headers: { "User-Agent": "NileMusicWeb/1.0" },
      });
      if (exactRes.ok) {
        const exact = (await exactRes.json()) as LrclibRecord;
        if (exact.syncedLyrics) {
          record = exact;
        } else {
          record = exact;
        }
      }

      // 2. Title-only search (works great when uploader name differs from singer, e.g. "WAVY KARAN AUJLA")
      if (!record || !record.syncedLyrics) {
        const titleSearch = await queryLrclibSearch(
          cleanTitle.replace(/\s*-\s*/g, " "),
          targetDuration
        );
        if (titleSearch && (titleSearch.syncedLyrics || !record)) {
          record = titleSearch;
        }
      }

      // 3. Fallback: first 5 words of cleaned title + artist
      if (!record || !record.syncedLyrics) {
        const shortWords = cleanTitle
          .replace(/\s*-\s*/g, " ")
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 5)
          .join(" ");
        const fallback = await queryLrclibSearch(
          shortWords !== cleanTitle ? shortWords : `${shortWords} ${cleanArtist}`,
          targetDuration
        );
        if (fallback && (fallback.syncedLyrics || !record)) {
          record = fallback;
        }
      }
    }

    const payload: LyricsPayload = record
      ? {
          synced: record.syncedLyrics ? parseLrc(record.syncedLyrics) : [],
          plain: record.plainLyrics || null,
          instrumental: Boolean(record.instrumental),
          source:
            (record.syncedLyrics || record.plainLyrics) ? "lrclib" : "none",
        }
      : {
          synced: [],
          plain: null,
          instrumental: false,
          source: "none",
        };

    lyricsCache.set(cacheKey, {
      payload,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });

    return NextResponse.json<LyricsPayload>(payload);
  } catch {
    return NextResponse.json<LyricsPayload>({
      synced: [],
      plain: null,
      instrumental: false,
      source: "none",
    });
  }
}
