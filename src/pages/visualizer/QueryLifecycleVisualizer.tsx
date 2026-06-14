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

type Loc = 'components' | 'fresh' | 'stale' | 'inactive' | 'server';
type ActorId = 'component' | 'query' | 'clock' | 'server' | null;

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: ActorId;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

const obs1 = () => it('obs1', '<TodoList /> · useQuery([‘todos’])', 'components', 'neutral');
const obs2 = () => it('obs2', '<TodoStats /> · useQuery([‘todos’])', 'components', 'neutral');
const entry = (label: string, loc: Loc) => it('entry', label, loc, 'primary');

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
    items: [],
    caption:
      'A QueryClient with staleTime: 30s and gcTime: 5min. The cache is empty. Press Step to mount the first component.',
    actor: null,
    activeId: null,
  });

  push({
    items: [obs1()],
    actor: 'component',
    activeId: 'obs1',
    caption:
      "<TodoList /> mounts and calls useQuery(['todos']) - an observer attaches, but the cache has no entry for this key yet.",
  });
  push({
    items: [obs1(), it('req1', 'GET /todos', 'components', 'success')],
    actor: 'query',
    activeId: 'req1',
    caption:
      'Cache miss → the QueryClient fires a fetch. The component renders status: "pending" while the request leaves.',
  });
  push({
    items: [obs1(), it('req1', 'GET /todos', 'server', 'success')],
    actor: 'server',
    activeId: 'req1',
    caption: 'The request travels to the server. Only the very first read of a key pays this cost.',
  });
  push({
    items: [obs1(), entry("['todos'] · data v1", 'fresh')],
    actor: 'query',
    activeId: 'entry',
    caption:
      'Response cached - the entry is born FRESH. For the next 30 s (staleTime) any observer reads it with zero network.',
  });

  push({
    items: [obs1(), entry("['todos'] · data v1", 'stale')],
    actor: 'clock',
    activeId: 'entry',
    caption:
      '30 s pass - staleTime elapses, so the clock moves the entry to STALE. It is still served instantly from cache, just marked as possibly outdated.',
  });
  push({
    items: [obs1(), obs2(), entry("['todos'] · data v1", 'stale')],
    actor: 'component',
    activeId: 'obs2',
    caption:
      '<TodoStats /> mounts on the same key while the entry is stale → it renders the cached data instantly AND triggers a background refetch.',
  });
  push({
    items: [obs1(), obs2(), entry("['todos'] · data v1", 'stale'), it('req2', 'refetch /todos', 'stale', 'success')],
    actor: 'query',
    activeId: 'req2',
    caption:
      'The background refetch departs from the stale entry. Note: no spinner anywhere - this is stale-while-revalidate.',
  });
  push({
    items: [obs1(), obs2(), entry("['todos'] · data v1", 'stale'), it('req2', 'refetch /todos', 'server', 'success')],
    actor: 'server',
    activeId: 'req2',
    caption: 'The server handles the refetch while both components keep showing v1.',
  });
  push({
    items: [obs1(), obs2(), entry("['todos'] · data v2", 'fresh')],
    actor: 'query',
    activeId: 'entry',
    caption:
      'Fresh response replaces the data - the entry travels back to FRESH and the 30 s staleTime clock restarts.',
  });

  push({
    items: [entry("['todos'] · data v2", 'fresh')],
    actor: 'component',
    caption:
      'The user navigates away: both components unmount, so both observers detach. The entry now has zero subscribers.',
  });
  push({
    items: [entry("['todos'] · data v2", 'inactive')],
    actor: 'query',
    activeId: 'entry',
    caption:
      'Zero observers → the QueryClient moves the entry to INACTIVE. Data is kept in memory and the 5 min gcTime countdown starts.',
  });
  push({
    items: [],
    actor: 'clock',
    caption:
      '5 min pass with no remount - gcTime elapses and the garbage collector deletes the entry. A future mount would be a cold cache miss again.',
  });
  push({
    actor: null,
    caption:
      'Full lifecycle: fetch → FRESH → (staleTime) → STALE → refetch on new trigger → (unmount) → INACTIVE → (gcTime) → garbage collected.',
  });

  return frames;
}

const STATES: { name: string; desc: string }[] = [
  { name: 'fresh', desc: 'within staleTime - served from cache, never refetched' },
  { name: 'stale', desc: 'still served instantly, but mount/focus/reconnect triggers a background refetch' },
  { name: 'inactive', desc: 'no mounted observers - data kept, gcTime countdown running' },
  { name: 'gc’d', desc: 'gcTime elapsed while inactive - entry deleted from memory' },
];

export function QueryLifecycleVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);

  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);

  const frame = timeline[step];
  const inZone = (loc: Loc) => frame.items.filter((i) => i.loc === loc);
  const zoneActive = (loc: Loc) => inZone(loc).some((i) => i.id === frame.activeId);
  const renderItems = (loc: Loc) =>
    inZone(loc).map((i) => (
      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
        {i.label}
      </FlowItem>
    ));

  return (
    <VisualizerShell
      title="Query lifecycle"
      subtitle="The TanStack Query state machine: one cache entry travels fresh → stale → inactive → garbage collected, driven by observers, the clock, and refetches."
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
          <Panel title="State machine">
            <div className="p-4 space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md border border-[hsl(var(--success)/0.35)] bg-[hsl(var(--success)/0.1)] px-2 py-0.5 font-mono text-[11px] text-[hsl(var(--success))]">
                  staleTime: 30_000
                </span>
                <span className="rounded-md border border-[hsl(var(--warning)/0.35)] bg-[hsl(var(--warning)/0.1)] px-2 py-0.5 font-mono text-[11px] text-[hsl(var(--warning))]">
                  gcTime: 300_000
                </span>
              </div>
              {STATES.map((s) => (
                <div key={s.name} className="flex gap-2 text-[13px]">
                  <span className="w-16 shrink-0 font-mono text-[11px] uppercase tracking-wider text-[hsl(var(--primary))]">
                    {s.name}
                  </span>
                  <span className="text-[hsl(var(--muted-foreground))] leading-snug">{s.desc}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="A cached query moves through four states: fresh (within staleTime, served with zero network), stale (still served instantly from cache, but triggers like mount, window focus, or reconnect kick off a background refetch), inactive (no mounted observers), and finally garbage-collected once gcTime expires while inactive. staleTime controls how often you revisit the network; gcTime controls how long unused data survives in memory. The key insight is that stale data is still rendered immediately - TanStack Query is a stale-while-revalidate cache, not a request library." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Query cache">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Component" active={frame.actor === 'component'} />
                <Actor label="QueryClient" active={frame.actor === 'query'} />
                <Actor label="Clock" active={frame.actor === 'clock'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = who acts this step
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <FlowZone
                  title="Components (observers)"
                  hint="useQuery subscriptions"
                  highlight={zoneActive('components')}
                  empty="nothing mounted"
                >
                  {renderItems('components')}
                </FlowZone>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FlowZone
                    title="Fresh"
                    hint="staleTime: 30s"
                    direction="col"
                    minH="min-h-[90px]"
                    highlight={zoneActive('fresh')}
                    empty="-"
                  >
                    {renderItems('fresh')}
                  </FlowZone>
                  <FlowZone
                    title="Stale"
                    hint="refetch on next trigger"
                    direction="col"
                    minH="min-h-[90px]"
                    highlight={zoneActive('stale')}
                    empty="-"
                  >
                    {renderItems('stale')}
                  </FlowZone>
                  <FlowZone
                    title="Inactive"
                    hint="gcTime: 5 min"
                    direction="col"
                    minH="min-h-[90px]"
                    highlight={zoneActive('inactive')}
                    empty="-"
                  >
                    {renderItems('inactive')}
                  </FlowZone>
                </div>

                <FlowZone
                  title="Server"
                  hint="GET /todos"
                  highlight={zoneActive('server')}
                  empty="no request in flight"
                >
                  {renderItems('server')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
