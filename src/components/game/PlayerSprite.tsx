"use client";

import { useEffect, useRef, type RefObject } from "react";
import { FRAME, Player, type Goal, type Keys } from "@/game/player";
import { HOLD, SECTION, type Floor, type Spot, type View } from "@/game/world";

interface PlayerSpriteProps {
  view: View;
  floors: Floor[];
  scroller: RefObject<HTMLElement | null>;
  /** Called when the player starts or stops standing next to an object. */
  onNear: (spot: string | null) => void;
  onInteract: (spot: string) => void;
  /** Called once, when the player first leaves the starting point. */
  onFirstMove: () => void;
}

const KEYS: Record<string, keyof Keys> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  Space: "jump",
};
const REACH = 30;

export default function PlayerSprite({ view, floors, scroller, onNear, onInteract, onFirstMove }: PlayerSpriteProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const main = scroller.current;
    const sprite = ref.current;
    if (!main || !sprite) return;

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const player = new Player(view, floors);
    const keys: Keys = { left: false, right: false, up: false, jump: false };
    let lastTop = main.scrollTop;
    let direction = 1;
    let touching = false;
    let ownScrollUntil = 0;
    let idleAt = performance.now();
    let near: string | null = null;
    let moved = false;
    let raf = 0;
    let last = performance.now();

    const unit = () => main.clientHeight || 1;
    const position = () => {
      const s = main.scrollTop / unit();
      const section = Math.min(floors.length - 1, Math.floor(s / SECTION));
      const local = s - section * SECTION;
      return { section, local, pan: Math.max(0, local - HOLD) };
    };
    const goal = (): Goal => {
      const { section, local, pan } = position();
      const panning = pan > 0.04 && section < floors.length - 1;
      if (panning && direction > 0) return { floor: section + 1, x: floors[section + 1].spawn };
      const { spawn, end } = floors[section];
      return { floor: section, x: spawn + (end - spawn) * Math.min(1, local / (HOLD - 0.1)) };
    };
    const scrollTo = (units: number) => {
      ownScrollUntil = performance.now() + 1200;
      main.scrollTo({ top: units * unit(), behavior: calm.matches ? "auto" : "smooth" });
    };
    const release = () => {
      player.manual = false;
      keys.left = keys.right = keys.up = keys.jump = false;
    };

    const onScroll = () => {
      const top = main.scrollTop;
      if (top !== lastTop) direction = top > lastTop ? 1 : -1;
      lastTop = top;
      idleAt = performance.now();
      if (idleAt > ownScrollUntil) release();
    };
    const onUserScroll = () => {
      ownScrollUntil = 0;
      release();
    };
    const onTouch = (e: TouchEvent) => {
      touching = e.touches.length > 0;
      idleAt = performance.now();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      const target = e.target as HTMLElement;
      const onControl = target.closest("a, button, input, textarea, select") !== null;
      if (e.code === "KeyE" && near && !e.repeat && !onControl) return onInteract(near);
      const key = KEYS[e.code];
      if (!key || calm.matches) return;
      // Space and Up keep their normal page meaning until the player is being driven.
      const starts = key === "left" || key === "right";
      if (!starts && (!player.manual || onControl)) return;
      e.preventDefault();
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
      const { section, pan } = position();
      const camera = section + pan;
      const wanted = goal();

      if (calm.matches) player.place(wanted);
      else {
        const before = player.floor;
        player.update(dt, wanted, keys, camera);
        if (player.manual && player.floor !== before)
          scrollTo(player.floor * SECTION + (player.floor < before ? HOLD - 0.2 : 0));
        // Never leave the page resting between two floors.
        const resting = now - idleAt > 220 && now > ownScrollUntil && !touching;
        if (resting && !player.manual && pan > 0.01 && pan < 0.99)
          scrollTo(direction > 0 ? (section + 1) * SECTION : section * SECTION + HOLD - 0.05);
      }

      if (!moved && (player.floor > 0 || Math.abs(player.x - floors[0].spawn) > 3)) {
        moved = true;
        onFirstMove();
      }

      const spots = Object.entries(floors[player.floor].spots);
      const reach = ([, spot]: [string, Spot]) => Math.abs(spot.x - player.x);
      const closest = spots.sort((a, b) => reach(a) - reach(b))[0];
      const next = player.mode === "ground" && closest && reach(closest) < REACH ? closest[0] : null;
      player.curious = next ? closest[1].x : null;
      if (next !== near) onNear((near = next));

      const { scale } = view;
      const x = Math.round((player.x - FRAME.anchorX) * scale);
      const y = Math.round((player.y - FRAME.feet) * scale - camera * unit());
      sprite.style.transform = `translate3d(${x}px, ${y}px, 0) scaleX(${player.dir})`;
      const frame = calm.matches ? 0 : player.frame();
      sprite.style.backgroundPosition = `${-(frame % FRAME.cols) * FRAME.w * scale}px ${-Math.floor(frame / FRAME.cols) * FRAME.h * scale}px`;
      sprite.style.visibility = "visible";
    };

    const { section, pan } = position();
    if (section > 0 || pan > 0) player.place(goal());
    raf = requestAnimationFrame(tick);
    main.addEventListener("scroll", onScroll, { passive: true });
    main.addEventListener("wheel", onUserScroll, { passive: true });
    main.addEventListener("touchmove", onUserScroll, { passive: true });
    main.addEventListener("touchstart", onTouch, { passive: true });
    main.addEventListener("touchend", onTouch, { passive: true });
    main.addEventListener("touchcancel", onTouch, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", release);
    return () => {
      cancelAnimationFrame(raf);
      main.removeEventListener("scroll", onScroll);
      main.removeEventListener("wheel", onUserScroll);
      main.removeEventListener("touchmove", onUserScroll);
      main.removeEventListener("touchstart", onTouch);
      main.removeEventListener("touchend", onTouch);
      main.removeEventListener("touchcancel", onTouch);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", release);
    };
  }, [view, floors, scroller, onNear, onInteract, onFirstMove]);

  const { scale } = view;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-30 bg-no-repeat"
      style={{
        visibility: "hidden",
        width: FRAME.w * scale,
        height: FRAME.h * scale,
        backgroundImage: "url(/assets/game/player.webp)",
        backgroundSize: `${FRAME.w * FRAME.cols * scale}px ${FRAME.h * FRAME.rows * scale}px`,
        transformOrigin: `${FRAME.anchorX * scale}px 0`,
      }}
    />
  );
}
