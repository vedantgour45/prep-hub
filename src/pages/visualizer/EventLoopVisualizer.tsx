import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import {
  Actor,
  Caption,
  FlowBoard,
  FlowItem,
  FlowZone,
  InterviewAnswer,
  Panel,
  ProgressBar,
  SourceView,
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';
import { AnimatePresence, motion } from 'framer-motion';

type Phase = 'evaluate' | 'task' | 'microtasks' | 'render';
type Loc = 'stack' | 'micro' | 'task' | 'webapi';
type ActorId = 'engine' | 'loop' | 'webapi' | null;

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  consoleLines: string[];
  phase: Phase;
  line: number | null;
  caption: string;
  actor: ActorId;
  /** id of the item currently being acted on (gets a ring). */
  activeId: string | null;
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

// Item factory - ids stay stable across frames so FlowItem animates the
// physical move whenever an item's `loc` changes.
const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      consoleLines: f.consoleLines ?? prev.consoleLines,
      phase: f.phase ?? prev.phase,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [],
    consoleLines: [],
    phase: 'evaluate',
    line: null,
    caption: 'Engine ready. Press Step to begin.',
    actor: null,
    activeId: null,
  });

  // ── Synchronous pass ──
  push({
    items: [it('s1', "console.log('Start')", 'stack', 'neutral')],
    line: 1,
    actor: 'engine',
    activeId: 's1',
    caption: "Push console.log('Start') onto the call stack.",
  });
  push({
    consoleLines: ['Start'],
    line: 1,
    actor: 'engine',
    caption: "console.log writes 'Start' to the console.",
  });
  push({
    items: [],
    actor: 'engine',
    caption: 'Pop console.log - stack frame completes.',
  });

  push({
    items: [it('st', 'setTimeout(cb, 0)', 'stack', 'neutral')],
    line: 3,
    actor: 'engine',
    activeId: 'st',
    caption: 'Push the setTimeout call.',
  });
  push({
    items: [
      it('st', 'setTimeout(cb, 0)', 'stack', 'neutral'),
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
    ],
    line: 3,
    actor: 'webapi',
    activeId: 't1',
    caption:
      'The browser Web API takes the callback and starts a 0 ms timer. Note: the callback leaves JS land entirely.',
  });
  push({
    items: [it('t1', "cb → log 'Timeout'", 'webapi', 'warning')],
    actor: 'engine',
    caption: 'Pop setTimeout - the engine returns to the top level.',
  });

  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('p1', 'Promise.resolve().then(cb)', 'stack', 'neutral'),
    ],
    line: 7,
    actor: 'engine',
    activeId: 'p1',
    caption: 'Push the .then registration.',
  });
  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('p1', 'Promise.resolve().then(cb)', 'stack', 'neutral'),
      it('m1', "cb → log 'Promise'", 'micro', 'primary'),
    ],
    line: 7,
    actor: 'engine',
    activeId: 'm1',
    caption:
      'The promise is already resolved, so .then schedules its callback straight into the microtask queue.',
  });
  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('m1', "cb → log 'Promise'", 'micro', 'primary'),
    ],
    actor: 'engine',
    caption: 'Pop the .then call.',
  });

  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('m1', "cb → log 'Promise'", 'micro', 'primary'),
      it('s2', "console.log('End')", 'stack', 'neutral'),
    ],
    line: 11,
    actor: 'engine',
    activeId: 's2',
    caption: "Push console.log('End').",
  });
  push({
    consoleLines: ['Start', 'End'],
    line: 11,
    actor: 'engine',
    caption: "console.log writes 'End'.",
  });
  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('m1', "cb → log 'Promise'", 'micro', 'primary'),
    ],
    actor: 'engine',
    caption: 'Pop console.log - the script body is finished. The stack is empty.',
  });

  // ── Microtask drain ──
  push({
    phase: 'microtasks',
    actor: 'loop',
    caption:
      'Stack empty → the event loop wakes up. Rule #1: drain ALL microtasks before touching the task queue.',
  });
  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('m1', "cb → log 'Promise'", 'stack', 'primary'),
    ],
    actor: 'loop',
    activeId: 'm1',
    caption:
      '→ Watch the .then callback travel from the microtask queue onto the call stack. The event loop carried it there.',
  });
  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('m1', "cb → log 'Promise'", 'stack', 'primary'),
      it('l1', "console.log('Promise')", 'stack', 'neutral'),
    ],
    line: 8,
    actor: 'engine',
    activeId: 'l1',
    caption: "The callback body calls console.log('Promise') - a new frame on top.",
  });
  push({
    consoleLines: ['Start', 'End', 'Promise'],
    line: 8,
    actor: 'engine',
    caption: "console.log writes 'Promise'.",
  });
  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'webapi', 'warning'),
      it('m1', "cb → log 'Promise'", 'stack', 'primary'),
    ],
    actor: 'engine',
    caption: 'Pop the console.log frame.',
  });
  push({
    items: [it('t1', "cb → log 'Timeout'", 'webapi', 'warning')],
    actor: 'loop',
    caption: 'Pop the callback. Microtask queue is empty - the drain is complete.',
  });

  // ── Task queue ──
  push({
    phase: 'task',
    items: [it('t1', "cb → log 'Timeout'", 'task', 'warning')],
    actor: 'webapi',
    activeId: 't1',
    caption:
      '→ The 0 ms timer expired long ago. Watch the Web API hand the callback to the task queue (NOT the stack - it must wait its turn).',
  });
  push({
    items: [it('t1', "cb → log 'Timeout'", 'stack', 'warning')],
    actor: 'loop',
    activeId: 't1',
    caption:
      '→ The event loop pulls exactly ONE task and moves it onto the empty call stack.',
  });
  push({
    items: [
      it('t1', "cb → log 'Timeout'", 'stack', 'warning'),
      it('l2', "console.log('Timeout')", 'stack', 'neutral'),
    ],
    line: 4,
    actor: 'engine',
    activeId: 'l2',
    caption: "The callback body calls console.log('Timeout').",
  });
  push({
    consoleLines: ['Start', 'End', 'Promise', 'Timeout'],
    line: 4,
    actor: 'engine',
    caption: "console.log writes 'Timeout'.",
  });
  push({
    items: [it('t1', "cb → log 'Timeout'", 'stack', 'warning')],
    actor: 'engine',
    caption: 'Pop the console.log frame.',
  });
  push({
    items: [],
    actor: 'loop',
    caption: 'Pop the callback - stack, queues, and Web APIs are all empty.',
  });

  push({
    phase: 'render',
    actor: null,
    caption:
      'The browser is now free to render a frame. The event loop sleeps until new work arrives.',
  });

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
  const inZone = (loc: Loc) => frame.items.filter((i) => i.loc === loc);

  const renderItems = (loc: Loc) =>
    inZone(loc).map((i) => (
      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
        {i.label}
      </FlowItem>
    ));

  return (
    <VisualizerShell
      title="Event loop"
      subtitle="Step through the classic sync + setTimeout + Promise snippet. Every callback physically travels between the stack, the queues, and the Web APIs."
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
            <div className="p-4 min-h-[120px] font-mono text-[13px] space-y-1">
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
          <Panel title="Runtime">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="JS engine" active={frame.actor === 'engine'} />
                <Actor label="Event loop" active={frame.actor === 'loop'} />
                <Actor label="Web APIs" active={frame.actor === 'webapi'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = who acts this step
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="Call stack"
                  hint="LIFO - top runs"
                  direction="col-reverse"
                  minH="min-h-[248px]"
                  highlight={inZone('stack').some((i) => i.id === frame.activeId)}
                  empty="idle"
                >
                  {renderItems('stack')}
                </FlowZone>

                <div className="flex flex-col gap-3">
                  <FlowZone
                    title="Web APIs"
                    hint="timers · fetch · DOM"
                    direction="col"
                    empty="nothing in flight"
                  >
                    {renderItems('webapi')}
                  </FlowZone>
                  <FlowZone
                    title="Microtask queue"
                    hint="drained completely first"
                    direction="col"
                    highlight={frame.phase === 'microtasks'}
                    empty="empty"
                  >
                    {renderItems('micro')}
                  </FlowZone>
                  <FlowZone
                    title="Task queue"
                    hint="one per loop turn"
                    direction="col"
                    highlight={frame.phase === 'task'}
                    empty="empty"
                  >
                    {renderItems('task')}
                  </FlowZone>
                </div>
              </div>
            </FlowBoard>
          </Panel>

          <Panel title="Loop phase">
            <div className="p-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['evaluate', 'microtasks', 'task', 'render'] as Phase[]).map((p) => (
                <PhaseRow key={p} me={p} current={frame.phase} />
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}

const PHASE_LABEL: Record<Phase, string> = {
  evaluate: 'Evaluate script',
  microtasks: 'Drain microtasks',
  task: 'Run a task',
  render: 'Render',
};

function PhaseRow({ me, current }: { me: Phase; current: Phase }) {
  const active = me === current;
  return (
    <div
      className={cn(
        'flex items-center justify-center gap-2 rounded-md px-2 py-2 text-center text-[12px] transition-colors',
        active
          ? 'bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))] font-medium'
          : 'text-[hsl(var(--subtle-foreground))]',
      )}
    >
      {PHASE_LABEL[me]}
    </div>
  );
}
