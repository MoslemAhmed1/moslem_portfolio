// The upper floors: rooftop and bedroom. `draw…` paints the still scene once per
// resize; `live…` repaints only the moving parts, on a second canvas above it.
import { disc, ladder, opening, rect, seeded, sky, slab, type Ctx } from "./pixels";
import { roomFor, SLAB, type Floor } from "./world";

function dome(c: Ctx, cx: number, base: number, r: number, color: string, lit: string) {
  for (let y = 0; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    rect(c, cx - half, base - y, half * 2 + 1, 1, color);
    rect(c, cx - half, base - y, Math.max(1, half / 3), 1, lit);
  }
  rect(c, cx, base - r - 4, 1, 4, color);
}

function minaret(c: Ctx, x: number, base: number, h: number, color: string, lit: string) {
  rect(c, x - 2, base - h, 5, h, color);
  rect(c, x - 2, base - h, 1, h, lit);
  rect(c, x - 4, base - h * 0.55, 9, 2, color);
  rect(c, x - 4, base - h * 0.85, 9, 2, color);
  rect(c, x - 1, base - h - 5, 3, 5, color);
  rect(c, x, base - h - 9, 1, 4, color);
  rect(c, x, base - h * 0.7, 1, 3, "#ffd98a");
}

function pyramid(c: Ctx, cx: number, base: number, h: number, light: string, dark: string) {
  for (let y = 0; y < h; y++) {
    const half = Math.round(y * 1.15);
    rect(c, cx - half, base - h + y, half, 1, light);
    rect(c, cx, base - h + y, Math.round(half * 0.8), 1, dark);
  }
}

function skyline(c: Ctx, W: number, base: number, min: number, max: number, wall: string, side: string, lamp: string, seed: number) {
  const rnd = seeded(seed);
  for (let x = -4; x < W; ) {
    const w = 11 + Math.floor(rnd() * 15);
    const h = min + Math.floor(rnd() * (max - min));
    rect(c, x, base - h, w, h, wall);
    rect(c, x + w - 3, base - h, 3, h, side);
    if (rnd() > 0.5) rect(c, x + 3, base - h - 4, 4, 4, side);
    if (rnd() > 0.6) rect(c, x + w - 6, base - h - 7, 1, 7, side);
    for (let wy = base - h + 4; wy < base - 4; wy += 6)
      for (let wx = x + 2; wx < x + w - 5; wx += 4) rect(c, wx, wy, 2, 3, rnd() > 0.62 ? lamp : side);
    x += w + (rnd() > 0.75 ? 3 : 0);
  }
}

function felucca(c: Ctx, x: number, y: number) {
  for (let i = 0; i < 15; i++) rect(c, x - Math.floor(i * 0.55), y - 17 + i, Math.floor(i * 0.75) + 1, 1, i % 5 === 4 ? "#e6c9a4" : "#fbeacb");
  rect(c, x + 3, y - 17, 1, 17, "#5a3a3c");
  rect(c, x - 9, y - 1, 19, 2, "#5a3a3c");
  rect(c, x - 7, y + 1, 15, 1, "#40293a");
}

function palm(c: Ctx, x: number, base: number, h: number) {
  for (let i = 0; i < h; i++) rect(c, x + Math.round(Math.sin(i / 14) * 2), base - i, 3, 1, i % 4 ? "#6b4638" : "#553530");
  const top = base - h;
  const cx = x + Math.round(Math.sin(h / 14) * 2) + 1;
  for (const [dx, drop] of [[-15, 9], [-13, 1], [-8, -5], [8, -5], [13, 1], [15, 9]])
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = top + drop * t - Math.sin(t * Math.PI) * 5;
      rect(c, cx + dx * t, y, 2, 2, "#3f5f4a");
      if (i % 2) rect(c, cx + dx * t, y + 2, 1, 2, "#2f4a40");
    }
  rect(c, cx - 2, top + 1, 5, 3, "#a5583e");
}

function pot(c: Ctx, x: number, ground: number, leaf: string) {
  rect(c, x, ground - 7, 9, 7, "#b85f45");
  rect(c, x - 1, ground - 8, 11, 2, "#d17a58");
  rect(c, x + 6, ground - 6, 3, 6, "#964a3a");
  for (const [dx, h] of [[0, 6], [2, 10], [4, 13], [6, 9], [8, 6]]) rect(c, x + dx, ground - 8 - h, 1, h, leaf);
  for (const [dx, h] of [[1, 9], [3, 12], [5, 12], [7, 8]]) rect(c, x + dx, ground - 8 - h, 2, 2, "#8dbb8a");
}

/** Everything on the roof itself, in front of the river. */
function rooftopFront(c: Ctx, W: number, g: number, floor: Floor) {
  // Parapet
  rect(c, 0, g - 12, W, 12, "#a8694f");
  for (let x = 0; x < W; x += 12) {
    rect(c, x + 1, g - 8, 10, 8, "#94573f");
    rect(c, x + 1, g - 8, 10, 1, "#7e4837");
  }
  rect(c, 0, g - 14, W, 3, "#d69467");
  rect(c, 0, g - 14, W, 1, "#eeb384");

  // Water tank on legs
  const tank = Math.round(W * 0.03);
  rect(c, tank + 2, g - 14, 2, 14, "#57384a");
  rect(c, tank + 20, g - 14, 2, 14, "#57384a");
  rect(c, tank, g - 36, 24, 22, "#d8d0c6");
  rect(c, tank + 17, g - 36, 7, 22, "#a89aa0");
  rect(c, tank + 2, g - 39, 20, 3, "#bdb1ae");
  for (let y = g - 32; y < g - 15; y += 5) rect(c, tank, y, 24, 1, "#b3a7a8");

  if (W > 300) {
    // Washing line
    const a = Math.round(W * 0.27);
    rect(c, a, g - 44, 2, 44, "#57384a");
    rect(c, a + 58, g - 44, 2, 44, "#57384a");
    rect(c, a, g - 42, 60, 1, "#ecd9c0");
    for (const [dx, w, h, col, sh] of [
      [6, 13, 15, "#e07a5f", "#b85c4a"], [23, 9, 19, "#f2cc8f", "#cfa56d"], [37, 15, 13, "#81b29a", "#5f8f7c"],
    ] as const) {
      rect(c, a + dx, g - 41, w, h, col);
      rect(c, a + dx + w - 3, g - 41, 3, h, sh);
    }
    palm(c, Math.round(W * 0.95), g, 62);
  }

  // Satellite dish
  const d = Math.round(W * 0.68);
  rect(c, d, g - 13, 2, 13, "#57384a");
  disc(c, d + 1, g - 21, 9, "#bdb1ae");
  disc(c, d + 2, g - 22, 8, "#efe6da");
  disc(c, d + 3, g - 21, 5, "#d8cdc4");
  for (let i = 0; i < 8; i++) rect(c, d + 3 + i, g - 22 - Math.floor(i / 2), 1, 1, "#57384a");
  rect(c, d + 10, g - 27, 3, 3, "#57384a");
  pot(c, Math.round(W * 0.2), g, "#5f8f6c");

  // Obstacle: air-conditioning unit
  const [o0, o1] = floor.obstacle!.span;
  const oh = floor.obstacle!.height;
  rect(c, o0, g - oh, o1 - o0, oh, "#e6ddd0");
  rect(c, o0, g - oh, o1 - o0, 1, "#fbf3e4");
  rect(c, o1 - 5, g - oh, 5, oh, "#b9aca8");
  disc(c, o0 + 9, g - Math.round(oh / 2), 6, "#5b4a5c");
  disc(c, o0 + 9, g - Math.round(oh / 2), 2, "#a89aa0");
  rect(c, o0 + 3, g - Math.round(oh / 2), 13, 1, "#8d7f8a");
}

export function drawRooftop(c: Ctx, W: number, H: number, floor: Floor) {
  const g = H - SLAB;
  const horizon = g - 34;
  sky(c, W, horizon, ["#37355f", "#5b4678", "#94557f", "#d27272", "#f0986a", "#fac27c"]);
  const rnd = seeded(7);
  for (let i = 0; i < W / 9; i++) rect(c, rnd() * W, rnd() * horizon * 0.35, 1, 1, "#f4e6d0");
  const sun = Math.round(W * 0.66);
  disc(c, sun, horizon - 14, 17, "#fcd48f");
  disc(c, sun, horizon - 14, 13, "#ffeab8");

  pyramid(c, Math.round(W * 0.12), horizon, 27, "#c07a72", "#9c6070");
  pyramid(c, Math.round(W * 0.22), horizon, 19, "#c07a72", "#9c6070");
  skyline(c, W, horizon, 7, 20, "#a7647a", "#8f5570", "#f7bd7c", 21);

  // Cairo Tower
  const tower = Math.round(W * 0.57);
  rect(c, tower - 2, horizon - 66, 5, 66, "#7a4a6b");
  for (let y = horizon - 60; y < horizon; y += 4) rect(c, tower - 2, y, 5, 1, "#a7647a");
  rect(c, tower - 4, horizon - 72, 9, 7, "#6a3f62");
  rect(c, tower - 4, horizon - 70, 9, 1, "#ffd98a");
  rect(c, tower, horizon - 82, 1, 10, "#6a3f62");

  // Mosque
  const m = Math.round(W * 0.37);
  minaret(c, m - 21, horizon, 47, "#7a4a6b", "#b8707c");
  minaret(c, m + 21, horizon, 47, "#7a4a6b", "#b8707c");
  rect(c, m - 16, horizon - 15, 33, 15, "#7a4a6b");
  dome(c, m, horizon - 15, 12, "#6f4365", "#b8707c");
  for (let x = m - 12; x <= m + 10; x += 6) rect(c, x, horizon - 10, 3, 6, "#ffd08a");

  skyline(c, W, horizon + 3, 4, 15, "#6f4365", "#5b3a5c", "#ffc97e", 77);

  // The Nile
  rect(c, 0, horizon + 3, W, 24, "#7d567c");
  for (let i = 0; i < W * 0.9; i++) {
    const y = horizon + 4 + Math.floor(rnd() * 21);
    rect(c, rnd() * W, y, 3 + rnd() * 7, 1, rnd() > 0.5 ? "#a96d80" : "#65466f");
  }
  for (let y = horizon + 4; y < horizon + 26; y += 2) rect(c, sun - 9 + ((y * 7) % 5), y, 16, 1, "#f5b983");

  rooftopFront(c, W, g, floor);
  slab(c, W, H, floor, ["#cf8a62", "#efb083"], ["#6b3f3d", "#94573f", "#a8694f"]);
}

function drawWindow(c: Ctx, centre: number, g: number) {
  const wx = Math.round(centre) - 20;
  const wy = g - 92;
  rect(c, wx - 3, wy - 3, 46, 46, "#5a332f");
  c.save();
  c.translate(wx, wy);
  c.beginPath();
  c.rect(0, 0, 40, 40);
  c.clip();
  sky(c, 40, 32, ["#5b4678", "#94557f", "#d27272", "#f0986a", "#fac27c"]);
  skyline(c, 40, 40, 9, 20, "#6f4365", "#5b3a5c", "#ffc97e", 9);
  c.restore();
  rect(c, wx + 19, wy, 2, 40, "#5a332f");
  rect(c, wx, wy + 19, 40, 2, "#5a332f");
  rect(c, wx - 5, wy + 42, 50, 3, "#c98f62");
  rect(c, wx - 7, wy - 6, 8, 48, "#d9775c");
  rect(c, wx - 5, wy - 6, 2, 48, "#b85c4a");
  rect(c, wx + 39, wy - 6, 8, 48, "#d9775c");
  rect(c, wx + 43, wy - 6, 2, 48, "#b85c4a");
  rect(c, wx - 9, wy - 8, 58, 2, "#5a332f");
}

function drawBed(c: Ctx, x: number, w: number, g: number) {
  // Headboard and footboard
  rect(c, x, g - 38, 5, 38, "#6e412f");
  rect(c, x, g - 38, 5, 2, "#c98f58");
  rect(c, x + w - 4, g - 24, 4, 24, "#6e412f");
  rect(c, x + w - 4, g - 24, 4, 2, "#c98f58");
  // Frame, mattress, sheet
  rect(c, x + 5, g - 11, w - 9, 6, "#8a5638");
  rect(c, x + 5, g - 11, w - 9, 1, "#c98f58");
  rect(c, x + 5, g - 5, w - 9, 3, "#4a2b2b");
  rect(c, x + 5, g - 19, w - 9, 8, "#e8dcc8");
  rect(c, x + 5, g - 19, w - 9, 1, "#faf3dd");
  // Pillow
  const p = Math.round(w * 0.24);
  rect(c, x + 6, g - 25, p, 7, "#faf3dd");
  rect(c, x + 7, g - 26, p - 2, 1, "#fffaf0");
  rect(c, x + 6, g - 19, p, 1, "#c9b9a4");
  // Blanket with a folded edge and a few creases
  const b = x + 8 + p;
  const bw = x + w - 4 - b;
  rect(c, b, g - 22, bw, 14, "#5f7f9c");
  rect(c, b, g - 23, bw - 2, 1, "#86a5bf");
  rect(c, b, g - 22, 4, 14, "#dfe8ec");
  rect(c, b + 4, g - 22, 1, 14, "#4a657f");
  for (let i = b + 11; i < b + bw - 4; i += 9) rect(c, i, g - 19, 1, 9, "#4f6d89");
  rect(c, b, g - 9, bw, 1, "#4a657f");
}

function drawWardrobe(c: Ctx, x: number, w: number, g: number) {
  const top = g - 86;
  const half = Math.floor(w / 2);
  rect(c, x - 2, top - 3, w + 4, 4, "#c98f58");
  rect(c, x - 2, top - 4, w + 4, 1, "#e6b27a");
  rect(c, x, top, w, 83, "#8a5638");
  rect(c, x + w - 2, top, 2, 83, "#6e412f");
  rect(c, x + 1, g - 3, 4, 3, "#4a2b2b");
  rect(c, x + w - 5, g - 3, 4, 3, "#4a2b2b");
  // Closed door
  rect(c, x + 2, top + 3, half - 3, 62, "#a56c46");
  rect(c, x + 4, top + 6, half - 7, 25, "#955f3e");
  rect(c, x + 4, top + 35, half - 7, 26, "#955f3e");
  rect(c, x + half - 3, top + 32, 1, 5, "#f2cc8f");
  // Open side, with his blazer and a white shirt on the rail
  rect(c, x + half, top + 3, w - half - 3, 62, "#3d2430");
  rect(c, x + half, top + 8, w - half - 3, 1, "#c9b9a4");
  const cw = Math.max(6, w - half - 7);
  const cx = x + half + 2;
  rect(c, cx + Math.floor(cw / 2), top + 9, 1, 3, "#c9b9a4");
  rect(c, cx, top + 13, cw, 27, "#8c8784");
  rect(c, cx + 1, top + 12, cw - 2, 1, "#a8a29e");
  rect(c, cx + cw - 2, top + 14, 2, 26, "#6b6568");
  rect(c, cx + Math.floor(cw / 2) - 1, top + 12, 3, 9, "#f1edf7");
  rect(c, cx + Math.floor(cw / 2), top + 21, 1, 19, "#5d565c");
  rect(c, cx, top + 56, 6, 3, "#f3f0ea");
  rect(c, cx, top + 59, 8, 2, "#d3cec6");
  // Drawer
  rect(c, x + 2, top + 68, w - 5, 12, "#a56c46");
  rect(c, x + 2, top + 68, w - 5, 1, "#c98f58");
  rect(c, x + half - 3, top + 73, 6, 1, "#f2cc8f");
}

function drawDesk(c: Ctx, x: number, w: number, g: number, laptop: number) {
  // Soft lamplight on the wall
  c.globalAlpha = 0.07;
  for (const r of [30, 24, 18, 12]) disc(c, x + 9, g - 44, r, "#ffd98a");
  c.globalAlpha = 1;
  rect(c, x, g - 28, w, 4, "#c98f58");
  rect(c, x, g - 28, w, 1, "#e6b27a");
  rect(c, x + 3, g - 24, 4, 24, "#8a5638");
  rect(c, x + w - 7, g - 24, 4, 24, "#6e412f");
  const d = Math.round(w * 0.27);
  rect(c, x + 7, g - 24, d, 20, "#8a5638");
  for (const y of [g - 22, g - 13]) {
    rect(c, x + 8, y, d - 2, 7, "#a56c46");
    rect(c, x + 6 + Math.round(d / 2), y + 3, 3, 1, "#f2cc8f");
  }
  // Lamp
  const l = x + 6;
  rect(c, l + 2, g - 42, 2, 13, "#5a332f");
  rect(c, l - 1, g - 29, 8, 1, "#5a332f");
  rect(c, l - 2, g - 49, 10, 4, "#e07a5f");
  rect(c, l - 4, g - 45, 14, 3, "#e07a5f");
  rect(c, l - 1, g - 42, 8, 1, "#fff0c4");
  // Laptop, open, with code on the screen
  const s = laptop - 13;
  rect(c, s, g - 49, 27, 18, "#c9ced6");
  rect(c, s, g - 49, 27, 1, "#eef1f4");
  rect(c, s + 1, g - 48, 25, 16, "#23253a");
  for (const [ly, lx, lw, col] of [
    [0, 0, 8, "#f2cc8f"], [2, 2, 12, "#81b29a"], [4, 2, 7, "#e07a5f"], [4, 11, 6, "#9db7e0"],
    [6, 4, 13, "#f4f1de"], [8, 4, 6, "#81b29a"], [10, 2, 10, "#9db7e0"], [12, 0, 5, "#f2cc8f"],
  ] as const) rect(c, s + 3 + lx, g - 46 + ly, lw, 1, col);
  rect(c, s - 2, g - 31, 31, 3, "#aeb4be");
  rect(c, s - 2, g - 31, 31, 1, "#dfe3e8");
  rect(c, s + 10, g - 30, 7, 1, "#8d939e");
}

export function drawRoom(c: Ctx, W: number, H: number, floor: Floor) {
  const g = H - SLAB;
  rect(c, 0, 0, W, g, "#a9694f");
  for (let x = 0; x < W; x += 14) rect(c, x, 0, 7, g, "#b07156");
  rect(c, 0, 0, W, 5, "#6b3f3d");
  rect(c, 0, 5, W, 3, "#e0a878");
  rect(c, 0, g - 24, W, 24, "#7d4a3d");
  rect(c, 0, g - 25, W, 2, "#c98f62");
  for (let x = 4; x < W; x += 22) {
    rect(c, x, g - 19, 17, 13, "#6d3f37");
    rect(c, x, g - 6, 17, 1, "#915a48");
  }
  rect(c, 0, g - 3, W, 3, "#5a332f");

  opening(c, floor, "#efb083");

  const { desk, bed, wardrobe } = roomFor(W);
  if (W > 260) drawWindow(c, bed.x + bed.w / 2, g);
  drawBed(c, bed.x, bed.w, g);
  drawWardrobe(c, wardrobe.x, wardrobe.w, g);
  drawDesk(c, desk.x, desk.w, g, floor.spots.laptop.x);

  slab(c, W, H, floor, ["#a5653f", "#d1925c"], ["#33232f", "#46303a", "#543a42"]);

  if (floor.ladderUp !== undefined) ladder(c, floor.ladderUp, 0, g);
}

export function liveRooftop(c: Ctx, W: number, H: number, floor: Floor, t: number) {
  const g = H - SLAB;
  const horizon = g - 34;
  // Boats drift along the river, behind the things on the roof.
  for (const [start, speed, y] of [[0.27, 2.2, 13], [0.74, -1.5, 9]] as const)
    felucca(c, Math.round(((((W * start + t * speed + 20) % (W + 40)) + W + 40) % (W + 40)) - 20), horizon + y);
  rooftopFront(c, W, g, floor);
  const rnd = seeded(31);
  for (let i = 0; i < W / 22; i++) {
    const [x, y, phase] = [rnd() * W, rnd() * horizon * 0.3, rnd() * 9];
    if (Math.sin(t * 1.4 + phase) > 0.4) rect(c, x, y, 1, 1, "#fffaf0");
  }
  // Two birds crossing in the distance
  const bx = ((t * 9) % (W + 160)) - 30;
  for (const [dx, dy] of [[0, 0], [11, 5]]) {
    const flap = Math.floor(t * 4 + dx) % 2;
    const y = horizon - 62 + dy;
    rect(c, bx + dx, y - flap, 2, 1, "#4b3358");
    rect(c, bx + dx + 2, y, 1, 1, "#4b3358");
    rect(c, bx + dx + 3, y - flap, 2, 1, "#4b3358");
  }
}

export function liveRoom(c: Ctx, W: number, H: number, floor: Floor, t: number) {
  // The code on the laptop types itself out.
  const g = H - SLAB;
  const s = floor.spots.laptop.x - 13;
  const typed = Math.floor(t * 9) % 60;
  rect(c, s + 3, g - 36, 21, 3, "#23253a");
  rect(c, s + 3, g - 36, Math.min(16, typed), 1, "#81b29a");
  if (Math.floor(t * 2) % 2) rect(c, s + 4 + Math.min(16, typed), g - 37, 1, 3, "#f4f1de");
}
