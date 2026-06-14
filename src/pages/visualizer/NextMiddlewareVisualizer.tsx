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

type Loc = 'browser' | 'edge' | 'route';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'browser' | 'middleware' | 'route' | null;
  activeId: string | null;
  urlBar?: string;
}

type Scenario = 'pass' | 'redirect' | 'rewrite' | 'header';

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
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      urlBar: f.urlBar ?? prev.urlBar,
    });
  };

  if (scenario === 'pass') {
    frames.push({
      items: [it('req', 'GET /dashboard · cookie: session=abc', 'browser', 'primary')],
      caption: 'An authenticated request heads for /dashboard.',
      actor: null,
      activeId: null,
      urlBar: '/dashboard',
    });
    push({
      items: [it('req', 'GET /dashboard · checking session…', 'edge', 'primary')],
      actor: 'middleware',
      activeId: 'req',
      caption:
        '→ Middleware runs at the EDGE, before any cache or route. It reads the session cookie - valid.',
    });
    push({
      items: [it('req', 'GET /dashboard ✓', 'route', 'success')],
      actor: 'route',
      activeId: 'req',
      caption: 'NextResponse.next() - the request continues to the route handler and renders.',
    });
  } else if (scenario === 'redirect') {
    frames.push({
      items: [it('req', 'GET /dashboard · no cookie', 'browser', 'warning')],
      caption: 'An unauthenticated request tries /dashboard.',
      actor: null,
      activeId: null,
      urlBar: '/dashboard',
    });
    push({
      items: [it('req', 'GET /dashboard · no session!', 'edge', 'warning')],
      actor: 'middleware',
      activeId: 'req',
      caption: '→ Middleware finds no session cookie.',
    });
    push({
      items: [it('req', '307 → /login', 'browser', 'danger')],
      actor: 'middleware',
      activeId: 'req',
      caption:
        '→ NextResponse.redirect: the request BOUNCES back to the browser with a 307. The route never ran - no protected code executed.',
      urlBar: '/dashboard → redirecting…',
    });
    push({
      items: [it('req2', 'GET /login', 'route', 'success')],
      actor: 'browser',
      activeId: 'req2',
      caption: 'The browser follows the redirect to /login. The URL bar now shows /login.',
      urlBar: '/login',
    });
  } else if (scenario === 'rewrite') {
    frames.push({
      items: [it('req', 'GET /blog/intro', 'browser', 'primary')],
      caption: 'The public URL is /blog/intro, but content actually lives elsewhere.',
      actor: null,
      activeId: null,
      urlBar: '/blog/intro',
    });
    push({
      items: [it('req', 'GET /blog/intro', 'edge', 'primary')],
      actor: 'middleware',
      activeId: 'req',
      caption: '→ Middleware decides to REWRITE the path…',
    });
    push({
      items: [it('req', 'GET /content/v2/intro (rewritten)', 'route', 'warning')],
      actor: 'middleware',
      activeId: 'req',
      caption:
        '→ Watch the path label swap mid-flight: the route handler receives /content/v2/intro - but the browser URL bar STILL shows /blog/intro. Redirect changes the URL; rewrite does not.',
      urlBar: '/blog/intro (unchanged!)',
    });
  } else {
    frames.push({
      items: [it('req', 'GET / · first visit', 'browser', 'primary')],
      caption: 'A/B test: half of new visitors should see the experimental homepage.',
      actor: null,
      activeId: null,
      urlBar: '/',
    });
    push({
      items: [it('req', 'GET / + Set bucket=B', 'edge', 'primary')],
      actor: 'middleware',
      activeId: 'req',
      caption: '→ Middleware assigns a bucket cookie and attaches a header to the request.',
    });
    push({
      items: [it('req', 'GET / · x-bucket: B', 'route', 'success')],
      actor: 'route',
      activeId: 'req',
      caption:
        'The route reads the header and renders variant B. Because this runs at the edge, the decision adds ~0ms - keep middleware fast and free of heavy work.',
    });
  }

  return frames;
}

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'pass', label: 'Auth pass' },
  { id: 'redirect', label: 'Redirect' },
  { id: 'rewrite', label: 'Rewrite' },
  { id: 'header', label: 'A/B header' },
];

export function NextMiddlewareVisualizer() {
  const [scenario, setScenario] = useState<Scenario>('pass');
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
      title="Next.js middleware"
      subtitle="Runs at the edge before caches and routes - pass, redirect, rewrite, or decorate every request."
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
          <Panel title="Browser URL bar">
            <div className="p-4 font-mono text-[13px]">
              <span className="text-[hsl(var(--subtle-foreground))]">https://app.com</span>
              <span className="text-[hsl(var(--primary))]">{frame.urlBar}</span>
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Middleware runs at the edge before cached responses and route handlers, for every matched request. It can let the request through (NextResponse.next), redirect (changes the browser URL - used for auth gates), rewrite (serves different content while the URL stays the same - used for A/B tests, locales, proxying), or attach headers/cookies. Because it executes on every request in an edge runtime, keep it fast and avoid heavy work or database calls - push that to the route." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Request pipeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Browser" active={frame.actor === 'browser'} />
                <Actor label="Edge middleware" active={frame.actor === 'middleware'} />
                <Actor label="Route handler" active={frame.actor === 'route'} />
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="Browser" direction="row" minH="min-h-[64px]" empty="-">
                  {inZone('browser')}
                </FlowZone>
                <FlowZone
                  title="Edge - middleware.ts"
                  hint="before cache & routes"
                  direction="row"
                  minH="min-h-[64px]"
                  highlight={frame.items.some((i) => i.loc === 'edge')}
                  empty="·"
                >
                  {inZone('edge')}
                </FlowZone>
                <FlowZone title="Route handler / page" direction="row" minH="min-h-[64px]" empty="not reached">
                  {inZone('route')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
