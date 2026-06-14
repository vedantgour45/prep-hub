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

interface Frame {
  line: number | null;
  scopes: { name: string; bindings: { name: string; value: string }[] }[];
  captures: { fn: string; captured: { name: string; value: string }[] }[];
  output: string[];
  caption: string;
}

const SOURCE = [
  'function makeCounter() {',
  '  let count = 0;',
  '  return function inc() {',
  '    count += 1;',
  '    return count;',
  '  };',
  '}',
  '',
  'const a = makeCounter();',
  'a();  // 1',
  'a();  // 2',
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      line: f.line ?? null,
      scopes: f.scopes ?? prev.scopes,
      captures: f.captures ?? prev.captures,
      output: f.output ?? prev.output,
      caption: f.caption ?? '',
    });
  };

  frames.push({
    line: null,
    scopes: [{ name: 'global', bindings: [] }],
    captures: [],
    output: [],
    caption: 'Script begins in the global scope.',
  });

  push({
    line: 9,
    scopes: [
      { name: 'makeCounter()', bindings: [{ name: 'count', value: '0' }] },
      { name: 'global', bindings: [] },
    ],
    caption: 'Call makeCounter(). A new scope is created with count = 0.',
  });
  push({ line: 3, caption: 'makeCounter returns the inc function. The returned function closes over count.' });
  push({
    line: 9,
    scopes: [{ name: 'global', bindings: [{ name: 'a', value: '[Function inc]' }] }],
    captures: [{ fn: 'a (inc)', captured: [{ name: 'count', value: '0' }] }],
    caption: 'makeCounter() returns. Its frame would be GC-ed - but inc keeps count alive via closure.',
  });

  push({
    line: 10,
    scopes: [
      { name: 'inc() #1', bindings: [] },
      { name: 'global', bindings: [{ name: 'a', value: '[Function inc]' }] },
    ],
    caption: 'Call a(). A new inc frame is pushed. Lookup of count walks up via the closure.',
  });
  push({
    line: 4,
    captures: [{ fn: 'a (inc)', captured: [{ name: 'count', value: '1' }] }],
    caption: 'inc mutates count → 1 inside the captured scope.',
  });
  push({ line: 5, output: ['1'], caption: 'Returns 1. The captured count persists between calls.' });

  push({
    line: 11,
    scopes: [
      { name: 'inc() #2', bindings: [] },
      { name: 'global', bindings: [{ name: 'a', value: '[Function inc]' }] },
    ],
    caption: 'Call a() again. Same closure - same count.',
  });
  push({
    line: 4,
    captures: [{ fn: 'a (inc)', captured: [{ name: 'count', value: '2' }] }],
    caption: 'count is mutated to 2.',
  });
  push({
    line: 5,
    output: ['1', '2'],
    caption: 'Returns 2. The state is preserved because the closure holds the variable, not its value.',
  });

  push({
    line: null,
    scopes: [{ name: 'global', bindings: [{ name: 'a', value: '[Function inc]' }] }],
    caption: 'Each a() call resumes from where the previous left off. That persistence IS the closure.',
  });

  return frames;
}

export function ClosureVisualizer() {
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
      title="Closures"
      subtitle="Watch how an inner function keeps the outer scope alive after the outer returns."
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
          <Panel title="Return values">
            <div className="p-4 min-h-[80px] font-mono text-[13px] space-y-1">
              {frame.output.length === 0 ? (
                <p className="text-[hsl(var(--subtle-foreground))]">No output yet…</p>
              ) : (
                frame.output.map((o, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    → {o}
                  </motion.div>
                ))
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS.closures} />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Active scope chain">
            <div className="p-4 space-y-2">
              <AnimatePresence initial={false}>
                {frame.scopes.map((scope) => (
                  <motion.div
                    key={scope.name}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.25 }}
                    className="surface-soft p-3"
                  >
                    <p className="text-xs font-medium text-[hsl(var(--primary))]">{scope.name}</p>
                    {scope.bindings.length === 0 ? (
                      <p className="mt-1 text-xs text-[hsl(var(--subtle-foreground))]">no bindings</p>
                    ) : (
                      <ul className="mt-1 font-mono text-[12.5px] space-y-0.5">
                        {scope.bindings.map((b) => (
                          <li key={b.name} className="flex gap-2">
                            <span className="text-[hsl(var(--muted-foreground))]">{b.name}</span>
                            <span>=</span>
                            <span className="text-[hsl(var(--primary))]">{b.value}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </Panel>

          <Panel title="Closure heap">
            <div className="p-4 min-h-[100px]">
              {frame.captures.length === 0 ? (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">No captured scopes yet.</p>
              ) : (
                <ul className="space-y-2">
                  {frame.captures.map((c) => (
                    <li key={c.fn} className="p-3 rounded-md bg-[hsl(var(--primary-soft))]">
                      <p className="text-xs font-medium text-[hsl(var(--primary))] mb-1">
                        {c.fn} retains:
                      </p>
                      <ul className="font-mono text-[12.5px] space-y-0.5">
                        {c.captured.map((b) => (
                          <li key={b.name} className="flex gap-2">
                            <span className="text-[hsl(var(--muted-foreground))]">{b.name}</span>
                            <span>=</span>
                            <span className="text-[hsl(var(--primary))]">{b.value}</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
