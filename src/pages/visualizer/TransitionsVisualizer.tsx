import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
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

type Loc = 'urgent' | 'transition' | 'input' | 'list' | 'discard';
type ActorId = 'user' | 'react' | null;
type Mode = 'with' | 'without';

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
  line: number | null;
  shimmer: boolean;
  inputValue: string;
  inputFrozen: boolean;
  hot: Loc | null;
}

const SOURCE_WITH = [
  "const [query, setQuery] = useState('');",
  'const [rows, setRows] = useState(all);',
  '',
  'function onChange(e) {',
  '  setQuery(e.target.value);   // urgent',
  '  startTransition(() => {     // interruptible',
  '    setRows(filter(e.target.value));',
  '  });',
  '}',
];

const SOURCE_WITHOUT = [
  "const [query, setQuery] = useState('');",
  'const [rows, setRows] = useState(all);',
  '',
  'function onChange(e) {',
  '  setQuery(e.target.value);   // urgent',
  '  setRows(filter(e.target.value)); // ALSO urgent',
  '}',
];

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function makePush(frames: Frame[]) {
  return (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      line: f.line !== undefined ? f.line : null,
      shimmer: f.shimmer ?? prev.shimmer,
      inputValue: f.inputValue ?? prev.inputValue,
      inputFrozen: f.inputFrozen ?? prev.inputFrozen,
      hot: f.hot !== undefined ? f.hot : null,
    });
  };
}

const INITIAL: Frame = {
  items: [],
  caption: 'A search box filters 10,000 rows. The user is about to type. Press Step.',
  actor: null,
  activeId: null,
  line: null,
  shimmer: false,
  inputValue: '',
  inputFrozen: false,
  hot: null,
};

function buildWith(): Frame[] {
  const frames: Frame[] = [INITIAL];
  const push = makePush(frames);
  const u1 = (loc: Loc) => it('u1', "setQuery('s')", loc, 'primary');
  const u2 = (loc: Loc) => it('u2', "setQuery('se')", loc, 'primary');
  const t1 = (loc: Loc) => it('t1', "render rows('s')", loc, 'warning');
  const t2 = (loc: Loc) => it('t2', "render rows('se')", loc, 'success');

  push({
    items: [u1('urgent')],
    actor: 'user',
    activeId: 'u1',
    line: 5,
    hot: 'urgent',
    caption:
      "Keystroke 's' - setQuery is a normal (urgent) update, so it lands in the urgent lane. Trigger: user keystroke.",
  });
  push({
    items: [u1('input')],
    actor: 'react',
    activeId: 'u1',
    inputValue: 's',
    hot: 'input',
    caption:
      "React processes urgent work first: the input commits and shows 's' this very frame. Trigger: React render.",
  });
  push({
    items: [u1('input'), t1('transition')],
    actor: 'react',
    activeId: 't1',
    line: 7,
    shimmer: true,
    hot: 'transition',
    caption:
      'startTransition marks the heavy filtered-list update as interruptible - it enters the transition lane and renders in the background. Trigger: React scheduler.',
  });
  push({
    items: [u1('input'), t1('transition'), u2('urgent')],
    actor: 'user',
    activeId: 'u2',
    line: 5,
    hot: 'urgent',
    caption:
      "Mid-render, a NEW keystroke arrives ('se'). The urgent update jumps the queue. Trigger: user keystroke.",
  });
  push({
    items: [t1('transition'), u2('input')],
    actor: 'react',
    activeId: 'u2',
    inputValue: 'se',
    shimmer: true,
    hot: 'input',
    caption:
      'React pauses the background render and commits the urgent input update immediately - typing is never blocked. Trigger: React scheduler.',
  });
  push({
    items: [t1('discard'), u2('input')],
    actor: 'react',
    activeId: 't1',
    shimmer: false,
    hot: 'discard',
    caption:
      "The in-flight render of rows('s') is now stale, so React INTERRUPTS it and throws the half-finished work away - it never commits. Trigger: React scheduler.",
  });
  push({
    items: [u2('input'), t2('transition')],
    actor: 'react',
    activeId: 't2',
    line: 7,
    shimmer: true,
    hot: 'transition',
    caption:
      "A fresh transition starts for rows('se'). The discarded chip is gone for good. Trigger: React scheduler.",
  });
  push({
    items: [u2('input'), t2('list')],
    actor: 'react',
    activeId: 't2',
    hot: 'list',
    caption:
      'The transition finishes and the filtered list commits in one go. The input stayed responsive the entire time - that is the win. Trigger: React commit.',
  });
  return frames;
}

function buildWithout(): Frame[] {
  const frames: Frame[] = [INITIAL];
  const push = makePush(frames);
  const u1 = (loc: Loc) => it('u1', "setQuery('s')", loc, 'primary');
  const u2 = (loc: Loc) => it('u2', "setQuery('se')", loc, 'primary');
  const b1 = (loc: Loc) => it('b1', "render rows('s') - 10k rows", loc, 'danger');

  push({
    items: [u1('urgent')],
    actor: 'user',
    activeId: 'u1',
    line: 5,
    hot: 'urgent',
    caption: "Keystroke 's' - the urgent update enters the lane. Trigger: user keystroke.",
  });
  push({
    items: [u1('input')],
    actor: 'react',
    activeId: 'u1',
    inputValue: 's',
    hot: 'input',
    caption: 'The input commits. So far so good. Trigger: React render.',
  });
  push({
    items: [u1('input'), b1('urgent')],
    actor: 'react',
    activeId: 'b1',
    line: 6,
    hot: 'urgent',
    caption:
      'Without startTransition, the heavy list render is ALSO urgent - it occupies the only lane and blocks the main thread. Trigger: React render.',
  });
  push({
    items: [u1('input'), b1('urgent'), u2('urgent')],
    actor: 'user',
    activeId: 'u2',
    line: 5,
    inputFrozen: true,
    hot: 'urgent',
    caption:
      "Keystroke 'e' arrives… but the lane is busy rendering 10,000 rows. The keystroke queues behind it - the input feels FROZEN. Trigger: user keystroke.",
  });
  push({
    items: [u1('input'), b1('list'), u2('urgent')],
    actor: 'react',
    activeId: 'b1',
    inputFrozen: true,
    hot: 'list',
    caption:
      'Hundreds of ms later the giant render finally commits to the list. Trigger: React commit.',
  });
  push({
    items: [u2('input')],
    actor: 'react',
    activeId: 'u2',
    inputValue: 'se',
    inputFrozen: false,
    hot: 'input',
    caption:
      'Only now does the queued keystroke land. The user stared at a frozen input - exactly the jank transitions prevent. Trigger: React render.',
  });
  return frames;
}

const MODES: Record<Mode, { label: string; build: () => Frame[]; src: string[] }> = {
  with: { label: 'With startTransition', build: buildWith, src: SOURCE_WITH },
  without: { label: 'Without (blocking)', build: buildWithout, src: SOURCE_WITHOUT },
};

export function TransitionsVisualizer() {
  const [mode, setMode] = useState<Mode>('with');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);

  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  const renderItems = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="useTransition & startTransition"
      subtitle="Urgent updates (typing) commit immediately; transition updates render in the background and get interrupted when they go stale."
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
            <SourceView lines={MODES[mode].src} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="startTransition (and the useTransition hook) lets you mark a state update as non-urgent: React keeps urgent updates like typing and clicks fully responsive by committing them immediately, while transition updates render concurrently in the background. If a newer update arrives mid-render, React simply abandons the stale in-progress render and starts over with fresh state - transitions are interruptible by design. Use it for expensive derived UI (filtering big lists, tab switches, route-level re-renders); the isPending flag drives subtle loading hints. It does not make rendering faster - it changes scheduling so slow renders can never block fast interactions." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Scheduler lanes">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Keystroke" active={frame.actor === 'user'} />
                <Actor label="React scheduler" active={frame.actor === 'react'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = who acts this step
                </span>
              </div>

              <div className="mb-3 flex items-center gap-2">
                <div
                  className={cn(
                    'flex-1 rounded-md border px-3 py-2 font-mono text-[13px] transition-colors',
                    frame.inputFrozen
                      ? 'border-[hsl(var(--danger)/0.6)] bg-[hsl(var(--danger)/0.06)]'
                      : 'border-[hsl(var(--border))] bg-[hsl(var(--surface))]',
                  )}
                >
                  {frame.inputValue || ' '}
                  <span className="text-[hsl(var(--primary))] animate-pulse">▍</span>
                </div>
                {frame.inputFrozen && (
                  <span className="text-[11px] font-semibold text-[hsl(var(--danger))]">
                    FROZEN
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="Urgent lane"
                  hint="typing · clicks - never waits"
                  direction="col"
                  minH="min-h-[88px]"
                  highlight={frame.hot === 'urgent'}
                  empty="idle"
                >
                  {renderItems('urgent')}
                </FlowZone>
                <div>
                  <FlowZone
                    title="Transition lane"
                    hint="interruptible background renders"
                    direction="col"
                    minH="min-h-[88px]"
                    highlight={frame.hot === 'transition'}
                    empty={mode === 'with' ? 'idle' : 'unused without startTransition'}
                  >
                    {renderItems('transition')}
                  </FlowZone>
                  <div className="mt-1.5 h-1 rounded-full bg-[hsl(var(--surface-muted))] overflow-hidden">
                    {frame.shimmer && (
                      <motion.div
                        className="h-full w-1/3 rounded-full bg-[hsl(var(--primary)/0.6)]"
                        animate={{ x: ['-100%', '300%'] }}
                        transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="Committed UI - input"
                  hint="what the user sees"
                  direction="col"
                  highlight={frame.hot === 'input'}
                  empty="empty"
                >
                  {renderItems('input')}
                </FlowZone>
                <FlowZone
                  title="Committed UI - list"
                  hint="10,000 filtered rows"
                  direction="col"
                  highlight={frame.hot === 'list'}
                  empty="stale list shown"
                >
                  {renderItems('list')}
                </FlowZone>
              </div>

              <div className="mt-3">
                <FlowZone
                  title="Discarded renders"
                  hint="stale work React threw away"
                  direction="row"
                  minH="min-h-[40px]"
                  highlight={frame.hot === 'discard'}
                  empty="nothing discarded"
                >
                  {renderItems('discard')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
