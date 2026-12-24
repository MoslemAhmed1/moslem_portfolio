import { useEffect } from "react";
import { play, setPlace } from "@/game/audio";
import { sceneTime, SOUNDSCAPES } from "@/game/soundscape";

/** Plays the sounds of the section the visitor is looking at, in time with its moving parts. */
export function useSceneSound(section: string) {
  useEffect(() => {
    const scape = SOUNDSCAPES[section];
    // The pictures stand still for visitors who prefer no motion, so nothing arrives or opens.
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    /** Null when nothing could be heard a moment ago. */
    let last: number | null = null;
    const timer = setInterval(() => {
      const t = sceneTime();
      if (!setPlace(scape?.background ?? null, t)) return void (last = null);
      if (!calm.matches)
        for (const { sound, at, every, long, volume } of scape?.cues ?? [])
          for (const moment of at) {
            const since = (((t - moment) % every) + every) % every;
            if (last !== null && since <= t - last) play(sound, { volume, local: true });
            else if (last === null && long) play(sound, { volume, local: true, from: since });
          }
      last = t;
    }, 60);
    return () => clearInterval(timer);
  }, [section]);
}
