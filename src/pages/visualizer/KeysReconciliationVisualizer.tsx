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

type Mode = 'stable' | 'index';
type ActorId = 'parent' | 'reconciler' | null;

interface RowChip {
  id: string;
  label: string;
  hearts: number;
  tone: FlowTone;
  mismatch: boolean;
}

interface OpChip {
  id: string;
  label: string;
  tone: FlowTone;
}

interface Frame {
  list: RowChip[];
  ops: OpChip[];
  line: number | null;
  caption: string;
  actor: ActorId;
  activeId: string | null;
}

const row = (
  id: string,
  label: string,
  hearts: number,
  tone: FlowTone = 'neutral',
  mismatch = false,
): RowChip => ({ id, label, hearts, tone, mismatch });

const op = (id: string, label: string, tone: FlowTone): OpChip => ({ id, label, tone });

function makePush(frames: Frame[]) {
  return (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      list: f.list ?? prev.list,
      ops: f.ops ?? prev.ops,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };
}

function buildStable(): Frame[] {
  const frames: Frame[] = [];
  const push = makePush(frames);
  frames.push({
    list: [row('avocado', 'Avocado', 2), row('banana', 'Banana', 7), row('cherry', 'Cherry', 4)],
    ops: [],
    line: 3,
    caption:
      'Three rows rendered with key={fruit.id}. The ❤︎ badge is each row’s own useState - state lives inside the component instance.',
    actor: null,
    activeId: null,
  });
  push({
    line: 3,
    actor: 'parent',
    caption: "setFruits(['Apricot', …fruits]) - the parent prepends a fruit and re-renders.",
  });
  push({
    actor: 'reconciler',
    activeId: 'apricot',
    list: [
      row('apricot', 'Apricot', 0, 'primary'),
      row('avocado', 'Avocado', 2),
      row('banana', 'Banana', 7),
      row('cherry', 'Cherry', 4),
    ],
    ops: [op('s-create', 'create <li>Apricot</li>', 'success')],
    caption:
      'The reconciler matches avocado/banana/cherry by key - watch all three rows physically slide down, their ❤︎ state riding along. ONE DOM op: create the new node.',
  });
  push({
    actor: 'parent',
    line: 3,
    ops: [],
    caption: "Now delete the middle row: setFruits(fruits.filter(f => f.id !== 'banana')).",
  });
  push({
    actor: 'reconciler',
    list: [
      row('apricot', 'Apricot', 0, 'primary'),
      row('avocado', 'Avocado', 2),
      row('cherry', 'Cherry', 4),
    ],
    ops: [op('s-remove', 'remove <li>Banana</li>', 'neutral')],
    caption:
      "Key 'banana' is missing from the new children, so the reconciler unmounts exactly that fiber. Cherry slides up; every surviving ❤︎ still belongs to the right fruit.",
  });
  push({
    caption:
      'Stable-keys total: 1 create + 1 remove, zero text rewrites, and component state never drifted.',
  });
  return frames;
}

function buildIndex(): Frame[] {
  const frames: Frame[] = [];
  const push = makePush(frames);
  frames.push({
    list: [row('s0', 'Avocado', 2), row('s1', 'Banana', 7), row('s2', 'Cherry', 4)],
    ops: [],
    line: 3,
    caption:
      'Same UI, but key={i}. Identity is now the POSITION in the array, not the fruit itself.',
    actor: null,
    activeId: null,
  });
  push({
    line: 3,
    actor: 'parent',
    caption: "setFruits(['Apricot', …fruits]) - the parent prepends a fruit and re-renders.",
  });
  push({
    actor: 'reconciler',
    activeId: 's3',
    list: [
      row('s0', 'Apricot', 2, 'neutral', true),
      row('s1', 'Avocado', 7, 'neutral', true),
      row('s2', 'Banana', 4, 'neutral', true),
      row('s3', 'Cherry', 0, 'primary', true),
    ],
    ops: [
      op('i-u0', "set text #0 → 'Apricot'", 'warning'),
      op('i-u1', "set text #1 → 'Avocado'", 'warning'),
      op('i-u2', "set text #2 → 'Banana'", 'warning'),
      op('i-c3', 'create <li>Cherry</li> at end', 'success'),
    ],
    caption:
      'key 0 still matches key 0 - no row moves. The reconciler rewrites the TEXT of all three rows and creates one at the END: 4 DOM ops instead of 1.',
  });
  push({
    caption:
      'Look at the badges: Avocado’s ❤︎2 is now glued to Apricot, Banana’s ❤︎7 to Avocado - and Cherry was remounted with fresh state, so its ❤︎4 was destroyed.',
  });
  push({
    actor: 'parent',
    line: 3,
    ops: [],
    caption: "Now delete the middle fruit from the data: setFruits(fruits.filter(f => f.id !== 'banana')).",
  });
  push({
    actor: 'reconciler',
    activeId: 's2',
    list: [
      row('s0', 'Apricot', 2, 'neutral', true),
      row('s1', 'Avocado', 7, 'neutral', true),
      row('s2', 'Cherry', 4),
    ],
    ops: [
      op('i-u2b', "set text #2 → 'Cherry'", 'warning'),
      op('i-d3', 'remove LAST <li> (wrong node!)', 'danger'),
    ],
    caption:
      'You deleted Banana, but the reconciler removed the LAST DOM node and rewrote row #2’s text - the node you meant to delete is still alive.',
  });
  push({
    caption:
      'Index-keys total: 4 text rewrites + a wrong-node removal - and the ❤︎ counts ended up shuffled. Cherry only looks correct again by positional luck.',
  });
  return frames;
}

const MODES: Record<Mode, { label: string; build: () => Frame[]; source: string[] }> = {
  stable: {
    label: 'key={fruit.id} (stable)',
    build: buildStable,
    source: [
      'fruits.map((fruit) => (',
      '  <FruitRow',
      '    key={fruit.id}  // stable identity',
      '    fruit={fruit}',
      '  />',
      '))',
    ],
  },
  index: {
    label: 'key={i} (index)',
    build: buildIndex,
    source: [
      'fruits.map((fruit, i) => (',
      '  <FruitRow',
      '    key={i}  // position, not identity',
      '    fruit={fruit}',
      '  />',
      '))',
    ],
  },
};

export function KeysReconciliationVisualizer() {
  const [mode, setMode] = useState<Mode>('stable');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Keys & reconciliation"
      subtitle="Insert at the front, delete in the middle - and watch what stable keys vs index keys make the reconciler do to the DOM and to component state."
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
      <div className="mb-3 flex gap-2">
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
              mode === m
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={MODES[mode].source} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Keys give list children a stable identity across renders: during reconciliation React matches new children to old ones by key, so with stable ids it can reuse, move, or delete the exact instances - DOM nodes and local state travel with the item. With index keys, identity becomes the position, so inserting or deleting shifts every row onto the wrong old instance, causing wasted text mutations and state glued to the wrong data. Use a stable id from your data; the index is only safe for static lists that never reorder, insert, or filter." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Reconciliation">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Parent (setState)" active={frame.actor === 'parent'} />
                <Actor label="Reconciler" active={frame.actor === 'reconciler'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = who acts this step
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="Rendered list"
                  hint="❤︎ = component state"
                  direction="col"
                  minH="min-h-[220px]"
                  highlight={frame.actor === 'reconciler'}
                >
                  {frame.list.map((c) => (
                    <FlowItem
                      key={c.id}
                      id={c.id}
                      tone={c.tone}
                      active={frame.activeId === c.id}
                      className="w-full"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span>{c.label}</span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                            c.mismatch
                              ? 'bg-[hsl(var(--danger)/0.15)] text-[hsl(var(--danger))] ring-1 ring-[hsl(var(--danger)/0.45)]'
                              : 'border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))] text-[hsl(var(--muted-foreground))]',
                          )}
                        >
                          state ❤︎{c.hearts}
                        </span>
                      </div>
                    </FlowItem>
                  ))}
                </FlowZone>
                <FlowZone
                  title="DOM ops (this step)"
                  hint="real mutations"
                  direction="col"
                  minH="min-h-[220px]"
                  empty="no mutations"
                >
                  {frame.ops.map((o) => (
                    <FlowItem key={o.id} id={o.id} tone={o.tone} className="w-full">
                      {o.label}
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
