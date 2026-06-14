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

type Loc = 'input' | 'gate' | 'output' | 'trueBranch' | 'falseBranch' | 'extracted';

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

type Part = 'mapped' | 'conditional' | 'infer';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

const SCENARIOS: Record<Part, { code: string; frames: Frame[] }> = {
  mapped: {
    code: 'type ReadonlyUser = {\n  readonly [K in keyof User]: User[K]\n};',
    frames: [
      {
        items: [
          it('id', 'id', 'input', 'primary'),
          it('name', 'name', 'input', 'primary'),
          it('role', 'role', 'input', 'primary'),
        ],
        caption: 'A mapped type iterates over keyof User - each key will pass through the mapping gate.',
        activeId: null,
      },
      {
        items: [
          it('id', 'id → +readonly', 'gate', 'warning'),
          it('name', 'name', 'input', 'primary'),
          it('role', 'role', 'input', 'primary'),
        ],
        caption: '→ K = "id" enters the gate; the readonly modifier is stamped on.',
        activeId: 'id',
      },
      {
        items: [
          it('id', 'readonly id: string', 'output', 'success'),
          it('name', 'name → +readonly', 'gate', 'warning'),
          it('role', 'role', 'input', 'primary'),
        ],
        caption: 'id lands in the output; name enters the gate.',
        activeId: 'name',
      },
      {
        items: [
          it('id', 'readonly id: string', 'output', 'success'),
          it('name', 'readonly name: string', 'output', 'success'),
          it('role', 'role → +readonly', 'gate', 'warning'),
        ],
        caption: 'One key at a time - the mapping is mechanical.',
        activeId: 'role',
      },
      {
        items: [
          it('id', 'readonly id: string', 'output', 'success'),
          it('name', 'readonly name: string', 'output', 'success'),
          it('role', "readonly role: 'admin' | 'user'", 'output', 'success'),
        ],
        caption:
          'Done - every property is readonly. Partial (+?), Required (-?), and Readonly are all this one pattern with different modifiers.',
        activeId: null,
      },
    ],
  },
  conditional: {
    code: "type IsString<T> =\n  T extends string ? 'yes' : 'no';\n\ntype A = IsString<'hi'>;   // ?\ntype B = IsString<42>;     // ?",
    frames: [
      {
        items: [it('a', "'hi'", 'input', 'primary'), it('b', '42', 'input', 'warning')],
        caption: 'A conditional type is an if/else for types: T extends string ? … : …',
        activeId: null,
      },
      {
        items: [it('a', "'hi' extends string?", 'gate', 'primary'), it('b', '42', 'input', 'warning')],
        caption: "→ 'hi' approaches the gate. Is the literal 'hi' assignable to string? Yes.",
        activeId: 'a',
      },
      {
        items: [it('a', "A = 'yes'", 'trueBranch', 'success'), it('b', '42', 'input', 'warning')],
        caption: '→ Routed to the TRUE branch.',
        activeId: 'a',
      },
      {
        items: [it('a', "A = 'yes'", 'trueBranch', 'success'), it('b', '42 extends string?', 'gate', 'warning')],
        caption: '→ 42 approaches. A number is not assignable to string.',
        activeId: 'b',
      },
      {
        items: [it('a', "A = 'yes'", 'trueBranch', 'success'), it('b', "B = 'no'", 'falseBranch', 'danger')],
        caption:
          "→ FALSE branch. Bonus: with a union input, conditionals DISTRIBUTE - IsString<'hi' | 42> checks each member separately and yields 'yes' | 'no'.",
        activeId: 'b',
      },
    ],
  },
  infer: {
    code: 'type Return<T> =\n  T extends (...a: never[]) => infer R\n    ? R\n    : never;\n\ntype N = Return<(x: number) => boolean>;',
    frames: [
      {
        items: [it('f', '(x: number) => boolean', 'input', 'primary')],
        caption: 'infer declares a type variable INSIDE the extends pattern and lets TS solve for it.',
        activeId: null,
      },
      {
        items: [it('f', 'matching (...a) => infer R', 'gate', 'primary')],
        caption:
          '→ The function type enters the pattern-match gate. TS aligns the shapes: the return position lines up with R.',
        activeId: 'f',
      },
      {
        items: [
          it('f', '(x: number) => boolean', 'gate', 'primary'),
          it('r', 'R = boolean', 'extracted', 'success'),
        ],
        caption: '→ Watch boolean get PULLED OUT of the function type - that extraction is infer.',
        activeId: 'r',
      },
      {
        items: [it('r', 'N = boolean', 'output', 'success')],
        caption:
          'The true branch returns R, so N = boolean. ReturnType, Parameters, Awaited - the built-ins are all infer patterns.',
        activeId: 'r',
      },
    ],
  },
};

const PARTS: { id: Part; label: string }[] = [
  { id: 'mapped', label: 'Mapped types' },
  { id: 'conditional', label: 'Conditional types' },
  { id: 'infer', label: 'infer' },
];

export function MappedConditionalTypesVisualizer() {
  const [part, setPart] = useState<Part>('mapped');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = SCENARIOS[part].frames;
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
      title="Mapped & conditional types"
      subtitle="The machinery behind every utility type: iterate keys, branch on assignability, extract with infer."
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
        {PARTS.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setPart(p.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              part === p.id
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Code">
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-[hsl(var(--foreground))]">
              <code>{SCENARIOS[part].code}</code>
            </pre>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Mapped types iterate over a union of keys ({ [K in keyof T]: ... }) and can add or remove ?/readonly modifiers - Partial, Required and Readonly are one-liners on this pattern. Conditional types branch on assignability (T extends U ? X : Y) and distribute over union inputs. infer declares a variable inside the extends pattern and lets the compiler solve for it, which is how ReturnType, Parameters and Awaited pull pieces out of existing types. Together they make types derivable from a single source of truth instead of hand-maintained." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Type machinery">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Type checker" active={frame.activeId !== null} />
              </div>
              <FlowZone title="Input" direction="row" empty="-">
                {inZone('input')}
              </FlowZone>
              <div className="mt-3">
                <FlowZone
                  title={part === 'mapped' ? 'Mapping gate - [K in keyof T]' : part === 'conditional' ? 'extends gate' : 'pattern-match gate'}
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'gate')}
                  empty="·"
                >
                  {inZone('gate')}
                </FlowZone>
              </div>
              {part === 'conditional' ? (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <FlowZone title="true branch" direction="col" empty="·">
                    {inZone('trueBranch')}
                  </FlowZone>
                  <FlowZone title="false branch" direction="col" empty="·">
                    {inZone('falseBranch')}
                  </FlowZone>
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-3">
                  {part === 'infer' && (
                    <FlowZone title="infer R - extracted" direction="row" highlight={frame.items.some((i) => i.loc === 'extracted')} empty="·">
                      {inZone('extracted')}
                    </FlowZone>
                  )}
                  <FlowZone title="Output type" direction="row" highlight={frame.items.some((i) => i.loc === 'output' && i.id === frame.activeId)} empty="empty">
                    {inZone('output')}
                  </FlowZone>
                </div>
              )}
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
