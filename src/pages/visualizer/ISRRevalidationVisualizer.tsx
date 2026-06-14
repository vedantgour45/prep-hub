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

type Loc = 'visitors' | 'cache' | 'server';
type ActorId = 'visitor' | 'cdn' | 'server' | 'timer' | null;
type Freshness = 'fresh' | 'stale';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  status: Freshness;
  age: number;
  note: string | null;
  caption: string;
  actor: ActorId;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({ id, label, loc, tone });

function buildTimeline(): Frame[] {
  const frames: Frame[] = [
    {
      items: [it('page1', 'page · v1', 'cache', 'primary')],
      status: 'fresh',
      age: 0,
      note: null,
      caption: 'Deployed: the CDN cache holds version 1 of a page built with revalidate: 60. Press Step.',
      actor: null,
      activeId: null,
    },
  ];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      status: f.status ?? prev.status,
      age: f.age ?? prev.age,
      note: f.note !== undefined ? f.note : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };
  const p1 = it('page1', 'page · v1', 'cache', 'primary');
  const p2 = it('page2', 'page · v2', 'cache', 'primary');

  // Visitor 1 - fresh hit.
  push({
    items: [p1, it('v1', 'Visitor 1', 'visitors', 'neutral')],
    age: 12,
    actor: 'visitor',
    activeId: 'v1',
    caption: 'Visitor 1 requests the page, 12 seconds after deploy.',
  });
  push({
    items: [p1, it('v1', 'Visitor 1', 'visitors', 'neutral'), it('c1', 'copy of v1', 'visitors', 'success')],
    age: 12,
    actor: 'cdn',
    activeId: 'c1',
    caption: 'Cache HIT while fresh: a copy of v1 serves instantly from the edge. The origin server never wakes up.',
  });

  // Time passes - the entry expires.
  push({
    items: [p1],
    status: 'stale',
    age: 75,
    actor: 'timer',
    caption: '75 seconds in - past the 60 s window. The clock flips the entry to STALE. Nothing regenerates yet: ISR is lazy.',
  });

  // Visitor 2 - stale-while-revalidate.
  push({
    items: [p1, it('v2', 'Visitor 2', 'visitors', 'neutral')],
    age: 75,
    actor: 'visitor',
    activeId: 'v2',
    caption: 'Visitor 2 arrives and the cached page is stale. Do they wait for a rebuild? No -',
  });
  push({
    items: [
      p1,
      it('v2', 'Visitor 2', 'visitors', 'neutral'),
      it('c2', 'copy of v1 (stale)', 'visitors', 'success'),
      it('job', 'regeneration job', 'cache', 'warning'),
    ],
    age: 75,
    actor: 'cdn',
    activeId: 'c2',
    caption: 'STALE-WHILE-REVALIDATE: the stale v1 STILL serves instantly, and in the same moment the CDN queues a background regeneration job.',
  });
  push({
    items: [p1, it('job', 'regeneration job', 'server', 'warning')],
    age: 76,
    actor: 'server',
    activeId: 'job',
    caption: 'The job travels to the origin. The server re-renders the page in the background - no visitor is waiting on it.',
  });
  push({
    items: [p1, it('page2', 'page · v2', 'server', 'primary')],
    age: 78,
    actor: 'server',
    activeId: 'page2',
    caption: 'Build done: version 2 exists on the server, rendered with fresh data.',
  });
  push({
    items: [p2],
    status: 'fresh',
    age: 0,
    actor: 'cdn',
    activeId: 'page2',
    caption: 'The swap: v2 travels into the cache and atomically REPLACES v1 - watch the old chip exit. Fresh again, age resets to 0.',
  });

  // Visitor 3 - reaps the rebuild.
  push({
    items: [p2, it('v3', 'Visitor 3', 'visitors', 'neutral'), it('c3', 'copy of v2', 'visitors', 'success')],
    age: 8,
    actor: 'visitor',
    activeId: 'c3',
    caption: 'Visitor 3 gets the fresh v2 instantly. Visitor 2 triggered the rebuild; visitor 3 reaps it - nobody ever waited.',
  });

  // Error path - regeneration fails.
  push({
    items: [p2],
    status: 'stale',
    age: 90,
    actor: 'timer',
    caption: 'Time passes again - v2 goes stale. Now the failure case.',
  });
  push({
    items: [
      p2,
      it('v4', 'Visitor 4', 'visitors', 'neutral'),
      it('c4', 'copy of v2 (stale)', 'visitors', 'success'),
      it('job2', 'regeneration job', 'cache', 'warning'),
    ],
    age: 90,
    actor: 'cdn',
    activeId: 'c4',
    caption: 'Same dance: stale v2 serves instantly while a new regeneration job heads for the origin.',
  });
  push({
    items: [p2, it('job2', 'regeneration job', 'server', 'warning'), it('err', 'rebuild throws ✕', 'server', 'danger')],
    age: 91,
    actor: 'server',
    activeId: 'err',
    caption: 'This time the rebuild FAILS - the CMS is down and the render throws on the server.',
  });
  push({
    items: [p2],
    age: 92,
    actor: 'cdn',
    activeId: 'page2',
    note: 'Resilient: the last good version keeps serving',
    caption: 'Next.js discards the failed build and KEEPS the last good page. Visitors still get v2; the error only reaches the logs. ISR fails safe.',
  });

  return frames;
}

export function ISRRevalidationVisualizer() {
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

  const renderItems = (loc: Loc) =>
    inZone(loc).map((i) => (
      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
        <span className="inline-flex items-center gap-1.5">
          {i.label}
          {i.id.startsWith('page') && loc === 'cache' && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide',
                frame.status === 'fresh'
                  ? 'bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))]'
                  : 'bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))]',
              )}
            >
              {frame.status}
            </span>
          )}
        </span>
      </FlowItem>
    ));

  return (
    <VisualizerShell
      title="ISR revalidation"
      subtitle="Incremental Static Regeneration with revalidate: 60 - stale-while-revalidate, the atomic swap, and why a failed rebuild never takes the site down."
      actions={
        <StepControls step={step} totalSteps={timeline.length - 1} playing={playing} setStep={setStep} setPlaying={setPlaying} reset={reset} />
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="The contract">
            <div className="p-4 text-[13.5px] leading-relaxed text-[hsl(var(--muted-foreground))] space-y-2">
              <p>
                <code className="font-mono text-[12px] text-[hsl(var(--foreground))]">export const revalidate = 60</code> - the page may be served
                from cache for 60 seconds.
              </p>
              <p>
                After that it is only marked <em>stale</em>. The next request still gets the cached copy instantly; regeneration happens in the
                background and swaps the entry for everyone after.
              </p>
            </div>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="ISR lets a statically generated page be updated after deployment without a full rebuild. Each cached page has a revalidate window; once it expires the entry is only marked stale - the next visitor still receives the stale copy instantly while Next.js regenerates the page in the background (stale-while-revalidate). The fresh version then atomically replaces the cache entry for subsequent visitors. If regeneration fails, the last good version keeps serving and the error just gets logged, so ISR fails safe." />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Edge cache lifecycle">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Visitor" active={frame.actor === 'visitor'} />
                <Actor label="CDN edge" active={frame.actor === 'cdn'} />
                <Actor label="Origin server" active={frame.actor === 'server'} />
                <Actor label="Clock" active={frame.actor === 'timer'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">pulsing = who acts this step</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FlowZone
                  title="Visitors"
                  hint="never wait"
                  direction="col"
                  minH="min-h-[150px]"
                  highlight={frame.actor === 'visitor'}
                  empty="nobody browsing"
                >
                  {renderItems('visitors')}
                </FlowZone>
                <FlowZone
                  title="CDN cache"
                  hint={`revalidate: 60 s · age: ${frame.age} s`}
                  direction="col"
                  minH="min-h-[150px]"
                  highlight={frame.actor === 'cdn' || frame.actor === 'timer'}
                  empty="empty"
                >
                  {renderItems('cache')}
                </FlowZone>
                <FlowZone
                  title="Server"
                  hint="background rebuilds"
                  direction="col"
                  minH="min-h-[150px]"
                  highlight={frame.actor === 'server'}
                  empty="asleep"
                >
                  {renderItems('server')}
                </FlowZone>
              </div>

              {frame.note && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.12)] px-3 py-1 text-[11px] font-medium text-[hsl(var(--success))]">
                  ✓ {frame.note}
                </div>
              )}
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
