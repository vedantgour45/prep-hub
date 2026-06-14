/**
 * Narration coordinator. The caption text lives in <Caption/> but the step
 * pointer lives in each visualizer (via useAutoPlay), so we bridge them through
 * a tiny module-level bus (safe: only one visualizer is mounted at a time).
 *
 * Narrated autoplay never cuts a line off: useAutoPlay registers an "advance"
 * handler instead of a timer, and the chain only advances when the spoken line
 * finishes (utterance.onend). <Caption/> speaks each new line; when autoplay
 * *starts*, useAutoPlay calls resumeNarration() to voice the current line so
 * the chain has something to wait on.
 *
 * Two safeguards:
 *  - a held reference to the active utterance (Chrome garbage-collects
 *    unreferenced utterances mid-speech, which makes onend never fire), and
 *  - a sequence token so a deliberately cancelled utterance's onend can't
 *    double-advance.
 */

export const speechSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window;

let advance: (() => void) | null = null;
let currentText = '';
let current: SpeechSynthesisUtterance | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

function clearTimer() {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}

// Estimate how long a line takes to speak (~13 chars/sec) so we can advance on
// time even in browsers where utterance.onend is unreliable - never early
// (estimate >= real), never a dead 18s wait.
function estimateMs(chars: number): number {
  return Math.min(16000, Math.max(1600, chars * 78)) + 500;
}

/** useAutoPlay: set while narrated autoplay should chain, else null. */
export function setNarrationAdvance(fn: (() => void) | null) {
  advance = fn;
}

/** Keep the coordinator's notion of the current line in sync (no speaking). */
export function setCaptionText(text: string) {
  currentText = text;
}

function clean(text: string): string {
  return text
    .replace(/[→✓✗•·…⚡`]/g, ' ')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{27BF}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function speak(text: string) {
  if (!speechSupported) {
    advance?.();
    return;
  }
  const c = clean(text);
  const mySeq = (seq += 1);
  clearTimer();
  try {
    window.speechSynthesis.cancel(); // previous line's onend is now stale via seq
  } catch {
    /* ignore */
  }
  // Symbol-only line: nothing to say, advance after a short beat.
  if (!c) {
    timer = setTimeout(() => {
      if (mySeq === seq) advance?.();
    }, 600);
    return;
  }
  const goOnce = () => {
    if (mySeq !== seq) return;
    clearTimer();
    if (current) current = null;
    advance?.();
  };
  // Pace by estimated speech length; onend advances sooner if it fires.
  timer = setTimeout(goOnce, estimateMs(c.length));
  try {
    const u = new SpeechSynthesisUtterance(c);
    u.rate = 1.03;
    current = u; // hold a reference so onend reliably fires
    u.onend = goOnce;
    u.onerror = goOnce;
    window.speechSynthesis.speak(u);
  } catch {
    /* the estimate timer above will still advance */
  }
}

/** Caption: speak a line on step change (and record it as current). */
export function speakCaption(text: string) {
  currentText = text;
  speak(text);
}

/** useAutoPlay: voice the current line when narrated autoplay begins. */
export function resumeNarration() {
  if (currentText) speak(currentText);
  else advance?.();
}

/** Cancel any current speech without advancing (pause / reset / unmount). */
export function stopNarration() {
  seq += 1;
  current = null;
  clearTimer();
  if (speechSupported) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* unsupported */
    }
  }
}
