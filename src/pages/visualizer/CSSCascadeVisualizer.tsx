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

type Loc = 'contenders' | 'origin' | 'layer' | 'specificity' | 'order' | 'winner' | 'out';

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
  winnerColor?: string;
}

type Scenario = 'layers' | 'important' | 'order';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(scenario: Scenario): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      activeId: f.activeId !== undefined ? f.activeId : null,
      winnerColor: f.winnerColor ?? prev.winnerColor,
    });
  };

  if (scenario === 'layers') {
    frames.push({
      items: [
        it('ua', 'user-agent: color: black', 'contenders', 'neutral'),
        it('base', '@layer base: color: blue', 'contenders', 'primary'),
        it('comp', '@layer components: color: green', 'contenders', 'success'),
        it('unl', 'unlayered author: color: red', 'contenders', 'danger'),
      ],
      caption: 'Four declarations all set `color` on the same button. The cascade decides - gate by gate.',
      activeId: null,
    });
    push({
      items: [
        it('ua', 'user-agent ✗ (weakest origin)', 'out', 'neutral'),
        it('base', '@layer base: blue', 'origin', 'primary'),
        it('comp', '@layer components: green', 'origin', 'success'),
        it('unl', 'unlayered: red', 'origin', 'danger'),
      ],
      activeId: 'ua',
      caption: 'GATE 1 - Origin & importance: author styles beat user-agent styles. The browser default drops out.',
    });
    push({
      items: [
        it('ua', 'user-agent ✗', 'out', 'neutral'),
        it('base', '@layer base ✗', 'out', 'primary'),
        it('comp', '@layer components ✗', 'out', 'success'),
        it('unl', 'unlayered: red', 'layer', 'danger'),
      ],
      activeId: 'unl',
      caption:
        'GATE 2 - Layers: UNLAYERED styles beat ALL layered styles (for normal declarations). Both layers drop out - the detail most people get wrong about @layer.',
    });
    push({
      items: [
        it('ua', '✗', 'out', 'neutral'),
        it('base', '✗', 'out', 'primary'),
        it('comp', '✗', 'out', 'success'),
        it('unl', 'color: red 🏆', 'winner', 'danger'),
      ],
      activeId: 'unl',
      winnerColor: 'red',
      caption: 'Only one contender remains - the button is red. Specificity never even got a say.',
    });
  } else if (scenario === 'important') {
    frames.push({
      items: [
        it('base', '@layer base: color: blue !important', 'contenders', 'primary'),
        it('comp', '@layer components: color: green !important', 'contenders', 'success'),
        it('unl', 'unlayered: color: red', 'contenders', 'danger'),
      ],
      caption: 'Same setup, but now the LAYERED rules carry !important.',
      activeId: null,
    });
    push({
      items: [
        it('base', '!important base: blue', 'origin', 'primary'),
        it('comp', '!important components: green', 'origin', 'success'),
        it('unl', 'normal: red ✗', 'out', 'danger'),
      ],
      activeId: 'unl',
      caption: 'GATE 1 - importance: !important declarations beat ALL normal ones. The unlayered rule drops out this time.',
    });
    push({
      items: [
        it('base', '!important @layer base: blue 🏆', 'winner', 'primary'),
        it('comp', '!important @layer components ✗', 'out', 'success'),
        it('unl', '✗', 'out', 'danger'),
      ],
      activeId: 'base',
      winnerColor: 'blue',
      caption:
        'GATE 2 - layers REVERSE for !important: the EARLIER layer wins. base beats components. This inversion is the @layer exam question.',
    });
  } else {
    frames.push({
      items: [
        it('a', '.btn { color: blue } (line 10)', 'contenders', 'primary'),
        it('b', '.btn { color: green } (line 99)', 'contenders', 'success'),
      ],
      caption: 'Two identical selectors, same origin, no layers. Who wins?',
      activeId: null,
    });
    push({
      items: [
        it('a', '.btn: blue (0,1,0)', 'specificity', 'primary'),
        it('b', '.btn: green (0,1,0)', 'specificity', 'success'),
      ],
      caption: 'GATE 3 - specificity: both are (0,1,0). A perfect tie - specificity cannot decide.',
    });
    push({
      items: [
        it('a', 'line 10 ✗', 'out', 'primary'),
        it('b', 'line 99: green 🏆', 'winner', 'success'),
      ],
      activeId: 'b',
      winnerColor: 'green',
      caption:
        'GATE 4 - source order: the LATER declaration wins the tie. This is why import order and bundling order can silently change your UI.',
    });
  }

  return frames;
}

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'layers', label: 'Unlayered vs @layer' },
  { id: 'important', label: '!important reversal' },
  { id: 'order', label: 'Source-order tiebreak' },
];

export function CSSCascadeVisualizer() {
  const [scenario, setScenario] = useState<Scenario>('layers');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(scenario);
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
      title="The CSS cascade"
      subtitle="Origin → layers → specificity → source order. Specificity is only gate THREE."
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
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setScenario(s.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              scenario === s.id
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
          <Panel title="The button">
            <div className="grid place-items-center p-6">
              <button
                className="rounded-md border border-[hsl(var(--border))] px-5 py-2 text-sm font-semibold transition-colors duration-500"
                style={{ color: frame.winnerColor ?? 'inherit' }}
              >
                Submit
              </button>
              <p className="mt-2 font-mono text-[11px] text-[hsl(var(--subtle-foreground))]">
                computed color: {frame.winnerColor ?? 'pending…'}
              </p>
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="The cascade resolves competing declarations in strict order: (1) origin & importance - author beats user-agent, and !important flips the order; (2) cascade layers - unlayered author styles beat layered ones for normal declarations, but the order REVERSES for !important; (3) specificity - (id, class, type) tuples compared left to right; (4) source order as the final tiebreak. Most 'specificity wars' are actually layer or order problems - and @layer exists precisely to make frameworks lose to your styles by default." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Cascade gates">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Cascade" active={frame.activeId !== null} />
              </div>
              <div className="flex flex-col gap-2.5">
                <FlowZone title="Contenders for `color`" direction="col" minH="min-h-[52px]" empty="·">
                  {inZone('contenders')}
                </FlowZone>
                <FlowZone title="Gate 1 · Origin & importance" direction="col" minH="min-h-[44px]" highlight={frame.items.some((i) => i.loc === 'origin')} empty="·">
                  {inZone('origin')}
                </FlowZone>
                <FlowZone title="Gate 2 · Layers" direction="col" minH="min-h-[44px]" highlight={frame.items.some((i) => i.loc === 'layer')} empty="·">
                  {inZone('layer')}
                </FlowZone>
                <FlowZone title="Gate 3 · Specificity" direction="col" minH="min-h-[44px]" highlight={frame.items.some((i) => i.loc === 'specificity')} empty="·">
                  {inZone('specificity')}
                </FlowZone>
                <div className="grid grid-cols-2 gap-2.5">
                  <FlowZone title="🏆 Winner" direction="col" minH="min-h-[52px]" highlight={frame.items.some((i) => i.loc === 'winner')} empty="·">
                    {inZone('winner')}
                  </FlowZone>
                  <FlowZone title="Eliminated" direction="col" minH="min-h-[52px]" empty="·">
                    {inZone('out')}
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
