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

type Loc = 'ui' | 'cache' | 'snapshot' | 'flight' | 'server';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'user' | 'onMutate' | 'server' | 'onError' | 'onSuccess' | null;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(fails: boolean): Frame[] {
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
    items: [
      it('list', "todos: ['buy milk']", 'cache', 'success'),
      it('uiL', "• buy milk", 'ui', 'success'),
    ],
    caption: 'One todo in the cache. The user is about to add "walk dog".',
    actor: null,
    activeId: null,
  });

  push({
    items: [
      it('list', "todos: ['buy milk']", 'cache', 'success'),
      it('uiL', '• buy milk', 'ui', 'success'),
    ],
    actor: 'user',
    caption: 'Click "Add". The mutation starts - onMutate runs FIRST, before any network.',
  });
  push({
    items: [
      it('snap', "snapshot: ['buy milk']", 'snapshot', 'neutral'),
      it('list', "todos: ['buy milk']", 'cache', 'success'),
      it('uiL', '• buy milk', 'ui', 'success'),
    ],
    actor: 'onMutate',
    activeId: 'snap',
    caption:
      '→ onMutate COPIES the current cache to a snapshot shelf - the undo button we hope to never press.',
  });
  push({
    items: [
      it('snap', "snapshot: ['buy milk']", 'snapshot', 'neutral'),
      it('list', "todos: ['buy milk', 'walk dog*']", 'cache', 'warning'),
      it('uiL', '• buy milk', 'ui', 'success'),
      it('uiN', '• walk dog (optimistic)', 'ui', 'warning'),
    ],
    actor: 'onMutate',
    activeId: 'uiN',
    caption:
      '→ The optimistic todo is written straight into the cache and appears INSTANTLY in the UI. Zero perceived latency.',
  });
  push({
    items: [
      it('snap', "snapshot: ['buy milk']", 'snapshot', 'neutral'),
      it('list', "todos: ['buy milk', 'walk dog*']", 'cache', 'warning'),
      it('uiL', '• buy milk', 'ui', 'success'),
      it('uiN', '• walk dog (optimistic)', 'ui', 'warning'),
      it('req', "POST /todos { 'walk dog' }", 'flight', 'primary'),
    ],
    actor: 'user',
    activeId: 'req',
    caption: 'Only now does the request travel to the server - the UI is already done.',
  });

  if (fails) {
    push({
      items: [
        it('snap', "snapshot: ['buy milk']", 'snapshot', 'neutral'),
        it('list', "todos: ['buy milk', 'walk dog*']", 'cache', 'warning'),
        it('uiL', '• buy milk', 'ui', 'success'),
        it('uiN', '• walk dog (optimistic)', 'ui', 'warning'),
        it('req', '500 Server Error', 'server', 'danger'),
      ],
      actor: 'server',
      activeId: 'req',
      caption: 'The server REJECTS the mutation.',
    });
    push({
      items: [
        it('snap', "snapshot: ['buy milk']", 'cache', 'success'),
        it('uiL', '• buy milk', 'ui', 'success'),
      ],
      actor: 'onError',
      activeId: 'snap',
      caption:
        '→ ROLLBACK: onError writes the snapshot BACK into the cache - watch it travel home. The optimistic todo is ejected; the UI reverts. Show a toast so the user knows.',
    });
    push({
      caption:
        'onSettled then invalidates the query to resync with the server - snapshot-rollback plus invalidation is the full safety net.',
    });
  } else {
    push({
      items: [
        it('snap', "snapshot: ['buy milk']", 'snapshot', 'neutral'),
        it('list', "todos: ['buy milk', 'walk dog*']", 'cache', 'warning'),
        it('uiL', '• buy milk', 'ui', 'success'),
        it('uiN', '• walk dog (optimistic)', 'ui', 'warning'),
        it('req', '201 Created · id: 42', 'server', 'success'),
      ],
      actor: 'server',
      activeId: 'req',
      caption: 'The server confirms and returns the real record (with its server-generated id).',
    });
    push({
      items: [
        it('list', "todos: ['buy milk', 'walk dog']", 'cache', 'success'),
        it('uiL', '• buy milk', 'ui', 'success'),
        it('uiN', '• walk dog ✓', 'ui', 'success'),
      ],
      actor: 'onSuccess',
      activeId: 'uiN',
      caption:
        '→ The optimistic chip is confirmed into real data (id swapped in); the snapshot is discarded. The user never waited.',
    });
    push({
      caption:
        'onSettled still invalidates ["todos"] to resync any fields the server computed. Optimistic UI = instant feedback + a guaranteed path back to truth.',
    });
  }

  return frames;
}

export function OptimisticUpdatesVisualizer() {
  const [fails, setFails] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(fails);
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
      title="Optimistic updates"
      subtitle="Update the UI before the server answers - and keep a snapshot ready for the rollback."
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
              setFails(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              fails === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'Server fails → rollback' : 'Server succeeds'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="An optimistic update writes the expected result into the cache inside onMutate - before the request - so the UI responds instantly. onMutate first snapshots the previous cache value and returns it as context; if the mutation fails, onError writes the snapshot back (rollback) and you surface an error; onSettled invalidates the query either way to resync with the server. Use it for high-frequency, high-success actions like likes and toggles; skip it when failure is common or the server result is unpredictable." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Mutation lifecycle">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="User" active={frame.actor === 'user'} />
                <Actor label="onMutate" active={frame.actor === 'onMutate'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <Actor label="onSuccess" active={frame.actor === 'onSuccess'} />
                <Actor label="onError (rollback)" active={frame.actor === 'onError'} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="UI - todo list" direction="col" minH="min-h-[96px]" empty="-">
                  {inZone('ui')}
                </FlowZone>
                <FlowZone title="Query cache" direction="col" minH="min-h-[96px]" empty="-">
                  {inZone('cache')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FlowZone
                  title="Snapshot shelf"
                  hint="the undo copy"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'snapshot' && i.id === frame.activeId)}
                  empty="no snapshot"
                >
                  {inZone('snapshot')}
                </FlowZone>
                <FlowZone title="In flight" direction="col" empty="idle">
                  {inZone('flight')}
                </FlowZone>
                <FlowZone title="Server" direction="col" empty="idle">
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
