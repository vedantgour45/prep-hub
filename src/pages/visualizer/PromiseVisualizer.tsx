import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  SourceView,
  StepControls,
  useAutoPlay,
} from './_shared';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type State = 'pending' | 'fulfilled' | 'rejected';

interface Frame {
  line: number | null;
  /** Each row is a Promise in the chain. */
  chain: { id: string; label: string; state: State; value?: string }[];
  output: string[];
  caption: string;
}

const SOURCE = [
  "fetch('/user/1')",
  '  .then(r => r.json())',
  '  .then(data => render(data))',
  "  .catch(err => console.error('failed', err))",
  "  .finally(() => stopSpinner());",
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      line: f.line ?? null,
      chain: f.chain ?? prev.chain,
      output: f.output ?? prev.output,
      caption: f.caption ?? '',
    });
  };

  frames.push({
    line: null,
    chain: [],
    output: [],
    caption: 'A Promise represents a future value. It starts pending and settles exactly once.',
  });

  push({
    line: 1,
    chain: [{ id: 'p1', label: 'fetch(...)', state: 'pending' }],
    caption: 'fetch() returns a Promise in the pending state - request is in flight.',
  });
  push({
    line: 2,
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'pending' },
      { id: 'p2', label: '.then(r → r.json())', state: 'pending' },
    ],
    caption: 'Calling .then attaches a handler and returns a new pending Promise downstream.',
  });
  push({
    line: 3,
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'pending' },
      { id: 'p2', label: '.then(r → r.json())', state: 'pending' },
      { id: 'p3', label: '.then(data → render)', state: 'pending' },
    ],
    caption: 'Each .then adds a link. None can settle until the upstream one does.',
  });
  push({
    line: 4,
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'pending' },
      { id: 'p2', label: '.then(r → r.json())', state: 'pending' },
      { id: 'p3', label: '.then(data → render)', state: 'pending' },
      { id: 'p4', label: '.catch(err → ...)', state: 'pending' },
    ],
    caption: '.catch is shorthand for .then(undefined, onRejected). It also chains.',
  });
  push({
    line: 5,
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'pending' },
      { id: 'p2', label: '.then(r → r.json())', state: 'pending' },
      { id: 'p3', label: '.then(data → render)', state: 'pending' },
      { id: 'p4', label: '.catch(err → ...)', state: 'pending' },
      { id: 'p5', label: '.finally(stopSpinner)', state: 'pending' },
    ],
    caption: '.finally runs no matter what. Useful for cleanup like stopping a spinner.',
  });

  push({
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'fulfilled', value: 'Response' },
      { id: 'p2', label: '.then(r → r.json())', state: 'pending' },
      { id: 'p3', label: '.then(data → render)', state: 'pending' },
      { id: 'p4', label: '.catch(err → ...)', state: 'pending' },
      { id: 'p5', label: '.finally(stopSpinner)', state: 'pending' },
    ],
    caption: 'fetch resolves with a Response. The first .then handler can now run.',
  });
  push({
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'fulfilled', value: 'Response' },
      { id: 'p2', label: '.then(r → r.json())', state: 'fulfilled', value: 'Promise<JSON>' },
      { id: 'p3', label: '.then(data → render)', state: 'pending' },
      { id: 'p4', label: '.catch(err → ...)', state: 'pending' },
      { id: 'p5', label: '.finally(stopSpinner)', state: 'pending' },
    ],
    caption: 'r.json() itself returns a Promise. The chain flattens it automatically.',
  });
  push({
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'fulfilled', value: 'Response' },
      { id: 'p2', label: '.then(r → r.json())', state: 'fulfilled', value: '{ id: 1, name }' },
      { id: 'p3', label: '.then(data → render)', state: 'fulfilled', value: 'undefined' },
      { id: 'p4', label: '.catch(err → ...)', state: 'fulfilled', value: '(skipped)' },
      { id: 'p5', label: '.finally(stopSpinner)', state: 'pending' },
    ],
    output: ['render({ id: 1, name: "Ada" })'],
    caption: 'render runs with the parsed data. .catch is skipped because no error occurred.',
  });
  push({
    chain: [
      { id: 'p1', label: 'fetch(...)', state: 'fulfilled', value: 'Response' },
      { id: 'p2', label: '.then(r → r.json())', state: 'fulfilled', value: '{ id: 1, name }' },
      { id: 'p3', label: '.then(data → render)', state: 'fulfilled', value: 'undefined' },
      { id: 'p4', label: '.catch(err → ...)', state: 'fulfilled', value: '(skipped)' },
      { id: 'p5', label: '.finally(stopSpinner)', state: 'fulfilled' },
    ],
    output: ['render({ id: 1, name: "Ada" })', 'stopSpinner()'],
    caption: '.finally runs last. Chain settles fully. Success path is done.',
  });

  return frames;
}

export function PromiseVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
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
      title="Promise lifecycle"
      subtitle="Watch each link in a Promise chain settle one after another."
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
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={SOURCE} activeLine={frame.line} />
          </Panel>
          <Panel title="Side effects">
            <div className="p-4 min-h-[100px] font-mono text-[13px] space-y-1">
              {frame.output.length === 0 ? (
                <p className="text-[hsl(var(--subtle-foreground))]">No side effects yet…</p>
              ) : (
                frame.output.map((o, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {o}
                  </motion.div>
                ))
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['promise-lifecycle']} />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Promise chain">
            <div className="p-4 space-y-2">
              <AnimatePresence initial={false}>
                {frame.chain.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center gap-3"
                  >
                    <StateBadge state={p.state} />
                    <div className="flex-1 surface-soft px-3 py-2">
                      <p className="font-mono text-[13px]">{p.label}</p>
                      {p.value && (
                        <p className="mt-0.5 text-[11px] text-[hsl(var(--muted-foreground))]">
                          → {p.value}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {frame.chain.length === 0 && (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">
                  No promises in flight yet.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}

function StateBadge({ state }: { state: State }) {
  const map: Record<State, string> = {
    pending: 'bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))] border border-[hsl(var(--warning)/0.35)]',
    fulfilled: 'bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))] border border-[hsl(var(--success)/0.35)]',
    rejected: 'bg-[hsl(var(--danger)/0.15)] text-[hsl(var(--danger))] border border-[hsl(var(--danger)/0.35)]',
  };
  return (
    <span className={cn('text-[10px] font-medium px-2 py-0.5 rounded uppercase tracking-wider w-20 text-center', map[state])}>
      {state}
    </span>
  );
}
