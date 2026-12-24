// The lower floors: metro, workshop, server room, circuit board and chip core.
// Same rules as scenes.ts: `draw…` is the still scene, `live…` the moving parts.
import { METRO } from "./soundscape";
import { disc, glyph, ladder, opening, rect, seeded, slab, type Ctx } from "./pixels";
import { SLAB, type Floor, type Spot } from "./world";

const spotList = (floor: Floor) => Object.entries(floor.spots);

/** Bricks or tiles across a whole wall. */
function tiles(c: Ctx, W: number, y0: number, y1: number, w: number, h: number, base: string, face: string, offset = true) {
  rect(c, 0, y0, W, y1 - y0, base);
  for (let y = y0, row = 0; y < y1; y += h, row++)
    for (let x = offset && row % 2 ? -w / 2 : 0; x < W; x += w) rect(c, x, y, w - 1, Math.min(h, y1 - y) - 1, face);
}

function finish(c: Ctx, W: number, H: number, floor: Floor, top: [string, string], brick: [string, string, string]) {
  opening(c, floor, top[1]);
  slab(c, W, H, floor, top, brick);
  if (floor.ladderUp !== undefined) ladder(c, floor.ladderUp, 0, H - SLAB);
}

/* ---------------------------------------------------------------- Metro */

const STOPS: Record<string, { color: string; icon: string[] }> = {
  fawry: { color: "#e3b04b", icon: ["########", "#......#", "########", "########", "#..##..#", "########"] },
  ldc: { color: "#5f8fb0", icon: ["########", "#.#....#", "########", "........", "########", "#.#....#", "########"] },
  nti: { color: "#81b29a", icon: ["##.....", "##...##", "..#..##", "...##..", "..#..##", "##...##", "##....."] },
  efinance: { color: "#d9775c", icon: [".......#", ".....#.#", "...#.#.#", ".#.#.#.#", ".#.#.#.#", "########"] },
};

/** For a job without a sign of its own yet. */
const PLAIN_STOP = { color: "#9db7e0", icon: ["..####..", "..#..#..", "########", "#......#", "########", "#......#", "########"] };

/** Station signs, one per job. */
function stops(c: Ctx, floor: Floor, g: number) {
  for (const [id, s] of spotList(floor)) {
    const { color, icon } = STOPS[id] ?? PLAIN_STOP;
    const l = Math.round(s.x - s.w / 2) + 2;
    const w = s.w - 4;
    rect(c, l + 3, g - 14, 2, 14, "#3a3345");
    rect(c, l + w - 5, g - 14, 2, 14, "#3a3345");
    rect(c, l, g - 42, w, 28, "#2f2a3b");
    rect(c, l + 1, g - 41, w - 2, 26, "#f1e6cf");
    rect(c, l + 1, g - 41, w - 2, 7, color);
    disc(c, s.x, g - 38, 2, "#f1e6cf");
    glyph(c, s.x, g - 30, icon, "#3d405b");
    rect(c, l + 4, g - 19, w - 8, 1, "#b9a88e");
  }
}

export function drawMetro(c: Ctx, W: number, H: number, floor: Floor) {
  const g = H - SLAB;
  tiles(c, W, 0, g, 12, 7, "#a39580", "#b8aa92");
  // Ceiling with strip lights
  rect(c, 0, 0, W, 18, "#4a4356");
  rect(c, 0, 18, W, 2, "#2f2a3b");
  for (let x = 12; x < W; x += 54) {
    rect(c, x, 19, 30, 3, "#fff0c4");
    c.globalAlpha = 0.1;
    for (let i = 0; i < 5; i++) rect(c, x - 1 - i * 2, 22 + i * 4, 32 + i * 4, (5 - i) * 4, "#fff0c4");
    c.globalAlpha = 1;
  }
  // Line map: one stop per job
  const y = g - 84;
  rect(c, 0, y - 2, W, 5, "#b5483f");
  rect(c, 0, y - 2, W, 1, "#d26a58");
  for (const [, s] of spotList(floor)) {
    disc(c, s.x, y, 4, "#3a3345");
    disc(c, s.x, y, 2, "#f1e6cf");
  }
  // Tunnel behind the platform
  rect(c, 0, g - 62, W, 62, "#241f2e");
  rect(c, 0, g - 64, W, 3, "#6f6474");
  for (let x = 6; x < W; x += 34) rect(c, x, g - 60, 3, 46, "#2f2939");
  rect(c, 0, g - 12, W, 2, "#5b5266");
  rect(c, 0, g - 5, W, 5, "#4a4356");
  stops(c, floor, g);
  finish(c, W, H, floor, ["#8d8291", "#e3b04b"], ["#2b2536", "#453d50", "#554b60"]);
  // Obstacle: a suitcase someone left behind
  const [a, b] = floor.obstacle!.span;
  rect(c, a, g - 13, b - a, 13, "#8a4a3c");
  rect(c, a, g - 13, b - a, 1, "#b56a52");
  rect(c, a + 3, g - 13, 2, 13, "#c98f58");
  rect(c, b - 5, g - 13, 2, 13, "#c98f58");
  rect(c, (a + b) / 2 - 3, g - 16, 6, 1, "#3a2430");
  rect(c, (a + b) / 2 - 3, g - 16, 1, 3, "#3a2430");
  rect(c, (a + b) / 2 + 2, g - 16, 1, 3, "#3a2430");
}

export function liveMetro(c: Ctx, W: number, H: number, floor: Floor, t: number) {
  const g = H - SLAB;
  // A train arrives, waits with its doors open, then leaves.
  const cycle = t % METRO.every;
  const ease = (v: number) => v * v;
  const travel = W + 60;
  let x: number | null = null;
  if (cycle < METRO.stopped) x = -travel * ease(1 - cycle / METRO.stopped);
  else if (cycle < METRO.leaves) x = 0;
  else if (cycle < METRO.gone) x = travel * ease((cycle - METRO.leaves) / (METRO.gone - METRO.leaves));
  if (x === null) return;
  const open = cycle > METRO.open && cycle < METRO.close;
  const car = 104;
  for (let n = -1; n * car < W + 20; n++) {
    const l = Math.round(x + n * car);
    rect(c, l, g - 56, car - 3, 46, "#d8d3c9");
    rect(c, l, g - 56, car - 3, 3, "#a49daa");
    rect(c, l, g - 24, car - 3, 5, "#b5483f");
    rect(c, l, g - 12, car - 3, 3, "#4a4356");
    rect(c, l + car - 3, g - 50, 3, 38, "#17141f");
    for (const w of [6, 60]) {
      rect(c, l + w, g - 49, 22, 17, "#3a4a66");
      rect(c, l + w + 1, g - 48, 20, 15, "#ffe3a3");
      rect(c, l + w + 5, g - 41, 5, 8, "#6d5a6e");
      rect(c, l + w + 6, g - 45, 3, 4, "#8a5f52");
    }
    for (const d of [34, 86]) {
      rect(c, l + d, g - 50, 16, 39, open ? "#ffd98a" : "#bdb6b2");
      if (open) {
        rect(c, l + d - 3, g - 50, 3, 39, "#e8e3d8");
        rect(c, l + d + 16, g - 50, 3, 39, "#e8e3d8");
      } else {
        rect(c, l + d + 2, g - 47, 5, 13, "#3a4a66");
        rect(c, l + d + 9, g - 47, 5, 13, "#3a4a66");
        rect(c, l + d + 8, g - 50, 1, 39, "#8d8291");
      }
    }
  }
  stops(c, floor, g);
  // The suitcase stands in front of the train too.
  const [a, b] = floor.obstacle!.span;
  rect(c, a, g - 13, b - a, 13, "#8a4a3c");
  rect(c, a, g - 13, b - a, 1, "#b56a52");
  rect(c, a + 3, g - 13, 2, 13, "#c98f58");
  rect(c, b - 5, g - 13, 2, 13, "#c98f58");
  if (floor.ladderUp !== undefined) ladder(c, floor.ladderUp, g - 64, g);
}

/* ------------------------------------------------------------- Workshop */

function bench(c: Ctx, s: Spot, g: number) {
  const l = Math.round(s.x - s.w / 2);
  rect(c, l, g - 24, s.w, 4, "#b98352");
  rect(c, l, g - 24, s.w, 1, "#dba873");
  rect(c, l + 2, g - 20, 4, 20, "#7d5238");
  rect(c, l + s.w - 6, g - 20, 4, 20, "#5f3d2e");
  rect(c, l + 6, g - 8, s.w - 12, 2, "#6b4632");
}

const TOOLS: [string, string[]][] = [
  ["#c9ced6", ["##.##", "#...#", "##.##", ".###.", "..#..", "..#..", "..#..", "..#..", ".###.", ".#.#."]],
  ["#d9775c", ["#####", "#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."]],
  ["#e3b04b", ["..#..", "..#..", "..#..", "..#..", ".###.", ".###.", ".###.", ".###."]],
];

export function drawWorkshop(c: Ctx, W: number, H: number, floor: Floor) {
  const g = H - SLAB;
  tiles(c, W, 0, g, 16, 8, "#383244", "#443d50");
  rect(c, 0, 0, W, 16, "#29242f");
  // Pipes
  for (const [y, col, lit] of [[20, "#6e5a4e", "#96796a"], [27, "#4f6470", "#6f8894"]] as const) {
    rect(c, 0, y, W, 4, col);
    rect(c, 0, y, W, 1, lit);
    for (let x = 24; x < W; x += 62) rect(c, x, y - 1, 4, 6, lit);
  }
  // Hanging lamps over each bench
  for (const [, s] of spotList(floor)) {
    rect(c, s.x, 31, 1, g - 118, "#1f1b26");
    const y = g - 88;
    rect(c, s.x - 3, y, 7, 2, "#d9775c");
    rect(c, s.x - 6, y + 2, 13, 3, "#d9775c");
    rect(c, s.x - 3, y + 5, 7, 1, "#fff0c4");
    c.globalAlpha = 0.06;
    for (let i = 0; i < 82; i++) rect(c, s.x - 6 - i * 0.32, y + 6 + i, 13 + i * 0.64, 1, "#ffd98a");
    c.globalAlpha = 1;
  }

  const soft = floor.spots["software-skills"];
  bench(c, soft, g);
  rect(c, soft.x - 14, g - 47, 28, 21, "#d8cbb8");
  rect(c, soft.x + 11, g - 47, 3, 21, "#b3a591");
  rect(c, soft.x - 12, g - 45, 22, 15, "#1f2a2c");
  rect(c, soft.x - 10, g - 26, 20, 2, "#c4b69f");

  const hard = floor.spots["hardware-skills"];
  bench(c, hard, g);
  const hl = Math.round(hard.x - hard.w / 2);
  rect(c, hard.x - 9, g - 45, 26, 21, "#5f7f9c");
  rect(c, hard.x - 9, g - 45, 26, 1, "#86a5bf");
  rect(c, hard.x - 7, g - 43, 16, 13, "#16302c");
  for (const y of [g - 42, g - 37, g - 32]) rect(c, hard.x + 12, y, 3, 3, "#dfe3e8");
  rect(c, hl + 2, g - 27, 11, 3, "#3f8f6b");
  rect(c, hl + 4, g - 29, 5, 2, "#17141f");
  rect(c, hl + 3, g - 34, 1, 7, "#d9775c");
  rect(c, hl + 10, g - 32, 1, 5, "#e3b04b");

  const tool = floor.spots.tools;
  const tl = Math.round(tool.x - tool.w / 2) + 2;
  const tw = tool.w - 4;
  rect(c, tl, g - 49, tw, 20, "#a8794f");
  rect(c, tl, g - 49, tw, 1, "#cf9f70");
  for (let y = g - 46; y < g - 30; y += 4) for (let x = tl + 3; x < tl + tw - 2; x += 4) rect(c, x, y, 1, 1, "#7d5538");
  TOOLS.forEach(([color, rows], i) => glyph(c, tl + (tw * (i + 0.5)) / 3, g - 44, rows, color));
  rect(c, tl, g - 26, tw, 24, "#b5483f");
  rect(c, tl, g - 26, tw, 2, "#d9775c");
  for (const y of [g - 22, g - 16, g - 9]) {
    rect(c, tl + 2, y, tw - 4, 5, "#96382f");
    rect(c, tl + tw / 2 - 4, y + 2, 8, 1, "#e8dcc8");
  }
  rect(c, tl + 2, g - 2, 4, 2, "#17141f");
  rect(c, tl + tw - 6, g - 2, 4, 2, "#17141f");

  finish(c, W, H, floor, ["#6b6070", "#91839a"], ["#241f2b", "#352e3f", "#433a4e"]);
  // Obstacle: a wooden crate
  const [a, b] = floor.obstacle!.span;
  rect(c, a, g - 13, b - a, 13, "#a8794f");
  rect(c, a + 2, g - 11, b - a - 4, 9, "#8a5f3d");
  for (let i = 0; i < 9; i++) rect(c, a + 2 + i * ((b - a - 5) / 9), g - 11 + i, 2, 1, "#c1905f");
}

export function liveWorkshop(c: Ctx, _W: number, H: number, floor: Floor, t: number) {
  const g = H - SLAB;
  // Terminal text on the left of the bench, scrolling upwards
  const soft = floor.spots["software-skills"];
  const rnd = seeded(11);
  const lines = Array.from({ length: 12 }, () => [Math.floor(rnd() * 3) * 2, 5 + Math.floor(rnd() * 10), Math.floor(rnd() * 3)]);
  rect(c, soft.x - 12, g - 45, 22, 15, "#1f2a2c");
  const first = Math.floor(t * 1.2);
  for (let i = 0; i < 6; i++) {
    const [pad, len, tone] = lines[(first + i) % lines.length];
    rect(c, soft.x - 10 + pad, g - 44 + i * 2 + (i > 0 ? 1 : 0), len, 1, ["#8fd0b0", "#f2cc8f", "#9db7e0"][tone]);
  }
  // Oscilloscope trace
  const hard = floor.spots["hardware-skills"];
  rect(c, hard.x - 7, g - 43, 16, 13, "#16302c");
  rect(c, hard.x - 7, g - 37, 16, 1, "#24483f");
  rect(c, hard.x + 1, g - 43, 1, 13, "#24483f");
  for (let x = 0; x < 16; x++) rect(c, hard.x - 7 + x, g - 37 + Math.sin(x * 0.7 + t * 6) * 4, 1, 1, "#a8f0c0");
  // A thread of smoke from the soldering iron
  const sx = Math.round(hard.x - hard.w / 2) + 10;
  c.globalAlpha = 0.45;
  for (let i = 0; i < 5; i++) {
    const rise = (t * 5 + i * 4) % 20;
    rect(c, sx + Math.sin(rise * 0.6) * 1.6, g - 33 - rise, 1, 2, "#d8d3c9");
  }
  c.globalAlpha = 1;
}

/* ---------------------------------------------------------- Server room */

const rackScreen = (s: Spot, g: number) => ({ x: Math.round(s.x - s.w / 2) + 4, y: g - 52, w: s.w - 8, h: 20 });

export function drawServers(c: Ctx, W: number, H: number, floor: Floor) {
  const g = H - SLAB;
  rect(c, 0, 0, W, g, "#262a44");
  for (let x = 0; x < W; x += 40) {
    rect(c, x, 0, 39, g, "#2b3050");
    rect(c, x, 0, 1, g, "#363c60");
  }
  rect(c, 0, 0, W, 17, "#1b1e33");
  // Cable tray with loose cables
  rect(c, 0, 24, W, 5, "#474d72");
  for (let x = 0; x < W; x += 8) rect(c, x, 25, 1, 3, "#1b1e33");
  for (const [i, [, s]] of spotList(floor).entries()) {
    const color = ["#d9775c", "#81b29a", "#f2cc8f", "#9db7e0"][i % 4];
    const top = g - 58;
    rect(c, s.x - 5, 29, 1, top - 29, color);
    rect(c, s.x + 3, 29, 1, top - 29, "#5b628c");
  }
  // Small racks at the back
  for (let x = 6; x < W; x += 26) {
    rect(c, x, g - 40, 18, 40, "#20233a");
    for (let y = g - 37; y < g - 4; y += 5) rect(c, x + 2, y, 14, 3, "#2a2e4a");
  }
  for (const [, s] of spotList(floor)) {
    const l = Math.round(s.x - s.w / 2);
    rect(c, l, g - 58, s.w, 58, "#14162a");
    rect(c, l + 1, g - 57, s.w - 2, 56, "#3c4268");
    rect(c, l + 1, g - 57, s.w - 2, 1, "#6a72a0");
    const scr = rackScreen(s, g);
    rect(c, scr.x - 1, scr.y - 1, scr.w + 2, scr.h + 2, "#14162a");
    rect(c, scr.x, scr.y, scr.w, scr.h, "#1b2036");
    for (let y = g - 28; y < g - 4; y += 6) {
      rect(c, l + 3, y, s.w - 6, 4, "#262a44");
      rect(c, l + s.w - 11, y + 1, 6, 1, "#5b628c");
      rect(c, l + s.w - 11, y + 2, 6, 1, "#14162a");
    }
  }
  finish(c, W, H, floor, ["#565d86", "#8a92bd"], ["#191b2e", "#262a44", "#323756"]);
  // Obstacle: a coil of network cable
  const [a, b] = floor.obstacle!.span;
  const m = (a + b) / 2;
  for (const [y, r, col] of [[3, 9, "#c98a3c"], [6, 9, "#e3b04b"], [9, 8, "#c98a3c"], [11, 7, "#e3b04b"]] as const) rect(c, m - r, g - y, r * 2, 2, col);
  rect(c, m - 4, g - 12, 8, 1, "#7d5524");
}

export function liveServers(c: Ctx, W: number, H: number, floor: Floor, t: number) {
  const g = H - SLAB;
  const beat = Math.floor(t * 4);
  const rnd = seeded(beat + 3);
  for (let x = 6; x < W; x += 26)
    for (let y = g - 37; y < g - 4; y += 5) {
      const lit = rnd() > 0.55;
      const hidden = spotList(floor).some(([, s]) => Math.abs(x + 4 - s.x) < s.w / 2 + 4) || (floor.ceiling && x < floor.ceiling[1] - 6);
      if (lit && !hidden) rect(c, x + 3, y + 1, 1, 1, rnd() > 0.7 ? "#f2cc8f" : "#7fd1c0");
    }
  for (const [id, s] of spotList(floor)) {
    const l = Math.round(s.x - s.w / 2);
    for (let y = g - 28, i = 0; y < g - 4; y += 6, i++) {
      rect(c, l + 5, y + 1, 1, 2, rnd() > 0.35 ? "#7fd1c0" : "#2f5a5a");
      rect(c, l + 7, y + 1, 1, 2, rnd() > 0.7 ? "#f2cc8f" : "#5a4f3c");
    }
    const { x, y, w, h } = rackScreen(s, g);
    if (id === "os-scheduler") {
      // Processes taking turns on two processors
      for (let r = 0; r < 4; r++) {
        const len = 3 + ((beat * (r + 2) + r * 5) % (w - 6));
        rect(c, x + 2, y + 2 + r * 4, w - 4, 3, "#2a3050");
        rect(c, x + 2, y + 2 + r * 4, len, 3, ["#7fd1c0", "#f2cc8f", "#d9775c", "#9db7e0"][r]);
      }
    } else if (id === "uniconnect") {
      const shown = Math.floor(t * 1.2) % 5;
      for (let i = 0; i < Math.min(4, shown + 1); i++) {
        const bw = Math.round(w * (i % 2 ? 0.5 : 0.62));
        rect(c, i % 2 ? x + w - bw - 2 : x + 2, y + 2 + i * 4, bw, 3, i % 2 ? "#81b29a" : "#f4f1de");
      }
    } else if (id === "zeto") {
      // A planet crossing its star
      const cx = x + Math.floor(w / 2);
      disc(c, cx, y + 9, 5, "#f2cc8f");
      disc(c, cx, y + 9, 3, "#fff0c4");
      const p = (t * 7) % (w - 2);
      rect(c, x + p, y + 8, 2, 2, "#1b2036");
      for (let i = 0; i < w - 2; i++) rect(c, x + 1 + i, y + (Math.abs(i - w / 2) < 4 ? 18 : 17), 1, 1, i < p ? "#7fd1c0" : "#33405e");
    } else {
      // A path growing through a maze
      const cells = Math.floor((w - 2) / 3);
      const walk: [number, number][] = [];
      for (let i = 0; i < cells; i++) {
        const row = 2 + Math.round(Math.sin(i * 1.1) * 2);
        const next = 2 + Math.round(Math.sin((i + 1) * 1.1) * 2);
        for (let q = row; q !== next; q += Math.sign(next - row)) walk.push([i, q]);
        walk.push([i, next]);
      }
      for (let i = 0; i < cells; i++) for (let q = 0; q < 6; q++) if ((i * 7 + q * 5) % 4 === 0) rect(c, x + 1 + i * 3, y + 1 + q * 3, 2, 2, "#3f476f");
      walk.slice(0, Math.floor(t * 6) % (walk.length + 8)).forEach(([i, q]) => rect(c, x + 1 + i * 3, y + 1 + q * 3, 2, 2, "#f2cc8f"));
    }
    rect(c, x + w - 2, y + h - 1, 1, 1, beat % 2 ? "#7fd1c0" : "#1b2036");
  }
}

/* -------------------------------------------------------- Circuit board */

/** Copper tracks: down from the ceiling, then across to each part. */
function tracks(floor: Floor, g: number) {
  return spotList(floor).flatMap(([, s], i) =>
    [-6, 0, 6].map((dx, n) => {
      const bend = 40 + ((i * 17 + n * 9) % Math.max(20, g - 130));
      const from = s.x + dx + (i % 2 ? 26 : -26);
      return { from, to: s.x + dx, bend, end: g - s.h };
    }),
  );
}

function pins(c: Ctx, l: number, y: number, w: number, h: number) {
  for (let i = 3; i < w - 2; i += 4) rect(c, l + i, y - 2, 2, h + 4, "#c9ced6");
  for (let i = 3; i < h - 2; i += 4) rect(c, l - 2, y + i, w + 4, 2, "#c9ced6");
  rect(c, l, y, w, h, "#17141f");
  rect(c, l + 1, y + 1, w - 2, 1, "#3a3747");
}

export function drawBoard(c: Ctx, W: number, H: number, floor: Floor) {
  const g = H - SLAB;
  rect(c, 0, 0, W, g, "#1c4740");
  const rnd = seeded(19);
  // Faint background tracks and solder points
  for (let i = 0; i < W / 9; i++) {
    const [x, y, len] = [rnd() * W, 16 + rnd() * (g - 30), 14 + rnd() * 44];
    rect(c, x, y, len, 1, "#265a50");
    rect(c, x + len, y, 1, 6 + rnd() * 14, "#265a50");
    disc(c, x, y, 1, "#2f6b5e");
  }
  rect(c, 0, 0, W, 16, "#143631");
  for (const { from, to, bend, end } of tracks(floor, g)) {
    rect(c, from, 16, 1, bend - 16, "#c98f58");
    rect(c, Math.min(from, to), bend, Math.abs(to - from) + 1, 1, "#c98f58");
    rect(c, to, bend, 1, end - bend, "#c98f58");
    disc(c, from, 18, 1, "#f2cc8f");
  }
  // Two capacitors standing at the back
  for (const f of [0.02, 0.965]) {
    const x = Math.round(W * f);
    rect(c, x, g - 34, 12, 34, "#3f5f8c");
    rect(c, x, g - 34, 12, 3, "#c9ced6");
    rect(c, x + 8, g - 31, 3, 31, "#dfe3e8");
  }

  for (const [id, s] of spotList(floor)) {
    const l = Math.round(s.x - s.w / 2) + 3;
    const w = s.w - 6;
    if (id === "convolution-accelerator" || id === "pipelined-processor") {
      pins(c, l, g - 37, w, 34);
      rect(c, l + 2, g - 3, 2, 3, "#c9ced6");
      rect(c, l + w - 4, g - 3, 2, 3, "#c9ced6");
    } else if (id === "gameboy") {
      const [x, gw] = [Math.round(s.x) - 10, 20];
      rect(c, x, g - 39, gw, 39, "#17141f");
      rect(c, x + 1, g - 38, gw - 2, 37, "#e8dcc8");
      rect(c, x + 2, g - 36, gw - 4, 16, "#4c5a3f");
      rect(c, x + 4, g - 13, 5, 1, "#3d405b");
      rect(c, x + 6, g - 15, 1, 5, "#3d405b");
      rect(c, x + 14, g - 12, 2, 2, "#d9775c");
      rect(c, x + 12, g - 14, 2, 2, "#d9775c");
      rect(c, x + 7, g - 6, 3, 1, "#a89a8a");
      rect(c, x + 11, g - 6, 3, 1, "#a89a8a");
    } else if (id === "lane-follower") {
      rect(c, l - 2, g - 2, w + 4, 2, "#17141f");
      for (let x = l; x < l + w; x += 6) rect(c, x, g - 1, 3, 1, "#f4f1de");
      rect(c, l + 1, g - 12, w - 2, 5, "#d9775c");
      rect(c, l + 1, g - 12, w - 2, 1, "#f0a184");
      rect(c, l + 4, g - 17, w - 12, 5, "#3f8f6b");
      rect(c, l + 6, g - 19, 5, 2, "#17141f");
      rect(c, l + w - 3, g - 9, 4, 5, "#3d405b");
    } else {
      rect(c, l, g - 35, w, 32, "#2f5f9c");
      rect(c, l, g - 35, w, 1, "#6f9bd0");
      rect(c, l + 2, g - 33, w - 4, 13, "#17141f");
      rect(c, l + w / 2 - 4, g - 17, 8, 7, "#17141f");
      for (let x = l + 2; x < l + w - 2; x += 4) rect(c, x, g - 7, 2, 3, "#dfe3e8");
      rect(c, l + 2, g - 3, 3, 3, "#c9ced6");
      rect(c, l + w - 5, g - 3, 3, 3, "#c9ced6");
    }
  }
  finish(c, W, H, floor, ["#c98f58", "#f2cc8f"], ["#0f2b27", "#18403a", "#235349"]);
  // Obstacle: a resistor stood on its side
  const [a, b] = floor.obstacle!.span;
  rect(c, a, g - 15, b - a, 14, "#d9b98a");
  rect(c, a, g - 15, b - a, 1, "#efd6ae");
  for (const [y, col] of [[12, "#8a4a3c"], [8, "#17141f"], [4, "#d9775c"]] as const) rect(c, a, g - y, b - a, 2, col);
}

const DIGITS = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"];
function digit(c: Ctx, x: number, y: number, n: number) {
  const on = DIGITS[n];
  const seg = (i: number, dx: number, dy: number, w: number, h: number) => rect(c, x + dx, y + dy, w, h, on[i] === "1" ? "#ff8a6b" : "#3a2430");
  seg(0, 1, 0, 3, 1);
  seg(1, 4, 1, 1, 3);
  seg(2, 4, 5, 1, 3);
  seg(3, 1, 8, 3, 1);
  seg(4, 0, 5, 1, 3);
  seg(5, 0, 1, 1, 3);
  seg(6, 1, 4, 3, 1);
}

export function liveBoard(c: Ctx, _W: number, H: number, floor: Floor, t: number) {
  const g = H - SLAB;
  // Signals running down the tracks
  tracks(floor, g).forEach(({ from, to, bend, end }, i) => {
    const [a, b, d] = [bend - 18, Math.abs(to - from), end - bend];
    const at = (t * 46 + i * 71) % (a + b + d + 90);
    for (let k = 0; k < 5; k++) {
      const p = at - k * 2;
      if (p < 0 || p > a + b + d) continue;
      const [x, y] = p < a ? [from, 18 + p] : p < a + b ? [from + Math.sign(to - from) * (p - a), bend] : [to, bend + p - a - b];
      rect(c, x, y, 1, 2, k ? "#f2cc8f" : "#fff6dc");
    }
  });
  for (const [id, s] of spotList(floor)) {
    const l = Math.round(s.x - s.w / 2) + 3;
    const w = s.w - 6;
    if (id === "convolution-accelerator") {
      // The 8 x 8 array, with work sweeping across it diagonally
      const cell = Math.max(1, Math.floor((w - 6) / 8));
      const x0 = Math.round(s.x - cell * 4);
      const wave = (t * 9) % 22;
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          const d = Math.abs(i + j - wave);
          rect(c, x0 + j * cell, g - 32 + i * 3, Math.max(1, cell - 1), 2, d < 1 ? "#fff0c4" : d < 2.5 ? "#e3b04b" : "#4a4660");
        }
    } else if (id === "pipelined-processor") {
      // Five stages, each holding a different instruction
      const step = Math.floor(t * 2);
      for (let i = 0; i < 5; i++) {
        const tone = ["#7fd1c0", "#f2cc8f", "#d9775c", "#9db7e0", "#81b29a"][(((step - i) % 5) + 5) % 5];
        rect(c, l + 4, g - 33 + i * 6, w - 8, 4, tone);
        rect(c, l + 5, g - 32 + i * 6, 2, 2, "#17141f");
      }
    } else if (id === "gameboy") {
      const x = Math.round(s.x) - 8;
      const tri = (v: number, m: number) => Math.abs((v % (m * 2)) - m);
      const [bx, by] = [tri(t * 10, 11), tri(t * 7, 12)];
      rect(c, x, g - 36, 16, 16, "#4c5a3f");
      rect(c, x + 1, g - 36 + Math.min(11, by), 1, 4, "#cfe0a0");
      rect(c, x + 14, g - 36 + Math.min(11, Math.max(0, by - 1)), 1, 4, "#cfe0a0");
      rect(c, x + 2 + bx, g - 35 + by, 1, 1, "#eef7c8");
    } else if (id === "lane-follower") {
      const spin = Math.floor(t * 6) % 2;
      for (const x of [l + 5, l + w - 7]) {
        disc(c, x, g - 6, 4, "#17141f");
        disc(c, x, g - 6, 1, "#c9ced6");
        rect(c, x + (spin ? -3 : 0), g - 6 + (spin ? 0 : -3), 1, 1, "#8d99ae");
      }
      rect(c, l + w - 2, g - 4, 1, 3, Math.floor(t * 4) % 2 ? "#ff8a6b" : "#5a2f38");
    } else {
      const n = Math.floor(t * 2) % 100;
      digit(c, Math.round(s.x) - 6, g - 31, Math.floor(n / 10));
      digit(c, Math.round(s.x) + 1, g - 31, n % 10);
    }
  }
}

/* ------------------------------------------------------------ Chip core */

const CONTACT: Record<string, string[]> = {
  email: ["##########", "##......##", "#.#....#.#", "#..#..#..#", "#...##...#", "#........#", "##########"],
  linkedin: ["##.......", "##.......", ".........", "##.#.###.", "##.##..##", "##.#...##", "##.#...##", "##.#...##"],
  github: ["##.....##", "###...###", "#########", "#########", "##.###.##", "##.###.##", "#########", ".#######.", "..#####.."],
  cv: ["#######..", "#....###.", "#.##.#.##", "#......##", "#.####..#", "#.......#", "#.####..#", "#########"],
};

/** For a link without a picture of its own yet. */
const PLAIN_LINK = ["..####..", ".#....#.", "#..##..#", "#..##..#", ".#....#.", "..####.."];

const corePlace = (W: number, g: number) => ({ x: Math.round(W * 0.42), y: g - 104 });

export function drawCore(c: Ctx, W: number, H: number, floor: Floor) {
  const g = H - SLAB;
  rect(c, 0, 0, W, g, "#1a1a30");
  // Rows of logic cells
  const rnd = seeded(43);
  for (let y = 18; y < g - 8; y += 9) {
    rect(c, 0, y, W, 1, "#25264a");
    for (let x = 0; x < W; ) {
      const w = 4 + Math.floor(rnd() * 12);
      rect(c, x, y + 2, w - 1, 6, rnd() > 0.5 ? "#202142" : "#1e1f3a");
      x += w;
    }
  }
  rect(c, 0, 0, W, 16, "#121226");
  // The core sends a line up to the surface and one to each terminal.
  const core = corePlace(W, g);
  for (const dx of [-6, 0, 6]) rect(c, core.x + dx, 0, 1, core.y, "#7a6a4c");
  for (const [, s] of spotList(floor)) {
    rect(c, Math.min(core.x, s.x), core.y + 28, Math.abs(core.x - s.x) + 1, 1, "#7a6a4c");
    rect(c, s.x, core.y + 28, 1, g - 38 - core.y - 28, "#7a6a4c");
  }
  rect(c, core.x, core.y, 1, 28, "#7a6a4c");
  for (const [id, s] of spotList(floor)) {
    const l = Math.round(s.x - s.w / 2) + 2;
    const w = s.w - 4;
    rect(c, l + 4, g - 12, w - 8, 12, "#3c3a66");
    rect(c, l + 2, g - 3, w - 4, 3, "#55528a");
    rect(c, l, g - 36, w, 24, "#55528a");
    rect(c, l + 1, g - 35, w - 2, 22, "#14142a");
    glyph(c, s.x, g - 29, CONTACT[id] ?? PLAIN_LINK, "#f2cc8f");
  }
  finish(c, W, H, floor, ["#55528a", "#f2cc8f"], ["#101022", "#1d1d3a", "#2a2a50"]);
}

export function liveCore(c: Ctx, W: number, H: number, floor: Floor, t: number) {
  const g = H - SLAB;
  const { x, y } = corePlace(W, g);
  const pulse = (Math.sin(t * 2.2) + 1) / 2;
  c.globalAlpha = 0.05 + pulse * 0.05;
  for (const r of [34, 28, 22]) disc(c, x, y, r, "#f2cc8f");
  c.globalAlpha = 1;
  for (const [r, col] of [[14, "#7a5a3c"], [12, "#1a1a30"], [10, "#c98f58"], [7, "#f2cc8f"], [4, "#fff6dc"]] as const) rect(c, x - r, y - r, r * 2 + 1, r * 2 + 1, col);
  for (let i = -9; i <= 9; i += 6) {
    rect(c, x + i, y - 17, 1, 3, "#c98f58");
    rect(c, x + i, y + 15, 1, 3, "#c98f58");
    rect(c, x - 17, y + i, 3, 1, "#c98f58");
    rect(c, x + 15, y + i, 3, 1, "#c98f58");
  }
  // Signals racing back up towards the rooftop
  [-6, 0, 6].forEach((dx, i) => {
    const run = y - 18;
    const p = (t * 90 + i * 37) % (run + 60);
    for (let k = 0; k < 9; k++) {
      const py = run - p + k * 2;
      if (py >= 0 && py < run) rect(c, x + dx, py, 1, 2, k < 2 ? "#fff6dc" : k < 5 ? "#f2cc8f" : "#a8814f");
    }
  });
  // And out to the terminals
  spotList(floor).forEach(([, s], i) => {
    const across = Math.abs(s.x - x);
    const down = g - 38 - y - 28;
    const p = (t * 40 + i * 29) % (across + down + 50);
    if (p < across) rect(c, x + Math.sign(s.x - x) * p, y + 28, 2, 1, "#fff6dc");
    else if (p < across + down) rect(c, s.x, y + 28 + p - across, 1, 2, "#fff6dc");
  });
}
