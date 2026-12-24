"use client";

import { useEffect, useRef } from "react";
import { play } from "@/game/audio";

const W = 160;
const H = 100;
const PADDLE = 22;

/** A small Pong in the console's colours. It plays itself until the visitor takes the left paddle. */
export default function PongDemo() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    let mine = false;
    let [left, right] = [H / 2, H / 2];
    let score = [0, 0];
    let ball = { x: W / 2, y: H / 2, vx: 62, vy: 34 };

    // Quiet while it plays by itself.
    const beep = (name: "paddle" | "wall" | "point" | "miss") => mine && play(name);
    const clamp = (y: number) => Math.max(PADDLE / 2, Math.min(H - PADDLE / 2, y));
    const serve = (dir: number) => (ball = { x: W / 2, y: 20 + Math.random() * 60, vx: 62 * dir, vy: Math.random() > 0.5 ? 34 : -34 });
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      left = clamp(((e.clientY - r.top) / r.height) * H);
      mine = true;
    };
    const key = (e: KeyboardEvent) => {
      if (e.code !== "ArrowUp" && e.code !== "ArrowDown") return;
      e.preventDefault();
      left = clamp(left + (e.code === "ArrowUp" ? -9 : 9));
      mine = true;
    };

    const draw = () => {
      c.fillStyle = "#4c5a3f";
      c.fillRect(0, 0, W, H);
      c.fillStyle = "#cfe0a0";
      for (let y = 2; y < H; y += 8) c.fillRect(W / 2 - 1, y, 2, 4);
      c.fillRect(5, Math.round(left - PADDLE / 2), 4, PADDLE);
      c.fillRect(W - 9, Math.round(right - PADDLE / 2), 4, PADDLE);
      c.fillRect(Math.round(ball.x) - 2, Math.round(ball.y) - 2, 4, 4);
      c.font = "10px monospace";
      c.fillText(String(score[0]), W / 2 - 18, 12);
      c.fillText(String(score[1]), W / 2 + 12, 12);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const chase = (y: number, speed: number) => clamp(y + Math.max(-speed * dt, Math.min(speed * dt, ball.y - y)));
      if (!mine) left = chase(left, ball.vx < 0 ? 60 : 15);
      right = chase(right, ball.vx > 0 ? 44 : 15);
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if ((ball.y < 2 && ball.vy < 0) || (ball.y > H - 2 && ball.vy > 0)) {
        ball.vy *= -1;
        beep("wall");
      }
      const hit = (paddle: number) => Math.abs(ball.y - paddle) < PADDLE / 2 + 2;
      if (ball.vx < 0 && ball.x < 11 && ball.x > 4 && hit(left)) {
        ball = { ...ball, vx: Math.min(120, -ball.vx * 1.05), vy: (ball.y - left) * 5 };
        beep("paddle");
      }
      if (ball.vx > 0 && ball.x > W - 11 && ball.x < W - 4 && hit(right)) {
        ball = { ...ball, vx: Math.max(-120, -ball.vx * 1.05), vy: (ball.y - right) * 5 };
        beep("paddle");
      }
      if (ball.x < -4) {
        score = [score[0], (score[1] + 1) % 10];
        serve(1);
        beep("miss");
      } else if (ball.x > W + 4) {
        score = [(score[0] + 1) % 10, score[1]];
        serve(-1);
        beep("point");
      }
      draw();
    };

    draw();
    // Without motion it waits for the visitor to start it.
    const begin = () => {
      canvas.removeEventListener("pointerdown", begin);
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    if (calm) canvas.addEventListener("pointerdown", begin);
    else begin();
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", move);
    canvas.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", begin);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <figure>
      <canvas
        ref={ref}
        width={W}
        height={H}
        tabIndex={0}
        aria-label="Pong. Move the left paddle with the pointer or the up and down arrow keys."
        className="w-full cursor-pointer touch-none border-4 border-primary [image-rendering:pixelated] focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary"
      />
      <figcaption className="mt-2 text-sm">Play the left paddle: move over the screen, or use ↑ and ↓. This is a browser remake; the original runs on the console.</figcaption>
    </figure>
  );
}
