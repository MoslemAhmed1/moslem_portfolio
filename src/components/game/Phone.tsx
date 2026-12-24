"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject, type TouchEvent } from "react";
import { BUTTON, CARDS, QUIET, SECTIONS, Tags } from "@/components/game/content";
import PlayerSprite from "@/components/game/PlayerSprite";
import SceneCanvas from "@/components/game/SceneCanvas";
import SpotButton from "@/components/game/SpotButton";
import { goToSection, sectionAt } from "@/components/game/usePageScroll";
import { profile } from "@/data/profile";
import { floorsFor, phoneViewFor, SLAB, type View } from "@/game/world";

/** Labels start above this height, so he never stands in front of them. */
const HEAD = 56;
const LAST = SECTIONS.length - 1;
/** The objects a section steps through. The first and last floor have a fixed panel instead. */
const STEPS = SECTIONS.map((s, n) => (n > 0 && n < LAST ? Object.keys(s.spots) : []));
const OUTSIDE = { target: "_blank", rel: "noreferrer" };

const FOCUS = "focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary";
const CONTROL = `pointer-events-auto flex h-12 items-center justify-center border-4 border-primary bg-accent-highlight text-primary active:bg-surface ${FOCUS}`;

interface PhoneProps {
  main: RefObject<HTMLElement | null>;
  /** Adds classes while it is not yet known which layout fits. */
  className?: string;
  onOpen: (page: string) => void;
}

/**
 * Phones: every section is a full-screen floor that shows one object at a time.
 * Floors are wider than the screen, and the view follows him along them.
 */
export default function Phone({ main, className = "", onOpen }: PhoneProps) {
  const strip = useRef<HTMLDivElement>(null);
  const cameraX = useRef<number | null>(null);
  const touch = useRef<[number, number] | null>(null);
  /** Which object each section is showing. */
  const [at, setAt] = useState<number[]>(() => SECTIONS.map(() => 0));
  const shown = useRef(at);
  /** Null until the page has been measured. */
  const [view, setView] = useState<View | null>(null);
  /** Phone held sideways: the panel goes beside him instead of above him. */
  const [sideways, setSideways] = useState(false);

  useEffect(() => {
    shown.current = at;
  }, [at]);

  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const next = phoneViewFor(el.clientWidth, el.clientHeight);
      const section = sectionAt(el);
      setSideways(el.clientWidth > el.clientHeight * 1.2);
      setView((v) => (v && v.W === next.W && v.H === next.H && v.scale === next.scale ? v : next));
      // Stay on the same floor when the phone is turned.
      requestAnimationFrame(() => {
        const s = el.querySelectorAll<HTMLElement>(":scope > section")[section];
        if (s) el.scrollTop = s.offsetTop;
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [main]);

  const floors = useMemo(() => floorsFor(view?.W ?? 480), [view]);
  const tall = view ? view.H * view.scale : 0;
  const ground = view ? (view.H - SLAB) * view.scale : 0;
  const slab = view ? SLAB * view.scale : 0;

  /** Where the panel goes when the phone is sideways: the half he is not in. */
  const panelOnRight = useCallback(
    (n: number) => {
      const id = STEPS[n][at[n]];
      const x = id ? floors[n].spots[id].x : n === LAST ? floors[n].end : floors[n].spawn;
      return x < (view?.W ?? 480) / 2;
    },
    [at, floors, view],
  );
  const sides = useRef<boolean[]>([]);
  useEffect(() => {
    sides.current = SECTIONS.map((_, n) => panelOnRight(n));
  }, [panelOnRight]);

  const follow = useCallback(
    (dt: number, x: number) => {
      const el = main.current;
      if (!el || !view) return { camera: 0, floor: 0 };
      const camera = tall ? el.scrollTop / tall : 0;
      const floor = Math.max(0, Math.min(LAST, Math.round(camera)));

      // He stands left of the object, so the middle of the picture is a little to his right.
      const width = el.clientWidth / view.scale;
      const centre = sideways ? (sides.current[floor] ? 0.25 : 0.75) : 0.5;
      const to = Math.max(0, Math.min(view.W - width, x + 16 - width * centre));
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const from = cameraX.current;
      cameraX.current = from === null || calm ? to : from + (to - from) * (1 - Math.exp(-dt * 6));
      if (strip.current) strip.current.style.transform = `translate3d(${-Math.round(cameraX.current * view.scale)}px, 0, 0)`;

      const id = STEPS[floor][shown.current[floor]];
      const spot = id ? floors[floor].spots[id] : undefined;
      return { camera, floor, x: spot && spot.x - Math.min(28, spot.w / 2 + 14) };
    },
    [main, tall, view, floors, sideways],
  );

  const go = (id: string) => main.current && goToSection(main.current, SECTIONS.findIndex((s) => s.id === id));
  const pick = (n: number, index: number) => setAt((list) => list.map((v, i) => (i === n ? index : v)));
  const step = (n: number, by: number) => {
    const count = STEPS[n].length;
    if (count) setAt((list) => list.map((v, i) => (i === n ? (v + by + count) % count : v)));
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current || !main.current) return;
    const dx = e.changedTouches[0].clientX - touch.current[0];
    const dy = e.changedTouches[0].clientY - touch.current[1];
    const n = sectionAt(main.current);
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(n, dx < 0 ? 1 : -1);
  };

  const panel = (n: number) => {
    const s = SECTIONS[n];
    if (n === 0)
      return (
        <>
          <h1 id="welcome-title" className="font-pixel text-2xl leading-tight">{profile.name}</h1>
          <p className="mt-1 font-bold">{profile.role}</p>
          <p className="text-sm">{profile.study}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <button type="button" onClick={() => go("software")} className={`${BUTTON} !px-2`}>My projects</button>
            <button type="button" onClick={() => go("contact")} className={`${QUIET} !px-2`}>Contact me</button>
          </div>
        </>
      );
    if (n === LAST)
      return (
        <>
          <h2 id={`${s.id}-title`} className="font-pixel text-xl">{s.title ?? s.name}</h2>
          <p className="mt-1">I&apos;m open to software and hardware internships.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <a href={`mailto:${profile.email}`} className={`${BUTTON} !px-2`}>Email me</a>
            <a href={profile.cv} {...OUTSIDE} className={`${QUIET} !px-2`}>View CV</a>
            <a href={profile.linkedin} {...OUTSIDE} className={`${QUIET} !px-2`}>LinkedIn</a>
            <a href={profile.github} {...OUTSIDE} className={`${QUIET} !px-2`}>GitHub</a>
          </div>
        </>
      );
    const id = STEPS[n][at[n]];
    const card = CARDS[id];
    return (
      <>
        <h2 id={`${s.id}-title`} className="font-pixel text-sm">{s.title ?? s.name}</h2>
        <div aria-live="polite">
          <h3 className="mt-1 text-lg font-bold leading-tight">{card.title}</h3>
          {card.meta && <p className="text-sm">{card.meta}</p>}
          {card.text && <p className="mt-2 text-[0.95rem] leading-snug [@media(max-height:600px)]:mt-1 [@media(max-height:600px)]:text-sm [@media(max-height:600px)]:leading-tight">{card.text}</p>}
          {card.tags && <div className="mt-2"><Tags items={card.tags} /></div>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 [@media(max-height:600px)]:mt-2">
          <button type="button" onClick={() => onOpen(id)} className={card.play ? QUIET : BUTTON}>More details</button>
          {card.play && <button type="button" onClick={() => onOpen(card.play!.page)} className={BUTTON}>{card.play.label}</button>}
        </div>
      </>
    );
  };

  return (
    <main
      ref={main}
      tabIndex={-1}
      onTouchStart={(e) => {
        touch.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
      }}
      onTouchEnd={onTouchEnd}
      className={`relative min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overflow-x-hidden overscroll-contain bg-base outline-none ${className}`}
    >
      <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: tall * SECTIONS.length }}>
        <div ref={strip} className="relative" style={{ width: view ? view.W * view.scale : 0 }}>
          {view && SECTIONS.map((s, n) => (
            <div key={s.id} className="relative overflow-hidden" style={{ height: tall }}>
              <SceneCanvas view={view} floor={floors[n]} scene={s.scene} />
              {Object.entries(s.spots).map(([id, { label, href }], i) => {
                const spot = floors[n].spots[id];
                const centre = (spot.x + 0.5) * view.scale;
                const top = ground - (spot.up + spot.h) * view.scale;
                const width = spot.w * view.scale;
                const height = spot.h * view.scale;
                if (n === LAST)
                  return (
                    <SpotButton
                      key={id} id={id} label={label} href={href} centre={centre} top={top} width={width} height={height}
                      raise={Math.max(0, HEAD - spot.up - spot.h) * view.scale} short near={false} calling={false} onOpen={onOpen}
                    />
                  );
                // A shortcut for fingers; the arrows below do the same for everyone else.
                return (
                  <button
                    key={id}
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => (at[n] === i ? onOpen(id) : pick(n, i))}
                    className={`absolute border-4 ${at[n] === i ? "border-accent-highlight" : "border-transparent"}`}
                    style={{ left: centre - width / 2, top, width, height }}
                  />
                );
              })}
            </div>
          ))}
          {view && <PlayerSprite view={view} floors={floors} follow={follow} />}
        </div>
      </div>

      {SECTIONS.map((s, n) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="pointer-events-none relative snap-start snap-always" style={{ height: tall || "100%" }}>
          <div
            className={`pointer-events-auto absolute top-3 overflow-y-auto border-4 border-primary bg-card p-3 text-primary ${sideways ? `w-[46%] max-w-md ${panelOnRight(n) ? "right-3" : "left-3"}` : "inset-x-3 mx-auto max-w-md"}`}
            style={{ maxHeight: ground ? ground - 20 : undefined }}
          >
            {panel(n)}
          </div>
          <div className="absolute inset-x-3 bottom-0 flex items-center justify-center gap-2" style={{ height: slab }}>
            {n === 0 && <p className="border-4 border-primary bg-card px-3 py-1 font-bold text-primary">Swipe up to go down</p>}
            {STEPS[n].length > 0 && (
              <>
                <button type="button" aria-label="Previous" onClick={() => step(n, -1)} className={`${CONTROL} w-12 font-pixel text-xl`}>&lt;</button>
                <span className="flex h-12 min-w-16 items-center justify-center border-4 border-primary bg-card font-pixel text-primary">{at[n] + 1}/{STEPS[n].length}</span>
                <button type="button" aria-label="Next" onClick={() => step(n, 1)} className={`${CONTROL} w-12 font-pixel text-xl`}>&gt;</button>
                <button type="button" aria-label={`See all: ${s.title ?? s.name}`} onClick={() => onOpen(`sheet-${s.id}`)} className={`${CONTROL} px-4 font-bold`}>See all</button>
              </>
            )}
          </div>
        </section>
      ))}
    </main>
  );
}
