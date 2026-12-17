import { NextRequest, NextResponse } from "next/server";
import { audiusGet, normalizeTrack, type RawAudiusTrack } from "@/lib/audius";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing playlist id" }, { status: 400 });
  }

  try {
    const res = await audiusGet<{ data: RawAudiusTrack[] }>(
      `/playlists/${encodeURIComponent(id)}/tracks`
    );

    const tracks = (res.data || [])
      .map(normalizeTrack)
      .filter((t): t is NonNullable<typeof t> => t !== null);

    return NextResponse.json({ tracks });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load playlist";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
