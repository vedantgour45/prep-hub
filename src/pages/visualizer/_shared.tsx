/* eslint-disable react-refresh/only-export-components */
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { cn } from '../../lib/utils';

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
  return (
    <div className="surface p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-[hsl(var(--subtle-foreground))]">
        What just happened
      </p>
      <AnimatePresence mode="wait">
        <motion.p
          key={step}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="mt-1 text-[14px] text-[hsl(var(--foreground))] leading-snug"
        >
          {text}
        </motion.p>
      </AnimatePresence>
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
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--surface))] p-1">
      <IconBtn onClick={reset} aria-label="Reset">
        <RotateCcw className="w-4 h-4" />
      </IconBtn>
      <IconBtn
        onClick={() => setStep((s) => Math.max(0, s - 1))}
        disabled={step === 0}
        aria-label="Step back"
      >
        <StepBack className="w-4 h-4" />
      </IconBtn>
      <button
        onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
        disabled={step >= totalSteps}
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[hsl(var(--primary))] text-white text-sm font-medium disabled:opacity-40"
      >
        Step
        <StepForward className="w-3.5 h-3.5" />
      </button>
      <IconBtn
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? 'Pause' : 'Auto-play'}
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
      </IconBtn>
    </div>
  );
}

export function IconBtn({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center w-8 h-8 rounded-md',
        'text-[hsl(var(--muted-foreground))]',
        'hover:bg-[hsl(var(--surface-muted))] hover:text-[hsl(var(--foreground))]',
        'disabled:opacity-30 disabled:cursor-not-allowed',
        'transition-colors',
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
  delayMs = 950,
) {
  useEffect(() => {
    if (!playing) return;
    if (step >= totalSteps) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), delayMs);
    return () => clearTimeout(t);
  }, [playing, step, totalSteps, setStep, setPlaying, delayMs]);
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
    primary: 'bg-[hsl(var(--primary))] text-white',
    neutral:
      'bg-[hsl(var(--surface-muted))] border border-[hsl(var(--border-soft))] text-[hsl(var(--foreground))]',
    success: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    warning: 'bg-amber-100 text-amber-800 border border-amber-200',
    danger: 'bg-rose-100 text-rose-800 border border-rose-200',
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
              'px-3 py-1.5 rounded-md text-xs font-medium',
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
            className="bg-[hsl(var(--primary))] text-white px-3 py-2 rounded-md text-[13px] font-medium text-center"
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
