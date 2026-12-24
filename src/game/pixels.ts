// Drawing helpers shared by every scene. All coordinates are art pixels.
import { SLAB, type Floor } from "./world";

export type Ctx = CanvasRenderingContext2D;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function rect(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Small repeatable random source, so the city looks the same on every load. */
export function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Vertical colour bands blended with ordered dithering. */
export function sky(c: Ctx, W: number, h: number, colors: string[]) {
  const band = h / (colors.length - 1);
  for (let y = 0; y < h; y++) {
    const i = Math.min(colors.length - 2, Math.floor(y / band));
    // Blend only around the middle of each band, so most of the sky stays flat and calm.
    const t = ((y - i * band) / band - 0.3) / 0.4;
    rect(c, 0, y, W, 1, colors[i]);
    c.fillStyle = colors[i + 1];
    for (let x = 0; x < W; x++)
      if (t > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16) c.fillRect(x, y, 1, 1);
  }
}

export function disc(c: Ctx, cx: number, cy: number, r: number, color: string) {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    rect(c, cx - half, cy + y, half * 2 + 1, 1, color);
  }
}

export function slab(c: Ctx, W: number, H: number, floor: Floor, top: [string, string], brick: [string, string, string]) {
  const g = H - SLAB;
  rect(c, 0, g, W, SLAB, brick[0]);
  for (let y = g + 7, row = 0; y < H; y += 5, row++)
    for (let x = row % 2 ? -5 : 0; x < W; x += 11) {
      rect(c, x, y, 10, 4, brick[1]);
      rect(c, x, y, 10, 1, brick[2]);
    }
  rect(c, 0, g, W, 5, top[0]);
  rect(c, 0, g, W, 1, top[1]);
  for (let x = 0; x < W; x += 16) rect(c, x, g + 1, 1, 4, brick[0]);
  if (!floor.hole) return;
  const [x0, x1] = floor.hole;
  rect(c, x0, g, x1 - x0, SLAB, "#2a1f2e");
  rect(c, x0, g, 3, SLAB, "#4a3340");
  rect(c, x1 - 3, g, 3, SLAB, "#3a2836");
  rect(c, x0 - 3, g - 1, 4, 6, top[1]);
  rect(c, x1 - 1, g - 1, 4, 6, top[1]);
  if (floor.ladderDown !== undefined) ladder(c, floor.ladderDown, g - 5, H);
}

export function ladder(c: Ctx, x: number, y0: number, y1: number) {
  for (let y = y0 + 3; y < y1; y += 6) rect(c, x - 5, y, 11, 2, "#c98f58");
  rect(c, x - 6, y0, 2, y1 - y0, "#8a5638");
  rect(c, x + 5, y0, 2, y1 - y0, "#6e412f");
}

/** The hole in the ceiling that he falls through. */
export function opening(c: Ctx, floor: Floor, lip: string) {
  if (!floor.ceiling) return;
  const [x0, x1] = floor.ceiling;
  rect(c, x0, 0, x1 - x0, 8, "#2a1f2e");
  rect(c, x0 - 2, 0, 3, 10, lip);
  rect(c, x1 - 1, 0, 3, 10, lip);
}

/** Draws a small picture from rows of text; every character except a dot is a pixel. */
export function glyph(c: Ctx, cx: number, y: number, rows: readonly string[], color: string) {
  const x = Math.round(cx - rows[0].length / 2);
  rows.forEach((r, dy) => [...r].forEach((ch, dx) => ch !== "." && rect(c, x + dx, y + dy, 1, 1, color)));
}
