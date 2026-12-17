import { NextRequest, NextResponse } from "next/server";
import { resolveAudiusStreamUrl } from "@/lib/audius";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing track id" }, { status: 400 });
  }

  try {
    const url = await resolveAudiusStreamUrl(id);
    return NextResponse.json({ url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stream unavailable";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
