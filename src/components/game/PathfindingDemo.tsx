"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { play } from "@/game/audio";

const COLS = 31;
const ROWS = 17;
const CELL = 8;
const START = COLS + 1;
const GOAL = (ROWS - 2) * COLS + COLS - 2;

const ALGORITHMS = ["BFS", "Greedy", "A*"] as const;
type Algorithm = (typeof ALGORITHMS)[number];

const sides = (i: number) => [i - COLS, i + 1, i + COLS, i - 1];
const distance = (i: number) => Math.abs((i % COLS) - (GOAL % COLS)) + Math.abs(Math.floor(i / COLS) - Math.floor(GOAL / COLS));

/** Depth-first maze, with a few extra openings so there is more than one route. */
function maze(): boolean[] {
  const wall = new Array<boolean>(COLS * ROWS).fill(true);
  const stack = [START];
  wall[START] = false;
  while (stack.length) {
    const at = stack[stack.length - 1];
    const next = [-2 * COLS, 2, 2 * COLS, -2].filter((d) => {
      const n = at + d;
      const inRow = Math.abs(d) !== 2 || Math.floor(n / COLS) === Math.floor(at / COLS);
      return n > COLS && n < COLS * (ROWS - 1) && inRow && n % COLS > 0 && n % COLS < COLS - 1 && wall[n];
    });
    if (!next.length) {
      stack.pop();
      continue;
    }
    const d = next[Math.floor(Math.random() * next.length)];
    wall[at + d / 2] = wall[at + d] = false;
    stack.push(at + d);
  }
  for (let k = 0; k < 26; k++) {
    const i = (1 + Math.floor(Math.random() * (ROWS - 2))) * COLS + 1 + Math.floor(Math.random() * (COLS - 2));
    wall[i] = false;
  }
  return wall;
}

function search(wall: boolean[], algorithm: Algorithm) {
  const cost = new Map([[START, 0]]);
  const from = new Map<number, number>();
  const open = [START];
  const visited: number[] = [];
  const done = new Set<number>();
  const rank = (i: number) => (algorithm === "BFS" ? 0 : distance(i) + (algorithm === "A*" ? cost.get(i)! : 0));
  while (open.length) {
    let best = 0;
    for (let k = 1; k < open.length; k++) if (rank(open[k]) < rank(open[best])) best = k;
    const [at] = open.splice(best, 1);
    if (done.has(at)) continue;
    done.add(at);
    visited.push(at);
    if (at === GOAL) break;
    for (const n of sides(at)) {
      const price = cost.get(at)! + 1;
      if (wall[n] || price >= (cost.get(n) ?? Infinity)) continue;
      cost.set(n, price);
      from.set(n, at);
      open.push(n);
    }
  }
  const path: number[] = [];
  for (let i: number | undefined = GOAL; i !== undefined; i = from.get(i)) path.unshift(i);
  return { visited, path };
}

/** The visualizer's idea in miniature: pick an algorithm and watch it cross a maze. */
export default function PathfindingDemo() {
  const ref = useRef<HTMLCanvasElement>(null);
  const wall = useRef<boolean[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const [algorithm, setAlgorithm] = useState<Algorithm>("A*");
  const [result, setResult] = useState("");

  const run = useCallback((which: Algorithm, fresh: boolean) => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    clearInterval(timer.current);
    if (fresh || !wall.current.length) wall.current = maze();
    const paint = (i: number, color: string) => {
      c.fillStyle = color;
      c.fillRect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL - 1, CELL - 1);
    };
    c.fillStyle = "#2b2d42";
    c.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    wall.current.forEach((w, i) => paint(i, w ? "#3d405b" : "#f5ebe0"));
    const { visited, path } = search(wall.current, which);
    const steps: [number, string][] = [...visited.map((i) => [i, "#81b29a"] as [number, string]), ...path.map((i) => [i, "#f2cc8f"] as [number, string])];
    const ends = () => {
      paint(START, "#e07a5f");
      paint(GOAL, "#e07a5f");
    };
    const finish = () => {
      clearInterval(timer.current);
      setResult(`${which} looked at ${visited.length} cells and found a route of ${path.length - 1} steps.`);
    };
    ends();
    setResult(`${which} is searching…`);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      steps.forEach(([i, color]) => paint(i, color));
      ends();
      return finish();
    }
    let k = 0;
    timer.current = setInterval(() => {
      for (let n = 0; n < 2 && k < steps.length; n++, k++) paint(...steps[k]);
      ends();
      if (k < steps.length) return;
      finish();
      play("point");
    }, 24);
  }, []);

  useEffect(() => {
    const first = setTimeout(() => run("A*", true));
    return () => {
      clearTimeout(first);
      clearInterval(timer.current);
    };
  }, [run]);

  const button = "border-2 border-primary px-3 py-1 font-bold hover:bg-accent-highlight focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary";
  return (
    <figure>
      <canvas ref={ref} width={COLS * CELL} height={ROWS * CELL} role="img" aria-label="Maze being searched" className="w-full border-4 border-primary [image-rendering:pixelated]" />
      <figcaption>
        <div className="mt-3 flex flex-wrap gap-2">
          {ALGORITHMS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={a === algorithm}
              onClick={() => {
                setAlgorithm(a);
                run(a, false);
              }}
              className={`${button} ${a === algorithm ? "bg-accent-highlight" : "bg-surface"}`}
            >
              {a}
            </button>
          ))}
          <button type="button" onClick={() => run(algorithm, true)} className={`${button} bg-surface`}>New maze</button>
        </div>
        <p aria-live="polite" className="mt-2 min-h-[3rem] text-sm">{result}</p>
      </figcaption>
    </figure>
  );
}
