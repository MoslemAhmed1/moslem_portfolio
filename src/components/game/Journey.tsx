"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BUTTON, PAGES, SECTIONS } from "@/components/game/content";
import Floors from "@/components/game/Floors";
import Phone from "@/components/game/Phone";
import SoundButton from "@/components/game/SoundButton";
import { goToSection, sectionAt } from "@/components/game/usePageScroll";
import { useSceneSound } from "@/components/game/useSceneSound";
import { profile } from "@/data/profile";
import { play } from "@/game/audio";

// Keep in step with the class on Phone below.
const ROOMY = "(min-width: 900px) and (min-height: 500px)";
const watchSize = (changed: () => void) => {
  const query = window.matchMedia(ROOMY);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

export default function Journey() {
  const main = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  /** Null on the server, where the phone layout is sent. */
  const roomy = useSyncExternalStore<boolean | null>(watchSize, () => window.matchMedia(ROOMY).matches, () => null);

  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const onScroll = () => setCurrent(sectionAt(el));
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [roomy]);

  useSceneSound(SECTIONS[current].id);

  const show = useCallback((page: string) => {
    play(page === "wardrobe" ? "wardrobe" : "open");
    setOpen(page);
    dialog.current?.showModal();
  }, []);
  const go = (section: number) => main.current && goToSection(main.current, section);
  const page = open ? PAGES[open] : null;

  return (
    <div className="flex h-dvh flex-col bg-sunset">
      <header className={`${roomy ? "fixed inset-x-0 top-0" : "relative shrink-0"} z-40 flex h-14 items-center justify-between gap-3 border-b-4 border-primary bg-card px-4 text-primary sm:px-10`}>
        <span className="hidden whitespace-nowrap font-pixel text-lg sm:block">{profile.name}</span>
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
            className="h-10 border-2 border-primary bg-surface px-2 text-base font-bold lg:hidden"
          >
            {SECTIONS.map((s, i) => <option key={s.id} value={i}>{s.name}</option>)}
          </select>
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <SoundButton />
          <a href={profile.cv} target="_blank" rel="noreferrer" className="whitespace-nowrap border-2 border-primary bg-accent-highlight px-3 py-1.5 font-bold hover:bg-surface focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary">
            View CV
          </a>
        </div>
      </header>

      {roomy ? (
        <Floors main={main} onOpen={show} />
      ) : (
        <Phone
          main={main}
          onOpen={show}
          className={roomy === null ? "[@media(min-width:900px)_and_(min-height:500px)]:invisible" : ""}
        />
      )}

      <dialog
        ref={dialog}
        aria-labelledby="page-title"
        onClose={(e) => {
          if (e.currentTarget.open) return;
          play("close");
          setOpen(null);
        }}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className={`overscroll-contain border-4 border-primary bg-card p-0 text-primary backdrop:bg-base/70 ${page?.sheet ? "mx-auto mb-0 mt-auto h-[84dvh] max-h-none w-full max-w-2xl" : "m-auto max-h-[calc(100dvh-2rem)] w-[min(60rem,calc(100vw-2rem))]"}`}
      >
        {page && (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b-4 border-primary bg-card px-4 py-3 sm:px-8">
              <h2 id="page-title" className="font-pixel text-xl leading-tight sm:text-2xl">{page.title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} className={BUTTON}>Close</button>
            </div>
            <div className="px-4 pb-6 pt-7 sm:px-8 sm:pb-8">{page.content}</div>
          </>
        )}
      </dialog>
    </div>
  );
}
