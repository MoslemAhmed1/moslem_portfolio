// Every sound is calculated here, so there are no audio files to download.
// Times are in seconds, pitches in hertz. Nothing is calculated until sound is turned on.

export const RATE = 22050;
/** Raises or lowers his whole voice. 1 is a light male voice, 0.8 a deep one. */
const DEPTH = 0.84;

type Curve = [time: number, value: number][];
type Wave = (t: number) => number;

/** Reads a value from a list of points, moving in straight lines between them. */
function along(curve: Curve, t: number) {
  if (t <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [[a, from], [b, to]] = [curve[i - 1], curve[i]];
    if (t < b) return from + ((to - from) * (t - a)) / (b - a);
  }
  return curve[curve.length - 1][1];
}

function hiss(seed = 1) {
  let s = seed * 7919;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  };
}

/** Keeps what is below `hz`. */
function low(hz: number) {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
  let y = 0;
  return (x: number) => (y += k * (x - y));
}

/** Rings at `hz`; a smaller `width` rings longer. */
function ring() {
  let [y1, y2] = [0, 0];
  return (x: number, hz: number, width: number) => {
    const c = -Math.exp((-2 * Math.PI * width) / RATE);
    const b = 2 * Math.exp((-Math.PI * width) / RATE) * Math.cos((2 * Math.PI * hz) / RATE);
    const y = (1 - b - c) * x + b * y1 + c * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** A tone whose pitch may change while it plays. */
function tone(pitch: number | Curve, shape: "sine" | "square" | "triangle" = "sine"): Wave {
  let p = 0;
  return (t) => {
    p = (p + (typeof pitch === "number" ? pitch : along(pitch, t)) / RATE) % 1;
    if (shape === "square") return p < 0.5 ? 1 : -1;
    if (shape === "triangle") return 1 - 4 * Math.abs(p - 0.5);
    return Math.sin(2 * Math.PI * p);
  };
}

const fade = (t: number, length: number) => (t < 0 ? 0 : Math.exp((-5 * t) / length));

/** Calculates a sound and brings its loudest moment to `peak`. */
function make(seconds: number, wave: Wave, peak: number) {
  const out = Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => wave(i / RATE));
  const top = out.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
  const edge = RATE * 0.004;
  // Tiny fades at both ends prevent clicks.
  return out.map((v, i) => (v / top) * peak * Math.min(1, i / edge, (out.length - 1 - i) / edge));
}

/** Like `make`, but the end runs smoothly into the start. */
function loop(seconds: number, wave: Wave, peak: number) {
  const [n, mix] = [Math.round(seconds * RATE), Math.round(0.4 * RATE)];
  const all = Float32Array.from({ length: n + mix }, (_, i) => wave(i / RATE));
  const out = all.slice(0, n).map((v, i) => (i < mix ? v * Math.sqrt(i / mix) + all[n + i] * Math.sqrt(1 - i / mix) : v));
  const top = out.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
  return out.map((v) => (v / top) * peak);
}

interface Voice {
  length: number;
  /** Pitch of the voice. A grown man's is roughly 85 to 180. */
  pitch: Curve;
  /** The three resonances of the mouth, which decide the vowel. These are average male values. */
  mouth: [Curve, Curve, Curve];
  loud: Curve;
  /** Air without voice, as in "h". */
  breath: Curve;
  /** Air between teeth and lip, as in "f". */
  teeth?: Curve;
}

/** A man's voice: pulses from the vocal cords, shaped by the resonances of a throat and mouth. */
function voice({ length, pitch, mouth, loud, breath, teeth }: Voice, peak: number) {
  const [air, wobble] = [hiss(5), hiss(9)];
  const throat = Array.from({ length: 5 }, ring);
  const [soft, edge] = [low(2600), low(2500)];
  let [p, before, drift] = [0, 0, 0];
  return make(
    length,
    (t) => {
      p += (along(pitch, t) * DEPTH * (1 + drift)) / RATE;
      if (p >= 1) {
        p -= 1;
        drift = wobble() * 0.012; // no real voice is perfectly steady
      }
      const flow = p < 0.4 ? (1 - Math.cos((Math.PI * p) / 0.4)) / 2 : p < 0.56 ? Math.cos(((p - 0.4) / 0.16) * (Math.PI / 2)) : 0;
      const push = flow - before;
      before = flow;
      const noise = air();
      let v = soft(push * along(loud, t) + noise * 0.05 * along(breath, t));
      const at = [...mouth.map((m) => along(m, t)), 3300, 3850];
      at.forEach((hz, i) => (v = throat[i](v, hz, [75, 95, 150, 220, 280][i])));
      return v + (teeth ? (noise - edge(noise)) * 0.05 * along(teeth, t) : 0);
    },
    peak,
  );
}

const flat = (v: number): Curve => [[0, v]];

/** Air rushing past. */
function rush(seconds: number, hz: Curve, level: Curve, peak: number, seed = 2) {
  const [n, band] = [hiss(seed), ring()];
  return make(seconds, (t) => band(n(), along(hz, t), 500) * along(level, t), peak);
}

/** Something heavy meeting the ground. */
function thud(seconds: number, from: number, to: number, grit: number, peak: number) {
  const [body, n, dull] = [tone([[0, from], [seconds * 0.5, to]]), hiss(3), low(1100)];
  return make(seconds, (t) => body(t) * fade(t, seconds) + dull(n()) * grit * fade(t, seconds * 0.35), peak);
}

/** Notes one after another. */
function notes(list: [at: number, hz: number][], length: number, shape: "sine" | "square" | "triangle", peak: number) {
  const parts = list.map(([at, hz]) => [at, tone(hz, shape)] as const);
  return make(list[list.length - 1][0] + length, (t) => parts.reduce((sum, [at, w]) => sum + w(t) * fade(t - at, length), 0), peak);
}

/** A train whose speed goes from 0 to 1 or back: rumble, wheels over the joints, motor and, when slowing down, brakes. */
function train(seconds: number, speed: Curve, level: Curve, brakes: Curve, peak: number) {
  const [n, deep, mid] = [hiss(4), low(170), low(700)];
  const motor = tone(speed.map(([t, v]) => [t, 60 + v * 210]), "triangle");
  const [squeal, squeal2] = [tone([[0, 1990], [seconds, 1850]]), tone([[0, 2870], [seconds, 2700]])];
  let [way, joint] = [0, 1];
  return make(
    seconds,
    (t) => {
      const v = along(speed, t);
      const x = n();
      const was = way;
      way += (v * 7) / RATE;
      joint = Math.floor(way) > Math.floor(was) ? 0 : joint + 1 / RATE;
      const wheels = mid(x) * (fade(joint, 0.09) + 0.7 * fade(joint - 0.11, 0.09)) * 2.2;
      return along(level, t) * (deep(x) * 5 * (0.25 + v) + wheels * v + motor(t) * 0.22 * (0.2 + v)) + (squeal(t) + squeal2(t) * 0.5) * 0.09 * along(brakes, t);
    },
    peak,
  );
}

/** Compressed air, sliding panels, and a bump at the end. */
function doors(bump: number, peak: number) {
  const [n, dull, slide, knock] = [hiss(6), low(1500), ring(), tone([[0, 150], [bump + 0.1, 70]])];
  return make(
    bump + 0.25,
    (t) => {
      const x = n();
      const air = (x - dull(x)) * along([[0, 0], [0.03, 1], [0.22, 0.25], [bump, 0.1], [bump + 0.05, 0]], t);
      return air * 0.55 + slide(x, 420, 260) * along([[0, 0], [0.12, 1], [bump, 1], [bump + 0.03, 0]], t) * 0.5 + knock(t) * fade(t - bump, 0.18);
    },
    peak,
  );
}

/** A machine left running. */
function hum(seconds: number, hz: number, air: number, cut: number, peak: number) {
  // Whole numbers of waves, so the loop has no seam.
  const at = Math.round(hz * seconds) / seconds;
  const [a, b, n, dull] = [tone(at), tone(at * 2), hiss(8), low(cut)];
  return loop(seconds, (t) => a(t) + b(t) * 0.35 + dull(n()) * air, peak);
}

/** Each sound is calculated the first time it is played. The last number is its loudness, from 0 to 1. */
export const SOUNDS = {
  // His voice
  hup: () =>
    voice({
      length: 0.25,
      pitch: [[0, 118], [0.09, 148], [0.2, 112]],
      mouth: [[[0, 620], [0.14, 640], [0.19, 320]], [[0, 1190], [0.14, 1190], [0.19, 900]], flat(2390)],
      loud: [[0.03, 0], [0.06, 1], [0.14, 0.9], [0.19, 0]],
      breath: [[0, 0], [0.015, 1], [0.05, 0.8], [0.08, 0.15], [0.18, 0.05], [0.2, 0.5], [0.24, 0]],
    }, 0.5),
  oof: () =>
    voice({
      length: 0.36,
      pitch: [[0, 138], [0.05, 132], [0.2, 92]],
      mouth: [[[0, 440], [0.08, 370], [0.2, 310]], [[0, 1020], [0.2, 850]], flat(2240)],
      loud: [[0, 0], [0.015, 1], [0.12, 0.8], [0.2, 0]],
      breath: [[0, 0.6], [0.1, 0.2], [0.2, 0.5], [0.33, 0]],
      teeth: [[0.15, 0], [0.21, 1], [0.35, 0]],
    }, 0.6),
  whoa: () =>
    voice({
      length: 0.62,
      pitch: [[0, 118], [0.2, 168], [0.38, 158], [0.6, 98]],
      mouth: [[[0, 300], [0.12, 480], [0.32, 640], [0.6, 560]], [[0, 620], [0.12, 850], [0.32, 1120], [0.6, 980]], [[0, 2200], [0.3, 2420]]],
      loud: [[0, 0], [0.05, 0.7], [0.2, 1], [0.45, 0.8], [0.61, 0]],
      breath: [[0, 0.1], [0.5, 0.3], [0.62, 0]],
    }, 0.5),
  effort: () =>
    voice({
      length: 0.22,
      pitch: [[0, 108], [0.07, 122], [0.2, 96]],
      mouth: [[[0, 480], [0.1, 420], [0.2, 300]], flat(1150), flat(2300)],
      loud: [[0, 0], [0.03, 1], [0.1, 0.8], [0.2, 0]],
      breath: [[0, 0.4], [0.12, 0.2], [0.21, 0]],
    }, 0.28),
  hey: () =>
    voice({
      length: 0.42,
      pitch: [[0, 122], [0.14, 156], [0.4, 108]],
      mouth: [[[0, 550], [0.2, 530], [0.38, 390]], [[0, 1770], [0.2, 1840], [0.38, 2080]], [[0, 2490], [0.38, 2600]]],
      loud: [[0.04, 0], [0.08, 1], [0.26, 0.85], [0.41, 0]],
      breath: [[0, 0], [0.02, 1], [0.06, 0.8], [0.1, 0.12], [0.41, 0]],
    }, 0.5),
  yeah: () =>
    voice({
      length: 0.6,
      pitch: [[0, 128], [0.16, 170], [0.34, 160], [0.58, 104]],
      mouth: [[[0, 290], [0.12, 560], [0.35, 700], [0.6, 660]], [[0, 2200], [0.12, 1840], [0.35, 1250], [0.6, 1150]], [[0, 2900], [0.14, 2480]]],
      loud: [[0, 0], [0.05, 0.7], [0.14, 1], [0.42, 0.8], [0.59, 0]],
      breath: [[0, 0.1], [0.6, 0.15]],
    }, 0.55),

  // His body
  step: () => thud(0.09, 165, 80, 1.6, 0.3),
  leap: () => rush(0.2, [[0, 420], [0.18, 1250]], [[0, 0], [0.05, 1], [0.2, 0]], 0.22),
  land: () => thud(0.16, 130, 58, 1.2, 0.5),
  crash: () => thud(0.32, 115, 38, 1.8, 0.85),
  fall: () => rush(0.7, [[0, 1100], [0.65, 380]], [[0, 0], [0.12, 0.6], [0.5, 1], [0.7, 0]], 0.28),
  rung: () => {
    const [a, b, n] = [tone(520), tone(1370), hiss(2)];
    return make(0.12, (t) => a(t) * fade(t, 0.09) + b(t) * 0.5 * fade(t, 0.05) + n() * 0.35 * fade(t, 0.015), 0.22);
  },

  // The metro
  arrive: () => train(3.2, [[0, 1], [3, 0]], [[0, 0], [0.7, 1], [2.6, 0.45], [3.1, 0]], [[1.5, 0], [2.3, 1], [2.85, 0.7], [3.05, 0]], 0.7),
  depart: () => train(3.7, [[0, 0], [3, 1]], [[0, 0], [0.3, 0.5], [2.2, 1], [2.9, 0.7], [3.7, 0]], flat(0), 0.65),
  doorsOpen: () => doors(0.5, 0.45),
  doorsClose: () => doors(0.4, 0.5),
  chime: () => notes([[0, 880], [0.28, 698]], 0.5, "sine", 0.22),

  // The other floors
  bird: () => {
    const song = tone([[0, 2500], [0.06, 3300], [0.1, 2600], [0.16, 2500], [0.22, 3500], [0.3, 2700]]);
    return make(0.32, (t) => song(t) * along([[0, 0], [0.03, 1], [0.1, 0], [0.16, 0], [0.19, 1], [0.31, 0]], t), 0.08);
  },
  key: () => thud(0.04, 900, 420, 2.5, 0.12),
  solder: () => rush(0.9, [[0, 4200], [0.9, 5200]], [[0, 0], [0.04, 1], [0.3, 0.35], [0.9, 0]], 0.09, 7),
  blip: () => notes([[0, 1320], [0.09, 1760]], 0.09, "sine", 0.07),
  signal: () => {
    const [a, b] = [tone([[0, 700], [0.16, 2100]], "triangle"), tone(2100)];
    return make(0.3, (t) => a(t) * (t < 0.16 ? 1 : 0) * 0.6 + b(t) * fade(t - 0.16, 0.14), 0.08);
  },
  wind: () => {
    const [n, band] = [hiss(12), ring()];
    return loop(8, (t) => band(n(), 330 + 130 * Math.sin((Math.PI * t) / 2), 380) * (0.65 + 0.35 * Math.sin((Math.PI * t) / 4)), 0.16);
  },
  night: () => hum(4, 60, 1.2, 260, 0.04),
  platform: () => hum(4, 50, 5, 220, 0.14),
  bench: () => hum(4, 100, 0.6, 500, 0.05),
  fans: () => hum(4, 118, 7, 950, 0.13),
  board: () => hum(4, 150, 0.4, 400, 0.045),
  core: () => {
    const [a, b, c] = [tone(55), tone(82.5), tone(110)];
    // Swells in step with the glow of the core.
    return loop(CORE_BEAT, (t) => (a(t) + b(t) * 0.6 + c(t) * 0.8) * (0.35 + 0.65 * ((Math.sin(2.2 * t) + 1) / 2)), 0.22);
  },

  // The page
  open: () => notes([[0, 440], [0.06, 660]], 0.12, "triangle", 0.2),
  close: () => notes([[0, 660], [0.06, 440]], 0.12, "triangle", 0.16),
  wardrobe: () => {
    // Dry hinges stick and slip, faster and slower.
    const [creak, body, high, n, knock] = [tone([[0, 38], [0.25, 74], [0.45, 52], [0.6, 88]]), ring(), ring(), hiss(3), tone([[0, 170], [0.75, 80]])];
    let last = 0;
    return make(
      0.8,
      (t) => {
        const now = creak(t);
        const slip = now > 0 && last <= 0 ? 1 : 0;
        last = now;
        const x = slip * 40 + n() * 0.4;
        return (body(x, 560 + t * 260, 90) + high(x, 1450 + t * 500, 160) * 0.7) * along([[0, 0], [0.06, 1], [0.5, 0.8], [0.64, 0]], t) + knock(t) * 0.8 * fade(t - 0.02, 0.09);
      },
      0.35,
    );
  },
  paddle: () => notes([[0, 460]], 0.08, "square", 0.14),
  wall: () => notes([[0, 230]], 0.06, "square", 0.1),
  point: () => notes([[0, 523], [0.09, 659], [0.18, 784]], 0.16, "square", 0.13),
  miss: () => notes([[0, 330], [0.13, 220]], 0.2, "square", 0.12),
} satisfies Record<string, () => Float32Array>;

/** One pulse of the core's glow, which follows sin(2.2 t). */
const CORE_BEAT = (2 * Math.PI) / 2.2;

export type SoundName = keyof typeof SOUNDS;
