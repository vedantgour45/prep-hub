/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useCinema } from '../../stores/cinema';
import { sfx, unlockAudio } from '../../lib/sfx';
import {
  resumeNarration,
  setCaptionText,
  setNarrationAdvance,
  speakCaption,
  speechSupported,
  stopNarration,
} from '../../lib/narration';

const PREFERS_REDUCED_MOTION =
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Classify a caption into a sound cue from its wording.
function captionCue(text: string): 'move' | 'resolve' | 'error' {
  const t = text.toLowerCase();
  if (/✗|\berror|blocked|reject|fail|bounce|danger|invalid|throw|stale|leak|thrash|\bmiss\b|overwrite/.test(t))
    return 'error';
  if (/✓|resolve|fulfil|success|\bdone\b|complete|committed|hydrat|\bhit\b|\bpass|cached|fresh|delivered/.test(t))
    return 'resolve';
  return 'move';
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('surface overflow-hidden', className)}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-[hsl(var(--border-soft))]">
        <span className="text-xs uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
          {title}
        </span>
        {action}
      </div>
      {children}
    </div>
  );
}

export function Caption({ step, text }: { step: number; text: string }) {
  const firstRender = useRef(true);

  // Sound + narration fire whenever the step (and its caption) changes. We read
  // the latest cinema prefs imperatively so toggling sound/narration never
  // replays a cue without a step change.
  useEffect(() => {
    setCaptionText(text); // keep the coordinator's current line in sync
    if (firstRender.current) {
      firstRender.current = false;
      return; // never make noise on initial mount / page load
    }
    const { sound, narrate } = useCinema.getState();
    if (sound) sfx[captionCue(text)]();
    if (narrate) speakCaption(text);
  }, [step, text]);

  // Stop any narration when the visualizer unmounts.
  useEffect(() => () => stopNarration(), []);

  return (
    <div className="surface p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-[hsl(var(--subtle-foreground))]">
        What just happened
      </p>
      {/* Keyed motion.p (no AnimatePresence mode="wait", which could freeze on
          the old line under rapid step changes) - remounts and animates in on
          every step so the caption always reflects the current step. */}
      <motion.p
        key={step}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mt-1 text-[14px] text-[hsl(var(--foreground))] leading-snug"
      >
        {text}
      </motion.p>
    </div>
  );
}

export function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = total === 0 ? 0 : (current / total) * 100;
  return (
    <div className="h-1 rounded-full bg-[hsl(var(--surface-muted))] overflow-hidden">
      <motion.div
        className="h-full bg-[hsl(var(--primary))]"
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.25 }}
      />
    </div>
  );
}

export function StepControls({
  step,
  totalSteps,
  playing,
  setStep,
  setPlaying,
  reset,
}: {
  step: number;
  totalSteps: number;
  playing: boolean;
  setStep: (updater: (s: number) => number) => void;
  setPlaying: (updater: (p: boolean) => boolean) => void;
  reset: () => void;
}) {
  const sound = useCinema((s) => s.sound);
  const narrate = useCinema((s) => s.narrate);
  const speed = useCinema((s) => s.speed);
  const setSound = useCinema((s) => s.setSound);
  const setNarrate = useCinema((s) => s.setNarrate);
  const cycleSpeed = useCinema((s) => s.cycleSpeed);

  const atEnd = step >= totalSteps;
  const divider = <span className="mx-0.5 h-5 w-px bg-[hsl(var(--border))]" />;

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-[hsl(var(--glass-edge))] bg-[hsl(var(--surface)/0.7)] p-1 backdrop-blur-[7px] shadow-(--shadow-glass)">
      <IconBtn
        onClick={() => {
          stopNarration();
          reset();
        }}
        aria-label="Reset"
        title="Reset"
      >
        <RotateCcw className="w-4 h-4" />
      </IconBtn>

      <button
        onClick={() => {
          unlockAudio();
          if (playing) stopNarration();
          if (atEnd && !playing) setStep(() => 0);
          setPlaying((p) => !p);
        }}
        aria-label={playing ? "Pause" : "Watch"}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium transition-colors",
          playing
            ? "bg-[hsl(var(--accent)/0.15)] text-[hsl(var(--accent))]"
            : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--surface-muted))] hover:text-[hsl(var(--foreground))]",
        )}
      >
        {playing ? (
          <>
            <Pause className="h-3.5 w-3.5" /> Pause
          </>
        ) : (
          <>
            <Play className="h-3.5 w-3.5" /> Watch
          </>
        )}
      </button>

      {divider}

      <button
        onClick={() => {
          unlockAudio();
          cycleSpeed();
        }}
        aria-label={`Playback speed ${speed}x`}
        title="Playback speed"
        className="inline-flex h-8 min-w-9 items-center justify-center rounded-[7px] px-1 font-mono text-[11px] font-semibold text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--surface-muted))] hover:text-[hsl(var(--foreground))]"
      >
        {speed}x
      </button>
      <IconBtn
        onClick={() => {
          unlockAudio();
          setSound(!sound);
        }}
        aria-label={sound ? "Mute sound" : "Enable sound"}
        title={sound ? "Sound on" : "Sound off"}
        className={sound ? "text-[hsl(var(--accent))]" : undefined}
      >
        {sound ? (
          <Volume2 className="w-4 h-4" />
        ) : (
          <VolumeX className="w-4 h-4" />
        )}
      </IconBtn>
      <IconBtn
        onClick={() => {
          unlockAudio();
          setNarrate(!narrate);
        }}
        aria-label={narrate ? "Turn off narration" : "Narrate"}
        title={narrate ? "Narration on" : "Narration off"}
        className={narrate ? "text-[hsl(var(--accent))]" : undefined}
      >
        {narrate ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
      </IconBtn>

      {divider}

      <div className="flex items-center">
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          aria-label="Step back"
          title="Step back"
          className="inline-flex h-8 items-center gap-1 rounded-l-[7px] bg-[hsl(var(--accent))] pl-2.5 pr-2 text-[12px] font-semibold text-white shadow-sm transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed border-r border-white/20"
        >
          <StepBack className="h-3.5 w-3.5" /> Back
        </button>
        <button
          onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
          disabled={atEnd || playing}
          aria-label="Step forward"
          title="Step forward"
          className="inline-flex h-8 items-center gap-1 rounded-r-[7px] bg-[hsl(var(--accent))] pl-2 pr-2.5 text-[12px] font-semibold text-white shadow-sm transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Step <StepForward className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function IconBtn({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center w-8 h-8 rounded-[7px]',
        'text-[hsl(var(--muted-foreground))]',
        'hover:bg-[hsl(var(--surface-muted))] hover:text-[hsl(var(--foreground))]',
        'disabled:opacity-30 disabled:cursor-not-allowed',
        'transition-colors',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function useAutoPlay(
  playing: boolean,
  step: number,
  totalSteps: number,
  setStep: React.Dispatch<React.SetStateAction<number>>,
  setPlaying: React.Dispatch<React.SetStateAction<boolean>>,
  /** Optional fixed override; otherwise paced by the cinema speed setting. */
  delayMs?: number,
) {
  const speed = useCinema((s) => s.speed);
  const narrate = useCinema((s) => s.narrate);
  const wasPlaying = useRef(false);
  useEffect(() => {
    if (!playing) {
      setNarrationAdvance(null);
      wasPlaying.current = false;
      return;
    }
    if (step >= totalSteps) {
      setPlaying(false);
      setNarrationAdvance(null);
      wasPlaying.current = false;
      return;
    }

    // Narrated autoplay: advancement is driven entirely by the narration
    // coordinator (speech end, or a length-based estimate as the safety net),
    // so a step never cuts narration off. On play-start we voice the current
    // line, since the step doesn't change and Caption wouldn't otherwise speak.
    if (narrate && speechSupported && delayMs === undefined) {
      setNarrationAdvance(() => setStep((s) => Math.min(totalSteps, s + 1)));
      if (!wasPlaying.current) resumeNarration();
      wasPlaying.current = true;
      return () => {
        setNarrationAdvance(null);
      };
    }

    // Plain timed autoplay.
    wasPlaying.current = true;
    setNarrationAdvance(null);
    const base = delayMs ?? (narrate ? 2600 : 1050);
    const t = setTimeout(() => setStep((s) => s + 1), base / speed);
    return () => clearTimeout(t);
  }, [playing, step, totalSteps, setStep, setPlaying, delayMs, speed, narrate]);
}

export function SourceView({
  lines,
  activeLine,
}: {
  lines: string[];
  /** 1-based line number, or null if no line is active. */
  activeLine: number | null;
}) {
  return (
    <pre className="text-[13px] font-mono p-4 overflow-x-auto">
      {lines.map((line, i) => {
        const lineNumber = i + 1;
        const active = activeLine === lineNumber;
        return (
          <div
            key={i}
            className={cn(
              'flex gap-3 -mx-2 px-2 rounded transition-colors',
              active && 'bg-[hsl(var(--primary-soft))]',
            )}
          >
            <span className="w-5 text-right text-[hsl(var(--subtle-foreground))] select-none">
              {lineNumber}
            </span>
            <code
              className={cn(
                'flex-1 whitespace-pre',
                active
                  ? 'text-[hsl(var(--primary))] font-medium'
                  : 'text-[hsl(var(--foreground))]',
              )}
            >
              {line || ' '}
            </code>
          </div>
        );
      })}
    </pre>
  );
}

export function ItemBucket({
  items,
  emptyText,
  tone = 'neutral',
}: {
  items: string[];
  emptyText: string;
  tone?: 'primary' | 'neutral' | 'success' | 'warning' | 'danger';
}) {
  const toneClasses: Record<NonNullable<typeof tone>, string> = {
    primary: 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]',
    neutral:
      'bg-[hsl(var(--surface-muted))] border border-[hsl(var(--border-soft))] text-[hsl(var(--foreground))]',
    success:
      'bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))] border border-[hsl(var(--success)/0.35)]',
    warning:
      'bg-[hsl(var(--warning)/0.12)] text-[hsl(var(--warning))] border border-[hsl(var(--warning)/0.35)]',
    danger:
      'bg-[hsl(var(--danger)/0.12)] text-[hsl(var(--danger))] border border-[hsl(var(--danger)/0.35)]',
  };
  return (
    <div className="flex flex-wrap gap-2 min-h-[40px] items-center">
      <AnimatePresence initial={false}>
        {items.map((m) => (
          <motion.span
            key={m}
            layout
            initial={{ opacity: 0, scale: 0.9, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, x: -8 }}
            transition={{ duration: 0.25 }}
            className={cn(
              'px-3 py-1.5 rounded-[7px] text-xs font-medium',
              toneClasses[tone],
            )}
          >
            {m}
          </motion.span>
        ))}
      </AnimatePresence>
      {items.length === 0 && (
        <span className="text-xs text-[hsl(var(--subtle-foreground))]">{emptyText}</span>
      )}
    </div>
  );
}

export function StackView({ items, emptyText }: { items: string[]; emptyText: string }) {
  return (
    <div className="p-4 min-h-[180px] flex flex-col-reverse gap-2">
      <AnimatePresence initial={false}>
        {items.map((c) => (
          <motion.div
            key={c}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] px-3 py-2 rounded-[7px] text-[13px] font-medium text-center"
          >
            {c}
          </motion.div>
        ))}
      </AnimatePresence>
      {items.length === 0 && (
        <div className="flex-1 grid place-items-center text-[hsl(var(--subtle-foreground))] text-sm">
          {emptyText}
        </div>
      )}
    </div>
  );
}

export function InterviewAnswer({ text }: { text: string }) {
  return (
    <details className="surface p-3 text-sm">
      <summary className="cursor-pointer font-medium">Interview answer</summary>
      <p className="mt-2 text-[13.5px] leading-[1.65] text-[hsl(var(--muted-foreground))]">
        {text}
      </p>
    </details>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   Flow animation primitives.

   FlowBoard + FlowZone + FlowItem implement "items that travel": render a
   FlowItem with the same stable `id` inside a different FlowZone on the next
   frame and framer-motion animates it physically moving from the old zone to
   the new one (shared layoutId). Items that disappear get an exit animation.
   Actor renders a pulsing badge for whichever engine/agent caused the change.
   ──────────────────────────────────────────────────────────────────────── */

export type FlowTone = 'primary' | 'neutral' | 'success' | 'warning' | 'danger';

const FLOW_TONES: Record<FlowTone, string> = {
  primary:
    'bg-[hsl(var(--primary)/0.12)] border-[hsl(var(--primary)/0.45)] text-[hsl(var(--foreground))]',
  neutral:
    'bg-[hsl(var(--surface-muted))] border-[hsl(var(--border))] text-[hsl(var(--foreground))]',
  success:
    'bg-[hsl(var(--success)/0.12)] border-[hsl(var(--success)/0.45)] text-[hsl(var(--foreground))]',
  warning:
    'bg-[hsl(var(--warning)/0.12)] border-[hsl(var(--warning)/0.45)] text-[hsl(var(--foreground))]',
  danger:
    'bg-[hsl(var(--danger)/0.12)] border-[hsl(var(--danger)/0.45)] text-[hsl(var(--foreground))]',
};

/** Wrap everything that exchanges FlowItems in a single FlowBoard. */
export function FlowBoard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <LayoutGroup>
      <div className={className}>{children}</div>
    </LayoutGroup>
  );
}

/** A labeled region FlowItems can live in. */
export function FlowZone({
  title,
  hint,
  children,
  highlight,
  direction = 'row',
  minH = 'min-h-[52px]',
  className,
  empty,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
  /** Pulses the zone border while it is the active source/target. */
  highlight?: boolean;
  direction?: 'row' | 'col' | 'col-reverse';
  minH?: string;
  className?: string;
  /** Text shown when the zone has no items. */
  empty?: string;
}) {
  const hasChildren = Array.isArray(children)
    ? children.some(Boolean)
    : Boolean(children);
  return (
    <div
      className={cn(
        'rounded-[7px] border p-2.5 transition-colors duration-300',
        highlight
          ? 'border-[hsl(var(--primary)/0.6)] bg-[hsl(var(--primary)/0.05)]'
          : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-muted)/0.4)]',
        className,
      )}
    >
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
          {title}
        </p>
        {hint && (
          <p className="truncate text-[10px] text-[hsl(var(--subtle-foreground))]">
            {hint}
          </p>
        )}
      </div>
      <div
        className={cn(
          'relative gap-1.5',
          direction === 'row' && 'flex flex-wrap content-start items-start',
          direction === 'col' && 'flex flex-col',
          direction === 'col-reverse' && 'flex flex-col-reverse justify-end',
          minH,
        )}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {children}
        </AnimatePresence>
        {!hasChildren && empty && (
          <span className="absolute inset-0 grid place-items-center text-[11px] text-[hsl(var(--subtle-foreground))]">
            {empty}
          </span>
        )}
      </div>
    </div>
  );
}

/** A chip that travels between FlowZones. Keep `id` stable across moves. */
export function FlowItem({
  id,
  children,
  tone = 'neutral',
  active,
  className,
}: {
  id: string;
  children: ReactNode;
  tone?: FlowTone;
  /** Rings the item while it is the one being acted on. */
  active?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      layoutId={id}
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: active && !PREFERS_REDUCED_MOTION ? 1.06 : 1 }}
      exit={{ opacity: 0, scale: 0.7 }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      className={cn(
        'rounded-[7px] border px-2.5 py-1.5 font-mono text-[12px] leading-snug',
        FLOW_TONES[tone],
        // Focus pull: the acting item gets an accent spotlight ring + glow and
        // lifts above its siblings so the eye follows it like a protagonist.
        active &&
          'relative z-10 ring-2 ring-[hsl(var(--accent)/0.7)] shadow-[0_0_0_4px_hsl(var(--accent)/0.14),var(--shadow-[7px])]',
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

/** Pulsing badge for the engine/agent that triggers the current change. */
export function Actor({
  label,
  active,
  icon,
}: {
  label: string;
  active?: boolean;
  icon?: ReactNode;
}) {
  return (
    <motion.div
      animate={active ? { scale: [1, 1.08, 1] } : { scale: 1 }}
      transition={
        active
          ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
          : { duration: 0.2 }
      }
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
        active
          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))]'
          : 'border-[hsl(var(--border))] text-[hsl(var(--subtle-foreground))]',
      )}
    >
      {icon}
      {label}
    </motion.div>
  );
}
