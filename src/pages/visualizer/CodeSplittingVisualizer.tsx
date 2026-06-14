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

type Loc = 'build' | 'network' | 'browser';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  kbLoaded: number;
  caption: string;
  actor: 'bundler' | 'network' | 'user' | null;
  activeId: string | null;
  paintReady?: boolean;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(split: boolean): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      kbLoaded: f.kbLoaded ?? prev.kbLoaded,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      paintReady: f.paintReady ?? prev.paintReady,
    });
  };

  if (!split) {
    frames.push({
      items: [it('fat', 'bundle.js · 800 KB (everything)', 'build', 'danger')],
      kbLoaded: 0,
      caption:
        'No splitting: home, dashboard, settings, charts library - ONE bundle. A user visits the homepage…',
      actor: null,
      activeId: null,
      paintReady: false,
    });
    push({
      items: [it('fat', 'bundle.js · 800 KB downloading……………', 'network', 'danger')],
      actor: 'network',
      activeId: 'fat',
      caption:
        '→ The entire 800 KB crawls down the network lane. The user stares at a blank page - they only needed the homepage.',
    });
    push({
      items: [it('fat', 'bundle.js parsed + executed', 'browser', 'warning')],
      kbLoaded: 800,
      actor: 'user',
      activeId: 'fat',
      paintReady: true,
      caption:
        'Download, parse, AND execute 800 KB before first interactive paint. Later navigations are instant - but the first impression already happened.',
    });
  } else {
    frames.push({
      items: [
        it('core', 'core.js · 90 KB', 'build', 'success'),
        it('dash', 'dashboard.chunk.js · 320 KB', 'build', 'primary'),
        it('set', 'settings.chunk.js · 110 KB', 'build', 'primary'),
        it('charts', 'charts.chunk.js · 280 KB', 'build', 'primary'),
      ],
      kbLoaded: 0,
      caption:
        'Route-based splitting: dynamic import() at each route boundary makes the bundler cut separate chunks.',
      actor: 'bundler',
      activeId: null,
      paintReady: false,
    });
    push({
      items: [
        it('core', 'core.js · 90 KB', 'network', 'success'),
        it('dash', 'dashboard.chunk.js', 'build', 'primary'),
        it('set', 'settings.chunk.js', 'build', 'primary'),
        it('charts', 'charts.chunk.js', 'build', 'primary'),
      ],
      actor: 'network',
      activeId: 'core',
      caption: '→ First visit downloads ONLY the 90 KB core. Fast lane.',
    });
    push({
      items: [
        it('core', 'core.js running ✓', 'browser', 'success'),
        it('dash', 'dashboard.chunk.js', 'build', 'primary'),
        it('set', 'settings.chunk.js', 'build', 'primary'),
        it('charts', 'charts.chunk.js', 'build', 'primary'),
      ],
      kbLoaded: 90,
      actor: 'user',
      paintReady: true,
      caption: 'Homepage interactive after 90 KB - roughly 9× less JavaScript than the fat bundle.',
    });
    push({
      items: [
        it('core', 'core.js ✓', 'browser', 'success'),
        it('dash', 'dashboard.chunk.js · fetching…', 'network', 'warning'),
        it('set', 'settings.chunk.js', 'build', 'primary'),
        it('charts', 'charts.chunk.js', 'build', 'primary'),
      ],
      actor: 'user',
      activeId: 'dash',
      caption:
        '→ The user navigates to /dashboard: the dynamic import() fires NOW and the chunk travels on demand (a brief Suspense fallback shows).',
    });
    push({
      items: [
        it('core', 'core.js ✓', 'browser', 'success'),
        it('dash', 'dashboard ✓', 'browser', 'success'),
        it('set', 'settings.chunk.js · prefetching (idle)', 'network', 'neutral'),
        it('charts', 'charts.chunk.js', 'build', 'primary'),
      ],
      kbLoaded: 410,
      actor: 'network',
      activeId: 'set',
      caption:
        '→ Smarter still: hovering the Settings link triggers a low-priority PREFETCH - the chunk arrives during idle time, so the actual click is instant.',
    });
    push({
      items: [
        it('core', 'core.js ✓', 'browser', 'success'),
        it('dash', 'dashboard ✓', 'browser', 'success'),
        it('set', 'settings ✓ (instant click)', 'browser', 'success'),
        it('charts', 'charts.chunk.js (never loaded)', 'build', 'primary'),
      ],
      kbLoaded: 520,
      actor: 'user',
      caption:
        'The charts chunk was NEVER downloaded - this user never visited reports. You only pay for what you use.',
    });
  }

  return frames;
}

export function CodeSplittingVisualizer() {
  const [split, setSplit] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(split);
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
      title="Code splitting"
      subtitle="One fat bundle vs route chunks loaded on demand - pay only for the page you're on."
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
        {[false, true].map((v) => (
          <button
            key={String(v)}
            onClick={() => {
              setSplit(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              split === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'Route-based splitting' : 'Single bundle'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Code splitting uses dynamic import() as a split point: the bundler emits separate chunks that load on demand, typically per route (React.lazy + Suspense, or framework routing which does it automatically). First load ships only the core; navigating fetches that route's chunk, and hover/viewport prefetching hides the fetch latency. The win is less JavaScript to download, parse, AND execute before interactivity - parse/execute cost is why 800 KB hurts even on fast networks." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Chunks">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Bundler" active={frame.actor === 'bundler'} />
                <Actor label="Network" active={frame.actor === 'network'} />
                <Actor label="User" active={frame.actor === 'user'} />
                <span className="ml-auto flex items-center gap-2">
                  <span className="rounded-md border border-[hsl(var(--border))] px-2 py-0.5 font-mono text-[11px]">
                    JS loaded: {frame.kbLoaded} KB
                  </span>
                  <span
                    className={cn(
                      'rounded-md border px-2 py-0.5 font-mono text-[11px]',
                      frame.paintReady
                        ? 'border-[hsl(var(--success)/0.4)] text-[hsl(var(--success))]'
                        : 'border-[hsl(var(--danger)/0.4)] text-[hsl(var(--danger))]',
                    )}
                  >
                    {frame.paintReady ? 'interactive ✓' : 'blank page…'}
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="Build output (CDN)" direction="row" minH="min-h-[64px]" empty="-">
                  {inZone('build')}
                </FlowZone>
                <FlowZone
                  title="Network lane"
                  direction="row"
                  minH="min-h-[56px]"
                  highlight={frame.items.some((i) => i.loc === 'network')}
                  empty="·"
                >
                  {inZone('network')}
                </FlowZone>
                <FlowZone title="Browser - loaded modules" direction="row" minH="min-h-[64px]" empty="nothing loaded">
                  {inZone('browser')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
