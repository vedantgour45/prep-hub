import { useCallback, useState } from 'react';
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
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type Loc = 'candidate' | 'checking' | 'matched' | 'verdict';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  activeId: string | null;
}

interface Scenario {
  id: string;
  label: string;
  code: string;
  frames: Frame[];
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

const TARGET_PROPS = ['x: number', 'y: number'];

const SCENARIOS: Scenario[] = [
  {
    id: 'exact',
    label: 'Exact match',
    code: 'const p = { x: 1, y: 2 };\nconst pt: Point = p; // ?',
    frames: [
      {
        items: [
          it('x', 'x: 1 (number)', 'candidate', 'primary'),
          it('y', 'y: 2 (number)', 'candidate', 'primary'),
        ],
        caption: 'Point needs x and y as numbers. The candidate object offers both.',
        activeId: null,
      },
      {
        items: [
          it('x', 'x: number ✓', 'matched', 'success'),
          it('y', 'y: 2 (number)', 'candidate', 'primary'),
        ],
        caption: 'The checker matches by SHAPE: x exists with the right type - slot filled.',
        activeId: 'x',
      },
      {
        items: [
          it('x', 'x: number ✓', 'matched', 'success'),
          it('y', 'y: number ✓', 'matched', 'success'),
        ],
        caption: 'y matches too. Every required slot is satisfied.',
        activeId: 'y',
      },
      {
        items: [
          it('x', 'x: number ✓', 'matched', 'success'),
          it('y', 'y: number ✓', 'matched', 'success'),
          it('v', 'assignable ✓', 'verdict', 'success'),
        ],
        caption:
          'Assignable. Note: the name "Point" never mattered - only the structure. TS has no nominal types.',
        activeId: 'v',
      },
    ],
  },
  {
    id: 'extra',
    label: 'Extra property',
    code: 'const p = { x: 1, y: 2, z: 3 };\nconst a: Point = p;        // ok!\nconst b: Point = { x:1, y:2, z:3 }; // error',
    frames: [
      {
        items: [
          it('x', 'x: 1', 'candidate', 'primary'),
          it('y', 'y: 2', 'candidate', 'primary'),
          it('z', 'z: 3 (extra)', 'candidate', 'warning'),
        ],
        caption: 'The candidate has MORE than Point requires. Does that break assignability?',
        activeId: null,
      },
      {
        items: [
          it('x', 'x ✓', 'matched', 'success'),
          it('y', 'y ✓', 'matched', 'success'),
          it('z', 'z: 3 (ignored)', 'candidate', 'warning'),
        ],
        caption: 'Both required slots fill. The extra z just stays behind - structural typing only checks what the target NEEDS.',
        activeId: 'z',
      },
      {
        items: [
          it('x', 'x ✓', 'matched', 'success'),
          it('y', 'y ✓', 'matched', 'success'),
          it('z', 'z: 3 (ignored)', 'candidate', 'warning'),
          it('v', 'assignable via variable ✓', 'verdict', 'success'),
        ],
        caption: 'Assignable - when it comes through a variable.',
        activeId: 'v',
      },
      {
        items: [
          it('z2', 'z: 3 in fresh literal', 'checking', 'danger'),
          it('v2', 'error: excess property', 'verdict', 'danger'),
        ],
        caption:
          'BUT a fresh object literal assigned directly gets the EXCESS PROPERTY CHECK - z is flagged as a probable typo. Same shape, different rule. Classic interview nuance.',
        activeId: 'v2',
      },
    ],
  },
  {
    id: 'missing',
    label: 'Missing property',
    code: 'const p = { x: 1 };\nconst pt: Point = p; // ?',
    frames: [
      {
        items: [it('x', 'x: 1', 'candidate', 'primary')],
        caption: 'The candidate only has x. Point requires x AND y.',
        activeId: null,
      },
      {
        items: [it('x', 'x ✓', 'matched', 'success')],
        caption: 'x matches…',
        activeId: 'x',
      },
      {
        items: [
          it('x', 'x ✓', 'matched', 'success'),
          it('v', "error: 'y' is missing", 'verdict', 'danger'),
        ],
        caption:
          "The y slot stays empty → not assignable. Error: Property 'y' is missing in type '{ x: number }'.",
        activeId: 'v',
      },
    ],
  },
];

export function StructuralTypingVisualizer() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = SCENARIOS[scenarioIdx].frames;
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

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
      title="Structural typing"
      subtitle="TypeScript compares shapes, not names. If it has the right properties, it IS the type."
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

      <div className="mt-4 flex flex-wrap gap-2">
        {SCENARIOS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => {
              setScenarioIdx(i);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              scenarioIdx === i
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Code">
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-[hsl(var(--foreground))]">
              <code>{`interface Point { x: number; y: number }\n\n${SCENARIOS[scenarioIdx].code}`}</code>
            </pre>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="TypeScript uses structural typing: a value is assignable to a type if its shape satisfies all the target's required members - declared names and explicit implements clauses are irrelevant. Extra properties are fine when the value arrives via a variable, but fresh object literals get an excess-property check to catch typos. This is why two independently-declared interfaces with the same members are interchangeable, unlike nominal systems such as Java's." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Assignability check">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Type checker" active={frame.activeId !== null} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="Candidate value" hint="what you're assigning" direction="col" minH="min-h-[120px]" empty="-">
                  {inZone('candidate')}
                  {inZone('checking')}
                </FlowZone>
                <FlowZone
                  title="Point - required slots"
                  hint={TARGET_PROPS.join(' · ')}
                  direction="col"
                  minH="min-h-[120px]"
                  highlight={frame.items.some((i) => i.loc === 'matched' && i.id === frame.activeId)}
                  empty="slots empty"
                >
                  {inZone('matched')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="Verdict"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'verdict')}
                  empty="checking…"
                >
                  {inZone('verdict')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
