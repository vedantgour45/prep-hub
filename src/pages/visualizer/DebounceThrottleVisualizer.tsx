import { useCallback, useEffect, useRef, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

interface Mark {
  id: number;
  time: number;
  kind: 'input' | 'debounce' | 'throttle';
}

const WINDOW_MS = 5000;
const DEBOUNCE_MS = 400;
const THROTTLE_MS = 400;

export function DebounceThrottleVisualizer() {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0); // time-cursor position, advanced by the interval
  const counter = useRef(0);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastThrottle = useRef<number>(-Infinity);

  const reset = useCallback(() => {
    counter.current = 0;
    setMarks([]);
    setStartedAt(Date.now());
    setElapsed(0);
    lastThrottle.current = -Infinity;
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
  }, []);

  /** Advance the "now" cursor; auto-reset once the window is fully used. */
  useEffect(() => {
    const id = setInterval(() => {
      const e = Date.now() - startedAt;
      if (e > WINDOW_MS + 800) reset();
      else setElapsed(e);
    }, 50);
    return () => clearInterval(id);
  }, [startedAt, reset]);

  const fire = useCallback(() => {
    const id = ++counter.current;
    const time = Date.now() - startedAt;
    setMarks((prev) => [...prev, { id, time, kind: 'input' }]);

    // Debounce: schedule, cancel any prior pending fire.
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setMarks((prev) => [
        ...prev,
        { id: counter.current++ + 100000, time: Date.now() - startedAt, kind: 'debounce' },
      ]);
    }, DEBOUNCE_MS);

    // Throttle: fire if it's been long enough.
    const now = Date.now();
    if (now - lastThrottle.current >= THROTTLE_MS) {
      lastThrottle.current = now;
      setMarks((prev) => [
        ...prev,
        { id: counter.current++ + 200000, time: now - startedAt, kind: 'throttle' },
      ]);
    }
  }, [startedAt]);

  const now = Math.min(elapsed, WINDOW_MS);
  const trackWidth = (ms: number) => `${(Math.min(ms, WINDOW_MS) / WINDOW_MS) * 100}%`;

  const inputMarks = marks.filter((m) => m.kind === 'input');
  const debounceMarks = marks.filter((m) => m.kind === 'debounce');
  const throttleMarks = marks.filter((m) => m.kind === 'throttle');

  return (
    <VisualizerShell
      title="Debounce vs throttle"
      subtitle="Click rapidly. Watch when each version actually fires."
      actions={
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] text-sm"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Click rapidly here">
            <div className="p-4">
              <button
                onClick={fire}
                className={cn(
                  'w-full h-24 rounded-md',
                  'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] font-medium',
                  'active:scale-[0.98] transition-transform',
                )}
              >
                Click me ({inputMarks.length} clicks)
              </button>
              <p className="mt-3 text-xs text-[hsl(var(--subtle-foreground))]">
                Try clicking many times in a row, then pausing. Notice when each lane fires.
              </p>
            </div>
          </Panel>
          <Caption
            step={inputMarks.length}
            text={
              inputMarks.length === 0
                ? 'Click the button to start.'
                : `${debounceMarks.length} debounced and ${throttleMarks.length} throttled callbacks have fired for ${inputMarks.length} clicks.`
            }
          />
          <InterviewAnswer text={VISUALIZER_ANSWERS['debounce-throttle']} />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Lane
            title="Input clicks"
            description="Every click registers here."
            marks={inputMarks}
            now={now}
            trackWidth={trackWidth}
            tone="neutral"
          />
          <Lane
            title={`Debounced - fires ${DEBOUNCE_MS}ms after the LAST click`}
            description="Used for search-as-you-type and resize-end."
            marks={debounceMarks}
            now={now}
            trackWidth={trackWidth}
            tone="primary"
          />
          <Lane
            title={`Throttled - fires at most every ${THROTTLE_MS}ms`}
            description="Used for scroll, drag, mousemove."
            marks={throttleMarks}
            now={now}
            trackWidth={trackWidth}
            tone="success"
          />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Lane({
  title,
  description,
  marks,
  now,
  trackWidth,
  tone,
}: {
  title: string;
  description: string;
  marks: Mark[];
  now: number;
  trackWidth: (ms: number) => string;
  tone: 'neutral' | 'primary' | 'success';
}) {
  const dot: Record<typeof tone, string> = {
    neutral: 'bg-[hsl(var(--muted-foreground))]',
    primary: 'bg-[hsl(var(--primary))]',
    success: 'bg-emerald-500',
  };
  return (
    <Panel title={title}>
      <div className="p-4">
        <p className="text-xs text-[hsl(var(--subtle-foreground))] mb-3">{description}</p>
        <div className="relative h-10 bg-[hsl(var(--surface-muted))] rounded-md overflow-hidden">
          <motion.div
            className="absolute top-0 bottom-0 left-0 bg-[hsl(var(--primary-soft))]/40"
            animate={{ width: trackWidth(now) }}
            transition={{ duration: 0.05, ease: 'linear' }}
          />
          <AnimatePresence>
            {marks.map((m) => (
              <motion.span
                key={m.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{ left: trackWidth(m.time) }}
                className={cn('absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full', dot[tone])}
              />
            ))}
          </AnimatePresence>
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-[hsl(var(--subtle-foreground))]">
          <span>0s</span>
          <span>{(WINDOW_MS / 1000).toFixed(1)}s</span>
        </div>
      </div>
    </Panel>
  );
}
