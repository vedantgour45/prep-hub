import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import {
  Caption,
  InterviewAnswer,
  ItemBucket,
  Panel,
  ProgressBar,
  SourceView,
  StackView,
  StepControls,
  useAutoPlay,
} from './_shared';
import { cn } from '../../lib/utils';
import { AnimatePresence, motion } from 'framer-motion';

type Phase = 'evaluate' | 'task' | 'microtasks' | 'render';

interface Frame {
  callStack: string[];
  microtasks: string[];
  tasks: string[];
  webApis: string[];
  consoleLines: string[];
  phase: Phase;
  line: number | null;
  caption: string;
}

const SOURCE_LINES = [
  "console.log('Start');",
  '',
  'setTimeout(() => {',
  "  console.log('Timeout');",
  '}, 0);',
  '',
  'Promise.resolve().then(() => {',
  "  console.log('Promise');",
  '});',
  '',
  "console.log('End');",
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      callStack: f.callStack ?? prev.callStack,
      microtasks: f.microtasks ?? prev.microtasks,
      tasks: f.tasks ?? prev.tasks,
      webApis: f.webApis ?? prev.webApis,
      consoleLines: f.consoleLines ?? prev.consoleLines,
      phase: f.phase ?? prev.phase,
      line: f.line ?? null,
      caption: f.caption ?? '',
    });
  };

  frames.push({
    callStack: [],
    microtasks: [],
    tasks: [],
    webApis: [],
    consoleLines: [],
    phase: 'evaluate',
    line: null,
    caption: 'Engine ready. Press Step to begin.',
  });

  push({ callStack: ["console.log('Start')"], line: 1, caption: "Push console.log('Start') onto the call stack" });
  push({ consoleLines: ['Start'], caption: "console.log writes 'Start' to the console" });
  push({ callStack: [], caption: 'Pop console.log — stack frame completes' });

  push({ callStack: ['setTimeout(cb, 0)'], line: 3, caption: 'Push setTimeout call' });
  push({ webApis: ['timer(0ms) → cb'], caption: 'Web API registers a 0ms timer with the callback' });
  push({ callStack: [], caption: 'Pop setTimeout — engine returns to top level' });

  push({ callStack: ['Promise.resolve().then(cb)'], line: 7, caption: 'Push the .then registration' });
  push({ microtasks: ['cb → log "Promise"'], caption: '.then schedules its callback into the microtask queue' });
  push({ callStack: [], caption: 'Pop the .then call' });

  push({ callStack: ["console.log('End')"], line: 11, caption: "Push console.log('End')" });
  push({ consoleLines: ['Start', 'End'], caption: "console.log writes 'End'" });
  push({ callStack: [], caption: 'Pop console.log — script body finished' });

  push({
    phase: 'microtasks',
    caption: 'Synchronous code is done. The engine drains the microtask queue before anything else.',
  });
  push({
    callStack: ['cb → log "Promise"'],
    microtasks: [],
    caption: 'Move .then callback from microtasks onto the call stack',
  });
  push({
    callStack: ["console.log('Promise')", 'cb → log "Promise"'],
    line: 8,
    caption: "The callback calls console.log('Promise')",
  });
  push({ consoleLines: ['Start', 'End', 'Promise'], caption: "console.log writes 'Promise'" });
  push({ callStack: ['cb → log "Promise"'], caption: 'Pop console.log frame' });
  push({ callStack: [], caption: 'Pop the callback — microtask queue is now empty' });

  push({
    phase: 'task',
    webApis: [],
    tasks: ['cb → log "Timeout"'],
    caption: '0ms timer expires. Web API moves its callback into the task queue.',
  });
  push({
    callStack: ['cb → log "Timeout"'],
    tasks: [],
    caption: 'Event loop pulls one task and pushes it onto the call stack',
  });
  push({
    callStack: ["console.log('Timeout')", 'cb → log "Timeout"'],
    line: 4,
    caption: "The callback calls console.log('Timeout')",
  });
  push({
    consoleLines: ['Start', 'End', 'Promise', 'Timeout'],
    caption: "console.log writes 'Timeout'",
  });
  push({ callStack: ['cb → log "Timeout"'], caption: 'Pop console.log frame' });
  push({ callStack: [], caption: 'Pop the callback — everything is empty' });

  push({ phase: 'render', line: null, caption: 'Browser is now free to render. Event loop awaits new work.' });

  return frames;
}

export function EventLoopVisualizer() {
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
      title="Event loop"
      subtitle="Step through the classic sync + setTimeout + Promise snippet. Watch each call enter the right queue."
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
            <SourceView lines={SOURCE_LINES} activeLine={frame.line} />
          </Panel>

          <Panel title="Console output">
            <div className="p-4 min-h-[140px] font-mono text-[13px] space-y-1">
              <AnimatePresence initial={false}>
                {frame.consoleLines.map((line, i) => (
                  <motion.div
                    key={`${i}-${line}`}
                    layout
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex gap-2"
                  >
                    <span className="text-[hsl(var(--subtle-foreground))] w-5 text-right">
                      {i + 1}
                    </span>
                    <span>{line}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {frame.consoleLines.length === 0 && (
                <p className="text-[hsl(var(--subtle-foreground))]">No output yet…</p>
              )}
            </div>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['event-loop']} />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Task queue (macrotasks)">
            <div className="p-4">
              <ItemBucket items={frame.tasks} emptyText="No tasks pending" />
              <p className="mt-2 text-[11px] text-[hsl(var(--subtle-foreground))]">
                setTimeout, UI events. One per loop iteration.
              </p>
            </div>
          </Panel>
          <Panel title="Microtask queue">
            <div className="p-4">
              <ItemBucket items={frame.microtasks} tone="primary" emptyText="Microtask queue empty" />
              <p className="mt-2 text-[11px] text-[hsl(var(--subtle-foreground))]">
                Promise.then, queueMicrotask. Drained completely between tasks.
              </p>
            </div>
          </Panel>
          <Panel title="Web APIs (in flight)">
            <div className="p-4">
              <ItemBucket items={frame.webApis} emptyText="No active Web APIs" />
            </div>
          </Panel>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Panel title="Call stack">
              <StackView items={frame.callStack} emptyText="idle" />
            </Panel>
            <Panel title="Loop phase">
              <div className="p-4 space-y-2">
                {(['evaluate', 'task', 'microtasks', 'render'] as Phase[]).map((p) => (
                  <PhaseRow key={p} me={p} current={frame.phase} />
                ))}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </VisualizerShell>
  );
}

const PHASE_LABEL: Record<Phase, string> = {
  evaluate: 'Evaluate script',
  task: 'Run a task',
  microtasks: 'Drain microtasks',
  render: 'Render',
};

function PhaseRow({ me, current }: { me: Phase; current: Phase }) {
  const active = me === current;
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition-colors',
        active
          ? 'bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))]'
          : 'text-[hsl(var(--subtle-foreground))]',
      )}
    >
      <span
        className={cn(
          'w-4 h-4 rounded-full grid place-items-center text-[10px] font-semibold',
          active ? 'bg-[hsl(var(--primary))] text-white' : 'bg-[hsl(var(--border))]',
        )}
      >
        {active ? '→' : ''}
      </span>
      {PHASE_LABEL[me]}
    </div>
  );
}
