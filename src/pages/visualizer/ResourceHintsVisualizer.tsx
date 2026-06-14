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

type Loc = 'queueA' | 'laneA' | 'doneA' | 'queueB' | 'laneB' | 'doneB';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'parser' | 'scanner' | 'network' | null;
  activeId: string | null;
  lcpA?: boolean;
  lcpB?: boolean;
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
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      lcpA: f.lcpA ?? prev.lcpA,
      lcpB: f.lcpB ?? prev.lcpB,
    });
  };

  frames.push({
    items: [
      it('aHero', 'hero.jpg (discovered LATE - in CSS)', 'queueA', 'warning'),
      it('aFont', 'font from fonts.example (3rd party)', 'queueA', 'warning'),
      it('bHero', 'hero.jpg ← <link rel="preload">', 'queueB', 'success'),
      it('bFont', 'fonts.example ← <link rel="preconnect">', 'queueB', 'success'),
    ],
    caption:
      'Two identical pages. Lane A: no hints. Lane B: preload for the hero, preconnect for the font origin. Both start parsing now.',
    actor: null,
    activeId: null,
    lcpA: false,
    lcpB: false,
  });

  push({
    items: [
      it('aHero', 'hero.jpg - not discovered yet…', 'queueA', 'warning'),
      it('aFont', 'font - not discovered yet…', 'queueA', 'warning'),
      it('bHero', 'hero.jpg ▶ downloading EARLY', 'laneB', 'success'),
      it('bFont', 'DNS+TLS handshake ▶ warming', 'laneB', 'success'),
    ],
    actor: 'scanner',
    activeId: 'bHero',
    caption:
      '→ Lane B acts immediately: preload starts the hero download from byte one; preconnect pays DNS + TCP + TLS for the font origin upfront.',
  });
  push({
    items: [
      it('aHero', 'hero.jpg - still hidden in CSS…', 'queueA', 'warning'),
      it('aFont', 'font - still undiscovered', 'queueA', 'warning'),
      it('bHero', 'hero.jpg ✓ done', 'doneB', 'success'),
      it('bFont', 'connection warm, font ▶', 'laneB', 'success'),
    ],
    actor: 'network',
    activeId: 'bHero',
    caption:
      'Lane B\'s hero finishes while Lane A hasn\'t even FOUND it - the browser only discovers `background-image: url(hero.jpg)` after CSS downloads and parses.',
    lcpB: true,
  });
  push({
    items: [
      it('aHero', 'hero.jpg ▶ finally downloading', 'laneA', 'warning'),
      it('aFont', 'DNS… TCP… TLS… then font ▶', 'laneA', 'danger'),
      it('bHero', 'hero.jpg ✓', 'doneB', 'success'),
      it('bFont', 'font ✓', 'doneB', 'success'),
    ],
    actor: 'network',
    activeId: 'aFont',
    caption:
      '→ Lane A starts late AND pays the full handshake tax on the third-party origin mid-load. Lane B is already done.',
    lcpB: true,
  });
  push({
    items: [
      it('aHero', 'hero.jpg ✓ (late)', 'doneA', 'warning'),
      it('aFont', 'font ✓ (very late - text flashed)', 'doneA', 'danger'),
      it('bHero', 'hero.jpg ✓', 'doneB', 'success'),
      it('bFont', 'font ✓', 'doneB', 'success'),
      it('bPre', 'next-page.js (prefetch, idle)', 'laneB', 'neutral'),
    ],
    actor: 'network',
    activeId: 'bPre',
    caption:
      'Lane A eventually catches up - with a visibly later LCP and a font flash. Lane B even prefetches the NEXT page\'s bundle at lowest priority during idle time.',
    lcpA: true,
    lcpB: true,
  });
  push({
    items: [
      it('aHero', 'hero.jpg ✓', 'doneA', 'warning'),
      it('aFont', 'font ✓', 'doneA', 'danger'),
      it('bHero', 'hero.jpg ✓', 'doneB', 'success'),
      it('bFont', 'font ✓', 'doneB', 'success'),
      it('bBad', 'preloaded-but-unused.css ⚠', 'doneB', 'danger'),
    ],
    actor: null,
    activeId: 'bBad',
    caption:
      'The footgun: preloading something you DON\'T use wastes bandwidth that critical resources needed - the browser even logs a console warning. Preload only what the first paint truly needs.',
    lcpA: true,
    lcpB: true,
  });

  return frames;
}

export function ResourceHintsVisualizer() {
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
      title="Resource hints"
      subtitle="preconnect pays the handshake early, preload jumps the queue, prefetch works during idle."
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
          <InterviewAnswer text="preconnect performs DNS + TCP + TLS for a third-party origin before any request needs it; preload tells the browser to fetch a specific late-discovered critical resource (hero images referenced in CSS, fonts) immediately and at high priority; prefetch fetches likely-next-navigation resources at lowest priority during idle. dns-prefetch is the cheaper DNS-only fallback. The discipline: preload only what first paint needs - unused preloads steal bandwidth from critical resources and trigger console warnings." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Two page loads, side by side">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Parser" active={frame.actor === 'parser'} />
                <Actor label="Preload scanner" active={frame.actor === 'scanner'} />
                <Actor label="Network" active={frame.actor === 'network'} />
              </div>
              <p className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[hsl(var(--muted-foreground))]">
                LANE A · no hints
                {frame.lcpA ? (
                  <span className="text-[hsl(var(--danger))]">LCP @ late ✓</span>
                ) : (
                  <span className="text-[hsl(var(--subtle-foreground))]">LCP pending…</span>
                )}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <FlowZone title="undiscovered" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('queueA')}
                </FlowZone>
                <FlowZone title="downloading" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('laneA')}
                </FlowZone>
                <FlowZone title="done" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('doneA')}
                </FlowZone>
              </div>
              <p className="mb-1.5 mt-4 flex items-center justify-between font-mono text-[11px] text-[hsl(var(--muted-foreground))]">
                LANE B · preconnect + preload
                {frame.lcpB ? (
                  <span className="text-[hsl(var(--success))]">LCP @ early ✓</span>
                ) : (
                  <span className="text-[hsl(var(--subtle-foreground))]">LCP pending…</span>
                )}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <FlowZone title="hinted" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('queueB')}
                </FlowZone>
                <FlowZone title="downloading" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('laneB')}
                </FlowZone>
                <FlowZone title="done" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('doneB')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
