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

type Loc = 'c1' | 'c2' | 'c3' | 'server';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  serverHealth: 'down' | 'recovering' | 'up';
  caption: string;
  actor: 'clients' | 'server' | null;
  activeId: string | null;
}

type Strategy = 'naive' | 'backoff' | 'jitter';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

// Pre-computed "random" jitter offsets so render stays pure.
const JITTER = [0.3, 1.7, 0.9];

function buildTimeline(strategy: Strategy): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      serverHealth: f.serverHealth ?? prev.serverHealth,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [
      it('a', 'request ✗ failed', 'c1', 'danger'),
      it('b', 'request ✗ failed', 'c2', 'danger'),
      it('c', 'request ✗ failed', 'c3', 'danger'),
    ],
    serverHealth: 'down',
    caption: 'The server hiccups; three clients all fail at the same moment. How should they retry?',
    actor: null,
    activeId: null,
  });

  if (strategy === 'naive') {
    push({
      items: [
        it('a', 'retry NOW', 'server', 'danger'),
        it('b', 'retry NOW', 'server', 'danger'),
        it('c', 'retry NOW', 'server', 'danger'),
      ],
      actor: 'clients',
      caption:
        '→ Naive: all three retry IMMEDIATELY and in sync - a synchronized wave slams the recovering server.',
    });
    push({
      items: [
        it('a2', 'retry again!', 'server', 'danger'),
        it('b2', 'retry again!', 'server', 'danger'),
        it('c2', 'retry again!', 'server', 'danger'),
      ],
      serverHealth: 'down',
      actor: 'server',
      caption:
        'THUNDERING HERD: every wave of synchronized retries kicks the server while it\'s down - it never gets the breathing room to recover.',
    });
    push({
      serverHealth: 'down',
      caption: 'The retries CAUSE the continued outage. Clients made the incident worse.',
    });
  } else if (strategy === 'backoff') {
    push({
      items: [
        it('a', 'wait 1s…', 'c1', 'warning'),
        it('b', 'wait 1s…', 'c2', 'warning'),
        it('c', 'wait 1s…', 'c3', 'warning'),
      ],
      actor: 'clients',
      caption: 'Exponential backoff: wait 1s before retry #1, then 2s, 4s, 8s… load decays exponentially.',
    });
    push({
      items: [
        it('a', 'retry @ t=1s', 'server', 'warning'),
        it('b', 'retry @ t=1s', 'server', 'warning'),
        it('c', 'retry @ t=1s', 'server', 'warning'),
      ],
      serverHealth: 'recovering',
      actor: 'server',
      caption:
        'Better - fewer waves. BUT all three still fire at EXACTLY t=1s, t=3s, t=7s… still synchronized spikes, just spaced out.',
    });
    push({
      serverHealth: 'recovering',
      caption: 'Backoff fixes frequency but not synchronization. One ingredient missing…',
    });
  } else {
    push({
      items: [
        it('a', `retry @ t=${JITTER[0]}s`, 'c1', 'success'),
        it('b', `retry @ t=${JITTER[1]}s`, 'c2', 'success'),
        it('c', `retry @ t=${JITTER[2]}s`, 'c3', 'success'),
      ],
      actor: 'clients',
      caption:
        '→ +JITTER: each client waits backoff × random(0..1). Their retries land at different moments - the spike becomes a gentle drizzle.',
    });
    push({
      items: [
        it('a', `retry @ ${JITTER[0]}s → 200 ✓`, 'server', 'success'),
        it('b', `waiting (${JITTER[1]}s)…`, 'c2', 'warning'),
        it('c', `retry @ ${JITTER[2]}s → 200 ✓`, 'server', 'success'),
      ],
      serverHealth: 'recovering',
      actor: 'server',
      caption: 'Spread-out load lets the server actually recover; early retries already succeed.',
    });
    push({
      items: [
        it('a', '✓ done', 'c1', 'success'),
        it('b', `retry @ ${JITTER[1]}s → 200 ✓`, 'server', 'success'),
        it('c', '✓ done', 'c3', 'success'),
      ],
      serverHealth: 'up',
      actor: 'server',
      caption: 'Server fully UP. All clients succeed within seconds - without ever piling on.',
    });
    push({
      serverHealth: 'up',
      caption:
        'Production recipe: exponential backoff × full jitter, a retry BUDGET (give up after ~4 tries → show error UI), retry only idempotent/safe requests, and respect Retry-After headers. Circuit breakers for the server side.',
    });
  }

  return frames;
}

const STRATEGIES: { id: Strategy; label: string }[] = [
  { id: 'naive', label: 'Naive retry' },
  { id: 'backoff', label: 'Exponential backoff' },
  { id: 'jitter', label: 'Backoff + jitter' },
];

export function RetryBackoffVisualizer() {
  const [strategy, setStrategy] = useState<Strategy>('naive');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(strategy);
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

  const healthTone =
    frame.serverHealth === 'up'
      ? 'text-[hsl(var(--success))] border-[hsl(var(--success)/0.4)]'
      : frame.serverHealth === 'recovering'
        ? 'text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)]'
        : 'text-[hsl(var(--danger))] border-[hsl(var(--danger)/0.4)]';

  return (
    <VisualizerShell
      title="Retry with backoff & jitter"
      subtitle="Synchronized retries are a self-inflicted DDoS. Backoff spaces them; jitter de-synchronizes them."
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
        {STRATEGIES.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setStrategy(s.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              strategy === s.id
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
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Immediate synchronized retries create a thundering herd that keeps a struggling server down. Exponential backoff (1s, 2s, 4s…) decays the load but clients still fire in lockstep, so add jitter - multiply each delay by a random factor - to spread retries over time. Cap with a retry budget and surface an error after a few attempts, only auto-retry idempotent requests, and honor Retry-After. This combination is the industry standard (AWS's 'full jitter')." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Three clients, one wobbly server">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Clients" active={frame.actor === 'clients'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <span className={cn('ml-auto rounded-md border px-2.5 py-1 font-mono text-[11px]', healthTone)}>
                  server: {frame.serverHealth.toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <FlowZone title="Client A" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('c1')}
                </FlowZone>
                <FlowZone title="Client B" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('c2')}
                </FlowZone>
                <FlowZone title="Client C" direction="col" minH="min-h-[64px]" empty="·">
                  {inZone('c3')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="Server inbox"
                  hint="simultaneous arrivals = pile-up"
                  direction="row"
                  minH="min-h-[72px]"
                  highlight={frame.items.filter((i) => i.loc === 'server').length > 2}
                  empty="quiet"
                >
                  {inZone('server')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
