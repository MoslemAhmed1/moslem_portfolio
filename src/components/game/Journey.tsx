"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BUTTON, PAGES, SECTIONS } from "@/components/game/content";
import PlayerSprite from "@/components/game/PlayerSprite";
import SceneCanvas from "@/components/game/SceneCanvas";
import SpotButton from "@/components/game/SpotButton";
import { profile } from "@/data/profile";
import { floorsFor, SECTION, SLAB, viewFor, type View } from "@/game/world";

/** Labels start above this height, so he never stands in front of them. */
const HEAD = 56;
const HREFS = Object.fromEntries(SECTIONS.flatMap((s) => Object.entries(s.spots).map(([id, spot]) => [id, spot.href])));

export default function Journey() {
  const main = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  /** Null until the page has been measured. */
  const [view, setView] = useState<View | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const next = viewFor(el.clientWidth, el.clientHeight);
      setView((v) => (v && v.W === next.W && v.H === next.H && v.scale === next.scale ? v : next));
    });
    const onScroll = () => setCurrent(Math.min(SECTIONS.length - 1, Math.floor((el.scrollTop / el.clientHeight + 0.5) / SECTION)));
    observer.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  const floors = useMemo(() => floorsFor(view?.W ?? 360), [view]);

  const show = useCallback((id: string) => {
    const href = HREFS[id];
    if (href?.startsWith("mailto:")) window.location.href = href;
    else if (href) window.open(href, "_blank", "noopener");
    else {
      setOpen(id);
      setSeen((ids) => (ids.includes(id) ? ids : [...ids, id]));
      dialog.current?.showModal();
    }
  }, []);
  const start = useCallback(() => setStarted(true), []);
  const go = (section: number) => {
    const el = main.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollTo({ top: section * SECTION * el.clientHeight, behavior: calm ? "auto" : "smooth" });
  };

  // Canvas is rounded up to whole art pixels, so measure from its top, not the viewport bottom.
  const ground = view ? (view.H - SLAB) * view.scale : 0;
  // Tall enough for the whole greeting, even where he is small.
  const bubble = view && view.scale < 2 ? 190 : 62 * (view?.scale ?? 0);
  // A phone on its side: titles and labels only, there is no room for more.
  const low = view !== null && view.H * view.scale < 500;
  const page = open ? PAGES[open] : null;

  const panels: Record<string, ReactNode> = {
    welcome: (
      <>
        <h1 id="welcome-title" className="font-pixel text-3xl leading-tight sm:text-4xl [@media(max-height:500px)]:text-base">{profile.name}</h1>
        <div className="mt-2 text-lg font-bold [@media(max-height:500px)]:mt-0 [@media(max-height:500px)]:text-sm">{profile.role}</div>
        <p>{profile.study}</p>
        <p className="mt-3 hidden text-sm font-bold [@media(hover:hover)]:block">Scroll to move, or use ← → to run and Space to jump.</p>
      </>
    ),
    about: (
      <p>
        I like building things. When an idea comes to mind, I want to be able to make it real, whether that takes a
        backend service, ARM Assembly or a chip layout.
      </p>
    ),
    experience: <p>Four stops so far, from my first traineeship to building software at Fawry.</p>,
    skills: <p>What I work with, on both sides of the bench.</p>,
    software: <p>Each machine runs one of my projects. Pathfinding has a maze you can try.</p>,
    hardware: <p>Down on the board itself. The GameBoy has a game of Pong you can play.</p>,
    contact: (
      <>
        <p>You made it to the core. I&apos;m open to software and hardware internships, so let&apos;s talk.</p>
        <p className="mt-2 break-all font-bold">{profile.email}</p>
        <button type="button" onClick={() => go(0)} className={`${BUTTON} mt-3`}>Back to the rooftop</button>
      </>
    ),
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between gap-3 border-b-4 border-primary bg-card px-4 text-primary sm:px-10">
        <span className="hidden font-pixel text-lg sm:block">{profile.name}</span>
        <nav aria-label="Sections">
          <ul className="hidden gap-5 font-bold lg:flex">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={current === i ? "true" : undefined}
                  className={`border-b-4 pt-1 hover:border-accent-highlight focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary ${current === i ? "border-accent-primary" : "border-transparent"}`}
                >
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
          <select
            aria-label="Go to section"
            value={current}
            onChange={(e) => go(Number(e.target.value))}
            className="border-2 border-primary bg-surface px-2 py-1 font-bold lg:hidden"
          >
            {SECTIONS.map((s, i) => <option key={s.id} value={i}>{s.name}</option>)}
          </select>
        </nav>
        <a href={profile.cv} target="_blank" rel="noreferrer" className="border-2 border-primary bg-accent-highlight px-3 py-1 font-bold hover:bg-surface focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary">
          View CV
        </a>
      </header>

      <main ref={main} tabIndex={-1} className="relative h-dvh overflow-y-auto overflow-x-hidden bg-base outline-none">
        {SECTIONS.map((s, n) => {
          const floor = floors[n];
          const spots = Object.entries(s.spots);
          const xs = spots.map(([id]) => floor.spots[id].x).sort((a, b) => a - b);
          const gap = view && xs.length > 2 ? (xs[1] - xs[0]) * view.scale : Infinity;
          // Crowded labels are stacked in steps.
          const levels = gap < 140 ? Math.min(3, Math.ceil(118 / gap)) : 1;
          return (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} style={{ height: `${SECTION * 100}%` }}>
              <div className="sticky top-0 overflow-hidden" style={{ height: `${100 / SECTION}%` }}>
                {view && <SceneCanvas view={view} floor={floor} scene={s.scene} />}
                <div
                  className={`absolute left-4 right-4 top-20 border-4 border-primary bg-card p-5 text-primary sm:top-24 sm:w-[27rem] sm:p-6 [@media(max-height:760px)]:top-[4.5rem] [@media(max-height:760px)]:p-4 [@media(max-height:500px)]:w-72 [@media(max-height:500px)]:p-2 [@media(max-height:500px)]:text-xs [@media(max-height:500px)]:[&_p]:hidden ${floor.ladderUp !== undefined && floor.ladderUp < (view?.W ?? 360) / 2 ? "sm:left-auto sm:right-10" : "sm:left-10 sm:right-auto"}`}
                >
                  {n > 0 && <h2 id={`${s.id}-title`} className="mb-2 font-pixel text-2xl [@media(max-height:500px)]:text-base sm:text-3xl">{s.name === "About" ? "About me" : s.name}</h2>}
                  {panels[s.id]}
                  {s.all && <button type="button" onClick={() => show(s.all!.page)} className={`${BUTTON} mt-3 [@media(max-height:500px)]:px-2 [@media(max-height:500px)]:py-0`}>{s.all.label}</button>}
                </div>
                {n === 0 && view && (
                  <p
                    className={`absolute z-20 w-max max-w-[min(19rem,calc(100vw-7rem))] border-4 border-primary bg-card p-3 text-primary transition-opacity duration-200 sm:p-4 ${started ? "invisible opacity-0" : ""}`}
                    style={{ left: (floor.spawn + 21) * view.scale, top: ground - bubble }}
                  >
                    <span aria-hidden="true" className="absolute -left-[11px] h-4 w-4 rotate-45 border-b-4 border-l-4 border-primary bg-card" style={{ top: bubble - 55 * (view?.scale ?? 0) }} />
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
                      raise={(low ? 0 : Math.max(0, HEAD - spot.up - spot.h)) * view.scale + (xs.indexOf(spot.x) % levels) * 34}
                      short={low || levels > 1}
                      near={near === id}
                      calling={!seen.includes(id)}
                      onOpen={show}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      {view && <PlayerSprite view={view} floors={floors} scroller={main} onNear={setNear} onInteract={show} onFirstMove={start} />}

      <dialog
        ref={dialog}
        aria-labelledby="page-title"
        onClose={(e) => !e.currentTarget.open && setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(60rem,calc(100vw-2rem))] border-4 border-primary bg-card p-0 text-primary backdrop:bg-base/70"
      >
        {page && (
          <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <h2 id="page-title" className="font-pixel text-2xl">{page.title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} className={BUTTON}>Close</button>
            </div>
            {page.content}
          </div>
        )}
      </dialog>
    </>
  );
}
