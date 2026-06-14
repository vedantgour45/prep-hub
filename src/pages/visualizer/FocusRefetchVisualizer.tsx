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

type Loc = 'ui' | 'cache' | 'flight' | 'server';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'focus' | 'clock' | 'queryClient' | 'server' | null;
  activeId: string | null;
  windowBlurred?: boolean;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(enabled: boolean): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      windowBlurred: f.windowBlurred ?? prev.windowBlurred,
    });
  };

  frames.push({
    items: [
      it('d', 'todos v1', 'ui', 'success'),
      it('e', "['todos'] · fresh", 'cache', 'success'),
    ],
    caption: 'Data is fetched and fresh. staleTime: 30s.',
    actor: null,
    activeId: null,
    windowBlurred: false,
  });

  push({
    windowBlurred: true,
    actor: null,
    caption: 'The user tabs away to Slack. The app keeps its data but time passes…',
  });
  push({
    items: [
      it('d', 'todos v1', 'ui', 'success'),
      it('e', "['todos'] · STALE", 'cache', 'warning'),
    ],
    actor: 'clock',
    activeId: 'e',
    caption: 'staleTime elapses - the cache entry flips to stale. Nothing refetches yet (no trigger).',
  });
  push({
    windowBlurred: false,
    actor: 'focus',
    caption: 'The user comes back - window focus! This is a refetch trigger for stale queries.',
  });

  if (enabled) {
    push({
      items: [
        it('d', 'todos v1 (still shown!)', 'ui', 'success'),
        it('e', "['todos'] · STALE · refetching", 'cache', 'warning'),
        it('r', 'GET /todos', 'flight', 'primary'),
      ],
      actor: 'queryClient',
      activeId: 'r',
      caption:
        '→ STALE-WHILE-REVALIDATE: the stale data STAYS on screen (no spinner, no flash) while a background request travels to the server.',
    });
    push({
      items: [
        it('d', 'todos v1 (still shown!)', 'ui', 'success'),
        it('e', "['todos'] · STALE · refetching", 'cache', 'warning'),
        it('r', '200 · todos v2', 'server', 'success'),
      ],
      actor: 'server',
      activeId: 'r',
      caption: 'The server responds with updated data.',
    });
    push({
      items: [
        it('d2', 'todos v2 ✓', 'ui', 'success'),
        it('e2', "['todos'] · fresh (v2)", 'cache', 'success'),
      ],
      actor: 'queryClient',
      activeId: 'd2',
      caption:
        '→ The cache entry swaps and the UI updates in place. The user never saw a loading state - they just got silently fresher data.',
    });
  } else {
    push({
      items: [
        it('d', 'todos v1 (possibly outdated)', 'ui', 'warning'),
        it('e', "['todos'] · STALE", 'cache', 'warning'),
      ],
      actor: 'queryClient',
      activeId: 'd',
      caption:
        'refetchOnWindowFocus: false → nothing happens. The stale data keeps rendering until something else triggers a fetch.',
    });
    push({
      caption:
        'When is that right? Expensive endpoints, data that genuinely never changes mid-session, or rate-limited APIs. The default (true) is right for most dashboards and lists.',
    });
  }

  return frames;
}

export function FocusRefetchVisualizer() {
  const [enabled, setEnabled] = useState(true);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(enabled);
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
      title="Stale-while-revalidate"
      subtitle="Tab back into the app: stale data keeps rendering while a background refetch quietly replaces it."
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
        {[true, false].map((v) => (
          <button
            key={String(v)}
            onClick={() => {
              setEnabled(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 font-mono text-[12px] transition-colors focus-ring',
              enabled === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            refetchOnWindowFocus: {String(v)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="React Query treats cached data as stale after staleTime, but stale data is still rendered instantly - it just becomes eligible for background refetching. Window focus, component mount, and network reconnect are the default triggers: the user keeps seeing the old data (no spinner) while a request runs, and the UI swaps in place when it lands. That's the stale-while-revalidate pattern - perceived performance of a cache with the freshness of a refetch." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="App window">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Window focus" active={frame.actor === 'focus'} />
                <Actor label="Clock (staleTime)" active={frame.actor === 'clock'} />
                <Actor label="QueryClient" active={frame.actor === 'queryClient'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <span
                  className={cn(
                    'ml-auto rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors',
                    frame.windowBlurred
                      ? 'border-[hsl(var(--border))] text-[hsl(var(--subtle-foreground))]'
                      : 'border-[hsl(var(--success)/0.4)] text-[hsl(var(--success))]',
                  )}
                >
                  {frame.windowBlurred ? 'window blurred' : 'window focused'}
                </span>
              </div>
              <div className={cn('transition-opacity duration-300', frame.windowBlurred && 'opacity-50')}>
                <FlowZone title="Rendered UI" hint="what the user sees" direction="col" empty="-">
                  {inZone('ui')}
                </FlowZone>
                <div className="mt-3">
                  <FlowZone title="Query cache" direction="col" empty="-">
                    {inZone('cache')}
                  </FlowZone>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <FlowZone title="Background fetch" direction="col" empty="idle">
                    {inZone('flight')}
                  </FlowZone>
                  <FlowZone title="Server" direction="col" empty="idle">
                    {inZone('server')}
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
