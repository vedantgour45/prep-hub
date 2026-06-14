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

type Loc = 'network' | 'dom' | 'cssom' | 'renderTree' | 'layout' | 'paint' | 'excluded';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'parser' | 'network' | 'renderer' | null;
  activeId: string | null;
  blocked?: boolean;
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
      blocked: f.blocked ?? false,
    });
  };

  frames.push({
    items: [it('html', 'HTML bytes arriving…', 'network', 'primary')],
    caption: 'The critical rendering path: HTML → DOM, CSS → CSSOM, merge → layout → paint.',
    actor: null,
    activeId: null,
  });

  push({
    items: [
      it('d1', '<html> <body>', 'dom', 'primary'),
      it('d2', '<h1> Hello', 'dom', 'primary'),
    ],
    actor: 'parser',
    activeId: 'd2',
    caption: 'The parser tokenizes HTML and builds DOM nodes incrementally - it does not wait for the full document.',
  });
  push({
    items: [
      it('d1', '<html> <body>', 'dom', 'primary'),
      it('d2', '<h1> Hello', 'dom', 'primary'),
      it('css', '<link rel="stylesheet"> → fetching styles.css', 'network', 'warning'),
    ],
    actor: 'network',
    activeId: 'css',
    caption: 'The parser hits a stylesheet link → a CSS download starts. Parsing of HTML continues…',
  });
  push({
    items: [
      it('d1', '<html> <body>', 'dom', 'primary'),
      it('d2', '<h1> Hello', 'dom', 'primary'),
      it('d3', '<p> world · <div class="hidden">', 'dom', 'primary'),
      it('css', 'styles.css downloading…', 'network', 'warning'),
    ],
    actor: 'parser',
    activeId: 'd3',
    caption: 'DOM keeps growing. But can we RENDER yet? No -',
    blocked: true,
  });
  push({
    items: [
      it('d1', '<html> <body>', 'dom', 'primary'),
      it('d2', '<h1> Hello', 'dom', 'primary'),
      it('d3', '<p> world · <div class="hidden">', 'dom', 'primary'),
      it('css', 'styles.css downloading…', 'network', 'warning'),
    ],
    actor: 'renderer',
    blocked: true,
    caption:
      '→ CSS is RENDER-BLOCKING: the render-tree merge gate is held shut until the CSSOM exists. (Otherwise users would see an unstyled flash that re-styles violently.)',
  });
  push({
    items: [
      it('d1', '<html> <body>', 'dom', 'primary'),
      it('d2', '<h1> Hello', 'dom', 'primary'),
      it('d3', '<p> world · <div class="hidden">', 'dom', 'primary'),
      it('c1', 'h1 { color: teal }', 'cssom', 'success'),
      it('c2', '.hidden { display: none }', 'cssom', 'success'),
    ],
    actor: 'parser',
    activeId: 'c1',
    caption: 'CSS arrives and parses into the CSSOM - a tree of rules with the cascade resolved.',
  });
  push({
    items: [
      it('d2', 'h1 + computed styles', 'renderTree', 'primary'),
      it('d3', 'p + computed styles', 'renderTree', 'primary'),
      it('x1', '.hidden div - EXCLUDED', 'excluded', 'danger'),
    ],
    actor: 'renderer',
    activeId: 'x1',
    caption:
      '→ MERGE: DOM × CSSOM = render tree. Note the display:none node never enters it - it has no visual representation. (visibility:hidden WOULD enter, occupying space.)',
  });
  push({
    items: [
      it('d2', 'h1 @ (0,0) 800×40', 'layout', 'warning'),
      it('d3', 'p @ (0,48) 800×24', 'layout', 'warning'),
    ],
    actor: 'renderer',
    activeId: 'd2',
    caption: 'LAYOUT (reflow): every render-tree node gets exact geometry - positions and sizes.',
  });
  push({
    items: [
      it('d2', 'h1 pixels ✓', 'paint', 'success'),
      it('d3', 'p pixels ✓', 'paint', 'success'),
    ],
    actor: 'renderer',
    caption: 'PAINT rasterizes, compositing assembles the layers - pixels on screen. First render done.',
  });
  push({
    caption:
      'Optimizing = shortening this path: minify/inline critical CSS (it gates everything), media="print" for non-critical sheets, defer JS (it blocks parsing AND waits on CSSOM), preload key resources.',
  });

  return frames;
}

export function CriticalRenderingPathVisualizer() {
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
      title="Critical rendering path"
      subtitle="HTML and CSS race to build their trees; nothing paints until they merge."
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
          <InterviewAnswer text="The browser parses HTML into the DOM and CSS into the CSSOM, merges them into the render tree (skipping non-visual nodes like display:none), then computes layout geometry and paints. CSS is render-blocking - the merge waits for the full CSSOM - and synchronous scripts block parsing AND wait for the CSSOM (they might read styles), which is why both sit on the critical path. Optimize by inlining critical CSS, deferring scripts and non-critical styles, and preloading key resources." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="The pipeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Parser" active={frame.actor === 'parser'} />
                <Actor label="Network" active={frame.actor === 'network'} />
                <Actor label="Renderer" active={frame.actor === 'renderer'} />
              </div>
              <FlowZone title="Network" direction="row" minH="min-h-[48px]" empty="quiet">
                {inZone('network')}
              </FlowZone>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <FlowZone title="DOM" direction="col" minH="min-h-[88px]" empty="·">
                  {inZone('dom')}
                </FlowZone>
                <FlowZone title="CSSOM" direction="col" minH="min-h-[88px]" empty="·">
                  {inZone('cssom')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title={frame.blocked ? '⛔ Render tree - WAITING for CSSOM' : 'Render tree (DOM × CSSOM)'}
                  direction="row"
                  minH="min-h-[52px]"
                  highlight={frame.blocked || frame.items.some((i) => i.loc === 'renderTree')}
                  empty={frame.blocked ? 'merge gate held shut…' : '·'}
                >
                  {inZone('renderTree')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <FlowZone title="Layout (geometry)" direction="col" minH="min-h-[60px]" empty="·">
                  {inZone('layout')}
                </FlowZone>
                <FlowZone title="Paint → pixels" direction="col" minH="min-h-[60px]" empty="·">
                  {inZone('paint')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone title="Excluded from rendering" direction="row" minH="min-h-[44px]" empty="·">
                  {inZone('excluded')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
