import { NextRequest, NextResponse } from "next/server";
import { getHomeFeed } from "@/lib/homeData";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const genre = searchParams.get("genre") || "All";
  const limit = Number(searchParams.get("limit") || "20");

  try {
    const feed = await getHomeFeed(genre, limit);
    return NextResponse.json(feed, {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch trending music";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
