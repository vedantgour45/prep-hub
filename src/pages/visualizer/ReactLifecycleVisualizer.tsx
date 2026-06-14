import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
} from './_shared';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type Phase = 'idle' | 'render' | 'commit' | 'layout-effect' | 'paint' | 'effect' | 'unmount';
interface Frame {
  phase: Phase;
  highlight: string[];
  log: string[];
  caption: string;
}

const STAGES: { phase: Phase; label: string; description: string }[] = [
  { phase: 'render', label: 'Render', description: 'Pure function call. Builds the virtual DOM tree.' },
  { phase: 'commit', label: 'Commit', description: 'React applies DOM mutations.' },
  { phase: 'layout-effect', label: 'useLayoutEffect', description: 'Runs synchronously after DOM updates, before paint.' },
  { phase: 'paint', label: 'Browser paint', description: 'Pixels go to the screen.' },
  { phase: 'effect', label: 'useEffect', description: 'Runs after paint. Subscriptions, fetches, syncs.' },
  { phase: 'unmount', label: 'Cleanup on unmount', description: 'Cleanup functions from effects fire in reverse.' },
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      phase: f.phase ?? prev.phase,
      highlight: f.highlight ?? prev.highlight,
      log: f.log ?? prev.log,
      caption: f.caption ?? '',
    });
  };

  frames.push({
    phase: 'idle',
    highlight: [],
    log: [],
    caption: 'Component is about to mount.',
  });
  push({ phase: 'render', highlight: ['render'], log: ['render: returning JSX'], caption: 'Function body runs. State is initialized. JSX returned.' });
  push({ phase: 'commit', highlight: ['commit'], log: ['render: returning JSX', 'commit: insert DOM'], caption: 'React inserts the rendered nodes into the DOM.' });
  push({
    phase: 'layout-effect',
    highlight: ['layout-effect'],
    log: ['render: returning JSX', 'commit: insert DOM', 'useLayoutEffect: measure width'],
    caption: 'useLayoutEffect fires synchronously. Safe to read layout, mutate DOM without flicker.',
  });
  push({
    phase: 'paint',
    highlight: ['paint'],
    log: [...frames.at(-1)!.log, 'browser: paint'],
    caption: 'Browser paints. User sees the first frame.',
  });
  push({
    phase: 'effect',
    highlight: ['effect'],
    log: [...frames.at(-1)!.log, 'useEffect: subscribe to /api/feed'],
    caption: 'useEffect fires after paint. Good place for async work - never blocks the first frame.',
  });

  push({
    phase: 'render',
    highlight: ['render'],
    log: [...frames.at(-1)!.log, '- state change -', 'render: new JSX'],
    caption: 'State changes (new feed arrives). React re-renders.',
  });
  push({
    phase: 'commit',
    highlight: ['commit'],
    log: [...frames.at(-1)!.log, 'commit: diff applied'],
    caption: 'Commit only the changed nodes.',
  });
  push({
    phase: 'effect',
    highlight: ['effect'],
    log: [...frames.at(-1)!.log, 'useEffect cleanup', 'useEffect: re-subscribe'],
    caption: 'Effects with changed deps: previous cleanup runs first, then the new effect.',
  });

  push({
    phase: 'unmount',
    highlight: ['unmount'],
    log: [...frames.at(-1)!.log, 'cleanup: unsubscribe', 'DOM removed'],
    caption: 'Parent unmounts the component. Effect cleanups run in reverse, then the DOM is removed.',
  });

  return frames;
}

export function ReactLifecycleVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="React render lifecycle"
      subtitle="Render → commit → layout effects → paint → effects. Same loop on every state change."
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
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <Panel title="Lifecycle stages">
            <div className="p-4 space-y-2">
              {STAGES.map((s) => {
                const active = frame.phase === s.phase;
                return (
                  <motion.div
                    key={s.phase}
                    animate={{ scale: active ? 1.01 : 1 }}
                    className={cn(
                      'p-3 rounded-md border flex items-start gap-3 transition-colors',
                      active
                        ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                        : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                    )}
                  >
                    <span className={cn(
                      'w-2 h-2 rounded-full mt-1.5 shrink-0',
                      active ? 'bg-[hsl(var(--primary))]' : 'bg-[hsl(var(--border))]',
                    )} />
                    <div>
                      <p className={cn('font-medium text-sm', active && 'text-[hsl(var(--primary))]')}>
                        {s.label}
                      </p>
                      <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                        {s.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Console / timeline log">
            <div className="p-4 min-h-[200px] font-mono text-[12.5px] space-y-1">
              {frame.log.map((l, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={cn(
                    l.includes('cleanup') && 'text-[hsl(var(--danger))]',
                    l.startsWith('-') && 'text-[hsl(var(--primary))] font-semibold',
                  )}
                >
                  {l}
                </motion.div>
              ))}
              {frame.log.length === 0 && (
                <p className="text-[hsl(var(--subtle-foreground))]">Awaiting start…</p>
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['render-lifecycle']} />
        </div>
      </div>
    </VisualizerShell>
  );
}
