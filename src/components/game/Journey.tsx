"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BUTTON, PAGES, SECTIONS } from "@/components/game/content";
import Floors from "@/components/game/Floors";
import Reader from "@/components/game/Reader";
import { goToSection, sectionAt } from "@/components/game/usePageScroll";
import { profile } from "@/data/profile";

// Keep in step with the class on Reader below.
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
  /** Null on the server, where the readable version is sent. */
  const roomy = useSyncExternalStore<boolean | null>(watchSize, () => window.matchMedia(ROOMY).matches, () => null);

  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const onScroll = () => setCurrent(sectionAt(el));
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [roomy]);

  const show = useCallback((page: string) => {
    setOpen(page);
    dialog.current?.showModal();
  }, []);
  const go = (section: number) => main.current && goToSection(main.current, section);
  const page = open ? PAGES[open] : null;

  return (
    <div className="flex h-dvh flex-col">
      <header className={`${roomy ? "fixed inset-x-0 top-0" : "relative shrink-0"} z-40 flex h-14 items-center justify-between gap-3 border-b-4 border-primary bg-card px-4 text-primary sm:px-10`}>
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
            className="h-10 border-2 border-primary bg-surface px-2 text-base font-bold lg:hidden"
          >
            {SECTIONS.map((s, i) => <option key={s.id} value={i}>{s.name}</option>)}
          </select>
        </nav>
        <a href={profile.cv} target="_blank" rel="noreferrer" className="border-2 border-primary bg-accent-highlight px-3 py-1.5 font-bold hover:bg-surface focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary">
          View CV
        </a>
      </header>

      {roomy ? (
        <Floors main={main} onOpen={show} />
      ) : (
        <Reader
          main={main}
          current={current}
          onOpen={show}
          onGo={go}
          className={roomy === null ? "[@media(min-width:900px)_and_(min-height:500px)]:invisible" : ""}
        />
      )}

      <dialog
        ref={dialog}
        aria-labelledby="page-title"
        onClose={(e) => !e.currentTarget.open && setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(60rem,calc(100vw-2rem))] overscroll-contain border-4 border-primary bg-card p-0 text-primary backdrop:bg-base/70"
      >
        {page && (
          <div className="p-4 sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <h2 id="page-title" className="font-pixel text-2xl">{page.title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} className={BUTTON}>Close</button>
            </div>
            {page.content}
          </div>
        )}
      </dialog>
    </div>
  );
}
