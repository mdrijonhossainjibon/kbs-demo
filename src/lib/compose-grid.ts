/**
 * Compose a 3×3 grid of tile image URLs into ONE base64 PNG data URL.
 *
 * Used by both the KB Login captcha (`.grid-wrap img.gr-image`) and the KB-S
 * Square Net solver on /work, so the whole challenge renders as a single
 * `<img>` while the clickable squares stay as absolute DOM overlays.
 *
 * Same-origin `/api/kbs/img/...` URLs do not taint the canvas, so
 * `toDataURL` is safe.
 */
export const GRID_SIZE = 3;

export async function composeGrid(urls: string[], tilePx = 160): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = tilePx * GRID_SIZE;
  canvas.height = tilePx * GRID_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const load = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });

  try {
    const imgs = await Promise.all(urls.map(load));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    imgs.forEach((img, j) => {
      ctx.drawImage(
        img,
        (j % GRID_SIZE) * tilePx,
        Math.floor(j / GRID_SIZE) * tilePx,
        tilePx,
        tilePx,
      );
    });
    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}
