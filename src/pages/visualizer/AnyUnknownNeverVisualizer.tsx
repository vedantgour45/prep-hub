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

type Loc = 'values' | 'any' | 'unknown' | 'never' | 'stringSlot' | 'blocked';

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
  guardOpen?: boolean;
}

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
      caption: f.caption ?? '',
      activeId: f.activeId !== undefined ? f.activeId : null,
      guardOpen: f.guardOpen ?? prev.guardOpen,
    });
  };

  frames.push({
    items: [
      it('s', "'hello' (string)", 'values', 'primary'),
      it('n', '42 (number)', 'values', 'success'),
      it('j', 'JSON.parse(...) result', 'values', 'warning'),
    ],
    caption:
      'Three values. Where can each travel? any, unknown and never are about ASSIGNABILITY in both directions.',
    activeId: null,
    guardOpen: false,
  });

  push({
    items: [
      it('s', "'hello'", 'any', 'primary'),
      it('n', '42', 'values', 'success'),
      it('j', 'JSON.parse(...)', 'values', 'warning'),
    ],
    activeId: 's',
    caption: '→ ANYTHING travels into any - strings, numbers, objects. No questions asked.',
  });
  push({
    items: [
      it('s2', 'theAny.foo.bar()', 'stringSlot', 'danger'),
      it('n', '42', 'values', 'success'),
      it('j', 'JSON.parse(...)', 'values', 'warning'),
    ],
    activeId: 's2',
    caption:
      '→ And anything travels OUT of any into a string slot, a function call, whatever - the checker is simply OFF. any is contagious: it silently spreads unsoundness.',
  });
  push({
    items: [
      it('n', '42', 'unknown', 'success'),
      it('j', 'JSON.parse(...)', 'unknown', 'warning'),
    ],
    activeId: 'j',
    caption:
      '→ unknown also accepts EVERYTHING coming in - it is the type-safe top type. Perfect for JSON.parse results and catch-clause errors.',
  });
  push({
    items: [
      it('n', '42', 'unknown', 'success'),
      it('j', 'JSON.parse(...) → string slot?', 'blocked', 'danger'),
    ],
    activeId: 'j',
    caption:
      "→ But trying to flow OUT without proof BOUNCES: Type 'unknown' is not assignable to type 'string'. You must earn the exit.",
  });
  push({
    items: [
      it('n', '42', 'unknown', 'success'),
      it('j', "typeof x === 'string' ✓", 'unknown', 'warning'),
    ],
    activeId: 'j',
    guardOpen: true,
    caption:
      'A typeof guard narrows the unknown - the gate opens for the string case only.',
  });
  push({
    items: [
      it('n', '42', 'unknown', 'success'),
      it('j', 'x (now string)', 'stringSlot', 'success'),
    ],
    activeId: 'j',
    guardOpen: true,
    caption:
      '→ Now it travels into the string slot legally. unknown = any minus the footguns: same flexibility in, type safety out.',
  });
  push({
    items: [it('n', '42 → never?', 'blocked', 'danger')],
    activeId: 'n',
    guardOpen: false,
    caption:
      '→ never accepts NOTHING - it is the empty set of values. No value can ever travel in.',
  });
  push({
    items: [it('nv', 'never (from exhausted union)', 'never', 'neutral')],
    activeId: 'nv',
    caption:
      'never appears when the checker proves no value remains: an exhausted switch, a function that always throws. And never is assignable to EVERYTHING - the empty set is a subset of every set.',
  });
  push({
    caption:
      'Hierarchy: unknown is the top (everything flows in), never is the bottom (flows into everything), any opts out of the lattice entirely. Prefer unknown at untrusted boundaries; treat any as a code smell.',
  });

  return frames;
}

export function AnyUnknownNeverVisualizer() {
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
      title="any vs unknown vs never"
      subtitle="Top type, unchecked type, empty type - watch what each lets in and out."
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
          <Caption step={step} text={frame.caption} />
          <Panel title="Cheat sheet">
            <div className="p-4 font-mono text-[12px] leading-[1.9] text-[hsl(var(--muted-foreground))]">
              <p><span className="text-[hsl(var(--danger))]">any</span> - in: ✓ everything · out: ✓ everywhere (checker OFF)</p>
              <p><span className="text-[hsl(var(--primary))]">unknown</span> - in: ✓ everything · out: ✗ until narrowed</p>
              <p><span className="text-[hsl(var(--success))]">never</span> - in: ✗ nothing · out: ✓ everywhere (vacuously)</p>
            </div>
          </Panel>
          <InterviewAnswer text="unknown is the type-safe top type: any value is assignable to it, but you can't use it until you narrow it with a guard - ideal for JSON.parse, catch variables, and API boundaries. any disables checking in both directions and spreads through the code, so it hides real bugs. never is the empty type: nothing is assignable to it, it's assignable to everything, and it shows up for exhausted unions and functions that never return - which is what makes exhaustiveness checks work." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Assignability playground">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Type checker" active={frame.activeId !== null} />
                {frame.guardOpen && (
                  <span className="rounded border border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.1)] px-2 py-0.5 font-mono text-[11px] text-[hsl(var(--success))]">
                    typeof guard open
                  </span>
                )}
              </div>
              <FlowZone title="Values" direction="row" empty="-">
                {inZone('values')}
              </FlowZone>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FlowZone title="any" hint="checker off" direction="col" minH="min-h-[88px]" empty="·">
                  {inZone('any')}
                </FlowZone>
                <FlowZone title="unknown" hint="safe top type" direction="col" minH="min-h-[88px]" empty="·">
                  {inZone('unknown')}
                </FlowZone>
                <FlowZone title="never" hint="empty set" direction="col" minH="min-h-[88px]" empty="nothing can live here">
                  {inZone('never')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="string slot"
                  hint="const s: string = …"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'stringSlot')}
                  empty="·"
                >
                  {inZone('stringSlot')}
                </FlowZone>
                <FlowZone
                  title="⛔ blocked"
                  hint="compile error"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'blocked')}
                  empty="·"
                >
                  {inZone('blocked')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
