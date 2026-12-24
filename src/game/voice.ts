/** His voice: recordings in public/assets/game/voice, named hup-1.mp3, hup-2.mp3 and so on. The number is how many takes there are. */
export const VOICE = { hup: 3, oof: 3, whoa: 2, effort: 3, yeah: 1 };

export type VoiceName = keyof typeof VOICE;
export const isVoice = (name: string): name is VoiceName => name in VOICE;
export const takeUrl = (name: VoiceName, take: number) => `${process.env.NEXT_PUBLIC_BASE_PATH}/assets/game/voice/${name}-${take}.mp3`;
