// What each floor sounds like, and when. Keyed by section id.
import type { SoundName } from "./sounds";

/** Seconds on the clock that all moving pictures and their sounds share. It starts with the metro train in the station. */
export const STILL = 5;
export const sceneTime = () => performance.now() / 1000 + STILL;

interface Cue {
  sound: SoundName;
  /** The moments it plays, within a pattern that repeats after `every` seconds. */
  at: number[];
  every: number;
  /** Long sound: a visitor who arrives in the middle hears the rest of it. */
  long?: boolean;
  volume?: number;
}

export interface Soundscape {
  /** Plays all the time, quietly. */
  background: SoundName;
  cues: Cue[];
}

/** The train's timetable. `liveMetro` draws the same one. */
export const METRO = { every: 18, stopped: 3, open: 3.6, close: 9.2, leaves: 10, gone: 13 };

export const SOUNDSCAPES: Record<string, Soundscape> = {
  welcome: {
    background: "wind",
    cues: [{ sound: "bird", at: [1.5, 2, 9.2, 14, 14.5, 15.1], every: 19 }],
  },
  about: {
    background: "night",
    // The laptop types 16 characters, 9 a second, then waits. `liveRoom` draws it.
    cues: [{ sound: "key", at: Array.from({ length: 16 }, (_, i) => (i + 1) / 9), every: 60 / 9 }],
  },
  experience: {
    background: "platform",
    cues: [
      { sound: "arrive", at: [0], every: METRO.every, long: true },
      { sound: "doorsOpen", at: [METRO.open], every: METRO.every },
      { sound: "chime", at: [METRO.close - 1], every: METRO.every },
      { sound: "doorsClose", at: [METRO.close], every: METRO.every },
      { sound: "depart", at: [METRO.leaves], every: METRO.every, long: true },
    ],
  },
  skills: { background: "bench", cues: [{ sound: "solder", at: [1, 4.5, 5.6], every: 11 }] },
  software: { background: "fans", cues: [{ sound: "blip", at: [2, 5.5, 6.25], every: 9 }] },
  hardware: { background: "board", cues: [{ sound: "signal", at: [1, 4, 5.5], every: 8 }] },
  contact: { background: "core", cues: [{ sound: "signal", at: [2.5], every: 6, volume: 0.7 }] },
};
