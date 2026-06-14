import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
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
import { AnimatePresence, motion } from 'framer-motion';

type Loc = 'stack' | 'suspended' | 'micro' | 'server';
type ActorId = 'engine' | 'loop' | 'server' | null;

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  consoleLines: string[];
  line: number | null;
  caption: string;
  actor: ActorId;
  activeId: string | null;
}

const SOURCE_LINES = [
  'async function load() {',
  "  console.log('A');",
  '  const user = await fetchUser();',
  "  console.log('B', user);",
  '  const posts = await fetchPosts();',
  "  console.log('C', posts);",
  "  return 'done';",
  '}',
  'load();',
  "console.log('D');",
];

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
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [],
    consoleLines: [],
    line: null,
    caption: 'Engine ready. Press Step to begin.',
    actor: null,
    activeId: null,
  });

  push({
    items: [it('ld', 'load()', 'stack', 'primary')],
    line: 9,
    actor: 'engine',
    activeId: 'ld',
    caption: 'Call load(). An async function starts running SYNCHRONOUSLY - no magic yet.',
  });
  push({
    consoleLines: ['A'],
    line: 2,
    actor: 'engine',
    caption: "console.log('A') runs inside load(), still synchronous.",
  });
  push({
    items: [
      it('ld', 'load()', 'stack', 'primary'),
      it('fu', 'fetchUser()', 'server', 'warning'),
    ],
    line: 3,
    actor: 'engine',
    activeId: 'fu',
    caption: 'fetchUser() fires - the request travels to the server. Now comes the await…',
  });
  push({
    items: [
      it('ld', 'load() · paused at await #1', 'suspended', 'primary'),
      it('fu', 'fetchUser()', 'server', 'warning'),
    ],
    line: 3,
    actor: 'engine',
    activeId: 'ld',
    caption:
      '→ Watch load() travel OFF the call stack into the suspended zone - its local variables go with it. Control returns to the caller.',
  });
  push({
    items: [
      it('ld', 'load() · paused at await #1', 'suspended', 'primary'),
      it('fu', 'fetchUser()', 'server', 'warning'),
      it('d', "console.log('D')", 'stack', 'neutral'),
    ],
    line: 10,
    actor: 'engine',
    activeId: 'd',
    caption: 'Top-level code keeps going - the await did NOT block the thread.',
  });
  push({
    consoleLines: ['A', 'D'],
    line: 10,
    actor: 'engine',
    caption: "D prints BEFORE B. This ordering surprises people - await yields, it doesn't wait in place.",
  });
  push({
    items: [
      it('ld', 'load() · paused at await #1', 'suspended', 'primary'),
      it('fu', 'fetchUser()', 'server', 'warning'),
    ],
    actor: 'engine',
    caption: 'Pop console.log - the stack is now empty.',
  });
  push({
    items: [
      it('ld', 'load() · paused at await #1', 'suspended', 'primary'),
      it('c1', 'resume load() after await #1', 'micro', 'success'),
    ],
    actor: 'server',
    activeId: 'c1',
    caption:
      '→ The server responds. The continuation (everything after the first await) is queued as a MICROTASK - same queue as Promise.then.',
  });
  push({
    items: [it('c1', 'resume load() after await #1', 'stack', 'success')],
    actor: 'loop',
    activeId: 'c1',
    caption:
      '→ Stack empty → the event loop moves the continuation onto the call stack. load() resumes exactly where it paused, locals intact.',
  });
  push({
    consoleLines: ['A', 'D', 'B user'],
    line: 4,
    actor: 'engine',
    caption: "console.log('B', user) runs - `user` holds the resolved value.",
  });
  push({
    items: [
      it('c1', 'resume load() after await #1', 'stack', 'success'),
      it('fp', 'fetchPosts()', 'server', 'warning'),
    ],
    line: 5,
    actor: 'engine',
    activeId: 'fp',
    caption: 'fetchPosts() fires; the second await is about to suspend again.',
  });
  push({
    items: [
      it('c1', 'load() · paused at await #2', 'suspended', 'success'),
      it('fp', 'fetchPosts()', 'server', 'warning'),
    ],
    line: 5,
    actor: 'engine',
    activeId: 'c1',
    caption: '→ Same dance: load() leaves the stack and waits in the suspended zone.',
  });
  push({
    items: [
      it('c1', 'load() · paused at await #2', 'suspended', 'success'),
      it('c2', 'resume load() after await #2', 'micro', 'success'),
    ],
    actor: 'server',
    activeId: 'c2',
    caption: '→ fetchPosts resolves; the second continuation enters the microtask queue.',
  });
  push({
    items: [it('c2', 'resume load() after await #2', 'stack', 'success')],
    actor: 'loop',
    activeId: 'c2',
    caption: '→ The event loop moves it back onto the stack.',
  });
  push({
    consoleLines: ['A', 'D', 'B user', 'C posts'],
    line: 6,
    actor: 'engine',
    caption: "console.log('C', posts) runs.",
  });
  push({
    items: [],
    line: 7,
    actor: 'engine',
    caption:
      "return 'done' resolves the promise that load() returned at the very start. Anyone awaiting load() is queued next.",
  });
  push({
    actor: null,
    caption:
      'Final order: A → D → B → C. async/await is Promise.then + the event loop wearing a synchronous-looking costume.',
  });

  return frames;
}

export function AsyncAwaitVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];
  const inZone = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="async / await under the hood"
      subtitle="An async function runs synchronously until the first await - then it leaves the stack and comes back as a microtask."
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
          <Panel title="Console">
            <div className="p-4 min-h-[100px] font-mono text-[13px] space-y-1">
              <AnimatePresence initial={false}>
                {frame.consoleLines.map((line, i) => (
                  <motion.div
                    key={`${i}-${line}`}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {line}
                  </motion.div>
                ))}
              </AnimatePresence>
              {frame.consoleLines.length === 0 && (
                <p className="text-[hsl(var(--subtle-foreground))]">No output yet…</p>
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="async/await is syntax sugar over promises. The function body runs synchronously until the first await; at that point the function suspends, returns a pending promise to the caller, and the rest of the body is scheduled as a microtask when the awaited promise settles. The thread is never blocked - that's why code after the call site can run before the line after the await. Errors from rejected promises re-throw at the await, so try/catch works naturally." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Runtime">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="JS engine" active={frame.actor === 'engine'} />
                <Actor label="Event loop" active={frame.actor === 'loop'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = who acts this step
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="Call stack"
                  hint="runs to completion"
                  direction="col-reverse"
                  minH="min-h-[220px]"
                  empty="idle"
                  highlight={frame.items.some((i) => i.loc === 'stack' && i.id === frame.activeId)}
                >
                  {inZone('stack')}
                </FlowZone>
                <div className="flex flex-col gap-3">
                  <FlowZone
                    title="Suspended functions"
                    hint="paused at an await, locals preserved"
                    direction="col"
                    empty="none suspended"
                  >
                    {inZone('suspended')}
                  </FlowZone>
                  <FlowZone
                    title="Microtask queue"
                    hint="continuations land here"
                    direction="col"
                    empty="empty"
                  >
                    {inZone('micro')}
                  </FlowZone>
                  <FlowZone title="Server" hint="in-flight requests" direction="col" empty="no requests">
                    {inZone('server')}
                  </FlowZone>
                </div>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
