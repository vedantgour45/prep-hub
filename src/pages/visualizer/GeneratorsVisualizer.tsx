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

type Loc = 'caller' | 'genBody' | 'values';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  genState: string;
  locals: string;
  line: number | null;
  caption: string;
  actor: 'caller' | 'generator' | null;
  activeId: string | null;
}

const SOURCE_LINES = [
  'function* counter() {',
  '  let total = 0;',
  '  const a = yield total;   // pause 1',
  '  total += a;',
  '  const b = yield total;   // pause 2',
  '  total += b;',
  '  return total;',
  '}',
  '',
  'const gen = counter();',
  'gen.next();    // ?',
  'gen.next(10);  // ?',
  'gen.next(5);   // ?',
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
      genState: f.genState ?? prev.genState,
      locals: f.locals ?? prev.locals,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [],
    genState: '-',
    locals: '-',
    line: null,
    caption: 'A generator can pause mid-function and resume later, keeping its locals alive.',
    actor: null,
    activeId: null,
  });

  push({
    items: [it('gen', 'gen (generator object)', 'caller', 'primary')],
    genState: 'suspended-start',
    line: 10,
    actor: 'caller',
    activeId: 'gen',
    caption:
      'counter() returns a generator object - but NO body code has run yet. The most-missed detail.',
  });
  push({
    items: [
      it('gen', 'gen', 'caller', 'primary'),
      it('c1', '.next() → control enters body', 'genBody', 'warning'),
    ],
    genState: 'running',
    locals: 'total = 0',
    line: 3,
    actor: 'caller',
    activeId: 'c1',
    caption:
      '→ First .next(): control travels INTO the body, runs until the first yield. total is initialized to 0.',
  });
  push({
    items: [
      it('gen', 'gen', 'caller', 'primary'),
      it('v1', '{ value: 0, done: false }', 'values', 'success'),
    ],
    genState: 'suspended at yield (line 3)',
    locals: 'total = 0',
    line: 3,
    actor: 'generator',
    activeId: 'v1',
    caption:
      '→ yield total: the value 0 travels OUT to the caller; the function FREEZES mid-line. Its locals stay alive in the suspended frame.',
  });
  push({
    items: [
      it('gen', 'gen', 'caller', 'primary'),
      it('v1', '{ value: 0 }', 'values', 'success'),
      it('a1', '.next(10) → a = 10', 'genBody', 'warning'),
    ],
    genState: 'running',
    locals: 'total = 0, a = 10',
    line: 3,
    actor: 'caller',
    activeId: 'a1',
    caption:
      '→ .next(10) sends a value IN: it becomes the RESULT of the paused yield expression - a = 10. Two-way communication.',
  });
  push({
    items: [
      it('gen', 'gen', 'caller', 'primary'),
      it('v1', '{ value: 0 }', 'values', 'success'),
      it('v2', '{ value: 10, done: false }', 'values', 'success'),
    ],
    genState: 'suspended at yield (line 5)',
    locals: 'total = 10',
    line: 5,
    actor: 'generator',
    activeId: 'v2',
    caption: 'Execution continues to the second yield: total += 10, then yields 10 and freezes again.',
  });
  push({
    items: [
      it('gen', 'gen', 'caller', 'primary'),
      it('v1', '{ value: 0 }', 'values', 'success'),
      it('v2', '{ value: 10 }', 'values', 'success'),
      it('v3', '{ value: 15, done: TRUE }', 'values', 'primary'),
    ],
    genState: 'done',
    locals: '(frame released)',
    line: 7,
    actor: 'caller',
    activeId: 'v3',
    caption:
      '→ .next(5): b = 5, total = 15, and return total ends the generator - { value: 15, done: true }. Further .next() calls return { value: undefined, done: true } without entering the body.',
  });
  push({
    genState: 'done',
    actor: null,
    caption:
      'This pause/resume machinery is what async/await compiles down to conceptually - and it powers lazy iteration: for...of pulls values one at a time, on demand.',
  });

  return frames;
}

export function GeneratorsVisualizer() {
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
      title="Generators"
      subtitle="Functions that pause at yield and resume with their locals intact - values travel both ways."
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
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Calling a generator function returns a generator object without running the body. Each .next() runs to the next yield, sends that value out, and suspends the frame with all locals preserved; .next(arg) resumes by making arg the value of the paused yield expression - communication flows both directions. return (or falling off the end) flips done to true. Generators enable lazy/infinite sequences, custom iterables, and are the conceptual foundation of async/await." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Caller ⇄ generator">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Caller" active={frame.actor === 'caller'} />
                <Actor label="Generator" active={frame.actor === 'generator'} />
                <span className="ml-auto rounded-md border border-[hsl(var(--border))] px-2.5 py-1 font-mono text-[11px]">
                  state: <span className="text-[hsl(var(--primary))]">{frame.genState}</span>
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="Caller scope" direction="col" minH="min-h-[90px]" empty="-">
                  {inZone('caller')}
                </FlowZone>
                <FlowZone
                  title="Generator body"
                  hint={`locals: ${frame.locals}`}
                  direction="col"
                  minH="min-h-[90px]"
                  highlight={frame.items.some((i) => i.loc === 'genBody')}
                  empty="not running"
                >
                  {inZone('genBody')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone title="Yielded values (received by caller)" direction="row" minH="min-h-[64px]" empty="none yet">
                  {inZone('values')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
