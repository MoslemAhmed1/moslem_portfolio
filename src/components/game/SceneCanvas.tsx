"use client";

import { useEffect, useRef } from "react";
import type { Ctx } from "@/game/pixels";
import type { Floor, View } from "@/game/world";

export interface Scene {
  draw: (c: Ctx, W: number, H: number, floor: Floor) => void;
  /** Moving parts, repainted a few times a second. `t` is in seconds. */
  live: (c: Ctx, W: number, H: number, floor: Floor, t: number) => void;
}

interface SceneCanvasProps {
  view: View;
  floor: Floor;
  scene: Scene;
}

const FRAME_MS = 80;
/** The moment shown when the visitor prefers no motion; the metro train is in the station. */
const STILL = 5;

export default function SceneCanvas({ view, floor, scene }: SceneCanvasProps) {
  const still = useRef<HTMLCanvasElement>(null);
  const moving = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const [a, b] = [still.current, moving.current];
    const [ca, cb] = [a?.getContext("2d"), b?.getContext("2d")];
    if (!a || !b || !ca || !cb) return;
    const { W, H } = view;
    a.width = b.width = W;
    a.height = b.height = H;
    let drawn = false;
    const draw = () => {
      if (drawn) return;
      drawn = true;
      scene.draw(ca, W, H, floor);
      paint(STILL);
    };

    const paint = (t: number) => {
      cb.clearRect(0, 0, W, H);
      scene.live(cb, W, H, floor, t);
    };

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = performance.now() - STILL * 1000;
    const update = () => {
      const run = visible && !document.hidden && !calm.matches;
      if (run && !timer) timer = setInterval(() => paint((performance.now() - start) / 1000), FRAME_MS);
      if (!run && timer) {
        clearInterval(timer);
        timer = undefined;
      }
      if (calm.matches && drawn) paint(STILL);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) draw();
      update();
    });
    observer.observe(b);
    // The floor on screen comes first; the others follow a moment later, before anyone scrolls to them.
    const later = setTimeout(draw, 200);
    document.addEventListener("visibilitychange", update);
    calm.addEventListener("change", update);
    return () => {
      clearInterval(timer);
      clearTimeout(later);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      calm.removeEventListener("change", update);
    };
  }, [view, floor, scene]);

  const style = { width: view.W * view.scale, height: view.H * view.scale };
  const className = "pointer-events-none absolute left-0 top-0 max-w-none [image-rendering:pixelated]";
  return (
    <>
      <canvas ref={still} aria-hidden="true" className={className} style={style} />
      <canvas ref={moving} aria-hidden="true" className={className} style={style} />
    </>
  );
}
