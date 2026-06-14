import type { MouseEvent } from 'react';

/**
 * Shared cursor-tilt + spotlight handlers used by every interactive card
 * (topics, visualizers, questions, landing path). Reads `e.currentTarget`,
 * so no ref is needed - just spread the result onto the element and pair it
 * with TILT_TRANSFORM on its inline style plus a spotlight overlay that reads
 * the --mx / --my custom properties.
 */
export function tiltHandlers(max = 7) {
  return {
    onMouseMove: (e: MouseEvent<HTMLElement>) => {
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', `${(0.5 - py) * max}deg`);
      el.style.setProperty('--ry', `${(px - 0.5) * max}deg`);
      el.style.setProperty('--mx', `${px * 100}%`);
      el.style.setProperty('--my', `${py * 100}%`);
    },
    onMouseLeave: (e: MouseEvent<HTMLElement>) => {
      const el = e.currentTarget;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    },
  };
}

/** Apply to the same element's `style.transform`. Lift via `hover:[--ty:-6px]`
 *  (or `group-hover:[--ty:-6px]`) so it composes with the tilt. */
export const TILT_TRANSFORM =
  'perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translateY(var(--ty,0px))';
