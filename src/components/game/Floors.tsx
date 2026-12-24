"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode, type RefObject } from "react";
import { ABOUT, BUTTON, HREFS, SECTIONS } from "@/components/game/content";
import PlayerSprite from "@/components/game/PlayerSprite";
import SceneCanvas from "@/components/game/SceneCanvas";
import SpotButton from "@/components/game/SpotButton";
import { goToSection, sectionAt, usePageScroll } from "@/components/game/usePageScroll";
import { profile } from "@/data/profile";
import { floorsFor, SLAB, viewFor, type View } from "@/game/world";

/** Labels start above this height, so he never stands in front of them. */
const HEAD = 56;

interface FloorsProps {
  main: RefObject<HTMLElement | null>;
  onOpen: (page: string) => void;
}

/** Laptops: every section is a full-screen floor, and he runs and falls through all of them. */
export default function Floors({ main, onOpen }: FloorsProps) {
  /** Null until the page has been measured. */
  const [view, setView] = useState<View | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = main.current;
    if (!el) return;
    let at = 0;
    const observer = new ResizeObserver(() => {
      const next = viewFor(el.clientWidth, el.clientHeight);
      at = sectionAt(el);
      setView((v) => (v && v.W === next.W && v.H === next.H && v.scale === next.scale ? v : next));
      // Stay on the same floor when the window changes size.
      requestAnimationFrame(() => {
        const section = el.querySelectorAll<HTMLElement>(":scope > section")[at];
        if (section) el.scrollTop = section.offsetTop;
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [main]);
  usePageScroll(main);

  const floors = useMemo(() => floorsFor(view?.W ?? 360), [view]);
  /** Whole art pixels, so a floor may be a few screen pixels taller than the window. */
  const tall = view ? view.H * view.scale : 0;

  const follow = useCallback(() => {
    const camera = main.current && tall ? main.current.scrollTop / tall : 0;
    return { camera, floor: Math.max(0, Math.min(SECTIONS.length - 1, Math.round(camera))) };
  }, [main, tall]);
  const drive = useCallback((floor: number) => main.current && goToSection(main.current, floor), [main]);
  const start = useCallback(() => setStarted(true), []);
  const show = useCallback(
    (id: string) => {
      const href = HREFS[id];
      if (href?.startsWith("mailto:")) window.location.href = href;
      else if (href) window.open(href, "_blank", "noopener");
      else {
        setSeen((ids) => (ids.includes(id) ? ids : [...ids, id]));
        onOpen(id);
      }
    },
    [onOpen],
  );

  const ground = view ? (view.H - SLAB) * view.scale : 0;
  const panels: Record<string, ReactNode> = {
    welcome: (
      <>
        <h1 id="welcome-title" className="font-pixel text-4xl leading-tight">{profile.name}</h1>
        <p className="mt-2 text-lg font-bold">{profile.role}</p>
        <p>{profile.study}</p>
        <p className="mt-3 text-sm font-bold">Scroll to visit each floor. To play, use ← → to run and Space or ↑ to jump. Holes and ladders lead to the other floors. Sound is off until you turn it on at the top.</p>
      </>
    ),
    about: <p>{ABOUT}</p>,
    experience: <p>Four stops so far, from my first traineeship to building software at Fawry.</p>,
    skills: <p>What I work with, on both sides of the bench.</p>,
    software: <p>Each machine runs one of my projects. Pathfinding has a maze you can try.</p>,
    hardware: <p>Down on the board itself. The GameBoy has a game of Pong you can play.</p>,
    contact: (
      <>
        <p>You made it to the core. I&apos;m open to software and hardware internships, so let&apos;s talk.</p>
        <p className="mt-2 break-all font-bold">{profile.email}</p>
        <button type="button" onClick={() => drive(0)} className={`${BUTTON} mt-3`}>Back to the rooftop</button>
      </>
    ),
  };

  return (
    <main
      ref={main}
      tabIndex={-1}
      className="relative h-dvh overflow-y-auto overflow-x-hidden outline-none [@media(pointer:coarse)]:snap-y [@media(pointer:coarse)]:snap-mandatory"
    >
      {SECTIONS.map((s, n) => {
        const floor = floors[n];
        const spots = Object.entries(s.spots);
        const xs = spots.map(([id]) => floor.spots[id].x).sort((a, b) => a - b);
        const gap = view && xs.length > 2 ? (xs[1] - xs[0]) * view.scale : Infinity;
        // Crowded labels are stacked in steps.
        const levels = gap < 140 ? Math.min(3, Math.ceil(118 / gap)) : 1;
        const ladderOnLeft = floor.ladderUp !== undefined && floor.ladderUp < (view?.W ?? 360) / 2;
        return (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-title`}
            className="relative snap-start snap-always overflow-hidden"
            style={{ height: tall || "100%" }}
          >
            {view && <SceneCanvas view={view} floor={floor} scene={s.scene} />}
            <div
              className={`absolute top-24 w-[27rem] border-4 border-primary bg-card p-6 text-primary [@media(max-height:760px)]:top-[4.5rem] [@media(max-height:760px)]:p-4 ${ladderOnLeft ? "right-10" : "left-10"}`}
            >
              {n > 0 && <h2 id={`${s.id}-title`} className="mb-2 font-pixel text-3xl">{s.title ?? s.name}</h2>}
              {panels[s.id]}
              {s.all && <button type="button" onClick={() => show(s.all!.page)} className={`${BUTTON} mt-3`}>{s.all.label}</button>}
            </div>
            {n === 0 && view && (
              <p
                className={`absolute z-20 w-[19rem] border-4 border-primary bg-card p-4 text-primary transition-opacity duration-200 ${started ? "invisible opacity-0" : ""}`}
                style={{ left: (floor.spawn + 21) * view.scale, top: ground - 62 * view.scale }}
              >
                <span aria-hidden="true" className="absolute -left-[11px] top-7 h-4 w-4 rotate-45 border-b-4 border-l-4 border-primary bg-card" />
                <strong>Hi, I&apos;m Moslem!</strong> I build software and hardware, from web backends and operating systems to
                processors and chips. Scroll down and come with me.
              </p>
            )}
            {view && spots.map(([id, { label, href }]) => {
              const spot = floor.spots[id];
              return (
                <SpotButton
                  key={id}
                  id={id}
                  label={label}
                  href={href}
                  centre={(spot.x + 0.5) * view.scale}
                  top={ground - (spot.up + spot.h) * view.scale}
                  width={spot.w * view.scale}
                  height={spot.h * view.scale}
                  raise={Math.max(0, HEAD - spot.up - spot.h) * view.scale + (xs.indexOf(spot.x) % levels) * 34}
                  short={levels > 1}
                  near={near === id}
                  calling={!seen.includes(id)}
                  onOpen={show}
                />
              );
            })}
          </section>
        );
      })}
      {view && <PlayerSprite view={view} floors={floors} follow={follow} onNear={setNear} onInteract={show} onFirstMove={start} onDrive={drive} />}
    </main>
  );
}
