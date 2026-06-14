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

type Mode = 'csr' | 'ssr' | 'ssg' | 'isr';
type Loc = 'browser' | 'cdn' | 'server' | 'build';
type ActorId = 'browser' | 'cdn' | 'server' | 'build' | null;

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Metric {
  label: string;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  metrics: Metric[];
  caption: string;
  actor: ActorId;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({ id, label, loc, tone });

const seed = (caption: string): Frame => ({ items: [], metrics: [], caption, actor: null, activeId: null });

function makePush(frames: Frame[]) {
  return (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      metrics: f.metrics ?? prev.metrics,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };
}

function buildCsr(): Frame[] {
  const frames = [seed('Client-Side Rendering: the CDN ships an empty shell plus a big JS bundle, and the browser does ALL the work. Press Step.')];
  const push = makePush(frames);
  const shell = (loc: Loc) => it('shell', 'HTML shell · empty <div id="root">', loc, 'neutral');
  const js = (loc: Loc) => it('js', 'bundle.js · 300 KB', loc, 'warning');

  push({ items: [it('req', 'GET /products', 'browser', 'primary')], actor: 'browser', activeId: 'req', caption: 'The user navigates - the browser fires the page request.' });
  push({ items: [it('req', 'GET /products', 'cdn', 'primary')], actor: 'cdn', activeId: 'req', caption: 'The request only has to reach the CDN - with CSR nothing is rendered per request anywhere.' });
  push({ items: [shell('cdn')], metrics: [{ label: 'TTFB: fast', tone: 'success' }], actor: 'cdn', activeId: 'shell', caption: 'The CDN answers immediately with a nearly EMPTY HTML shell. Great TTFB - nothing to look at.' });
  push({ items: [shell('browser')], actor: 'browser', activeId: 'shell', caption: 'The shell lands. The user sees a blank page: the HTML contains no content at all.' });
  push({ items: [shell('browser'), js('cdn')], actor: 'browser', activeId: 'js', caption: 'The shell references a 300 KB JS bundle - the browser turns around and requests it from the CDN.' });
  push({ items: [shell('browser'), js('browser')], actor: 'cdn', activeId: 'js', caption: 'The big bundle travels down. On a slow connection this is the long pole of the whole load.' });
  push({ items: [shell('browser'), js('browser'), it('data', 'fetch /api/products', 'browser', 'primary')], actor: 'browser', activeId: 'data', caption: 'The bundle parses and executes, mounts React… and discovers it still needs data.' });
  push({ items: [shell('browser'), js('browser'), it('data', 'fetch /api/products', 'server', 'primary')], actor: 'server', activeId: 'data', caption: 'A third round trip - the FIRST moment the origin server is involved at all.' });
  push({ items: [shell('browser'), js('browser'), it('json', 'products JSON', 'server', 'success')], actor: 'server', activeId: 'json', caption: 'The API responds with the data…' });
  push({ items: [shell('browser'), js('browser'), it('json', 'products JSON', 'browser', 'success')], actor: 'browser', activeId: 'json', caption: '…which travels back to the browser.' });
  push({
    items: [shell('browser'), js('browser'), it('json', 'products JSON', 'browser', 'success'), it('paint', 'content visible ✓', 'browser', 'success')],
    metrics: [
      { label: 'TTFB: fast', tone: 'success' },
      { label: 'Content visible: late', tone: 'danger' },
      { label: 'Interactive: late', tone: 'danger' },
    ],
    actor: 'browser',
    activeId: 'paint',
    caption: 'React finally renders into the empty div. Content and interactivity arrive together - at the END of a shell → JS → fetch waterfall.',
  });
  return frames;
}

function buildSsr(): Frame[] {
  const frames = [seed('Server-Side Rendering: the origin server renders full HTML for EVERY request; the browser paints it, then hydrates.')];
  const push = makePush(frames);
  const html = (loc: Loc) => it('html', 'HTML · full content', loc, 'success');
  const hyd = (loc: Loc) => it('hyd', 'hydration JS', loc, 'warning');

  push({ items: [it('req', 'GET /products', 'browser', 'primary')], actor: 'browser', activeId: 'req', caption: 'The user navigates - the request heads out.' });
  push({ items: [it('req', 'GET /products', 'server', 'primary')], actor: 'server', activeId: 'req', caption: 'The request travels all the way to the origin - SSR renders per request, so a plain CDN cannot absorb it.' });
  push({ items: [it('req', 'GET /products', 'server', 'primary'), it('work', 'renderToString(<App/>)', 'server', 'neutral')], actor: 'server', activeId: 'work', caption: 'The server does real work NOW: it fetches data and renders the React tree to HTML. Every single request pays this cost.' });
  push({ items: [html('server')], metrics: [{ label: 'TTFB: moderate', tone: 'warning' }], actor: 'server', activeId: 'html', caption: 'Render finished - full HTML is ready. The TTFB clock was running the whole time the server worked.' });
  push({
    items: [html('browser')],
    metrics: [{ label: 'TTFB: moderate', tone: 'warning' }, { label: 'Content visible: fast', tone: 'success' }],
    actor: 'browser',
    activeId: 'html',
    caption: 'The browser paints REAL content the moment the HTML arrives - no JavaScript needed to see the page.',
  });
  push({ items: [html('browser'), hyd('server')], actor: 'server', activeId: 'hyd', caption: 'But every button is dead until React hydrates - the JS bundle follows the HTML down.' });
  push({ items: [html('browser'), hyd('browser')], actor: 'browser', activeId: 'hyd', caption: 'The bundle downloads and React attaches event handlers onto the already-rendered markup.' });
  push({
    items: [html('browser'), hyd('browser'), it('ok', 'interactive ✓', 'browser', 'success')],
    metrics: [
      { label: 'TTFB: moderate', tone: 'warning' },
      { label: 'Content visible: fast', tone: 'success' },
      { label: 'Interactive: after hydration', tone: 'warning' },
    ],
    actor: 'browser',
    activeId: 'ok',
    caption: 'Hydration completes. Fast content, slightly delayed interactivity - and the server rendered for this ONE request.',
  });
  return frames;
}

function buildSsg(): Frame[] {
  const frames = [seed('Static Site Generation: pages are rendered ONCE at build time and served as static files from the CDN edge.')];
  const push = makePush(frames);
  const page = (loc: Loc) => it('page', 'page.html · pre-rendered', loc, 'success');

  push({ items: [page('build')], actor: 'build', activeId: 'page', caption: 'At BUILD time - long before any visitor exists - next build renders the page to static HTML.' });
  push({ items: [page('cdn')], actor: 'build', activeId: 'page', caption: 'Deploy pushes the finished page to every CDN edge. The origin server leaves the hot path entirely.' });
  push({ items: [page('cdn'), it('req', 'GET /products', 'browser', 'primary')], actor: 'browser', activeId: 'req', caption: 'Now a user navigates.' });
  push({ items: [page('cdn'), it('req', 'GET /products', 'cdn', 'primary')], actor: 'cdn', activeId: 'req', caption: 'The request stops at the nearest edge - the answer is already sitting there.' });
  push({
    items: [page('cdn'), it('copy', 'page.html (copy)', 'browser', 'success')],
    metrics: [{ label: 'TTFB: fastest', tone: 'success' }, { label: 'Content visible: fast', tone: 'success' }],
    actor: 'cdn',
    activeId: 'copy',
    caption: 'A copy of the pre-built page streams down instantly - zero render work per request. The original stays cached on the edge.',
  });
  push({
    items: [page('cdn'), it('copy', 'page.html (copy)', 'browser', 'success'), it('hyd', 'hydration JS', 'browser', 'warning')],
    metrics: [
      { label: 'TTFB: fastest', tone: 'success' },
      { label: 'Content visible: fast', tone: 'success' },
      { label: 'Interactive: fast', tone: 'success' },
    ],
    actor: 'browser',
    activeId: 'hyd',
    caption: 'A (typically small) JS bundle hydrates the static page for interactivity.',
  });
  push({ actor: null, caption: 'The trade-off: this HTML was frozen at build time. Stale data means a full rebuild - unless you use ISR.' });
  return frames;
}

function buildIsr(): Frame[] {
  const frames = [seed('Incremental Static Regeneration: SSG speed, plus pages quietly re-render themselves after a revalidate window.')];
  const push = makePush(frames);
  const page = (loc: Loc) => it('page', 'page.html · revalidate: 60', loc, 'success');

  push({ items: [page('build')], actor: 'build', activeId: 'page', caption: 'Build time, exactly like SSG - but this page declares revalidate: 60.' });
  push({ items: [page('cdn')], actor: 'build', activeId: 'page', caption: 'Deployed to the CDN with a 60-second freshness window attached.' });
  push({ items: [page('cdn'), it('req', 'GET /products', 'browser', 'primary')], actor: 'browser', activeId: 'req', caption: 'A user navigates.' });
  push({ items: [page('cdn'), it('req', 'GET /products', 'cdn', 'primary')], actor: 'cdn', activeId: 'req', caption: 'The request stops at the edge, same as SSG.' });
  push({
    items: [page('cdn'), it('copy', 'page.html (copy)', 'browser', 'success')],
    metrics: [{ label: 'TTFB: fastest', tone: 'success' }, { label: 'Content visible: fast', tone: 'success' }],
    actor: 'cdn',
    activeId: 'copy',
    caption: 'Identical to SSG while fresh: an instant copy from the edge, no server involved.',
  });
  push({
    items: [page('cdn'), it('copy', 'page.html (copy)', 'browser', 'success'), it('job', 'background regeneration', 'server', 'warning')],
    metrics: [
      { label: 'TTFB: fastest', tone: 'success' },
      { label: 'Content visible: fast', tone: 'success' },
      { label: 'Interactive: fast', tone: 'success' },
    ],
    actor: 'server',
    activeId: 'job',
    caption: '60 seconds later the entry goes stale. The NEXT visitor still gets the cached copy instantly while the server rebuilds in the background.',
  });
  push({
    items: [it('page2', 'page.html · v2', 'cdn', 'success'), it('copy', 'page.html (copy)', 'browser', 'success')],
    metrics: [
      { label: 'TTFB: fastest', tone: 'success' },
      { label: 'Content visible: fast', tone: 'success' },
      { label: 'Interactive: fast', tone: 'success' },
      { label: 'Freshness: eventual (≤ 60 s)', tone: 'warning' },
    ],
    actor: 'cdn',
    activeId: 'page2',
    caption: 'The fresh page replaces the cache entry - v1 exits, v2 serves from now on. No visitor ever waited. (See the ISR visualizer for the full dance.)',
  });
  return frames;
}

const MODES: Record<Mode, { label: string; desc: string; build: () => Frame[] }> = {
  csr: { label: 'CSR', desc: 'Empty shell - JS builds everything', build: buildCsr },
  ssr: { label: 'SSR', desc: 'Server renders on every request', build: buildSsr },
  ssg: { label: 'SSG', desc: 'Pre-rendered once at build time', build: buildSsg },
  isr: { label: 'ISR', desc: 'Static + background revalidation', build: buildIsr },
};

const METRIC_TONES: Record<FlowTone, string> = {
  primary: 'bg-[hsl(var(--primary)/0.12)] border-[hsl(var(--primary)/0.4)] text-[hsl(var(--primary))]',
  neutral: 'bg-[hsl(var(--surface-muted))] border-[hsl(var(--border))] text-[hsl(var(--foreground))]',
  success: 'bg-[hsl(var(--success)/0.12)] border-[hsl(var(--success)/0.4)] text-[hsl(var(--success))]',
  warning: 'bg-[hsl(var(--warning)/0.12)] border-[hsl(var(--warning)/0.4)] text-[hsl(var(--warning))]',
  danger: 'bg-[hsl(var(--danger)/0.12)] border-[hsl(var(--danger)/0.4)] text-[hsl(var(--danger))]',
};

export function RenderingStrategiesVisualizer() {
  const [mode, setMode] = useState<Mode>('csr');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);

  const frame = timeline[step];
  const inZone = (loc: Loc) => frame.items.filter((i) => i.loc === loc);
  const renderItems = (loc: Loc) =>
    inZone(loc).map((i) => (
      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
        {i.label}
      </FlowItem>
    ));
  const showBuild = mode === 'ssg' || mode === 'isr';

  return (
    <VisualizerShell
      title="Rendering strategies"
      subtitle="CSR vs SSR vs SSG vs ISR - watch what actually travels between the browser, the CDN, and the server in each mode."
      actions={
        <StepControls step={step} totalSteps={timeline.length - 1} playing={playing} setStep={setStep} setPlaying={setPlaying} reset={reset} />
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Strategy">
            <div className="p-2 grid grid-cols-2 gap-1.5">
              {(Object.keys(MODES) as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    setStep(0);
                    setPlaying(false);
                  }}
                  className={cn(
                    'text-left p-3 rounded-md border transition-colors',
                    mode === m
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                      : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                  )}
                >
                  <p className={cn('text-[14px] font-semibold', mode === m && 'text-[hsl(var(--primary))]')}>{MODES[m].label}</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">{MODES[m].desc}</p>
                </button>
              ))}
            </div>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="CSR serves an empty shell and renders entirely in the browser - fast TTFB but content and interactivity arrive late, after JS downloads, executes, and fetches data. SSR renders full HTML on the server per request: content is visible fast, but you pay server cost on every request and interactivity still waits for hydration. SSG pre-renders at build time and serves static files from a CDN - the fastest option, but content is frozen until the next build. ISR keeps SSG's CDN speed while regenerating pages in the background after a revalidate window, trading strict freshness for performance." />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Network">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Browser" active={frame.actor === 'browser'} />
                <Actor label="CDN edge" active={frame.actor === 'cdn'} />
                <Actor label="Origin server" active={frame.actor === 'server'} />
                <Actor label="Build step" active={frame.actor === 'build'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">pulsing = who acts this step</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="Browser"
                  hint="what the user has"
                  direction="col"
                  minH="min-h-[220px]"
                  highlight={frame.actor === 'browser'}
                  empty="blank tab"
                >
                  {renderItems('browser')}
                </FlowZone>

                <div className="flex flex-col gap-3">
                  <FlowZone title="CDN edge" hint="static cache" direction="col" highlight={frame.actor === 'cdn'} empty="nothing cached">
                    {renderItems('cdn')}
                  </FlowZone>
                  <FlowZone title="Origin server" hint="renders & APIs" direction="col" highlight={frame.actor === 'server'} empty="idle">
                    {renderItems('server')}
                  </FlowZone>
                  {showBuild && (
                    <FlowZone title="Build time" hint="runs once, at deploy" direction="col" highlight={frame.actor === 'build'} empty="next build">
                      {renderItems('build')}
                    </FlowZone>
                  )}
                </div>
              </div>
            </FlowBoard>
          </Panel>

          <Panel title="Metrics - compare across modes">
            <div className="p-3 flex flex-wrap gap-2 min-h-[52px] items-center">
              {frame.metrics.map((m) => (
                <span key={m.label} className={cn('rounded-full border px-2.5 py-1 text-[11px] font-medium', METRIC_TONES[m.tone])}>
                  {m.label}
                </span>
              ))}
              {frame.metrics.length === 0 && (
                <span className="text-xs text-[hsl(var(--subtle-foreground))]">measured as the timeline plays…</span>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
