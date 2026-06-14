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

type Mode = 'effect' | 'layoutEffect';
type Loc = 'render' | 'commit' | 'layoutFx' | 'paint' | 'passiveFx';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'react' | 'browser' | null;
  activeId: string | null;
  /** what the user currently sees on screen */
  screen: 'old' | 'wrong' | 'correct';
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(mode: Mode): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      screen: f.screen ?? prev.screen,
    });
  };

  frames.push({
    items: [],
    caption:
      'A tooltip must measure its target and reposition itself. Step through one update cycle.',
    actor: null,
    activeId: null,
    screen: 'old',
  });

  push({
    items: [it('w', 'render: <Tooltip />', 'render', 'primary')],
    actor: 'react',
    activeId: 'w',
    caption: 'React renders the component - pure calculation, nothing on screen changes yet.',
  });
  push({
    items: [it('w', 'commit: DOM updated', 'commit', 'primary')],
    actor: 'react',
    activeId: 'w',
    caption:
      'Commit phase: React writes the new tooltip into the real DOM (at a default position).',
  });

  if (mode === 'layoutEffect') {
    push({
      items: [
        it('w', 'commit: DOM updated', 'commit', 'primary'),
        it('fx', 'useLayoutEffect: measure + reposition', 'layoutFx', 'success'),
      ],
      actor: 'react',
      activeId: 'fx',
      caption:
        '→ useLayoutEffect runs SYNCHRONOUSLY after commit, BEFORE paint. It measures and fixes the position now.',
    });
    push({
      items: [
        it('w', 'commit: DOM updated', 'commit', 'primary'),
        it('fx', 'useLayoutEffect: done', 'layoutFx', 'success'),
        it('p', 'paint frame', 'paint', 'neutral'),
      ],
      actor: 'browser',
      activeId: 'p',
      caption:
        '→ Notice the paint chip had to WAIT at the gate - layout effects block painting. The first painted frame is already correct.',
      screen: 'correct',
    });
    push({
      items: [],
      actor: null,
      screen: 'correct',
      caption:
        'No flicker - the user only ever saw the right position. Cost: the synchronous work delayed paint slightly. Use sparingly.',
    });
  } else {
    push({
      items: [
        it('w', 'commit: DOM updated', 'commit', 'primary'),
        it('p', 'paint frame', 'paint', 'neutral'),
      ],
      actor: 'browser',
      activeId: 'p',
      caption:
        '→ The browser paints IMMEDIATELY after commit. The tooltip is on screen at the WRONG default position for this frame.',
      screen: 'wrong',
    });
    push({
      items: [
        it('w', 'commit: DOM updated', 'commit', 'primary'),
        it('p', 'painted (wrong position!)', 'paint', 'danger'),
        it('fx', 'useEffect: measure + reposition', 'passiveFx', 'warning'),
      ],
      actor: 'react',
      activeId: 'fx',
      caption:
        '→ Only AFTER paint does useEffect run. It measures, calls setState to fix the position…',
      screen: 'wrong',
    });
    push({
      items: [it('w2', 're-render + repaint', 'paint', 'success')],
      actor: 'browser',
      activeId: 'w2',
      caption:
        '…which triggers a second render + paint. The user saw the tooltip JUMP - that flash is the flicker.',
      screen: 'correct',
    });
    push({
      items: [],
      actor: null,
      screen: 'correct',
      caption:
        'For DOM measurement that must happen before the user sees the frame, switch to useLayoutEffect. For everything else (data fetching, subscriptions, logging) useEffect is right - it never blocks paint.',
    });
  }

  return frames;
}

const LANES: { loc: Loc; title: string; hint: string }[] = [
  { loc: 'render', title: '1 · Render', hint: 'pure, no DOM' },
  { loc: 'commit', title: '2 · Commit DOM', hint: 'React writes mutations' },
  { loc: 'layoutFx', title: '3 · useLayoutEffect', hint: 'sync - blocks paint' },
  { loc: 'paint', title: '4 · Paint', hint: 'pixels hit the screen' },
  { loc: 'passiveFx', title: '5 · useEffect', hint: 'async - after paint' },
];

export function EffectTimingVisualizer() {
  const [mode, setMode] = useState<Mode>('effect');
  const timeline = useMemo(() => buildTimeline(mode), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  const switchMode = (m: Mode) => {
    setMode(m);
    setStep(0);
    setPlaying(false);
  };

  return (
    <VisualizerShell
      title="useEffect vs useLayoutEffect"
      subtitle="Same component, two timings. One paints a wrong frame first; one blocks paint until the DOM is right."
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

      <div className="mt-4 flex gap-2">
        {(['effect', 'layoutEffect'] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={cn(
              'h-9 rounded-md border px-3 font-mono text-[13px] transition-colors focus-ring',
              mode === m
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {m === 'effect' ? 'useEffect' : 'useLayoutEffect'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="What the user sees">
            <div className="p-4">
              <div className="relative h-28 rounded-md border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-muted)/0.5)] p-3">
                <span className="inline-block rounded-md bg-[hsl(var(--primary))] px-3 py-1.5 text-[12px] text-[hsl(var(--primary-foreground))]">
                  Hover target
                </span>
                <div
                  className={cn(
                    'absolute rounded-md border px-2 py-1 font-mono text-[11px] transition-all duration-300',
                    frame.screen === 'old' && 'opacity-0',
                    frame.screen === 'wrong' &&
                      'left-3 top-[72px] border-[hsl(var(--danger)/0.5)] bg-[hsl(var(--danger)/0.1)] text-[hsl(var(--danger))]',
                    frame.screen === 'correct' &&
                      'left-[120px] top-[10px] border-[hsl(var(--success)/0.5)] bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))]',
                  )}
                >
                  tooltip {frame.screen === 'wrong' ? '(default pos)' : ''}
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[hsl(var(--subtle-foreground))]">
                {frame.screen === 'wrong'
                  ? 'This wrong frame is briefly visible with useEffect.'
                  : frame.screen === 'correct'
                    ? 'Tooltip in the measured, correct position.'
                    : 'Nothing rendered yet.'}
              </p>
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Both run after React commits DOM mutations, but useLayoutEffect runs synchronously BEFORE the browser paints, while useEffect runs asynchronously after paint. If an effect measures the DOM and updates state to reposition something, useEffect lets the browser paint the un-corrected frame first - a visible flicker - whereas useLayoutEffect blocks paint until the correction is applied. Default to useEffect; reach for useLayoutEffect only for synchronous DOM measurement/mutation, because blocking paint hurts responsiveness." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Commit timeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="React" active={frame.actor === 'react'} />
                <Actor label="Browser paint" active={frame.actor === 'browser'} />
              </div>
              <div className="flex flex-col gap-2.5">
                {LANES.map((lane) => (
                  <FlowZone
                    key={lane.loc}
                    title={lane.title}
                    hint={lane.hint}
                    direction="row"
                    minH="min-h-[44px]"
                    highlight={frame.items.some(
                      (i) => i.loc === lane.loc && i.id === frame.activeId,
                    )}
                    empty="·"
                  >
                    {frame.items
                      .filter((i) => i.loc === lane.loc)
                      .map((i) => (
                        <FlowItem
                          key={i.id}
                          id={i.id}
                          tone={i.tone}
                          active={frame.activeId === i.id}
                        >
                          {i.label}
                        </FlowItem>
                      ))}
                  </FlowZone>
                ))}
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
