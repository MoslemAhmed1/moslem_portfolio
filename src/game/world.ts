// Shared measurements for the scenes, the player and the page.
// Units are art pixels unless a name says otherwise.

/** Thickness of the ground at the bottom of every floor. */
export const SLAB = 34;
export type Span = [number, number];

/** An object the visitor can open. Scenes draw it and the page makes it clickable from the same numbers. */
export interface Spot {
  /** Centre. */
  x: number;
  w: number;
  h: number;
  /** Height of its bottom above the ground. */
  up: number;
}

export interface Floor {
  spawn: number;
  /** Where the player waits at the end of the section. */
  end: number;
  hole?: Span;
  ceiling?: Span;
  ladderDown?: number;
  ladderUp?: number;
  obstacle?: { span: Span; height: number };
  spots: Record<string, Spot>;
}

export interface View {
  W: number;
  H: number;
  /** Screen pixels per art pixel. */
  scale: number;
}

const viewAt = (width: number, height: number, scale: number): View => ({ W: Math.ceil(width / scale), H: Math.ceil(height / scale), scale });

/** One floor fills the whole screen. */
export const viewFor = (width: number, height: number) =>
  viewAt(width, height, Math.max(2, Math.min(Math.round(height / 240), Math.floor(width / 236))));

/** On phones a floor is wider than the screen, so its objects keep their full size and are not crowded. */
export const phoneViewFor = (width: number, height: number) => {
  const scale = Math.max(2, Math.round(height / 240));
  return viewAt(Math.max(480 * scale, width * 1.4), height, scale);
};

const box = (centre: number, w: number): Span => [centre - w / 2, centre + w / 2];

/** The two columns where holes and ladders alternate, and the free space between them. */
function layout(W: number) {
  const left = box(Math.max(26, Math.round(W * 0.1)), 44);
  const right = box(Math.round(W * 0.83), 44);
  return { left, right, from: left[1] + 6, to: right[0] - 6 };
}

/** Places the bedroom furniture between the two shafts. */
export function roomFor(W: number) {
  const { from, to } = layout(W);
  const size = (w: number) => Math.round(w * Math.min(1, (to - from) / 212));
  const desk = { x: from, w: size(88) };
  const wardrobe = { x: to - size(38), w: size(38) };
  const bed = { x: Math.round((desk.x + desk.w + wardrobe.x - size(74)) / 2), w: size(74) };
  return { desk, bed, wardrobe };
}

export function floorsFor(W: number): Floor[] {
  const { left, right, from, to } = layout(W);
  const mid = (s: Span) => (s[0] + s[1]) / 2;
  const ladderIn = (s: Span) => (s === right ? s[1] - 9 : s[0] + 9);

  /** Spreads objects evenly, leaving a slot for the obstacle in front of object number `at`. */
  const row = (items: [id: string, w: number, h: number][], at = 0, w = 0, height = 0, a = from, b = to) => {
    const gap = (b - a - w) / items.length;
    const spots = items.map(([id, max, h], i): [string, Spot] => [
      id,
      { x: Math.round(a + gap * (i + 0.5) + (i >= at ? w : 0)), w: Math.min(max, Math.floor(gap) - 3), h, up: 0 },
    ]);
    return { spots: Object.fromEntries(spots), obstacle: w ? { span: box(Math.round(a + gap * at + w / 2), w), height } : undefined };
  };

  const room = roomFor(W);
  const contents: Pick<Floor, "spots" | "obstacle">[] = [
    { spots: {}, obstacle: { span: box(Math.round(W * 0.5), 26), height: 18 } },
    {
      spots: {
        laptop: { x: room.desk.x + Math.round(room.desk.w * 0.6), w: 35, h: 25, up: 27 },
        wardrobe: { x: room.wardrobe.x + Math.round(room.wardrobe.w / 2), w: room.wardrobe.w + 6, h: 92, up: 0 },
      },
    },
    row([["fawry", 28, 44], ["ldc", 28, 44], ["nti", 28, 44], ["efinance", 28, 44]], 2, 18, 13),
    row([["tools", 46, 50], ["hardware-skills", 52, 50], ["software-skills", 52, 50]], 1, 16, 13),
    row([["os-scheduler", 38, 58], ["uniconnect", 38, 58], ["zeto", 38, 58], ["pathfinding", 38, 58]], 2, 18, 12),
    row(
      [["fpga-alu", 36, 38], ["lane-follower", 36, 24], ["gameboy", 26, 42], ["pipelined-processor", 36, 40], ["convolution-accelerator", 36, 40]],
      3, 12, 15,
    ),
    row([["email", 26, 38], ["linkedin", 26, 38], ["github", 26, 38], ["cv", 26, 38]], 0, 0, 0, from + 4, W - 30),
  ];

  return contents.map((content, i) => {
    const last = i === contents.length - 1;
    const exit = i % 2 ? left : right;
    const entry = i % 2 ? right : left;
    return {
      ...content,
      spawn: i === 0 ? Math.round(W * 0.14) : mid(entry),
      end: last ? W - 20 : exit === right ? exit[0] - 18 : exit[1] + 18,
      hole: last ? undefined : exit,
      ladderDown: last ? undefined : ladderIn(exit),
      ceiling: i ? entry : undefined,
      ladderUp: i ? ladderIn(entry) : undefined,
    };
  });
}
