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

type BindingState = 'hoisted' | 'tdz' | 'initialized';
interface Binding {
  name: string;
  kind: 'var' | 'let' | 'const' | 'function';
  state: BindingState;
  value: string;
}
interface Frame {
  line: number | null;
  phase: 'creation' | 'execution';
  bindings: Binding[];
  output: string[];
  caption: string;
}

const SOURCE = [
  "console.log(a);   // ?",
  "console.log(b);   // ?",
  'greet();          // works',
  '',
  'var a = 1;',
  'let b = 2;',
  '',
  'function greet() {',
  "  console.log('hi');",
  '}',
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      line: f.line ?? null,
      phase: f.phase ?? prev.phase,
      bindings: f.bindings ?? prev.bindings,
      output: f.output ?? prev.output,
      caption: f.caption ?? '',
    });
  };

  frames.push({
    line: null,
    phase: 'creation',
    bindings: [],
    output: [],
    caption: 'Before any line runs, the engine scans the scope and sets up bindings.',
  });

  push({
    bindings: [
      { name: 'a', kind: 'var', state: 'hoisted', value: 'undefined' },
    ],
    caption: 'var a is hoisted and initialized to undefined.',
  });
  push({
    bindings: [
      { name: 'a', kind: 'var', state: 'hoisted', value: 'undefined' },
      { name: 'b', kind: 'let', state: 'tdz', value: '<uninitialized>' },
    ],
    caption: 'let b is hoisted but not initialized - it sits in the Temporal Dead Zone.',
  });
  push({
    bindings: [
      { name: 'a', kind: 'var', state: 'hoisted', value: 'undefined' },
      { name: 'b', kind: 'let', state: 'tdz', value: '<uninitialized>' },
      { name: 'greet', kind: 'function', state: 'initialized', value: '[Function greet]' },
    ],
    caption: 'Function declarations are fully hoisted - name AND body. Callable from anywhere in the scope.',
  });

  push({
    phase: 'execution',
    line: 1,
    output: ['undefined'],
    caption: "console.log(a) reads the var binding - it's undefined, not a reference error.",
  });
  push({
    line: 2,
    output: ['undefined', 'ReferenceError: Cannot access "b" before initialization'],
    caption: "Reading b throws because it's still in the TDZ.",
  });

  return frames;
}

export function HoistingVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Hoisting"
      subtitle="Two phases: creation (bindings appear) then execution (lines run). See where TDZ bites."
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
          <Panel title="Console">
            <div className="p-4 min-h-[100px] font-mono text-[13px] space-y-1">
              {frame.output.length === 0 ? (
                <p className="text-[hsl(var(--subtle-foreground))]">Awaiting execution…</p>
              ) : (
                frame.output.map((o, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      o.startsWith('ReferenceError') && 'text-[hsl(var(--danger))]',
                    )}
                  >
                    {o}
                  </motion.div>
                ))
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS.hoisting} />
        </div>

        <div className="lg:col-span-7">
          <Panel title={frame.phase === 'creation' ? 'Creation phase' : 'Execution phase'}>
            <div className="p-4 space-y-2 min-h-[280px]">
              <AnimatePresence initial={false}>
                {frame.bindings.map((b) => (
                  <motion.div
                    key={b.name}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      'flex items-center gap-3 p-3 rounded-md border',
                      b.state === 'tdz' && 'bg-[hsl(var(--danger)/0.1)] border-[hsl(var(--danger)/0.35)]',
                      b.state === 'hoisted' && 'bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.35)]',
                      b.state === 'initialized' && 'bg-[hsl(var(--success)/0.1)] border-[hsl(var(--success)/0.35)]',
                    )}
                  >
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[hsl(var(--muted-foreground))] w-16">
                      {b.kind}
                    </span>
                    <span className="font-mono text-[14px] font-medium">{b.name}</span>
                    <span className="text-[hsl(var(--subtle-foreground))]">=</span>
                    <span className="font-mono text-[13px] flex-1">{b.value}</span>
                    <span className={cn(
                      'text-[10px] font-medium px-2 py-0.5 rounded uppercase tracking-wider',
                      b.state === 'tdz' && 'bg-[hsl(var(--danger)/0.15)] text-[hsl(var(--danger))]',
                      b.state === 'hoisted' && 'bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))]',
                      b.state === 'initialized' && 'bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))]',
                    )}>
                      {b.state}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {frame.bindings.length === 0 && (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">
                  No bindings collected yet.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
