"use client";

import { useEffect, useRef } from "react";
import { play } from "@/game/audio";
import { FRAME, Player, type Keys, type Moment } from "@/game/player";
import { PLAYER_IMAGE } from "@/game/sprite";
import type { Floor, Spot, View } from "@/game/world";

export interface Follow {
  /** Top of the visible area, in floors. */
  camera: number;
  /** The floor the visitor is looking at. */
  floor: number;
  /** Where he should wait on that floor. Left out, he walks to its end. */
  x?: number;
}

interface PlayerSpriteProps {
  view: View;
  floors: Floor[];
  /** Asked once per frame where the visitor is. `dt` is in seconds, `x` is where he is. */
  follow: (dt: number, x: number) => Follow;
  /** Called when the player leaves the starting point for the first time. */
  onFirstMove?: () => void;
  /** Called when the player starts or stops standing next to an object. */
  onNear?: (spot: string | null) => void;
  onInteract?: (spot: string) => void;
  /** Called when the visitor drives him onto another floor. Enables the keyboard. */
  onDrive?: (floor: number) => void;
}

const KEYS: Record<string, keyof Keys> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "jump",
};
const REACH = 30;
/** How footsteps sound on each floor: brick, wood, stone, concrete, metal, board, chip. */
const GROUND = [1, 0.8, 1.05, 0.92, 1.25, 1.1, 1.3];

/** His voice is used sparingly, and never twice at exactly the same pitch. */
function hear(moment: Moment, floor: number) {
  const vary = (by: number) => 1 + (Math.random() * 2 - 1) * by;
  const say = { rate: vary(0.05) };
  switch (moment) {
    case "step":
      return play("step", { rate: (GROUND[floor] ?? 1) * vary(0.08), volume: 0.7 });
    case "jump":
      play("leap");
      return play("hup", say);
    case "hop":
      return play("leap", { volume: 0.7 });
    case "fall":
      play("fall");
      return play("whoa", { ...say, gap: 6 });
    case "land":
      return play("land", { rate: vary(0.06) });
    case "crash":
      play("crash");
      return play("oof", { ...say, gap: 1.5 });
    case "rung":
      play("rung", { rate: vary(0.05) });
      return play("effort", { ...say, gap: 1.1 });
    case "cheer":
      return play("yeah", say);
  }
}

/**
 * Must sit inside the element that holds the floors, so that scrolling moves him
 * together with the scene and he can never lag behind it.
 */
export default function PlayerSprite({ view, floors, follow, onFirstMove, onNear, onInteract, onDrive }: PlayerSpriteProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sprite = ref.current;
    if (!sprite) return;

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const player = new Player(view, floors);
    const keys: Keys = { left: false, right: false, up: false, down: false, jump: false };
    let near: string | null = null;
    let moved = false;
    /** The visitor is moving between buttons with Tab, so Space must press them. */
    let tabbing = false;
    let raf = 0;
    let last = performance.now();
    let asked = follow(0, floors[0].spawn).floor;

    const release = () => {
      player.manual = false;
      keys.left = keys.right = keys.up = keys.down = keys.jump = false;
    };
    const onPointer = () => {
      tabbing = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Tab") tabbing = true;
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
      const onControl = e.target instanceof Element && e.target.closest("a, button") !== null;
      if (e.code === "KeyE" && near && !e.repeat && !onControl) return onInteract?.(near);
      const key = KEYS[e.code];
      if (!key || calm.matches) return;
      if (key === "jump" && onControl) {
        if (tabbing) return;
        // A button that was clicked earlier must not be pressed again by a jump.
        (document.activeElement as HTMLElement).blur();
      }
      // These keys never scroll the page. Only walking onto another floor does.
      e.preventDefault();
      // While he is still on his way to this floor he cannot be steered.
      if (!player.manual && player.floor !== asked) return;
      player.manual = true;
      if (key !== "jump") keys[key] = true;
      // Up climbs while held, but only a fresh press jumps.
      if ((key === "jump" || key === "up") && !e.repeat) keys.jump = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const key = KEYS[e.code];
      // A jump is cleared once it is used, so a very quick tap still counts.
      if (key && key !== "jump") keys[key] = false;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { camera, floor, x: stop } = follow(dt, player.x);
      if (floor !== asked) {
        asked = floor;
        // The visitor moved the page, so he follows again.
        if (floor !== player.floor) release();
      }
      const home = floor === 0 && !moved;
      const goal = { floor, x: stop ?? (home ? floors[0].spawn : floors[floor].end) };

      if (calm.matches) player.place(goal);
      else {
        const before = player.floor;
        player.update(dt, goal, keys, camera);
        if (player.manual && player.floor !== before) onDrive?.(player.floor);
        // Nothing is heard while he is out of sight.
        const top = camera * view.H;
        if (player.y > top && player.y - FRAME.feet < top + view.H) player.moments.forEach((m) => hear(m, player.floor));
      }

      if (!moved && (player.floor > 0 || Math.abs(player.x - floors[0].spawn) > 3)) {
        moved = true;
        onFirstMove?.();
      }

      const reach = ([, spot]: [string, Spot]) => Math.abs(spot.x - player.x);
      const closest = Object.entries(floors[player.floor].spots).sort((a, b) => reach(a) - reach(b))[0];
      const next = player.mode === "ground" && closest && reach(closest) < REACH ? closest[0] : null;
      player.curious = next ? closest[1].x : null;
      if (next !== near) onNear?.((near = next));

      const { scale } = view;
      const x = Math.round((player.x - FRAME.anchorX) * scale);
      const y = Math.round((player.y - FRAME.feet) * scale);
      sprite.style.transform = `translate3d(${x}px, ${y}px, 0) scaleX(${player.dir})`;
      const frame = calm.matches ? 0 : player.frame();
      sprite.style.backgroundPosition = `${-(frame % FRAME.cols) * FRAME.w * scale}px ${-Math.floor(frame / FRAME.cols) * FRAME.h * scale}px`;
      sprite.style.visibility = "visible";
    };

    if (asked > 0) player.place({ floor: asked, x: floors[asked].end });
    raf = requestAnimationFrame(tick);
    if (onDrive) {
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("pointerdown", onPointer);
      window.addEventListener("blur", release);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("blur", release);
    };
  }, [view, floors, follow, onFirstMove, onNear, onInteract, onDrive]);

  const { scale } = view;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-30 bg-no-repeat"
      style={{
        visibility: "hidden",
        width: FRAME.w * scale,
        height: FRAME.h * scale,
        backgroundImage: `url(${PLAYER_IMAGE})`,
        backgroundSize: `${FRAME.w * FRAME.cols * scale}px ${FRAME.h * FRAME.rows * scale}px`,
        transformOrigin: `${FRAME.anchorX * scale}px 0`,
      }}
    />
  );
}
