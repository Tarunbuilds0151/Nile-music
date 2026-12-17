export interface AmbientPalette {
  primary: string;
  secondary: string;
  glow: string;
}

export const DEFAULT_PALETTE: AmbientPalette = {
  primary: "rgba(255, 255, 255, 0.085)",
  secondary: "rgba(212, 212, 216, 0.06)",
  glow: "rgba(161, 161, 170, 0.045)",
};

/**
 * Extracts artwork brightness/contrast to modulate subtle monochrome silver/smoke glow
 * without introducing colored tints.
 */
export async function extractAmbientPalette(imageUrl: string): Promise<AmbientPalette> {
  if (typeof window === "undefined" || !imageUrl || imageUrl.startsWith("data:")) {
    return DEFAULT_PALETTE;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    const timeout = setTimeout(() => resolve(DEFAULT_PALETTE), 2000);

    img.onload = () => {
      clearTimeout(timeout);
      try {
        const canvas = document.createElement("canvas");
        const size = 16;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(DEFAULT_PALETTE);

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let totalLum = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          totalLum += (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
          count++;
        }

        const avg = count > 0 ? totalLum / count : 0.4;
        const intensity = 0.06 + Math.min(0.08, avg * 0.09);

        resolve({
          primary: `rgba(255, 255, 255, ${intensity.toFixed(3)})`,
          secondary: `rgba(212, 212, 216, ${(intensity * 0.72).toFixed(3)})`,
          glow: `rgba(161, 161, 170, ${(intensity * 0.52).toFixed(3)})`,
        });
      } catch {
        resolve(DEFAULT_PALETTE);
      }
    };

    img.onerror = () => {
      clearTimeout(timeout);
      resolve(DEFAULT_PALETTE);
    };

    img.src = imageUrl;
  });
}
