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

type Loc = 'cache' | 'flight';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
  observers?: string;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'mutation' | 'invalidate' | 'server' | null;
  activeId: string | null;
}

const it = (
  id: string,
  label: string,
  loc: Loc,
  tone: FlowTone,
  observers?: string,
): Item => ({ id, label, loc, tone, observers });

function buildTimeline(exact: boolean): Frame[] {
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

  const fresh = [
    it('t', "['todos'] · fresh", 'cache', 'success', 'active'),
    it('p1', "['todos', {page:1}] · fresh", 'cache', 'success', 'active'),
    it('p2', "['todos', {page:2}] · fresh", 'cache', 'success', 'inactive'),
    it('u', "['user'] · fresh", 'cache', 'primary', 'active'),
  ];

  frames.push({
    items: fresh,
    caption:
      'Four cache entries. A todo was just added via a mutation - which queries should refetch?',
    actor: null,
    activeId: null,
  });

  push({
    items: fresh,
    actor: 'mutation',
    caption: `Mutation succeeded → onSuccess calls invalidateQueries({ queryKey: ['todos']${exact ? ', exact: true' : ''} }).`,
  });

  if (exact) {
    push({
      items: [
        it('t', "['todos'] · STALE", 'cache', 'warning', 'active'),
        fresh[1],
        fresh[2],
        fresh[3],
      ],
      actor: 'invalidate',
      activeId: 't',
      caption:
        "→ exact: true matches ONLY the literal key ['todos']. The paginated variants are untouched.",
    });
    push({
      items: [
        it('t', "['todos'] · refetching", 'cache', 'warning', 'active'),
        fresh[1],
        fresh[2],
        fresh[3],
        it('r1', "GET /todos", 'flight', 'primary'),
      ],
      actor: 'server',
      activeId: 'r1',
      caption: 'One refetch flies. Use exact when variants are independent.',
    });
    push({
      items: [
        it('t', "['todos'] · fresh ✓", 'cache', 'success', 'active'),
        fresh[1],
        fresh[2],
        fresh[3],
      ],
      actor: null,
      caption: 'Done - surgical invalidation.',
    });
  } else {
    push({
      items: [
        it('t', "['todos'] · STALE", 'cache', 'warning', 'active'),
        fresh[1],
        fresh[2],
        fresh[3],
      ],
      actor: 'invalidate',
      activeId: 't',
      caption: "→ The invalidation pulse visits ['todos'] - PREFIX match #1. Marked stale.",
    });
    push({
      items: [
        it('t', "['todos'] · STALE", 'cache', 'warning', 'active'),
        it('p1', "['todos', {page:1}] · STALE", 'cache', 'warning', 'active'),
        fresh[2],
        fresh[3],
      ],
      actor: 'invalidate',
      activeId: 'p1',
      caption:
        "→ ['todos', {page:1}] starts with the prefix ['todos'] - match #2. This is why hierarchical keys matter.",
    });
    push({
      items: [
        it('t', "['todos'] · STALE", 'cache', 'warning', 'active'),
        it('p1', "['todos', {page:1}] · STALE", 'cache', 'warning', 'active'),
        it('p2', "['todos', {page:2}] · STALE", 'cache', 'warning', 'inactive'),
        fresh[3],
      ],
      actor: 'invalidate',
      activeId: 'p2',
      caption:
        "→ Match #3. ['user'] does NOT match the prefix - it stays fresh, untouched.",
    });
    push({
      items: [
        it('t', "['todos'] · refetching", 'cache', 'warning', 'active'),
        it('p1', "['todos', {page:1}] · refetching", 'cache', 'warning', 'active'),
        it('p2', "['todos', {page:2}] · STALE (lazy)", 'cache', 'warning', 'inactive'),
        fresh[3],
        it('r1', 'GET /todos', 'flight', 'primary'),
        it('r2', 'GET /todos?page=1', 'flight', 'primary'),
      ],
      actor: 'server',
      activeId: 'r1',
      caption:
        '→ Entries with ACTIVE observers refetch immediately (two requests fly). The inactive page-2 entry just stays stale - it will refetch lazily when something next uses it. No wasted request.',
    });
    push({
      items: [
        it('t', "['todos'] · fresh ✓", 'cache', 'success', 'active'),
        it('p1', "['todos', {page:1}] · fresh ✓", 'cache', 'success', 'active'),
        it('p2', "['todos', {page:2}] · STALE (lazy)", 'cache', 'warning', 'inactive'),
        fresh[3],
      ],
      actor: null,
      caption:
        'Fresh again. Invalidation is the standard way to sync after mutations - declarative "this data changed", not manual cache surgery.',
    });
  }

  return frames;
}

export function QueryInvalidationVisualizer() {
  const [exact, setExact] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(exact);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  return (
    <VisualizerShell
      title="Query invalidation"
      subtitle="invalidateQueries marks entries stale by key prefix - active ones refetch now, inactive ones lazily."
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
              setExact(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 font-mono text-[12px] transition-colors focus-ring',
              exact === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'exact: true' : 'prefix match (default)'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="invalidateQueries marks every cache entry whose key starts with the given prefix as stale; entries with active observers refetch immediately, inactive ones wait until they're next used. Hierarchical keys (['todos'], ['todos', filters]) make one invalidation cover a whole family, while exact: true targets a single key. It's the declarative alternative to manually setting cache data after a mutation - you state what changed and the library decides what to refetch." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Query cache">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Mutation" active={frame.actor === 'mutation'} />
                <Actor label="Invalidation pulse" active={frame.actor === 'invalidate'} />
                <Actor label="Server" active={frame.actor === 'server'} />
              </div>
              <FlowZone
                title="Cache entries"
                hint="badge = observer status"
                direction="col"
                minH="min-h-[160px]"
                empty="-"
              >
                {frame.items
                  .filter((i) => i.loc === 'cache')
                  .map((i) => (
                    <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
                      <span className="flex items-center gap-2">
                        {i.label}
                        {i.observers && (
                          <span className="rounded border border-current/30 px-1 text-[10px] opacity-70">
                            {i.observers}
                          </span>
                        )}
                      </span>
                    </FlowItem>
                  ))}
              </FlowZone>
              <div className="mt-3">
                <FlowZone title="Refetches in flight" direction="row" empty="none">
                  {frame.items
                    .filter((i) => i.loc === 'flight')
                    .map((i) => (
                      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
                        {i.label}
                      </FlowItem>
                    ))}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
