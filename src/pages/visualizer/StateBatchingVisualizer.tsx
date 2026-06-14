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
  SourceView,
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type Mode = 'stale' | 'functional';
type Loc = 'handler' | 'queue' | 'render';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  count: number;
  line: number | null;
  caption: string;
  actor: 'click' | 'react' | null;
  activeId: string | null;
}

const SOURCE: Record<Mode, string[]> = {
  stale: [
    'const [count, setCount] = useState(0);',
    '',
    'function onClick() {',
    '  setCount(count + 1); // reads count = 0',
    '  setCount(count + 1); // reads count = 0',
    '  setCount(count + 1); // reads count = 0',
    '}',
  ],
  functional: [
    'const [count, setCount] = useState(0);',
    '',
    'function onClick() {',
    '  setCount(c => c + 1); // gets latest c',
    '  setCount(c => c + 1);',
    '  setCount(c => c + 1);',
    '}',
  ],
};

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(mode: Mode): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      count: f.count ?? prev.count,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  const lbl = (n: number) =>
    mode === 'stale' ? `setCount(0 + 1)` : `setCount(c => c + 1) #${n}`;
  const tone: FlowTone = mode === 'stale' ? 'warning' : 'success';

  frames.push({
    items: [],
    count: 0,
    line: null,
    caption: 'count is 0. Click the button to fire the handler.',
    actor: null,
    activeId: null,
  });

  push({
    items: [it('u1', lbl(1), 'handler', tone)],
    line: 4,
    actor: 'click',
    activeId: 'u1',
    caption:
      mode === 'stale'
        ? 'First setCount(count + 1). The closure captured count = 0, so this is setCount(1).'
        : 'First setCount with an UPDATER FUNCTION - no value read yet, just "c => c + 1".',
  });
  push({
    items: [it('u1', lbl(1), 'queue', tone)],
    line: 4,
    actor: 'react',
    activeId: 'u1',
    caption:
      '→ React does NOT re-render now. The update travels into the update queue and the handler keeps running.',
  });
  push({
    items: [it('u1', lbl(1), 'queue', tone), it('u2', lbl(2), 'handler', tone)],
    line: 5,
    actor: 'click',
    activeId: 'u2',
    caption:
      mode === 'stale'
        ? 'Second setCount(count + 1) - count in this closure is STILL 0. Another setCount(1).'
        : 'Second updater queued. Each updater will receive whatever the previous one produced.',
  });
  push({
    items: [it('u1', lbl(1), 'queue', tone), it('u2', lbl(2), 'queue', tone)],
    line: 5,
    actor: 'react',
    activeId: 'u2',
    caption: '→ Into the queue it goes. Still no render.',
  });
  push({
    items: [
      it('u1', lbl(1), 'queue', tone),
      it('u2', lbl(2), 'queue', tone),
      it('u3', lbl(3), 'queue', tone),
    ],
    line: 6,
    actor: 'react',
    activeId: 'u3',
    caption: 'Third update queued. The handler is done - three updates are waiting.',
  });
  push({
    items: [
      it('u1', lbl(1), 'render', tone),
      it('u2', lbl(2), 'render', tone),
      it('u3', lbl(3), 'render', tone),
    ],
    actor: 'react',
    caption:
      '→ BATCHING: React processes the whole queue in ONE re-render. Watch all three updates travel into the render together.',
  });
  if (mode === 'stale') {
    push({
      items: [],
      count: 1,
      actor: 'react',
      caption:
        'Each update said "set it to 1" (they all read the same stale snapshot). Final count: 1 - not 3. The classic bug.',
    });
  } else {
    push({
      items: [],
      count: 3,
      actor: 'react',
      caption:
        'Updaters chain: 0 → 1 → 2 → 3. Each received the LATEST intermediate value. Final count: 3.',
    });
    push({
      count: 3,
      actor: 'react',
      caption:
        'Bonus: since React 18, updates inside setTimeout, promises, and event handlers ALL batch automatically. Use flushSync only when you truly need a sync DOM read.',
    });
  }

  return frames;
}

export function StateBatchingVisualizer() {
  const [mode, setMode] = useState<Mode>('stale');
  const timeline = useMemo(() => buildTimeline(mode), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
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

  const switchMode = (m: Mode) => {
    setMode(m);
    setStep(0);
    setPlaying(false);
  };

  return (
    <VisualizerShell
      title="State updates & batching"
      subtitle="Three setCount calls, one render. Whether you end at 1 or 3 depends on how you read the previous value."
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
        {(['stale', 'functional'] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              mode === m
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {m === 'stale' ? 'setCount(count + 1)' : 'setCount(c => c + 1)'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={SOURCE[mode]} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="React batches state updates: multiple setState calls in the same event handler (and since React 18, in timeouts and promises too) are queued and flushed in a single re-render. setCount(count + 1) reads the count captured by the closure, so calling it three times sets the same value three times - final result 1. The functional form setCount(c => c + 1) receives the latest queued value, so the three updaters chain to 3. Use the functional form whenever the next state depends on the previous one." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Update pipeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Click handler" active={frame.actor === 'click'} />
                <Actor label="React" active={frame.actor === 'react'} />
                <div className="ml-auto rounded-md border border-[hsl(var(--border))] px-2.5 py-1 font-mono text-[12px]">
                  count = <span className="text-[hsl(var(--primary))]">{frame.count}</span>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="Event handler" hint="runs to completion first" empty="not running">
                  {inZone('handler')}
                </FlowZone>
                <FlowZone
                  title="Update queue"
                  hint="updates wait here - no render yet"
                  highlight={frame.items.some((i) => i.loc === 'queue')}
                  empty="empty"
                >
                  {inZone('queue')}
                </FlowZone>
                <FlowZone
                  title="Single re-render"
                  hint="the whole queue is processed at once"
                  highlight={frame.items.some((i) => i.loc === 'render')}
                  empty="-"
                >
                  {inZone('render')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
