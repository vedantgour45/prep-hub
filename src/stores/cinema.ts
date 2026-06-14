import { create } from 'zustand';
import { stopNarration } from '../lib/narration';

/** Global "cinematic" preferences shared by every visualizer. Sound + narration
 *  persist; speed is per-session. Toggles live here so StepControls can expose
 *  them without threading props through all ~100 visualizers. */

export type Speed = 0.75 | 1 | 1.5;

const SOUND_KEY = 'prephub-sound';
const NARRATE_KEY = 'prephub-narrate';

function read(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v === '1';
  } catch {
    return fallback;
  }
}

function write(key: string, v: boolean) {
  try {
    localStorage.setItem(key, v ? '1' : '0');
  } catch {
    /* private mode - just won't persist */
  }
}

interface CinemaState {
  sound: boolean;
  narrate: boolean;
  speed: Speed;
  setSound: (v: boolean) => void;
  setNarrate: (v: boolean) => void;
  cycleSpeed: () => void;
}

export const useCinema = create<CinemaState>((set) => ({
  // Sound on by default (it only ever plays after a user gesture, so the page
  // never makes noise on load); narration is opt-in since voice is intrusive.
  sound: read(SOUND_KEY, true),
  narrate: read(NARRATE_KEY, false),
  speed: 1,
  setSound: (v) => {
    write(SOUND_KEY, v);
    set({ sound: v });
  },
  setNarrate: (v) => {
    write(NARRATE_KEY, v);
    if (!v) stopNarration();
    set({ narrate: v });
  },
  cycleSpeed: () =>
    set((s) => ({ speed: s.speed === 0.75 ? 1 : s.speed === 1 ? 1.5 : 0.75 })),
}));
