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

type Loc = 'union' | 'circle' | 'square' | 'triangle' | 'never';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  line: number | null;
  caption: string;
  activeId: string | null;
}

const SOURCE_LINES = [
  'type Shape =',
  "  | { kind: 'circle'; r: number }",
  "  | { kind: 'square'; size: number }",
  "  | { kind: 'triangle'; base: number };",
  '',
  'function area(shape: Shape) {',
  '  switch (shape.kind) {',
  "    case 'circle':   return PI * shape.r ** 2;",
  "    case 'square':   return shape.size ** 2;",
  "    case 'triangle': return shape.base * h / 2;",
  '    default:',
  '      const x: never = shape; // exhaustive?',
  '  }',
  '}',
];

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

const UNION = [
  it('c', "{ kind: 'circle', r }", 'union', 'primary'),
  it('s', "{ kind: 'square', size }", 'union', 'success'),
  it('t', "{ kind: 'triangle', base }", 'union', 'warning'),
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: UNION,
    line: null,
    caption:
      'Shape is a union of three variants, each tagged by its literal `kind` - the discriminant.',
    activeId: null,
  });

  push({
    items: [it('c', "shape: { kind: 'circle', r }", 'circle', 'primary'), UNION[1], UNION[2]],
    line: 8,
    activeId: 'c',
    caption:
      "→ case 'circle': the checker pulls ONLY the circle variant into this branch. Inside, shape.r is safe - the other variants are impossible here.",
  });
  push({
    items: [
      it('c', "shape: { kind: 'circle', r }", 'circle', 'primary'),
      it('s', "shape: { kind: 'square', size }", 'square', 'success'),
      UNION[2],
    ],
    line: 9,
    activeId: 's',
    caption: "→ case 'square': the square variant travels into its branch; shape.size type-checks.",
  });
  push({
    items: [
      it('c', "shape: { kind: 'circle', r }", 'circle', 'primary'),
      it('s', "shape: { kind: 'square', size }", 'square', 'success'),
      it('t', "shape: { kind: 'triangle', base }", 'triangle', 'warning'),
    ],
    line: 10,
    activeId: 't',
    caption: "→ case 'triangle': the last variant is claimed.",
  });
  push({
    line: 12,
    caption:
      'default: every variant is handled, so `shape` here is type NEVER - the empty set. `const x: never = shape` compiles. The switch is provably exhaustive.',
  });
  push({
    items: [
      it('c', "shape: { kind: 'circle', r }", 'circle', 'primary'),
      it('s', "shape: { kind: 'square', size }", 'square', 'success'),
      it('t', "{ kind: 'triangle', base }", 'union', 'warning'),
    ],
    line: 10,
    activeId: 't',
    caption:
      "Now DELETE the triangle case (imagine a teammate added the variant but forgot the switch). Triangle returns to the unhandled pool…",
  });
  push({
    items: [
      it('c', "shape: { kind: 'circle', r }", 'circle', 'primary'),
      it('s', "shape: { kind: 'square', size }", 'square', 'success'),
      it('t', "kind: 'triangle' - UNHANDLED", 'never', 'danger'),
    ],
    line: 12,
    activeId: 't',
    caption:
      "→ …and lands on the never check. Error: Type '{ kind: \"triangle\" }' is not assignable to type 'never'. The COMPILER caught the missing case before any user did.",
  });

  return frames;
}

export function DiscriminatedUnionsVisualizer() {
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
      title="Discriminated unions"
      subtitle="A tag field turns a union into a state machine the compiler can check exhaustively."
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
          <InterviewAnswer text="A discriminated union gives every variant a shared literal tag (kind). Switching on the tag lets control-flow analysis narrow the union in each branch, so variant-specific properties are safe without casts. Assigning the leftover value to `never` in the default branch makes the switch exhaustive: adding a new variant without handling it becomes a compile error instead of a runtime bug. It's the standard pattern for typed Redux actions, API responses, and state machines." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Switch narrowing">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Control-flow analysis" active={frame.activeId !== null} />
              </div>
              <FlowZone title="Union - unhandled variants" direction="row" empty="all variants handled">
                {inZone('union')}
              </FlowZone>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FlowZone title="case 'circle'" direction="col" empty="·" highlight={frame.line === 8}>
                  {inZone('circle')}
                </FlowZone>
                <FlowZone title="case 'square'" direction="col" empty="·" highlight={frame.line === 9}>
                  {inZone('square')}
                </FlowZone>
                <FlowZone title="case 'triangle'" direction="col" empty="·" highlight={frame.line === 10}>
                  {inZone('triangle')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="default: const x: never = shape"
                  hint="anything landing here = compile error"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'never')}
                  empty="never stays empty - exhaustive ✓"
                >
                  {inZone('never')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
