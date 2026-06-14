import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
} from './_shared';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

type Variant = 'broken' | 'fixed-deps' | 'fixed-functional';
interface Frame {
  code: string;
  state: number;
  capturedInEffect: number | string;
  printedValue: number | string;
  caption: string;
}

const VARIANTS: Record<Variant, { label: string; build: () => Frame[] }> = {
  broken: {
    label: '❌ Empty deps array',
    build: () => [
      {
        code: `useEffect(() => {
  const id = setInterval(() => {
    console.log(count);   // ← captured value
  }, 1000);
  return () => clearInterval(id);
}, []);   // empty deps`,
        state: 0,
        capturedInEffect: 0,
        printedValue: '-',
        caption: 'Effect runs ONCE on mount. The closure captures count = 0.',
      },
      {
        code: `useEffect(() => {
  const id = setInterval(() => {
    console.log(count);   // ← captured value
  }, 1000);
  return () => clearInterval(id);
}, []);   // empty deps`,
        state: 1,
        capturedInEffect: 0,
        printedValue: '-',
        caption: 'User clicks. setCount(c => c + 1) → state becomes 1.',
      },
      {
        code: `useEffect(() => {
  const id = setInterval(() => {
    console.log(count);   // ← captured value
  }, 1000);
  return () => clearInterval(id);
}, []);   // empty deps`,
        state: 1,
        capturedInEffect: 0,
        printedValue: 0,
        caption: 'Interval fires. It reads the CAPTURED 0, not the new state. Bug.',
      },
      {
        code: `useEffect(() => {
  const id = setInterval(() => {
    console.log(count);
  }, 1000);
  return () => clearInterval(id);
}, []);`,
        state: 5,
        capturedInEffect: 0,
        printedValue: 0,
        caption: 'Five clicks later, the interval still prints 0. The closure is "stale".',
      },
    ],
  },
  'fixed-deps': {
    label: '✓ Add count to deps',
    build: () => [
      {
        code: `useEffect(() => {
  const id = setInterval(() => {
    console.log(count);
  }, 1000);
  return () => clearInterval(id);
}, [count]);  // ← deps include count`,
        state: 0,
        capturedInEffect: 0,
        printedValue: '-',
        caption: 'Effect runs on mount. Closure captures count = 0.',
      },
      {
        code: `useEffect(() => {
  const id = setInterval(() => {
    console.log(count);
  }, 1000);
  return () => clearInterval(id);
}, [count]);`,
        state: 1,
        capturedInEffect: 1,
        printedValue: '-',
        caption: 'Click → state = 1. Effect dep changed → cleanup + re-run effect. New closure captures 1.',
      },
      {
        code: `useEffect(() => {
  const id = setInterval(() => {
    console.log(count);
  }, 1000);
  return () => clearInterval(id);
}, [count]);`,
        state: 1,
        capturedInEffect: 1,
        printedValue: 1,
        caption: 'New interval prints 1. Working - but the interval tears down + restarts every click.',
      },
    ],
  },
  'fixed-functional': {
    label: '✓ Functional updater + ref',
    build: () => [
      {
        code: `const countRef = useRef(0);
useEffect(() => { countRef.current = count; }, [count]);

useEffect(() => {
  const id = setInterval(() => {
    console.log(countRef.current);  // always latest
  }, 1000);
  return () => clearInterval(id);
}, []);`,
        state: 0,
        capturedInEffect: 'ref',
        printedValue: '-',
        caption: 'Ref holds the latest count. Effect captures the ref, not the value - so the ref read at interval time is always fresh.',
      },
      {
        code: `const countRef = useRef(0);
useEffect(() => { countRef.current = count; }, [count]);

useEffect(() => {
  const id = setInterval(() => {
    console.log(countRef.current);
  }, 1000);
  return () => clearInterval(id);
}, []);`,
        state: 5,
        capturedInEffect: 'ref',
        printedValue: 5,
        caption: 'Five clicks. ref.current is always synced. Interval prints 5. Stable - no tear-down each click.',
      },
    ],
  },
};

export function StaleClosureVisualizer() {
  const [variant, setVariant] = useState<Variant>('broken');
  const timeline = useMemo(() => VARIANTS[variant].build(), [variant]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Stale closures in React"
      subtitle="Effects capture state by closure. When state updates without dep tracking, the captured value goes stale."
      actions={
        <StepControls
          step={step}
          totalSteps={timeline.length - 1}
          playing={playing}
          setStep={setStep}
          setPlaying={setPlaying}
          reset={reset}
        />
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {(Object.keys(VARIANTS) as Variant[]).map((v) => (
          <button
            key={v}
            onClick={() => {
              setVariant(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
              variant === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            {VARIANTS[v].label}
          </button>
        ))}
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <Panel title="Component code">
            <pre className="p-4 text-[13px] font-mono leading-relaxed">{frame.code}</pre>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Live state">
            <div className="p-4 grid grid-cols-3 gap-3 text-center">
              <Field label="React state" value={String(frame.state)} />
              <Field
                label="Captured in effect"
                value={String(frame.capturedInEffect)}
                tone={variant === 'broken' && frame.state !== frame.capturedInEffect ? 'bad' : 'good'}
              />
              <Field
                label="Interval prints"
                value={String(frame.printedValue)}
                tone={
                  variant === 'broken' && frame.printedValue !== '-' && frame.printedValue !== frame.state
                    ? 'bad'
                    : 'good'
                }
              />
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Effects, callbacks, and timers capture state by closure at the moment they were defined. If the effect has an empty deps array and you mutate state, the closure still sees the original value - that's a 'stale closure'. Fix: include the dependency so the effect re-runs with a fresh closure, use functional updaters (setX(prev => ...)), or store the latest value in a ref." />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Field({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
        {label}
      </p>
      <motion.p
        key={value}
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        className={cn(
          'mt-1 font-mono text-lg font-medium',
          tone === 'bad' && 'text-[hsl(var(--danger))]',
          tone === 'good' && 'text-[hsl(var(--success))]',
        )}
      >
        {value}
      </motion.p>
    </div>
  );
}
