import type { LyricLine } from "@/types/music";

const LRC_TIME_REGEX = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

export function parseLrc(lrcText: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(LRC_TIME_REGEX)];
    if (matches.length === 0) continue;

    const text = rawLine.replace(LRC_TIME_REGEX, "").trim();
    for (const match of matches) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const msRaw = match[3] || "0";
      const ms = Number(msRaw.padEnd(3, "0").slice(0, 3));
      const time = minutes * 60 + seconds + ms / 1000;
      lines.push({ time, text: text || "•••" });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

export function cleanMetadataTerm(input: string): string {
  return input
    .replace(/\((official|lyric|music|audio|video|remix|feat\.?|ft\.?|djpunjab[^)]*)[^)]*\)/gi, " ")
    .replace(/\[(official|lyric|music|audio|video|remix|feat\.?|ft\.?)[^\]]*\]/gi, " ")
    .replace(
      /\b(official\s*(video|audio|lyric|music)|latest\s*punjabi\s*songs?\s*\d*|music\s*video|full\s*(song|video|audio)|extended\s*mix|bootleg|rmx|cover|fingerstyle|mashup|djpunjab\.com)\b/gi,
      " "
    )
    .replace(/\s+(feat\.?|ft\.?)\s+.+$/i, " ")
    .replace(/[|_•]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
