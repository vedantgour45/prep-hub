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

type Loc = 'store' | 'selector' | 'cache' | 'component';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'store' | 'selector' | 'component' | null;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(memoized: boolean): Frame[] {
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

  const base = [
    it('todos', 'todos #t1', 'store', 'primary'),
    it('filter', "filter: 'active' #f1", 'store', 'success'),
    it('user', 'user #u1', 'store', 'neutral'),
  ];

  frames.push({
    items: [...base, it('out', 'visibleTodos #v1', 'cache', 'success')],
    caption: memoized
      ? 'selectVisibleTodos = createSelector([selectTodos, selectFilter], compute). Its last output is cached.'
      : 'selectVisibleTodos = state => state.todos.filter(...).map(...) - a plain function, no cache.',
    actor: null,
    activeId: null,
  });

  push({
    items: [
      it('todos', 'todos #t1', 'store', 'primary'),
      it('filter', "filter: 'active' #f1", 'store', 'success'),
      it('user', 'user #u2 (changed)', 'store', 'warning'),
      it('out', 'visibleTodos #v1', 'cache', 'success'),
    ],
    actor: 'store',
    activeId: 'user',
    caption: 'An UNRELATED slice changes: user gets a new reference. Every subscribed selector re-runs…',
  });

  if (memoized) {
    push({
      items: [
        it('todos', 'todos #t1', 'selector', 'primary'),
        it('filter', "filter: 'active' #f1", 'selector', 'success'),
        it('user', 'user #u2', 'store', 'warning'),
        it('out', 'visibleTodos #v1', 'cache', 'success'),
      ],
      actor: 'selector',
      activeId: 'todos',
      caption:
        '→ The selector compares its INPUTS: todos #t1 and filter #f1 are both unchanged references.',
    });
    push({
      items: [
        it('todos', 'todos #t1', 'store', 'primary'),
        it('filter', "filter: 'active' #f1", 'store', 'success'),
        it('user', 'user #u2', 'store', 'warning'),
        it('out', 'visibleTodos #v1 (cached!)', 'component', 'success'),
      ],
      actor: 'selector',
      activeId: 'out',
      caption:
        '→ Inputs identical → the CACHED output travels to the component unchanged. Same reference → useSelector skips the re-render. Zero wasted work.',
    });
    push({
      items: [
        it('todos', 'todos #t2 (changed)', 'selector', 'warning'),
        it('filter', "filter: 'active' #f1", 'selector', 'success'),
        it('user', 'user #u2', 'store', 'neutral'),
      ],
      actor: 'store',
      activeId: 'todos',
      caption: 'Now todos ACTUALLY changes (#t2). The selector sees a new input reference…',
    });
    push({
      items: [
        it('todos', 'todos #t2', 'store', 'warning'),
        it('filter', "filter: 'active' #f1", 'store', 'success'),
        it('user', 'user #u2', 'store', 'neutral'),
        it('out2', 'visibleTodos #v2 (recomputed)', 'component', 'primary'),
      ],
      actor: 'selector',
      activeId: 'out2',
      caption:
        '→ …recomputes once, caches #v2, and the component re-renders. Recompute exactly when inputs change - never otherwise.',
    });
  } else {
    push({
      items: [
        it('todos', 'todos #t1', 'selector', 'primary'),
        it('filter', "filter: 'active' #f1", 'selector', 'success'),
        it('user', 'user #u2', 'store', 'warning'),
      ],
      actor: 'selector',
      activeId: 'todos',
      caption: '→ The plain selector runs .filter().map() - building a BRAND-NEW array…',
    });
    push({
      items: [
        it('todos', 'todos #t1', 'store', 'primary'),
        it('filter', "filter: 'active' #f1", 'store', 'success'),
        it('user', 'user #u2', 'store', 'warning'),
        it('out2', 'visibleTodos #v2 (same data, NEW ref)', 'component', 'danger'),
      ],
      actor: 'component',
      activeId: 'out2',
      caption:
        '→ The output has identical CONTENTS but a new reference → useSelector thinks it changed → the component re-renders for an unrelated user update.',
    });
    push({
      caption:
        'Every store change now re-renders this component - and React may warn about getSnapshot caching. Fix: createSelector (reselect) caches the output until the inputs change by reference.',
    });
  }

  return frames;
}

export function MemoizedSelectorsVisualizer() {
  const [memoized, setMemoized] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(memoized);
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
      title="Memoized selectors"
      subtitle="Derived data without wasted re-renders - recompute only when the inputs actually change."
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
              setMemoized(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              memoized === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'createSelector (memoized)' : 'Plain selector (bug)'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="useSelector re-runs on every store change and re-renders the component when the selected value's reference changes. A selector that builds a new array (.filter().map()) returns a new reference every run, so the component re-renders on every dispatch. createSelector memoizes: it caches the output and only recomputes when its input selectors return new references, so derived data stays referentially stable until its sources change. Same idea as useMemo, but living next to the store and shared across components." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Selector graph">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Store" active={frame.actor === 'store'} />
                <Actor label="Selector" active={frame.actor === 'selector'} />
                <Actor label="Component" active={frame.actor === 'component'} />
              </div>
              <FlowZone title="Store slices" hint="badge = reference" direction="row" empty="-">
                {inZone('store')}
              </FlowZone>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="selectVisibleTodos - input check"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'selector')}
                  empty="·"
                >
                  {inZone('selector')}
                </FlowZone>
                <FlowZone title="Output cache" direction="col" empty="·">
                  {inZone('cache')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="<TodoList> receives"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'component')}
                  empty="-"
                >
                  {inZone('component')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
