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

type Loc = 'dispatch' | 'logger' | 'thunk' | 'reducer' | 'store' | 'ui' | 'console';
type ActorId = 'component' | 'logger' | 'thunk' | 'reducer' | 'store' | null;
type Mode = 'plain' | 'thunk';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  line: number | null;
  caption: string;
  actor: ActorId;
  activeId: string | null;
}

const SOURCE_LINES = [
  'const logger = (store) => (next) => (action) => {',
  "  console.log('▶', action);",
  '  return next(action);',
  '};',
  '',
  'const thunk = (store) => (next) => (action) =>',
  "  typeof action === 'function'",
  '    ? action(store.dispatch, store.getState)',
  '    : next(action);',
  '',
  'applyMiddleware(logger, thunk)',
];

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});
const ui = (): Item => it('ui', '‹TodoList /› (subscribed)', 'ui', 'neutral');

function pusher(frames: Frame[]) {
  return (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };
}

function buildPlain(): Frame[] {
  const frames: Frame[] = [];
  const push = pusher(frames);
  frames.push({
    items: [ui()],
    line: 11,
    caption:
      'Store created with applyMiddleware(logger, thunk): dispatch is now wrapped by both, in that order. Press Step.',
    actor: null,
    activeId: null,
  });
  push({
    items: [it('a1', "{type:'todo/add'}", 'dispatch', 'primary'), ui()],
    actor: 'component',
    activeId: 'a1',
    caption: "‹AddTodo /› calls dispatch({type:'todo/add'}) - the plain action enters the pipeline.",
  });
  push({
    items: [
      it('a1', "{type:'todo/add'}", 'logger', 'primary'),
      it('lg1', '▶ todo/add', 'console', 'neutral'),
      ui(),
    ],
    line: 2,
    actor: 'logger',
    activeId: 'a1',
    caption:
      'First layer: logger receives the action, drops a log chip into the console, then hands it on with next(action).',
  });
  push({
    items: [it('a1', "{type:'todo/add'}", 'thunk', 'primary'), it('lg1', '▶ todo/add', 'console', 'neutral'), ui()],
    line: 9,
    actor: 'thunk',
    activeId: 'a1',
    caption:
      "Second layer: thunk checks typeof action. It's a plain object, not a function - so it simply passes it through with next(action).",
  });
  push({
    items: [it('a1', "{type:'todo/add'}", 'reducer', 'primary'), it('lg1', '▶ todo/add', 'console', 'neutral'), ui()],
    actor: 'reducer',
    activeId: 'a1',
    caption:
      'End of the middleware chain. The reducer runs: nextState = reducer(state, action) - pure and synchronous.',
  });
  push({
    items: [it('s1', 'state v2 · todos: 1', 'store', 'success'), it('lg1', '▶ todo/add', 'console', 'neutral'), ui()],
    actor: 'store',
    activeId: 's1',
    caption:
      'The reducer returned a NEW state object; the store swaps its reference and notifies every subscriber.',
  });
  push({
    actor: 'store',
    activeId: 'ui',
    caption:
      'Subscribed ‹TodoList /› re-renders with the new todo. Onion model: ONE action passed through EVERY middleware, in order - no shortcuts.',
  });
  return frames;
}

function buildThunk(): Frame[] {
  const frames: Frame[] = [];
  const push = pusher(frames);
  const f1 = (loc: Loc) => it('f1', 'ƒ fetchTodos', loc, 'warning');
  const lgF = () => it('lgF', '▶ ƒ fetchTodos', 'console', 'neutral');
  const lgR = () => it('lgR', '▶ todos/request', 'console', 'neutral');
  const lgS = () => it('lgS', '▶ todos/success', 'console', 'neutral');
  const a2 = (loc: Loc) => it('a2', "{type:'todos/request'}", loc, 'primary');
  const a3 = (loc: Loc) => it('a3', "{type:'todos/success'}", loc, 'primary');
  const s2 = () => it('s2', 'state · status: loading', 'store', 'success');
  const s3 = () => it('s3', 'state · todos: 3', 'store', 'success');

  frames.push({
    items: [ui()],
    line: 11,
    caption: 'Scenario B: the component dispatches a FUNCTION (a thunk), not an action object. Press Step.',
    actor: null,
    activeId: null,
  });
  push({
    items: [f1('dispatch'), ui()],
    actor: 'component',
    activeId: 'f1',
    caption: 'dispatch(fetchTodos) - a function travels into the pipeline like any other action.',
  });
  push({
    items: [f1('logger'), lgF(), ui()],
    line: 2,
    actor: 'logger',
    activeId: 'f1',
    caption: 'Logger sits first in the chain, so it even logs the raw function before calling next(action).',
  });
  push({
    items: [f1('thunk'), lgF(), ui()],
    line: 7,
    actor: 'thunk',
    activeId: 'f1',
    caption:
      "INTERCEPTED: typeof action === 'function'. Thunk does NOT call next - the function never reaches the reducer. It holds it and invokes it with (dispatch, getState).",
  });
  push({
    items: [f1('thunk'), a2('dispatch'), lgF(), ui()],
    line: 8,
    actor: 'thunk',
    activeId: 'a2',
    caption:
      'The running thunk dispatches a plain request action - and it re-enters the pipeline at the very start.',
  });
  push({
    items: [f1('thunk'), a2('logger'), lgF(), lgR(), ui()],
    line: 2,
    actor: 'logger',
    activeId: 'a2',
    caption: 'Logger logs todos/request and passes it on.',
  });
  push({
    items: [f1('thunk'), a2('thunk'), lgF(), lgR(), ui()],
    line: 9,
    actor: 'thunk',
    activeId: 'a2',
    caption: 'Thunk again: this one IS a plain object → straight through, while ƒ fetchTodos is still held mid-await.',
  });
  push({
    items: [f1('thunk'), a2('reducer'), lgF(), lgR(), ui()],
    actor: 'reducer',
    activeId: 'a2',
    caption: 'The reducer handles todos/request.',
  });
  push({
    items: [f1('thunk'), s2(), lgF(), lgR(), ui()],
    actor: 'store',
    activeId: 's2',
    caption: "status: 'loading' lands in the store - the UI can show a spinner while the thunk awaits the API.",
  });
  push({
    items: [a3('dispatch'), s2(), lgF(), lgR(), ui()],
    actor: 'thunk',
    activeId: 'a3',
    caption: 'The await resolves. The thunk finishes by dispatching todos/success with the payload, then exits.',
  });
  push({
    items: [a3('logger'), s2(), lgF(), lgR(), lgS(), ui()],
    line: 2,
    actor: 'logger',
    activeId: 'a3',
    caption: 'Logger logs todos/success.',
  });
  push({
    items: [a3('thunk'), s2(), lgF(), lgR(), lgS(), ui()],
    line: 9,
    actor: 'thunk',
    activeId: 'a3',
    caption: 'Plain object → pass through.',
  });
  push({
    items: [a3('reducer'), s2(), lgF(), lgR(), lgS(), ui()],
    actor: 'reducer',
    activeId: 'a3',
    caption: 'The reducer stores the fetched todos.',
  });
  push({
    items: [s3(), lgF(), lgR(), lgS(), ui()],
    actor: 'store',
    activeId: 'ui',
    caption:
      'New state replaces loading; ‹TodoList /› re-renders with 3 todos. Both request and success traversed EVERY middleware in order - the onion has no shortcuts.',
  });
  return frames;
}

const MODES: Record<Mode, { label: string; build: () => Frame[] }> = {
  plain: { label: 'A · plain action', build: buildPlain },
  thunk: { label: 'B · thunk function', build: buildThunk },
};

export function MiddlewarePipelineVisualizer() {
  const [mode, setMode] = useState<Mode>('plain');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const switchMode = (m: Mode) => {
    setMode(m);
    setStep(0);
    setPlaying(false);
  };

  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);

  const frame = timeline[step];
  const inZone = (loc: Loc) => frame.items.filter((i) => i.loc === loc);
  const zoneHot = (loc: Loc) => inZone(loc).some((i) => i.id === frame.activeId);
  const renderItems = (loc: Loc) =>
    inZone(loc).map((i) => (
      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
        {i.label}
      </FlowItem>
    ));

  return (
    <VisualizerShell
      title="Redux middleware pipeline"
      subtitle="Every dispatched action passes through every middleware, in order - and thunks get intercepted. Watch chips travel dispatch → logger → thunk → reducer → store."
      actions={
        <>
          <div className="inline-flex items-center rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--surface))] p-1">
            {(Object.keys(MODES) as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={cn(
                  'h-8 rounded-md px-2.5 text-xs font-medium transition-colors',
                  mode === m
                    ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]'
                    : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
                )}
              >
                {MODES[m].label}
              </button>
            ))}
          </div>
          <StepControls
            step={step}
            totalSteps={timeline.length - 1}
            playing={playing}
            setStep={setStep}
            setPlaying={setPlaying}
            reset={reset}
          />
        </>
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Panel title="Middleware source">
            <SourceView lines={SOURCE_LINES} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Redux middleware is a pipeline wrapped around store.dispatch: every dispatched action passes through each middleware in the order given to applyMiddleware before reaching the reducer. Each middleware has the signature store => next => action and decides whether to pass the action along with next(action), transform it, delay it, or swallow it. Thunk is simply a middleware that intercepts functions instead of plain objects, executes them with (dispatch, getState), and lets any actions they dispatch re-enter the full pipeline from the start. This onion model makes logging, async, and analytics composable without touching reducers." />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-7">
          <Panel title="Pipeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Component" active={frame.actor === 'component'} />
                <Actor label="Logger mw" active={frame.actor === 'logger'} />
                <Actor label="Thunk mw" active={frame.actor === 'thunk'} />
                <Actor label="Reducer" active={frame.actor === 'reducer'} />
                <Actor label="Store" active={frame.actor === 'store'} />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <FlowZone title="dispatch()" hint="entry" direction="col" minH="min-h-[88px]" highlight={zoneHot('dispatch')} empty="-">
                  {renderItems('dispatch')}
                </FlowZone>
                <FlowZone title="logger mw" hint="log → next()" direction="col" minH="min-h-[88px]" highlight={zoneHot('logger')} empty="-">
                  {renderItems('logger')}
                </FlowZone>
                <FlowZone title="thunk mw" hint="intercepts ƒ" direction="col" minH="min-h-[88px]" highlight={zoneHot('thunk')} empty="-">
                  {renderItems('thunk')}
                </FlowZone>
                <FlowZone title="reducer" hint="pure" direction="col" minH="min-h-[88px]" highlight={zoneHot('reducer')} empty="-">
                  {renderItems('reducer')}
                </FlowZone>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="store" hint="current state" direction="col" minH="min-h-[56px]" highlight={zoneHot('store')} empty="state v1">
                  {renderItems('store')}
                </FlowZone>
                <FlowZone title="UI" hint="subscribers" direction="col" minH="min-h-[56px]" highlight={frame.activeId === 'ui'}>
                  {renderItems('ui')}
                </FlowZone>
              </div>

              <div className="mt-3">
                <FlowZone title="console" hint="logger output" direction="col" minH="min-h-[48px]" empty="no logs yet">
                  {renderItems('console')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
