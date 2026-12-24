import { useEffect, type RefObject } from "react";

/** The section that fills most of the visible area. */
export function sectionAt(main: HTMLElement) {
  const middle = main.scrollTop + main.clientHeight / 2;
  const sections = [...main.querySelectorAll<HTMLElement>(":scope > section")];
  return Math.max(0, sections.findLastIndex((s) => s.offsetTop <= middle));
}

export function goToSection(main: HTMLElement, index: number) {
  const section = main.querySelectorAll<HTMLElement>(":scope > section")[index];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (section) main.scrollTo({ top: section.offsetTop, behavior: calm ? "auto" : "smooth" });
}

/** How long one move between floors keeps the wheel busy. */
const MOVE_MS = 650;

/**
 * One turn of the wheel, one swipe on the trackpad or one press of Page Up or
 * Page Down moves one floor. The arrow keys and Space belong to the character.
 * Used where every section is exactly one screen tall. Touch screens use CSS
 * scroll snapping instead.
 */
export function usePageScroll(main: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const count = el.querySelectorAll(":scope > section").length;
    const touch = window.matchMedia("(pointer: coarse)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let target = sectionAt(el);
    let busyUntil = 0;
    let lastWheel = 0;
    let lastSize = 0;
    let rest = target;
    let holding = false;
    let settle: ReturnType<typeof setTimeout> | undefined;

    const move = (step: number) => {
      const now = performance.now();
      const from = now < busyUntil ? target : sectionAt(el);
      target = Math.max(0, Math.min(count - 1, from + step));
      busyUntil = now + MOVE_MS;
      goToSection(el, target);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const now = performance.now();
      const size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : 1);
      // A trackpad keeps sending ever smaller steps after a swipe; those are not a new one.
      const fresh = now - lastWheel > 120 || (size >= lastSize && size > 40);
      lastWheel = now;
      lastSize = size;
      if (now >= busyUntil && fresh && size > 3) move(Math.sign(e.deltaY));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (e.target instanceof Element && e.target.closest("select, input, textarea")) return;
      const onButton = e.target instanceof Element && e.target.closest("a, button") !== null;
      const steps: Record<string, number> = { PageDown: 1, PageUp: -1, Home: -count, End: count };
      // He stands still for visitors who prefer no motion, so there these keys move the page.
      if (calm.matches) {
        Object.assign(steps, { ArrowDown: 1, ArrowUp: -1 });
        if (!onButton) steps.Space = e.shiftKey ? -1 : 1;
      }
      const step = steps[e.code];
      if (!step) return;
      e.preventDefault();
      if (!e.repeat || performance.now() >= busyUntil) move(step);
    };

    // After the scrollbar is dragged, line up with a floor again.
    const lineUp = () => {
      if (touch.matches || holding) return;
      const tall = el.querySelector<HTMLElement>(":scope > section")!.offsetHeight;
      const at = el.scrollTop / tall;
      const next = Math.abs(at - rest) < 0.06 ? rest : at > rest ? Math.ceil(at - 0.06) : Math.floor(at + 0.06);
      rest = Math.max(0, Math.min(count - 1, next));
      if (Math.abs(at - rest) * tall > 6) goToSection(el, rest);
    };
    const onScroll = () => {
      clearTimeout(settle);
      settle = setTimeout(lineUp, 160);
    };
    const onHold = (e: PointerEvent) => {
      if (e.target === el) holding = true;
    };
    const onRelease = (e: PointerEvent) => {
      if (!holding || e.buttons) return;
      holding = false;
      onScroll();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointerdown", onHold);
    window.addEventListener("pointermove", onRelease);
    window.addEventListener("pointerup", onRelease);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(settle);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerdown", onHold);
      window.removeEventListener("pointermove", onRelease);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("keydown", onKey);
    };
  }, [main]);
}
