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

type Mode = 'main-thread' | 'worker';
interface Frame {
  mode: Mode;
  mainBusy: boolean;
  workerBusy: boolean;
  fps: number;
  result: string | null;
  caption: string;
}

function buildMain(): Frame[] {
  return [
    { mode: 'main-thread', mainBusy: false, workerBusy: false, fps: 60, result: null, caption: 'User clicks "compute 50M primes" - kicked off on the main thread.' },
    { mode: 'main-thread', mainBusy: true, workerBusy: false, fps: 60, result: null, caption: 'Main thread begins the work. UI is still responsive… for one frame.' },
    { mode: 'main-thread', mainBusy: true, workerBusy: false, fps: 12, result: null, caption: 'After a few hundred ms, the JS task blocks paint and input. FPS tanks.' },
    { mode: 'main-thread', mainBusy: true, workerBusy: false, fps: 5, result: null, caption: 'User scrolls - nothing happens. Click animations freeze. Page feels broken.' },
    { mode: 'main-thread', mainBusy: false, workerBusy: false, fps: 60, result: '3,001,134 primes', caption: 'Work finishes. UI unfreezes. But the user already noticed the jank.' },
  ];
}

function buildWorker(): Frame[] {
  return [
    { mode: 'worker', mainBusy: false, workerBusy: false, fps: 60, result: null, caption: 'Same task - but now we postMessage to a Web Worker.' },
    { mode: 'worker', mainBusy: false, workerBusy: true, fps: 60, result: null, caption: 'Worker thread begins crunching numbers in parallel.' },
    { mode: 'worker', mainBusy: false, workerBusy: true, fps: 60, result: null, caption: 'Main thread is idle: scroll, animations, button hovers - all smooth.' },
    { mode: 'worker', mainBusy: false, workerBusy: true, fps: 60, result: null, caption: 'User can even type into a text field while the worker continues.' },
    { mode: 'worker', mainBusy: false, workerBusy: false, fps: 60, result: '3,001,134 primes', caption: 'Worker posts the result back. Main thread updates the UI - instantly.' },
  ];
}

const MODES = {
  'main-thread': { label: 'Main thread (bad)', build: buildMain },
  worker: { label: 'Web Worker (good)', build: buildWorker },
} as const;

export function WebWorkerVisualizer() {
  const [mode, setMode] = useState<Mode>('main-thread');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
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
      title="Web Workers"
      subtitle="CPU-heavy work on the main thread freezes the UI. Move it to a worker and the page stays responsive."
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
      <div className="mb-3 flex gap-2">
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
              mode === m
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <div className="grid grid-cols-2 gap-3">
            <Thread label="Main thread" busy={frame.mainBusy} tasks={frame.mainBusy ? ['compute primes 0-50M'] : ['idle']} />
            <Thread label="Worker thread" busy={frame.workerBusy} tasks={frame.workerBusy ? ['compute primes 0-50M'] : mode === 'worker' ? ['idle'] : ['(not used)']} />
          </div>

          <div className="mt-4">
            <Panel title="UI responsiveness">
              <div className="p-4">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))]">FPS</span>
                  <motion.span
                    key={frame.fps}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    className={cn(
                      'font-mono text-2xl font-medium',
                      frame.fps >= 50 && 'text-[hsl(var(--success))]',
                      frame.fps >= 25 && frame.fps < 50 && 'text-[hsl(var(--warning))]',
                      frame.fps < 25 && 'text-[hsl(var(--danger))]',
                    )}
                  >
                    {frame.fps}
                  </motion.span>
                </div>
                <div className="h-2 rounded-full bg-[hsl(var(--surface-muted))] overflow-hidden">
                  <motion.div
                    animate={{
                      width: `${(frame.fps / 60) * 100}%`,
                      backgroundColor:
                        frame.fps >= 50 ? 'hsl(152 55% 40%)' : frame.fps >= 25 ? 'hsl(38 80% 45%)' : 'hsl(0 70% 50%)',
                    }}
                    transition={{ duration: 0.3 }}
                    className="h-full"
                  />
                </div>
              </div>
            </Panel>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Worker code">
            <pre className="p-4 text-[12px] font-mono leading-relaxed">{`// worker.js
self.onmessage = (e) => {
  const result = computePrimes(e.data);
  self.postMessage(result);
};

// main.js
const w = new Worker('worker.js');
w.postMessage(50_000_000);
w.onmessage = (e) => {
  setResult(e.data);
};`}</pre>
          </Panel>
          <Panel title="Result">
            <div className="p-4 min-h-[60px] font-mono text-sm">
              {frame.result ?? <span className="text-[hsl(var(--subtle-foreground))]">No result yet…</span>}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="A Web Worker runs JavaScript on a background thread, separate from the main thread. It communicates via postMessage. No DOM access. Use them for CPU-heavy work - image processing, parsing, encryption, AI inference - so the main thread stays free for UI and input. Comlink makes the API ergonomic. Different from Service Workers, which proxy network requests." />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Thread({ label, busy, tasks }: { label: string; busy: boolean; tasks: string[] }) {
  return (
    <motion.div
      animate={{ scale: busy ? 1.01 : 1 }}
      className={cn(
        'rounded-md border p-3',
        busy ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]' : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
      )}
    >
      <div className="flex items-center justify-between">
        <p className={cn('text-sm font-medium', busy && 'text-[hsl(var(--primary))]')}>{label}</p>
        <span className="text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
          {busy ? 'busy' : 'free'}
        </span>
      </div>
      <ul className="mt-2 space-y-1">
        {tasks.map((t, i) => (
          <li key={i} className="text-xs font-mono text-[hsl(var(--muted-foreground))]">
            • {t}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
