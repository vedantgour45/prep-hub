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
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type Loc = 'left' | 'right' | 'toPrimitive' | 'toNumber' | 'verdict';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'spec' | null;
  activeId: string | null;
  verdict?: string;
}

interface Scenario {
  id: string;
  expr: string;
  frames: Frame[];
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function tl(first: Frame, steps: Partial<Frame>[]): Frame[] {
  const frames = [first];
  for (const f of steps) {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : 'spec',
      activeId: f.activeId !== undefined ? f.activeId : null,
      verdict: f.verdict ?? prev.verdict,
    });
  }
  return frames;
}

function buildScenarios(): Scenario[] {
  return [
    {
      id: 'empty-zero',
      expr: "'' == 0",
      frames: tl(
        {
          items: [it('l', "'' (string)", 'left', 'primary'), it('r', '0 (number)', 'right', 'warning')],
          caption: 'Loose equality with different types - the coercion machine starts.',
          actor: null,
          activeId: null,
        },
        [
          {
            items: [it('l', "'' → ToNumber", 'toNumber', 'primary'), it('r', '0 (number)', 'right', 'warning')],
            activeId: 'l',
            caption: 'Rule: string == number → convert the STRING to a number.',
          },
          {
            items: [it('l', "'' became 0", 'left', 'primary'), it('r', '0 (number)', 'right', 'warning')],
            activeId: 'l',
            caption: "ToNumber('') is 0 - the empty string is falsy-numeric.",
          },
          {
            items: [it('v', '0 == 0 → true', 'verdict', 'warning')],
            activeId: 'v',
            verdict: 'true',
            caption: "Verdict: true. Surprising? That's why linters ban ==.",
          },
        ],
      ),
    },
    {
      id: 'array-false',
      expr: '[] == false',
      frames: tl(
        {
          items: [it('l', '[] (object)', 'left', 'primary'), it('r', 'false (boolean)', 'right', 'warning')],
          caption: 'An object compared to a boolean - TWO coercions are coming.',
          actor: null,
          activeId: null,
        },
        [
          {
            items: [it('l', '[] (object)', 'left', 'primary'), it('r', 'false → ToNumber', 'toNumber', 'warning')],
            activeId: 'r',
            caption: 'Rule: booleans convert first. ToNumber(false) = 0.',
          },
          {
            items: [it('l', '[] → ToPrimitive', 'toPrimitive', 'primary'), it('r', '0', 'right', 'warning')],
            activeId: 'l',
            caption: "Now object == number → ToPrimitive([]) calls toString → ''.",
          },
          {
            items: [it('l', "'' → ToNumber", 'toNumber', 'primary'), it('r', '0', 'right', 'warning')],
            activeId: 'l',
            caption: "String vs number again: ToNumber('') = 0.",
          },
          {
            items: [it('v', '0 == 0 → true', 'verdict', 'warning')],
            activeId: 'v',
            verdict: 'true',
            caption: 'Verdict: true. An empty array loosely equals false after THREE conversions.',
          },
        ],
      ),
    },
    {
      id: 'null-undef',
      expr: 'null == undefined',
      frames: tl(
        {
          items: [it('l', 'null', 'left', 'primary'), it('r', 'undefined', 'right', 'warning')],
          caption: 'The one special case the spec carved out.',
          actor: null,
          activeId: null,
        },
        [
          {
            items: [it('v', 'true (special rule)', 'verdict', 'success')],
            activeId: 'v',
            verdict: 'true',
            caption:
              'null == undefined is true by definition - and neither equals anything else loosely. This makes `x == null` a useful idiom for "null or undefined".',
          },
        ],
      ),
    },
    {
      id: 'plus-minus',
      expr: "'5' + 3  vs  '5' - 3",
      frames: tl(
        {
          items: [it('l', "'5' (string)", 'left', 'primary'), it('r', '3 (number)', 'right', 'warning')],
          caption: 'Same operands, two operators, opposite coercions.',
          actor: null,
          activeId: null,
        },
        [
          {
            items: [it('l', "'5'", 'left', 'primary'), it('r', "3 → '3'", 'toPrimitive', 'warning')],
            activeId: 'r',
            caption: "+ prefers STRINGS: if either side is a string, the other converts. 3 becomes '3'.",
          },
          {
            items: [it('v', "'5' + '3' → '53'", 'verdict', 'warning')],
            activeId: 'v',
            verdict: "'53'",
            caption: "Concatenation: '53'. The #1 source of string-math bugs.",
          },
          {
            items: [it('l2', "'5' → ToNumber", 'toNumber', 'primary'), it('r2', '3', 'right', 'warning')],
            activeId: 'l2',
            caption: "Now the minus: - is NUMBERS-ONLY, so '5' converts to 5.",
          },
          {
            items: [it('v2', '5 - 3 → 2', 'verdict', 'success')],
            activeId: 'v2',
            verdict: '2',
            caption: "'5' - 3 is 2. The asymmetry between + and - is a favorite interview trap.",
          },
        ],
      ),
    },
    {
      id: 'nan',
      expr: 'NaN === NaN',
      frames: tl(
        {
          items: [it('l', 'NaN', 'left', 'primary'), it('r', 'NaN', 'right', 'warning')],
          caption: 'Strict equality - same type, so no coercion at all.',
          actor: null,
          activeId: null,
        },
        [
          {
            items: [it('v', 'false!', 'verdict', 'danger')],
            activeId: 'v',
            verdict: 'false',
            caption:
              'NaN is the only value not equal to itself (IEEE 754 rule). Use Number.isNaN(x) or Object.is(x, NaN) to test for it.',
          },
        ],
      ),
    },
    {
      id: 'float',
      expr: '0.1 + 0.2 === 0.3',
      frames: tl(
        {
          items: [it('l', '0.1 + 0.2', 'left', 'primary'), it('r', '0.3', 'right', 'warning')],
          caption: 'No coercion here - this one is about floating point.',
          actor: null,
          activeId: null,
        },
        [
          {
            items: [it('l', '0.30000000000000004', 'toNumber', 'primary'), it('r', '0.3', 'right', 'warning')],
            activeId: 'l',
            caption: 'Binary floats cannot represent 0.1 or 0.2 exactly; the sum carries a tiny error.',
          },
          {
            items: [it('v', 'false', 'verdict', 'danger')],
            activeId: 'v',
            verdict: 'false',
            caption:
              'Verdict: false. Compare with an epsilon (Math.abs(a-b) < Number.EPSILON) or work in integer cents for money.',
          },
        ],
      ),
    },
  ];
}

export function TypeCoercionVisualizer() {
  const scenarios = useMemo(() => buildScenarios(), []);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = scenarios[scenarioIdx].frames;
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
      title="Type coercion & equality"
      subtitle="Step operands through the abstract-equality machine and see why == surprises people."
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
        {scenarios.map((s, i) => (
          <button
            key={s.id}
            onClick={() => {
              setScenarioIdx(i);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 font-mono text-[12px] transition-colors focus-ring',
              scenarioIdx === i
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {s.expr}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="== applies the abstract equality algorithm: null == undefined is a special true; string vs number converts the string with ToNumber; booleans convert to numbers first; objects convert via ToPrimitive (valueOf/toString) and the comparison restarts. === skips all of that - different types are simply unequal - which is why it's the default choice. Separately, + concatenates when either operand is a string, while -, *, / always convert to numbers; and NaN !== NaN, so use Number.isNaN." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Coercion machine">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Spec algorithm" active={frame.actor === 'spec'} />
                {frame.verdict && (
                  <span className="ml-auto rounded-md border border-[hsl(var(--border))] px-2.5 py-1 font-mono text-[12px]">
                    result: <span className="text-[hsl(var(--primary))]">{frame.verdict}</span>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FlowZone title="Left operand" direction="col" empty="-">
                  {inZone('left')}
                </FlowZone>
                <FlowZone title="Right operand" direction="col" empty="-">
                  {inZone('right')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <FlowZone
                  title="ToPrimitive gate"
                  hint="objects → valueOf / toString"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'toPrimitive')}
                  empty="·"
                >
                  {inZone('toPrimitive')}
                </FlowZone>
                <FlowZone
                  title="ToNumber gate"
                  hint="strings & booleans → number"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'toNumber')}
                  empty="·"
                >
                  {inZone('toNumber')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="Verdict"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'verdict')}
                  empty="comparison still running…"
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
