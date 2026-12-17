"use client";

import { useEffect, useState } from "react";
import type { TrackArtwork } from "@/types/music";

interface ArtworkImageProps {
  artwork: TrackArtwork;
  size?: "small" | "medium" | "large";
  alt: string;
  className?: string;
  priority?: boolean;
}

const FALLBACK_ART =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#18181b"/><stop offset="100%" stop-color="#09090b"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="200" r="68" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2.5"/><circle cx="200" cy="200" r="18" fill="rgba(255,255,255,0.28)"/></svg>`
  );

export function ArtworkImage({
  artwork,
  size = "medium",
  alt,
  className = "",
  priority = false,
}: ArtworkImageProps) {
  const primary = artwork[size] || artwork.medium || artwork.small;
  const [override, setOverride] = useState<{
    forPrimary: string;
    src: string;
    mirrorIdx: number;
  } | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string>("");

  const activeSrc =
    override && override.forPrimary === primary ? override.src : primary;
  const activeMirrorIdx =
    override && override.forPrimary === primary ? override.mirrorIdx : 0;

  const advanceMirror = () => {
    const mirrors = artwork.mirrors || [];
    if (activeMirrorIdx < mirrors.length) {
      const candidate = mirrors[activeMirrorIdx];
      try {
        // Mirror may be either a full image URL (e.g. Audius fallback) or an origin base URL
        const candidateUrl = new URL(candidate);
        const nextUrl =
          candidateUrl.pathname && candidateUrl.pathname !== "/"
            ? candidate
            : `${candidateUrl.origin}${new URL(activeSrc).pathname}`;
        setOverride({
          forPrimary: primary,
          src: nextUrl,
          mirrorIdx: activeMirrorIdx + 1,
        });
        return;
      } catch {
        // fall through to SVG fallback
      }
    }
    if (activeSrc !== FALLBACK_ART) {
      setOverride({
        forPrimary: primary,
        src: FALLBACK_ART,
        mirrorIdx: mirrors.length + 1,
      });
    }
  };

  // Timeout guard: if an image host stalls (> 2.2s), immediately hop to next mirror
  useEffect(() => {
    if (activeSrc === FALLBACK_ART || loadedSrc === activeSrc) return;
    const timer = setTimeout(() => {
      advanceMirror();
    }, 2200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSrc, loadedSrc]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={activeSrc}
      alt={alt}
      onLoad={() => setLoadedSrc(activeSrc)}
      onError={advanceMirror}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`${className} transition-opacity duration-300 ${
        loadedSrc === activeSrc || activeSrc === FALLBACK_ART
          ? "opacity-100"
          : "opacity-80"
      }`}
    />
  );
}
