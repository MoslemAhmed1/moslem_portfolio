"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { ABOUT, BUTTON, PAGES, QUIET, SECTIONS, Tags } from "@/components/game/content";
import PlayerSprite from "@/components/game/PlayerSprite";
import SceneCanvas from "@/components/game/SceneCanvas";
import SpotButton from "@/components/game/SpotButton";
import { goToSection, sectionAt } from "@/components/game/usePageScroll";
import { education, experiences } from "@/data/experience";
import { profile } from "@/data/profile";
import { hardwareProjects, softwareProjects } from "@/data/projects";
import { floorsFor, SLAB, type View } from "@/game/world";

type Option = "A" | "B" | "C";
const OPTIONS: Record<Option, string> = { A: "One by one", B: "Menu", C: "Sheet" };
const HEAD = 56;

/** Floors are wider than the phone, and the camera follows him along them. */
const viewOn = (width: number, height: number): View => {
  const scale = Math.max(2, Math.round(height / 240));
  return { W: Math.max(480, Math.ceil(width / scale)), H: Math.ceil(height / scale), scale };
};

interface Card {
  title: string;
  meta?: string;
  text?: string;
  tags?: string[];
}
const CARDS: Record<string, Card> = {
  laptop: { title: "What drives me", text: ABOUT },
  wardrobe: { title: education.degree, meta: `${education.organization} · ${education.period}`, text: education.summary },
  "software-skills": { title: "Software", tags: ["Java", "C#", "C++", "Python", "Spring Boot", "ASP.NET Core", "React", "PostgreSQL"] },
  "hardware-skills": { title: "Hardware", tags: ["Verilog", "VHDL", "FPGA", "RTL to GDS", "STM32", "ARM Assembly"] },
  tools: { title: "Tools", tags: ["Git", "GitHub", "Docker basics", "Swagger", "Linux"] },
  ...Object.fromEntries(experiences.map((e) => [e.id, { title: e.role, meta: `${e.organization} · ${e.period}`, text: e.summary }])),
  ...Object.fromEntries([...softwareProjects, ...hardwareProjects].map((p) => [p.id, { title: p.title, meta: p.period, text: p.summary }])),
};
const PLAYABLE: Record<string, string> = { gameboy: "Play Pong", pathfinding: "Try the maze" };
const COUNT: Record<string, string> = {
  about: "Read about me",
  experience: `See ${experiences.length} jobs`,
  skills: "See my skills",
  software: `See ${softwareProjects.length} projects`,
  hardware: `See ${hardwareProjects.length} projects`,
};

function sheetFor(section: string): ReactNode {
  if (section === "skills") return PAGES["all-skills"].content;
  const ids = Object.keys(SECTIONS.find((s) => s.id === section)!.spots);
  return (
    <ul className="space-y-6">
      {ids.map((id) => (
        <li key={id} className="border-b-4 border-primary/20 pb-6 last:border-0">
          <h3 className="mb-6 text-xl font-bold">{PAGES[id].title}</h3>
          {PAGES[id].content}
        </li>
      ))}
    </ul>
  );
}

export default function PhoneOptions() {
  const main = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cameraX = useRef<number | null>(null);
  const picked = useRef<{ option: Option; at: number[] }>({ option: "A", at: SECTIONS.map(() => 0) });
  const touch = useRef<[number, number] | null>(null);
  const [option, setOption] = useState<Option>("A");
  const [at, setAt] = useState<number[]>(() => SECTIONS.map(() => 0));
  const [view, setView] = useState<View | null>(null);
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState<{ title: string; content: ReactNode; sheet: boolean } | null>(null);

  useEffect(() => {
    picked.current = { option, at };
  }, [option, at]);

  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const next = viewOn(el.clientWidth, el.clientHeight);
      const section = sectionAt(el);
      setView((v) => (v && v.W === next.W && v.H === next.H && v.scale === next.scale ? v : next));
      requestAnimationFrame(() => {
        const s = el.querySelectorAll<HTMLElement>(":scope > section")[section];
        if (s) el.scrollTop = s.offsetTop;
      });
    });
    observer.observe(el);
    const onScroll = () => setCurrent(sectionAt(el));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  const floors = useMemo(() => floorsFor(view?.W ?? 480), [view]);
  const tall = view ? view.H * view.scale : 0;

  const follow = useCallback(
    (dt: number, x: number) => {
      const el = main.current;
      if (!el || !view) return { camera: 0, floor: 0 };
      const camera = tall ? el.scrollTop / tall : 0;
      const floor = Math.max(0, Math.min(SECTIONS.length - 1, Math.round(camera)));
      const seen = el.clientWidth / view.scale;
      const to = Math.max(0, Math.min(view.W - seen, x + 16 - seen / 2));
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      cameraX.current = cameraX.current === null || calm ? to : cameraX.current + (to - cameraX.current) * (1 - Math.exp(-dt * 6));
      if (strip.current) strip.current.style.transform = `translate3d(${-Math.round(cameraX.current * view.scale)}px, 0, 0)`;
      const id = picked.current.option === "A" && floor < 6 ? Object.keys(SECTIONS[floor].spots)[picked.current.at[floor]] : undefined;
      const spot = id ? floors[floor].spots[id] : undefined;
      return { camera, floor, x: spot && spot.x - Math.min(28, spot.w / 2 + 14) };
    },
    [tall, view, floors],
  );

  const go = (n: number) => main.current && goToSection(main.current, n);
  const show = (title: string, content: ReactNode, sheet = false) => {
    setOpen({ title, content, sheet });
    dialog.current?.showModal();
  };
  const openSpot = (id: string) => show(PAGES[id].title, PAGES[id].content);
  const pick = (section: number, index: number) => {
    const count = Object.keys(SECTIONS[section].spots).length;
    setAt((list) => list.map((v, i) => (i === section ? (index + count) % count : v)));
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current || option !== "A" || current === 0 || current === 6) return;
    const dx = e.changedTouches[0].clientX - touch.current[0];
    const dy = e.changedTouches[0].clientY - touch.current[1];
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) pick(current, at[current] + (dx < 0 ? 1 : -1));
  };

  const outside = { target: "_blank", rel: "noreferrer" };
  const panel = (n: number): ReactNode => {
    const s = SECTIONS[n];
    const ids = Object.keys(s.spots);
    const heading = <h2 className="font-pixel text-xl">{s.title ?? s.name}</h2>;
    if (n === 0)
      return (
        <>
          <h1 className="font-pixel text-2xl leading-tight">{profile.name}</h1>
          <p className="mt-1 font-bold">{profile.role}</p>
          <p className="text-sm">{profile.study}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => go(4)} className={`${BUTTON} !px-2 text-center`}>My projects</button>
            <button type="button" onClick={() => go(6)} className={`${QUIET} !px-2 text-center`}>Contact me</button>
          </div>
        </>
      );
    if (n === 6)
      return (
        <>
          {heading}
          <p className="mt-1">I&apos;m open to software and hardware internships.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center">
            <a href={`mailto:${profile.email}`} className={BUTTON}>Email me</a>
            <a href={profile.cv} {...outside} className={QUIET}>View CV</a>
            <a href={profile.linkedin} {...outside} className={QUIET}>LinkedIn</a>
            <a href={profile.github} {...outside} className={QUIET}>GitHub</a>
          </div>
        </>
      );
    if (option === "B")
      return (
        <>
          {heading}
          <ul className="mt-2">
            {ids.map((id) => (
              <li key={id} className="border-t-2 border-primary/25">
                <button type="button" onClick={() => openSpot(id)} className="flex min-h-11 w-full items-center justify-between gap-3 py-1 text-left font-bold leading-tight active:bg-accent-highlight">
                  <span>
                    {n === 2 ? experiences.find((e) => e.id === id)!.organization : CARDS[id].title}
                    {n === 2 && <span className="block text-sm font-normal">{CARDS[id].title}</span>}
                  </span>
                  <span aria-hidden="true" className="font-pixel text-lg">&gt;</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      );
    if (option === "C") return heading;
    const id = ids[at[n]];
    const card = CARDS[id];
    return (
      <div aria-live="polite">
        <h2 className="font-pixel text-sm">{s.title ?? s.name}</h2>
        <h3 className="mt-1 text-lg font-bold leading-tight">{card.title}</h3>
        {card.meta && <p className="text-sm">{card.meta}</p>}
        {card.text && <p className="mt-2 text-[0.95rem] leading-snug">{card.text}</p>}
        {card.tags && <div className="mt-2"><Tags items={card.tags} /></div>}
        <button type="button" onClick={() => openSpot(id)} className={`${BUTTON} mt-3`}>{PLAYABLE[id] ?? "More details"}</button>
      </div>
    );
  };

  const arrow = "flex h-12 w-14 items-center justify-center border-4 border-primary bg-accent-highlight font-pixel text-xl text-primary active:bg-surface";
  const ground = view ? (view.H - SLAB) * view.scale : 0;
  const slab = view ? SLAB * view.scale : 0;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b-4 border-primary bg-card px-3 text-primary">
        <span className="text-sm font-bold">Option</span>
        {(Object.keys(OPTIONS) as Option[]).map((o) => (
          <button key={o} type="button" aria-pressed={o === option} onClick={() => setOption(o)} className={`h-10 flex-1 border-2 border-primary px-1 text-sm font-bold ${o === option ? "bg-accent-highlight" : "bg-surface"}`}>
            {o} · {OPTIONS[o]}
          </button>
        ))}
      </header>

      <main
        ref={main}
        onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
        onTouchEnd={onTouchEnd}
        className="relative min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overflow-x-hidden overscroll-contain bg-base outline-none"
      >
        <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: tall * SECTIONS.length }}>
          <div ref={strip} className="relative" style={{ width: view ? view.W * view.scale : 0 }}>
            {view && SECTIONS.map((s, n) => (
              <div key={s.id} className="relative overflow-hidden" style={{ height: tall }}>
                <SceneCanvas view={view} floor={floors[n]} scene={s.scene} />
                {Object.entries(s.spots).map(([id, { label, href }], i) => {
                  const spot = floors[n].spots[id];
                  const place = { centre: (spot.x + 0.5) * view.scale, top: ground - (spot.up + spot.h) * view.scale, width: spot.w * view.scale, height: spot.h * view.scale };
                  if (option === "A" && n < 6)
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-label={label}
                        onClick={() => (at[n] === i ? openSpot(id) : pick(n, i))}
                        className={`absolute border-4 ${at[n] === i ? "border-accent-highlight" : "border-transparent"}`}
                        style={{ left: place.centre - place.width / 2, top: place.top, width: place.width, height: place.height }}
                      />
                    );
                  return <SpotButton key={id} id={id} label={label} href={href} {...place} raise={Math.max(0, HEAD - spot.up - spot.h) * view.scale} short near={false} calling={false} onOpen={openSpot} />;
                })}
              </div>
            ))}
            {view && <PlayerSprite view={view} floors={floors} follow={follow} />}
          </div>
        </div>

        {SECTIONS.map((s, n) => (
          <section key={s.id} id={s.id} className="pointer-events-none relative snap-start snap-always" style={{ height: tall || "100%" }}>
            <div className={`pointer-events-auto absolute left-3 top-3 border-4 border-primary bg-card p-3 text-primary ${option === "C" && n > 0 && n < 6 ? "" : "right-3 mx-auto max-w-md"}`}>{panel(n)}</div>
            {n === 0 && (
              <p className="absolute inset-x-0 bottom-0 flex items-center justify-center" style={{ height: slab }}>
                <span className="border-4 border-primary bg-card px-3 py-1 font-bold text-primary">Swipe up to go down</span>
              </p>
            )}
            {n > 0 && n < 6 && option !== "B" && (
              <div className="absolute inset-x-3 bottom-0 flex items-center justify-center gap-3" style={{ height: slab }}>
                {option === "A" ? (
                  <>
                    <button type="button" aria-label="Previous" onClick={() => pick(n, at[n] - 1)} className={`${arrow} pointer-events-auto`}>&lt;</button>
                    <span className="flex h-12 min-w-20 items-center justify-center border-4 border-primary bg-card font-pixel text-primary">{at[n] + 1} / {Object.keys(s.spots).length}</span>
                    <button type="button" aria-label="Next" onClick={() => pick(n, at[n] + 1)} className={`${arrow} pointer-events-auto`}>&gt;</button>
                  </>
                ) : (
                  <button type="button" onClick={() => show(s.title ?? s.name, sheetFor(s.id), true)} className="pointer-events-auto h-12 w-full max-w-md border-4 border-primary bg-accent-highlight font-bold text-primary active:bg-surface">
                    {COUNT[s.id]}
                  </button>
                )}
              </div>
            )}
          </section>
        ))}
      </main>

      <dialog
        ref={dialog}
        aria-labelledby="page-title"
        onClose={(e) => !e.currentTarget.open && setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className={`w-full overscroll-contain border-4 border-primary bg-card p-0 text-primary backdrop:bg-base/60 ${open?.sheet ? "mx-0 mb-0 mt-auto h-[82dvh] max-h-none max-w-none" : "m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-1.5rem)]"}`}
      >
        {open && (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-4 border-primary bg-card p-3">
              <h2 id="page-title" className="font-pixel text-lg leading-tight">{open.title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} className={BUTTON}>Close</button>
            </div>
            <div className="p-4 pt-7">{open.content}</div>
          </>
        )}
      </dialog>
    </div>
  );
}
