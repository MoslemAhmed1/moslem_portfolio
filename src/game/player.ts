// Player movement. The page only tells him which floor the visitor is on; he gets
// there with real physics and never affects the scrolling.
import { SLAB, type Floor, type View } from "./world";

export const FRAME = { w: 50, h: 66, anchorX: 25, feet: 64, cols: 6, rows: 4 };
// Must match the frame order in scripts/build-player.mjs.
const FRAMES = { idle: 0, blink: 2, run: 3, crouch: 9, rise: 10, fall: 11, climb: 12, think: 14, cheer: 16 };

const GRAVITY = 700;
const WALK = 105;
const JUMP = 235;
const CLIMB = 140;

export interface Goal {
  floor: number;
  x: number;
}
export interface Keys {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
}

/** Moments that make a sound. */
export type Moment = "step" | "jump" | "hop" | "fall" | "land" | "crash" | "rung" | "cheer";

export class Player {
  x = 0;
  y = 0;
  dir: 1 | -1 = 1;
  floor = 0;
  mode: "ground" | "air" | "climb" = "ground";
  /** True while the keyboard is driving. */
  manual = false;
  /** Position of the object he is standing next to, if any. */
  curious: number | null = null;
  /** Seconds left of waving (first floor) or celebrating (last floor). */
  private party = 2.6;
  private vx = 0;
  private vy = 0;
  private clock = 0;
  private stride = 0;
  private landed = 0;
  private ducking = false;
  /** Seconds spent out of sight while the page waits on another floor. */
  private lost = 0;
  private celebrated = false;
  private falling = false;
  /** What happened during the last update. */
  readonly moments: Moment[] = [];

  constructor(
    private view: View,
    private floors: Floor[],
  ) {
    this.place({ floor: 0, x: floors[0].spawn });
  }

  private get still() {
    return this.mode === "ground" && Math.abs(this.vx) <= 5;
  }

  ground(floor: number) {
    return (floor + 1) * this.view.H - SLAB;
  }

  place(goal: Goal) {
    this.floor = goal.floor;
    this.x = goal.x;
    this.y = this.ground(goal.floor);
    this.vx = this.vy = 0;
    this.mode = "ground";
  }

  /** Catches up while nobody can see him: in through the ceiling, or up out of the hole. */
  private catchUp(floor: number) {
    this.lost = 0;
    const from = this.floors[floor + 1];
    if (floor < this.floor && from) {
      this.floor = floor + 1;
      this.y = this.ground(floor) + 64;
      return this.grab(from.ladderUp!);
    }
    this.floor = floor;
    this.x = this.floors[floor].spawn;
    this.y = floor * this.view.H;
    this.vx = this.vy = 0;
    this.mode = "air";
  }

  /** Height of the surface under x, or null over a hole. */
  private surface(floor: number, x: number): number | null {
    const f = this.floors[floor];
    if (f.hole && x > f.hole[0] + 5 && x < f.hole[1] - 5) return null;
    if (!f.obstacle) return this.ground(floor);
    const [a, b] = f.obstacle.span;
    return this.ground(floor) - (x > a - 5 && x < b + 5 ? f.obstacle.height : 0);
  }

  private launch(vy: number, landingX: number, moment: Moment = "jump") {
    this.moments.push(moment);
    this.vy = -vy;
    this.vx = ((landingX - this.x) * GRAVITY) / (2 * vy);
    this.mode = "air";
  }

  update(dt: number, goal: Goal, keys: Keys, camera: number) {
    this.moments.length = 0;
    this.clock += dt;
    this.landed = Math.max(0, this.landed - dt);
    this.party = Math.max(0, this.party - dt);
    const last = this.floors.length - 1;
    const arrived = this.floor === last && this.mode === "ground" && goal.floor === last;
    if (!arrived) this.celebrated = false;
    else if (!this.celebrated && this.vx === 0 && Math.abs(this.x - this.floors[last].end) < 24) {
      this.celebrated = true;
      this.moments.push("cheer");
      this.party = 4;
    }
    if (this.curious !== null && this.still) this.dir = this.curious < this.x ? -1 : 1;
    const top = camera * this.view.H;
    const hidden = this.y < top - 2 || this.y > top + this.view.H + FRAME.feet;
    this.lost = hidden && !this.manual ? this.lost + dt : 0;
    if (this.lost > 0.3) this.catchUp(goal.floor);
    // Small fixed steps keep jumps identical at any frame rate.
    for (let left = dt; left > 0; left -= 1 / 120) this.step(Math.min(left, 1 / 120), goal, keys);
  }

  private step(dt: number, goal: Goal, keys: Keys) {
    this.ducking = false;
    if (this.mode === "climb") return this.climb(dt, goal, keys);
    if (this.mode === "ground") {
      if (this.manual) this.drive(keys);
      else this.follow(dt, goal);
    } else if (this.manual) {
      const push = Number(keys.right) - Number(keys.left);
      if (push) this.vx = push * WALK;
      keys.jump = false;
    }
    // Grabbing the ladder above switches the mode, and gravity must not undo it.
    if ((this.mode as string) !== "climb") this.move(dt);
  }

  private drive(keys: Keys) {
    const push = Number(keys.right) - Number(keys.left);
    this.vx = push * WALK;
    this.ducking = keys.down && !push;
    const ladder = this.floors[this.floor].ladderUp;
    if (keys.up && ladder !== undefined && Math.abs(this.x - ladder) < 14) {
      keys.jump = false;
      return this.grab(ladder);
    }
    if (keys.jump) {
      this.moments.push("jump");
      this.vy = -JUMP;
      this.mode = "air";
      keys.jump = false;
    }
  }

  private follow(dt: number, goal: Goal) {
    const f = this.floors[this.floor];
    const down = goal.floor > this.floor && f.hole;
    const up = goal.floor < this.floor && f.ladderUp !== undefined;
    let target = goal.x;
    if (down) target = (f.hole![0] + f.hole![1]) / 2;
    else if (up) target = f.ladderUp!;

    const [a, b] = f.obstacle?.span ?? [NaN, NaN]; // NaN fails every check below
    if (target > a - 14 && target < b + 14) target = target > (a + b) / 2 ? b + 14 : a - 14;

    const gap = target - this.x;
    if (Math.abs(gap) < 1.5) {
      this.vx = 0;
      if (up) this.grab(target);
      return;
    }
    const dir = gap > 0 ? 1 : -1;
    const hurry = goal.floor !== this.floor ? 260 : 0;
    const speed = Math.max(hurry, Math.min(190, Math.max(60, Math.abs(gap) * 2.4)));
    this.vx = dir * Math.min(speed, Math.abs(gap) / dt);

    // Not going down, but the hole is in the way: jump over it.
    if (f.hole && !down) {
      const [close, past] = dir > 0 ? f.hole : [f.hole[1], f.hole[0]];
      const lip = (close - this.x) * dir;
      if (lip > -5 && lip < 10 && (target - past) * dir > 0) return this.launch(215, past + dir * 4);
    }

    const near = dir > 0 ? a : b;
    const far = dir > 0 ? b : a;
    const toEdge = (near - this.x) * dir;
    if (toEdge > 0 && toEdge < 14 && (target - far) * dir > 0)
      return this.launch(Math.sqrt(2 * GRAVITY * (f.obstacle!.height + 15)), far + dir * 13);

    if (down) {
      const lip = dir > 0 ? f.hole![0] : f.hole![1];
      if ((lip - this.x) * dir < 8) this.launch(170, target, "hop");
    }
  }

  private grab(x: number) {
    this.x = x;
    this.vx = this.vy = 0;
    this.dir = 1;
    this.falling = false;
    this.mode = "climb";
  }

  private climb(dt: number, goal: Goal, keys: Keys) {
    const goingUp = this.manual ? keys.up : goal.floor < this.floor;
    if (keys.up) keys.jump = false;
    if (this.manual ? keys.left || keys.right || keys.jump : goal.floor >= this.floor) {
      this.mode = "air";
      return;
    }
    if (this.manual && keys.down && !goingUp) {
      this.y = Math.min(this.ground(this.floor), this.y + CLIMB * dt);
      this.cover(CLIMB * dt, 18, "rung");
      if (this.y === this.ground(this.floor)) this.mode = "ground";
      return;
    }
    if (!goingUp) return;
    const speed = this.manual ? CLIMB : 190;
    this.y -= speed * dt;
    this.cover(speed * dt, 18, "rung");
    const above = this.floor - 1;
    if (this.y > this.ground(above)) return;
    // Hop off the ladder onto the side nearest the middle of the floor.
    const [a, b] = this.floors[above].hole!;
    this.floor = above;
    this.y = this.ground(above) - 1;
    this.launch(150, (a + b) / 2 > this.view.W / 2 ? a - 14 : b + 14, "hop");
  }

  /** Adds to the distance covered, which moves his legs. Every `length` of it makes a sound. */
  private cover(distance: number, length: number, moment: Moment) {
    const before = Math.floor(this.stride / length);
    this.stride += distance;
    if (Math.floor(this.stride / length) !== before) this.moments.push(moment);
  }

  private move(dt: number) {
    if (Math.abs(this.vx) > 1) this.dir = this.vx > 0 ? 1 : -1;
    let next = Math.max(12, Math.min(this.view.W - 12, this.x + this.vx * dt));

    // Inside a shaft the walls hold him.
    const depth = this.floors.findIndex((f, i) => f.hole && this.y > this.ground(i) + 1 && this.y <= (i + 1) * this.view.H + 8);
    if (depth >= 0) {
      const [a, b] = this.floors[depth].hole!;
      next = Math.max(a + 10, Math.min(b - 10, next));
    }

    const below = Math.min(
      this.floors.length - 1,
      Math.max(0, Math.ceil((this.y - this.ground(0) - 0.01) / this.view.H)),
    );
    const wall = this.surface(below, next);
    if (wall !== null && this.y > wall + 1 && depth < 0) next = this.x;
    // A foot comes down twice in every six running drawings.
    if (this.mode === "ground") this.cover(Math.abs(next - this.x), 33, "step");
    else this.stride += Math.abs(next - this.x);
    this.x = next;

    const surface = this.surface(below, this.x);
    if (this.mode === "ground") {
      if (surface === null || surface > this.y + 1) {
        this.mode = "air";
        this.vy = 0;
      } else this.y = surface;
      return;
    }
    if (depth >= 0 && this.vy > 0 && !this.falling) {
      this.falling = true;
      this.moments.push("fall");
    }
    const before = this.y;
    this.vy = Math.min(420, this.vy + GRAVITY * dt);
    this.y += this.vy * dt;
    if (surface !== null && this.vy >= 0 && before <= surface + 1 && this.y >= surface) {
      this.landed = this.vy > 260 ? 0.14 : 0;
      if (this.vy > 60) this.moments.push(this.vy > 330 ? "crash" : "land");
      this.falling = false;
      this.y = surface;
      this.vx = this.vy = 0;
      this.mode = "ground";
    }
    this.floor = below;
    if (surface === null && this.y > this.ground(below)) this.floor = Math.min(below + 1, this.floors.length - 1);
  }

  frame(): number {
    if (this.mode === "climb") return FRAMES.climb + (Math.floor(this.stride / 9) % 2);
    if (this.mode === "air")
      return this.vy < 40 ? FRAMES.rise : FRAMES.fall;
    if (Math.abs(this.vx) > 5) return FRAMES.run + (Math.floor(this.stride / 11) % 6);
    if (this.landed > 0 || this.ducking) return FRAMES.crouch;
    const beat = this.clock % 3.6;
    if (this.party > 0) {
      const step = Math.floor(this.clock * 5);
      return FRAMES.cheer + (this.celebrated ? 2 + (step % 2) : step % 2);
    }
    if (this.curious !== null) return FRAMES.think + (beat > 3.3 ? 1 : 0);
    return beat > 3.45 ? FRAMES.blink : FRAMES.idle + (Math.floor(beat / 0.6) % 2);
  }
}
