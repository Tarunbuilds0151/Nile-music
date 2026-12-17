import { NextRequest, NextResponse } from "next/server";
import { audiusGet, normalizeTrack, type RawAudiusTrack } from "@/lib/audius";
import { enrichTracksWithRealArt } from "@/lib/itunesArt";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (!query) {
    return NextResponse.json({ tracks: [] });
  }

  try {
    const res = await audiusGet<{ data: RawAudiusTrack[] }>("/tracks/search", {
      query,
      limit: 24,
    });

    const normalized = (res.data || [])
      .map(normalizeTrack)
      .filter((t): t is NonNullable<typeof t> => t !== null);

    // Enrich top 12 results with official album art while keeping Audius art as fallback
    const topEnriched = await enrichTracksWithRealArt(normalized.slice(0, 12));
    const tracks = [...topEnriched, ...normalized.slice(12)];

    return NextResponse.json({ tracks });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
