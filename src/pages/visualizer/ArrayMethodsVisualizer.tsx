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

type Loc = 'input' | 'filter' | 'map' | 'reduce' | 'rejected';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  acc: number;
  line: number | null;
  caption: string;
  activeId: string | null;
}

const SOURCE_LINES = [
  'const result = [1, 2, 3, 4, 5, 6]',
  '  .filter(n => n % 2 === 0)',
  '  .map(n => n * 10)',
  '  .reduce((sum, n) => sum + n, 0);',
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
      acc: f.acc ?? prev.acc,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  const nums = [1, 2, 3, 4, 5, 6];
  const start = nums.map((n) => it(`n${n}`, String(n), 'input', 'primary'));

  frames.push({
    items: start,
    acc: 0,
    line: null,
    caption: 'Six numbers enter a filter → map → reduce pipeline. Each element travels the whole path.',
    activeId: null,
  });

  // filter steps
  const afterFilter: Item[] = [];
  for (const n of nums) {
    const pass = n % 2 === 0;
    const others = nums
      .filter((m) => m > n)
      .map((m) => it(`n${m}`, String(m), 'input', 'primary'));
    if (pass) afterFilter.push(it(`n${n}`, String(n), 'filter', 'primary'));
    else afterFilter.push(it(`n${n}`, `${n} ✗`, 'rejected', 'danger'));
    push({
      items: [...afterFilter, ...others],
      line: 2,
      activeId: `n${n}`,
      caption: pass
        ? `filter(${n}): ${n} % 2 === 0 → true. ${n} passes the gate.`
        : `filter(${n}): ${n} % 2 === 0 → false. ${n} is dropped - it never reaches map.`,
    });
  }

  // map steps
  const evens = [2, 4, 6];
  const mapped: Item[] = [];
  for (const n of evens) {
    mapped.push(it(`n${n}`, `${n} → ${n * 10}`, 'map', 'warning'));
    const remaining = evens
      .filter((m) => m > n)
      .map((m) => it(`n${m}`, String(m), 'filter', 'primary'));
    const rejectedChips = [1, 3, 5].map((m) => it(`n${m}`, `${m} ✗`, 'rejected', 'danger'));
    push({
      items: [...mapped, ...remaining, ...rejectedChips],
      line: 3,
      activeId: `n${n}`,
      caption: `map(${n}): the survivor transforms - ${n} becomes ${n * 10}. map returns a NEW array; the original is untouched.`,
    });
  }

  // reduce steps
  let acc = 0;
  const reduced: Item[] = [];
  for (const n of evens) {
    acc += n * 10;
    reduced.push(it(`n${n}`, `+${n * 10}`, 'reduce', 'success'));
    const remainingMapped = evens
      .filter((m) => m > n)
      .map((m) => it(`n${m}`, `${m * 10}`, 'map', 'warning'));
    const rejectedChips = [1, 3, 5].map((m) => it(`n${m}`, `${m} ✗`, 'rejected', 'danger'));
    push({
      items: [...reduced, ...remainingMapped, ...rejectedChips],
      acc,
      line: 4,
      activeId: `n${n}`,
      caption: `reduce: accumulator ${acc - n * 10} + ${n * 10} = ${acc}. The callback receives (sum, element) and returns the next sum.`,
    });
  }

  push({
    acc,
    line: null,
    caption:
      'result = 120. Three passes over the data - readable and immutable. (For huge arrays, a single loop or for...of avoids the intermediate arrays.)',
  });

  return frames;
}

export function ArrayMethodsVisualizer() {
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
      title="filter → map → reduce"
      subtitle="Watch each element travel the pipeline: rejected at the gate, transformed, then folded into one value."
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
          <InterviewAnswer text="filter keeps elements whose callback returns true, map transforms each element 1:1, and reduce folds the array into a single value via an accumulator - all three return new values and leave the original array untouched (unlike sort/splice, which mutate). Chaining reads declaratively but makes one pass per method with intermediate arrays; for hot paths, a single reduce or a plain loop does it in one pass. Know the callback signatures - especially reduce's (accumulator, element, index) and its initial value." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Pipeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Pipeline" active={frame.activeId !== null} />
                <span className="ml-auto rounded-md border border-[hsl(var(--border))] px-2.5 py-1 font-mono text-[12px]">
                  accumulator: <span className="text-[hsl(var(--success))]">{frame.acc}</span>
                </span>
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="Input [1..6]" direction="row" minH="min-h-[52px]" empty="consumed">
                  {inZone('input')}
                </FlowZone>
                <FlowZone
                  title="filter(n % 2 === 0)"
                  hint="the gate"
                  direction="row"
                  minH="min-h-[52px]"
                  highlight={frame.line === 2}
                  empty="·"
                >
                  {inZone('filter')}
                </FlowZone>
                <FlowZone
                  title="map(n * 10)"
                  hint="the transformer"
                  direction="row"
                  minH="min-h-[52px]"
                  highlight={frame.line === 3}
                  empty="·"
                >
                  {inZone('map')}
                </FlowZone>
                <FlowZone
                  title="reduce(sum + n, 0)"
                  hint="the fold"
                  direction="row"
                  minH="min-h-[52px]"
                  highlight={frame.line === 4}
                  empty="·"
                >
                  {inZone('reduce')}
                </FlowZone>
                <FlowZone title="Rejected by filter" direction="row" minH="min-h-[44px]" empty="none">
                  {inZone('rejected')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
