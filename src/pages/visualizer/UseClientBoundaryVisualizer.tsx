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

type Loc = 'serverBundle' | 'clientBundle';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
  kb: number;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'bundler' | null;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone, kb: number): Item => ({
  id,
  label,
  loc,
  tone,
  kb,
});

const ALL_SERVER: Item[] = [
  it('page', '<Page>', 'serverBundle', 'primary', 4),
  it('search', '<SearchBar>', 'serverBundle', 'primary', 8),
  it('grid', '<ProductGrid>', 'serverBundle', 'primary', 6),
  it('card', '<ProductCard>', 'serverBundle', 'primary', 5),
  it('fmt', 'formatPrice util', 'serverBundle', 'primary', 2),
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: ALL_SERVER,
    caption:
      'Module graph: Page → SearchBar + ProductGrid → ProductCard + formatPrice. Everything starts server-side: 0 KB shipped.',
    actor: null,
    activeId: null,
  });

  push({
    items: [
      ALL_SERVER[0],
      it('search', "<SearchBar> 'use client'", 'clientBundle', 'warning', 8),
      ALL_SERVER[2],
      ALL_SERVER[3],
      ALL_SERVER[4],
    ],
    actor: 'bundler',
    activeId: 'search',
    caption:
      "Add 'use client' to SearchBar (it needs useState for the input). Watch it travel into the client bundle - 8 KB shipped. Its imports would follow, but it has none.",
  });
  push({
    items: [
      ALL_SERVER[0],
      it('search', "<SearchBar> 'use client'", 'clientBundle', 'warning', 8),
      it('grid', "<ProductGrid> 'use client'", 'clientBundle', 'danger', 6),
      it('card', '<ProductCard> (dragged along)', 'clientBundle', 'danger', 5),
      it('fmt', 'formatPrice (dragged along)', 'clientBundle', 'danger', 2),
    ],
    actor: 'bundler',
    activeId: 'grid',
    caption:
      "→ Now mark ProductGrid 'use client' instead - its ENTIRE import subtree travels with it: ProductCard AND formatPrice. The directive marks a BOUNDARY; everything imported beyond it becomes client code. 21 KB shipped.",
  });
  push({
    items: [
      ALL_SERVER[0],
      it('search', "<SearchBar> 'use client'", 'clientBundle', 'warning', 8),
      it('grid', '<ProductGrid> (server again)', 'serverBundle', 'primary', 6),
      it('card', '<ProductCard> (server)', 'serverBundle', 'primary', 5),
      it('fmt', 'formatPrice (server)', 'serverBundle', 'primary', 2),
      it('wrap', "<Interactive> tiny 'use client' wrapper", 'clientBundle', 'warning', 1),
    ],
    actor: 'bundler',
    activeId: 'wrap',
    caption:
      '→ The fix: keep the grid server-side and pass its server-rendered output as CHILDREN through a tiny client wrapper. The subtree travels back; only 9 KB ships. Children cross the boundary as already-rendered content.',
  });
  push({
    caption:
      'Rule of thumb: push "use client" to the leaves. A client component cannot import a server component - but it can receive one as children/props.',
  });

  return frames;
}

export function UseClientBoundaryVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];
  const clientKb = frame.items
    .filter((i) => i.loc === 'clientBundle')
    .reduce((s, i) => s + i.kb, 0);

  const inZone = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          <span className="flex items-center gap-1.5">
            {i.label}
            <span className="rounded border border-current/30 px-1 text-[10px] opacity-70">{i.kb} KB</span>
          </span>
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="The 'use client' boundary"
      subtitle="The directive doesn't mark one component - it pulls the whole import subtree into the client bundle."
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
          <InterviewAnswer text="'use client' marks a module as the entry point of a client subtree: that file AND everything it imports become part of the client bundle, while everything above it can stay server-only. Marking a high-level component drags large subtrees into the bundle, so push the directive to the smallest interactive leaves. To keep server content inside an interactive shell, pass server-rendered components as children through a thin client wrapper - children cross the boundary as data, not code." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Bundler view">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Bundler" active={frame.actor === 'bundler'} />
                <span className="ml-auto rounded-md border border-[hsl(var(--border))] px-2.5 py-1 font-mono text-[12px]">
                  shipped to browser:{' '}
                  <span className={clientKb > 10 ? 'text-[hsl(var(--danger))]' : 'text-[hsl(var(--success))]'}>
                    {clientKb} KB
                  </span>
                </span>
              </div>
              <FlowZone
                title="Server bundle - 0 KB shipped"
                hint="can use DB, secrets, fs"
                direction="row"
                minH="min-h-[100px]"
                empty="-"
              >
                {inZone('serverBundle')}
              </FlowZone>
              <div className="mt-3">
                <FlowZone
                  title="Client bundle - downloaded & hydrated"
                  hint="can use state, effects, events"
                  direction="row"
                  minH="min-h-[100px]"
                  highlight={frame.items.some((i) => i.loc === 'clientBundle' && i.id === frame.activeId)}
                  empty="nothing shipped"
                >
                  {inZone('clientBundle')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
