"use client";

import { useSyncExternalStore } from "react";
import { setSound, soundIsOn, watchSound } from "@/game/audio";

/** Always visible, so sound can be stopped at any moment. */
export default function SoundButton() {
  const on = useSyncExternalStore(watchSound, soundIsOn, () => false);
  return (
    <button
      type="button"
      aria-label="Sound"
      aria-pressed={on}
      title={on ? "Turn sound off" : "Turn sound on"}
      onClick={() => setSound(!on)}
      className={`flex h-10 items-center gap-2 border-2 border-primary px-2 font-bold hover:bg-accent-highlight focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary ${on ? "bg-accent-highlight" : "bg-surface"}`}
    >
      <svg viewBox="0 0 14 12" aria-hidden="true" className="h-5 w-6 shrink-0 fill-current [shape-rendering:crispEdges]">
        <path d="M0 4h3v4H0zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z" />
        {on ? <path d="M8 4h1v4H8zM10 2h1v1h-1zM11 3h1v6h-1zM10 9h1v1h-1z" /> : <path d="M8 4h1v1H8zM9 5h1v2H9zM10 4h1v1h-1zM8 7h1v1H8zM10 7h1v1h-1z" />}
      </svg>
      <span className="hidden whitespace-nowrap sm:inline lg:hidden xl:inline">Sound {on ? "on" : "off"}</span>
    </button>
  );
}
