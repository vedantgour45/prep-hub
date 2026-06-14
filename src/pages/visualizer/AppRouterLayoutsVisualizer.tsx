import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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

type Loc = 'dashPage' | 'rootPage';
type ActorId = 'user' | 'router' | 'server' | 'react' | null;

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Note {
  text: string;
  tone: 'success' | 'danger';
}

interface Frame {
  items: Item[];
  url: string;
  dashMounted: boolean;
  counter: number;
  preserved: boolean;
  note: Note | null;
  caption: string;
  actor: ActorId;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({ id, label, loc, tone });

function buildTimeline(): Frame[] {
  const frames: Frame[] = [
    {
      items: [it('pgA', 'analytics/page.tsx', 'dashPage', 'primary')],
      url: '/dashboard/analytics',
      dashMounted: true,
      counter: 3,
      preserved: false,
      note: null,
      caption:
        'Mounted at /dashboard/analytics. Both layouts hold live client state - the root theme toggle and a counter the user clicked up to 3. Press Step.',
      actor: null,
      activeId: null,
    },
  ];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      url: f.url ?? prev.url,
      dashMounted: f.dashMounted ?? prev.dashMounted,
      counter: f.counter ?? prev.counter,
      preserved: f.preserved ?? false,
      note: f.note !== undefined ? f.note : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  push({
    actor: 'user',
    activeId: 'pgA',
    caption: 'The user clicks the Settings link in the sidebar - a soft navigation WITHIN the dashboard segment.',
  });
  push({
    items: [it('pgS', 'settings/page.tsx', 'dashPage', 'primary')],
    url: '/dashboard/settings',
    actor: 'router',
    activeId: 'pgS',
    preserved: true,
    note: { text: 'state preserved - layouts never re-rendered', tone: 'success' },
    caption:
      'The router swaps ONLY the page leaf: analytics/page exits, settings/page enters. Both layout boxes stayed mounted - theme and counter: 3 are untouched.',
  });
  push({
    actor: 'user',
    caption: 'Next click: a nav link to /marketing - a route OUTSIDE the dashboard segment.',
  });
  push({
    items: [it('pgM', 'marketing/page.tsx', 'rootPage', 'primary')],
    url: '/marketing',
    dashMounted: false,
    actor: 'router',
    activeId: 'pgM',
    note: { text: 'DashboardLayout unmounted - counter: 3 destroyed with it', tone: 'danger' },
    caption:
      'dashboard/ left the URL, so DashboardLayout unmounts - its whole box exits, taking counter: 3 with it. Layout state lives exactly as long as its segment stays in the route. RootLayout (and the theme) survive.',
  });
  push({
    actor: 'user',
    caption: 'The user returns to /dashboard/analytics - but this page needs a slow server-side data fetch.',
  });
  push({
    items: [it('skel', 'loading.tsx · skeleton', 'dashPage', 'warning')],
    url: '/dashboard/analytics',
    dashMounted: true,
    counter: 0,
    actor: 'router',
    activeId: 'skel',
    caption:
      'Layouts paint instantly while the server streams: loading.tsx fills ONLY the page slot with a Suspense skeleton. Note counter restarted at 0 - the earlier unmount destroyed the old state.',
  });
  push({
    items: [it('pgA2', 'analytics/page.tsx', 'dashPage', 'primary')],
    actor: 'server',
    activeId: 'pgA2',
    caption:
      'The slow fetch resolves and the server streams the page in - it replaces the skeleton in place. Nav and sidebar were interactive the whole time.',
  });
  push({
    actor: 'user',
    caption: 'One more: the user opens /dashboard/settings, but a bug makes the page component THROW during render.',
  });
  push({
    items: [it('err', 'error.tsx · ⚠ page render threw', 'dashPage', 'danger')],
    url: '/dashboard/settings',
    actor: 'react',
    activeId: 'err',
    note: { text: 'crash contained - nav, sidebar and counter keep working', tone: 'success' },
    caption:
      "error.tsx acts as an error boundary at the segment: the crash is caught INSIDE the page slot. Everything above the boundary - nav, sidebar, counter - keeps working. A page bug can't take down the shell.",
  });

  return frames;
}

function StateBadge({ label, highlight }: { label: string; highlight?: boolean }) {
  return (
    <span
      className={cn(
        'rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors',
        highlight
          ? 'border-[hsl(var(--success)/0.5)] bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))]'
          : 'border-[hsl(var(--border))] bg-[hsl(var(--surface-muted))] text-[hsl(var(--muted-foreground))]',
      )}
    >
      {label}
    </span>
  );
}

const TREE = `app/
├─ layout.tsx        RootLayout · nav + theme
├─ marketing/
│   └─ page.tsx
└─ dashboard/
    ├─ layout.tsx    DashboardLayout · sidebar + counter
    ├─ loading.tsx   instant skeleton for the slot
    ├─ error.tsx     error boundary for the slot
    ├─ analytics/page.tsx
    └─ settings/page.tsx`;

export function AppRouterLayoutsVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);

  const frame = timeline[step];
  const renderItems = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="App Router nested layouts"
      subtitle="Why layouts keep their state across navigations, when they unmount, and how loading.tsx and error.tsx scope to a single segment."
      actions={
        <StepControls step={step} totalSteps={timeline.length - 1} playing={playing} setStep={setStep} setPlaying={setPlaying} reset={reset} />
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Route structure">
            <pre className="p-4 font-mono text-[12px] leading-relaxed text-[hsl(var(--muted-foreground))] overflow-x-auto">{TREE}</pre>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="In the App Router, every route segment can define a layout.tsx that wraps its children; layouts nest, and on navigation within a segment only the page leaf re-renders - the layouts above it stay mounted, so their React state (theme, sidebar, counters) survives the swap. Navigating out of a segment unmounts that segment's layout and destroys its state. loading.tsx provides an instant Suspense fallback that fills only the page slot while the server streams the page, and error.tsx is an error boundary scoped to the segment, so a crashing page can't take down the layouts above it." />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Component tree - what stays mounted">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="User" active={frame.actor === 'user'} />
                <Actor label="Router" active={frame.actor === 'router'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <Actor label="React" active={frame.actor === 'react'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">pulsing = who acts this step</span>
              </div>

              <div className="mb-3 flex items-center gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-1.5 font-mono text-[12px]">
                <span className="text-[hsl(var(--subtle-foreground))]">URL</span>
                <span className="text-[hsl(var(--foreground))]">{frame.url}</span>
              </div>

              <div className="rounded-md border border-[hsl(var(--border))] p-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">app/layout.tsx · RootLayout</p>
                  <StateBadge label="<Nav />" />
                  <StateBadge label="theme: dark" highlight={frame.preserved} />
                </div>

                <AnimatePresence mode="popLayout" initial={false}>
                  {frame.dashMounted ? (
                    <motion.div
                      key="dash-layout"
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.3 }}
                      className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface-muted)/0.4)] p-3"
                    >
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                          app/dashboard/layout.tsx · DashboardLayout
                        </p>
                        <StateBadge label="<Sidebar />" />
                        <StateBadge label={`counter: ${frame.counter}`} highlight={frame.preserved} />
                      </div>
                      <FlowZone title="page slot · {children}" hint="the only part that swaps" direction="col" minH="min-h-[72px]" highlight={frame.actor === 'router'} empty="rendering…">
                        {renderItems('dashPage')}
                      </FlowZone>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="root-slot"
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.3 }}
                    >
                      <FlowZone title="page slot · {children}" hint="directly under the root layout" direction="col" minH="min-h-[72px]" highlight={frame.actor === 'router'} empty="rendering…">
                        {renderItems('rootPage')}
                      </FlowZone>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {frame.note && (
                <div
                  className={cn(
                    'mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium',
                    frame.note.tone === 'success'
                      ? 'border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))]'
                      : 'border-[hsl(var(--danger)/0.4)] bg-[hsl(var(--danger)/0.12)] text-[hsl(var(--danger))]',
                  )}
                >
                  {frame.note.tone === 'success' ? '✓' : '✕'} {frame.note.text}
                </div>
              )}
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
