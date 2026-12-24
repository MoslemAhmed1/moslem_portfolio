"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SECTIONS } from "@/components/game/content";
import PlayerSprite from "@/components/game/PlayerSprite";
import SceneCanvas from "@/components/game/SceneCanvas";
import { floorsFor, stageFor, type View } from "@/game/world";

/**
 * Phones: a small window onto the same seven floors. It has its own camera, which
 * glides to the floor of the section being read, so it never affects the scrolling.
 */
export default function Stage({ section, className }: { section: number; className: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const camera = useRef(section);
  const wanted = useRef(section);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    wanted.current = section;
  }, [section]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      const next = stageFor(el.clientWidth, el.clientHeight);
      setView((v) => (v && v.W === next.W && v.H === next.H && v.scale === next.scale ? v : next));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const floors = useMemo(() => floorsFor(view?.W ?? 250), [view]);
  const tall = view ? view.H * view.scale : 0;

  const follow = useCallback(
    (dt: number) => {
      const gap = wanted.current - camera.current;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      camera.current = calm || Math.abs(gap) < 0.003 ? wanted.current : camera.current + gap * (1 - Math.exp(-dt * 7));
      if (strip.current) strip.current.style.transform = `translate3d(0, ${-Math.round(camera.current * tall)}px, 0)`;
      return { camera: camera.current, floor: wanted.current };
    },
    [tall],
  );

  return (
    <div ref={frame} aria-hidden="true" className={`isolate overflow-hidden bg-base ${className}`}>
      <div ref={strip} className="relative">
        {view && SECTIONS.map((s, i) => (
          <div key={s.id} className="relative overflow-hidden" style={{ height: tall }}>
            <SceneCanvas view={view} floor={floors[i]} scene={s.scene} />
          </div>
        ))}
        {view && <PlayerSprite view={view} floors={floors} follow={follow} />}
      </div>
    </div>
  );
}
