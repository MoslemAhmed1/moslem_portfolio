// Plays the sounds. Off until the visitor asks for it, and browsers only allow it after a click, tap or key.
import { RATE, SOUNDS, type SoundName } from "./sounds";
import { isVoice, takeUrl, VOICE, type VoiceName } from "./voice";

const STORE = "sound";
const VOLUME = 0.8;
const listeners = new Set<() => void>();
const buffers = new Map<SoundName, AudioBuffer>();
const lastPlayed = new Map<SoundName | VoiceName, number>();
const clips: [VoiceName, Promise<ArrayBuffer>][] = [];
/** Recordings that are ready to play, by name. */
const takes = new Map<VoiceName, AudioBuffer[]>();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Everything the current floor plays, so leaving the floor can fade it out. */
let place: { name: SoundName; gain: GainNode } | null = null;

function remembered() {
  try {
    return window.localStorage.getItem(STORE) === "on";
  } catch {
    return false; // storage is blocked in some private windows
  }
}
let on = typeof window !== "undefined" && remembered();

const ready = () => on && ctx?.state === "running";

/** Connections can stall for many seconds, so each recording gets plenty of time and several tries. */
async function download(url: string, tries = 6): Promise<ArrayBuffer> {
  try {
    const reply = await fetch(url, { signal: AbortSignal.timeout(20000), priority: "low" });
    if (!reply.ok) throw new Error(`${reply.status} ${url}`);
    return await reply.arrayBuffer();
  } catch (error) {
    if (tries <= 1) throw error;
    await new Promise((r) => setTimeout(r, 1000));
    return download(url, tries - 1);
  }
}

/** Downloads his voice once. Runs shortly after the page has loaded, so it is ready before sound is turned on. */
function fetchVoice() {
  if (clips.length) return;
  for (const name of Object.keys(VOICE) as VoiceName[])
    for (let take = 1; take <= VOICE[name]; take++) clips.push([name, download(takeUrl(name, take))]);
  // The site works without them.
  clips.forEach(([, data]) => data.catch(() => {}));
}

/** Prepares the recordings for playing. Until one is ready, that sound is skipped. */
function loadVoice(to: AudioContext) {
  fetchVoice();
  for (const [name, data] of clips)
    data
      .then((bytes) => to.decodeAudioData(bytes))
      .then((b) => takes.set(name, [...(takes.get(name) ?? []), b]))
      .catch(() => {});
}

/** Must be called from a click, tap or key press. */
function wake() {
  if (!on || document.hidden) return;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = VOLUME;
    // Keeps several sounds at once from distorting.
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    loadVoice(ctx);
  }
  if (ctx.state !== "running") return ctx.resume();
}

const onHide = () => {
  if (document.hidden) ctx?.suspend();
  else wake();
};
const GESTURES = ["pointerdown", "pointerup", "keydown"] as const;

/** For React: tells the sound button when the setting changes. While it is on the page, sound can play. */
export function watchSound(changed: () => void) {
  if (!listeners.size) {
    GESTURES.forEach((g) => window.addEventListener(g, wake));
    document.addEventListener("visibilitychange", onHide);
    // After everything that is needed to see the page.
    const soon = () => setTimeout(fetchVoice, 1000);
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
  }
  listeners.add(changed);
  return () => {
    listeners.delete(changed);
    if (listeners.size) return;
    GESTURES.forEach((g) => window.removeEventListener(g, wake));
    document.removeEventListener("visibilitychange", onHide);
    ctx?.suspend();
  };
}

export const soundIsOn = () => on;

export function setSound(next: boolean) {
  on = next;
  try {
    window.localStorage.setItem(STORE, next ? "on" : "off");
  } catch {}
  listeners.forEach((l) => l());
  if (next) wake();
  else ctx?.suspend();
}

function buffer(name: SoundName) {
  let b = buffers.get(name);
  if (!b) {
    const samples = SOUNDS[name]();
    b = ctx!.createBuffer(1, samples.length, RATE);
    b.getChannelData(0).set(samples);
    buffers.set(name, b);
  }
  return b;
}

export interface PlayOptions {
  volume?: number;
  /** 1 is normal; higher is faster and higher. */
  rate?: number;
  /** Stays silent if the same sound played less than this many seconds ago. */
  gap?: number;
  /** Seconds to skip at the start. */
  from?: number;
  /** Belongs to the current floor, and fades when the visitor leaves it. */
  local?: boolean;
}

export function play(name: SoundName | VoiceName, { volume = 1, rate = 1, gap = 0, from = 0, local = false }: PlayOptions = {}) {
  if (!ready() || !ctx || !master) return;
  const now = ctx.currentTime;
  if (now - (lastPlayed.get(name) ?? -Infinity) < gap) return;
  const list = isVoice(name) ? (takes.get(name) ?? []) : [buffer(name)];
  const b = list[Math.floor(Math.random() * list.length)];
  if (!b || from >= b.duration) return;
  lastPlayed.set(name, now);
  const source = ctx.createBufferSource();
  source.buffer = b;
  source.playbackRate.value = rate;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(from ? 0 : volume, now);
  if (from) gain.gain.linearRampToValueAtTime(volume, now + 0.3);
  source.connect(gain).connect((local && place?.gain) || master);
  source.start(0, from);
}

/** Changes the background sound. `t` lines it up with the moving picture. Returns whether sound can be heard. */
export function setPlace(name: SoundName | null, t: number) {
  if (!ready() || !ctx || !master) return false;
  if (place?.name === name || (!place && !name)) return true;
  const now = ctx.currentTime;
  if (place) {
    const old = place.gain;
    old.gain.setTargetAtTime(0, now, 0.15);
    setTimeout(() => old.disconnect(), 1200);
    place = null;
  }
  if (!name) return true;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(1, now + 0.5);
  gain.connect(master);
  const b = buffer(name);
  const source = ctx.createBufferSource();
  source.buffer = b;
  source.loop = true;
  source.connect(gain);
  source.start(0, t % b.duration);
  place = { name, gain };
  return true;
}
