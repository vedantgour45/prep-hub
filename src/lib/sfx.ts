/**
 * Tiny Web Audio sound design for the visualizers - no asset files, all
 * synthesized. Three cues map to what just happened on a step:
 *   move    - a soft tick as an item travels
 *   resolve - a gentle two-note "ding" when something succeeds/settles
 *   error   - a low buzz when something is blocked/fails
 *
 * Browsers block audio until a user gesture, so callers must call unlockAudio()
 * from a click handler once; until then every cue is a silent no-op.
 */

let ctx: AudioContext | null = null;
let unlocked = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  return ctx;
}

/** Call from a user gesture (button click) to satisfy the autoplay policy. */
export function unlockAudio() {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  unlocked = true;
}

function blip(
  freqs: number[],
  dur: number,
  type: OscillatorType,
  peak: number,
) {
  const c = getCtx();
  if (!c || !unlocked) return;
  const now = c.currentTime;
  freqs.forEach((f, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.value = f;
    const start = now + i * 0.07;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  });
}

export const sfx = {
  /** soft tick - an item moved */
  move: () => blip([430], 0.08, 'sine', 0.04),
  /** rising two-note ding - something resolved/succeeded */
  resolve: () => blip([523.25, 783.99], 0.16, 'sine', 0.05),
  /** low buzz - blocked / failed */
  error: () => blip([146.83, 110], 0.2, 'triangle', 0.06),
};

export type SfxKind = keyof typeof sfx;
