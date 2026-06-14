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

type Loc = 'server' | 'wire' | 'client' | 'blocked';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  kb: number;
  caption: string;
  actor: 'server' | 'network' | 'client' | null;
  activeId: string | null;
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
      kb: f.kb ?? prev.kb,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  const serverComps = [
    it('page', '<Page> (server)', 'server', 'primary'),
    it('list', '<ProductList> (server)', 'server', 'primary'),
    it('foot', '<Footer> (server)', 'server', 'primary'),
    it('btn', "<AddToCart> 'use client'", 'server', 'warning'),
  ];

  frames.push({
    items: serverComps,
    kb: 0,
    caption:
      'Four components. Three are Server Components; AddToCart is marked "use client". A request arrives.',
    actor: null,
    activeId: null,
  });

  push({
    items: [...serverComps, it('db', 'SELECT * FROM products', 'server', 'neutral')],
    actor: 'server',
    activeId: 'db',
    caption:
      '<ProductList> queries the database DIRECTLY - no API route needed. The query and its credentials never leave the server.',
  });
  push({
    items: [
      ...serverComps,
      it('rsc1', 'RSC payload: <Page> UI', 'wire', 'success'),
      it('rsc2', 'RSC payload: product list UI', 'wire', 'success'),
    ],
    actor: 'network',
    activeId: 'rsc1',
    caption:
      '→ Server components execute ON the server and only their rendered OUTPUT travels the wire as a compact RSC payload - no component code, no React for them.',
  });
  push({
    items: [
      ...serverComps,
      it('rsc1', 'RSC payload: <Page> UI', 'client', 'success'),
      it('rsc2', 'product list UI', 'client', 'success'),
      it('js', 'AddToCart.js bundle', 'wire', 'warning'),
    ],
    kb: 12,
    actor: 'network',
    activeId: 'js',
    caption:
      "→ Only the 'use client' component ships JavaScript. Watch the bundle counter: 12 KB for the button - 0 KB for everything else.",
  });
  push({
    items: [
      ...serverComps,
      it('rsc1', '<Page> rendered', 'client', 'success'),
      it('rsc2', 'product list rendered', 'client', 'success'),
      it('js', '<AddToCart> hydrated ⚡', 'client', 'warning'),
    ],
    kb: 12,
    actor: 'client',
    activeId: 'js',
    caption:
      'The client assembles: static server output + one interactive island. Clicking the button works; the rest never needed JS.',
  });
  push({
    items: [
      ...serverComps,
      it('fn', 'onAdd={() => …} across boundary?', 'blocked', 'danger'),
    ],
    kb: 12,
    actor: 'server',
    activeId: 'fn',
    caption:
      '→ Boundary rule: props crossing server → client must be SERIALIZABLE. A function prop bounces with a build error - pass data, or a Server Action reference, instead.',
  });
  push({
    kb: 12,
    actor: null,
    caption:
      'Mental model: server components = free (zero bundle, direct data access, no state/effects); client components = interactive islands. Push "use client" as deep into the tree as possible.',
  });

  return frames;
}

export function ServerComponentsVisualizer() {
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
      title="React Server Components"
      subtitle="Server components send their OUTPUT; only client components send their CODE."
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
          <InterviewAnswer text="Server Components execute only on the server: they can read databases and secrets directly, ship zero JavaScript, and stream their rendered output to the client as an RSC payload. Client components ('use client') are the interactive islands - they hydrate with state, effects, and event handlers, and they're the only code in the bundle. Props crossing the boundary must be serializable (no functions), and a 'use client' directive pulls its whole import subtree into the client bundle - so push the boundary as deep as possible." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Server / client boundary">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Server" active={frame.actor === 'server'} />
                <Actor label="Network" active={frame.actor === 'network'} />
                <Actor label="Client" active={frame.actor === 'client'} />
                <span className="ml-auto rounded-md border border-[hsl(var(--border))] px-2.5 py-1 font-mono text-[12px]">
                  client JS: <span className="text-[hsl(var(--warning))]">{frame.kb} KB</span>
                </span>
              </div>
              <FlowZone title="Server" hint="components + DB, code stays here" direction="row" minH="min-h-[80px]" empty="-">
                {inZone('server')}
              </FlowZone>
              <div className="mt-3">
                <FlowZone
                  title="The wire"
                  hint="RSC payloads + client bundles only"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'wire')}
                  empty="·"
                >
                  {inZone('wire')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone title="Client (browser)" direction="row" minH="min-h-[80px]" empty="waiting…">
                  {inZone('client')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="⛔ blocked at the boundary"
                  direction="row"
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
