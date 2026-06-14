import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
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

type Mode = 'plain' | 'memo';
type NodeId = 'app' | 'header' | 'chart' | 'list' | 'item1' | 'item2' | 'item3';
type ChipLoc = 'out' | 'props';

interface Chip {
  id: string;
  label: string;
  loc: ChipLoc;
  tone: FlowTone;
}

interface Frame {
  renders: Record<NodeId, number>;
  hot: NodeId[];
  dim: NodeId[];
  /** Pulses the memo shield badge on ExpensiveChart. */
  shield: boolean;
  chips: Chip[];
  line: number | null;
  caption: string;
  actor: boolean;
  activeId: string | null;
}

const SUBTREE: NodeId[] = ['header', 'list', 'item1', 'item2', 'item3'];

const ch = (id: string, label: string, loc: ChipLoc, tone: FlowTone): Chip => ({
  id,
  label,
  loc,
  tone,
});

const mount = (): Record<NodeId, number> => ({
  app: 1,
  header: 1,
  chart: 1,
  list: 1,
  item1: 1,
  item2: 1,
  item3: 1,
});

function bump(r: Record<NodeId, number>, ids: NodeId[]): Record<NodeId, number> {
  const next = { ...r };
  for (const id of ids) next[id] += 1;
  return next;
}

function makePush(frames: Frame[]) {
  return (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      renders: f.renders ?? prev.renders,
      hot: f.hot ?? [],
      dim: f.dim ?? prev.dim,
      shield: f.shield ?? false,
      chips: f.chips ?? prev.chips,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor ?? false,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };
}

function buildPlain(): Frame[] {
  const frames: Frame[] = [];
  const push = makePush(frames);
  frames.push({
    renders: mount(),
    hot: [],
    dim: [],
    shield: false,
    chips: [],
    line: null,
    actor: false,
    activeId: null,
    caption:
      'Initial mount - all 7 components rendered once (see the ×1 badges). Press Step to click the button inside App.',
  });
  push({
    renders: bump(frames.at(-1)!.renders, ['app']),
    hot: ['app'],
    actor: true,
    line: 2,
    caption: 'Click → setN(n + 1). The scheduler re-renders App and re-evaluates its JSX.',
  });
  push({
    renders: bump(frames.at(-1)!.renders, ['header', 'chart', 'list']),
    hot: ['header', 'chart', 'list'],
    actor: true,
    line: 5,
    caption:
      'The render pulse cascades: by default React re-renders EVERY child of a re-rendered parent - it never even looks at the props.',
  });
  push({
    renders: bump(frames.at(-1)!.renders, ['item1', 'item2', 'item3']),
    hot: ['item1', 'item2', 'item3'],
    actor: true,
    line: 6,
    caption:
      'The pulse reaches the leaves through List. ExpensiveChart just recomputed an identical chart for nothing.',
  });
  push({
    caption:
      'One click = 7 renders, most of them wasted. Flip the toggle to wrap ExpensiveChart in React.memo.',
  });
  return frames;
}

function buildMemo(): Frame[] {
  const frames: Frame[] = [];
  const push = makePush(frames);
  frames.push({
    renders: mount(),
    hot: [],
    dim: [],
    shield: false,
    chips: [ch('fn1', 'onSelect: fn ①', 'props', 'neutral')],
    line: 1,
    actor: false,
    activeId: null,
    caption:
      'ExpensiveChart is wrapped in React.memo: before re-rendering it, React shallow-compares new props against the old ones (currently fn ①).',
  });
  push({
    renders: bump(frames.at(-1)!.renders, ['app']),
    hot: ['app'],
    actor: true,
    line: 4,
    caption: 'Click → setN. The scheduler re-renders App, which re-creates its JSX.',
  });
  push({
    renders: bump(frames.at(-1)!.renders, SUBTREE),
    hot: [...SUBTREE],
    shield: true,
    dim: ['chart'],
    actor: true,
    caption:
      'Header, List and the Items re-render as usual - but the pulse STOPS at the memo boundary: every prop is Object.is-equal, so ExpensiveChart bails out and stays dim.',
  });
  push({
    dim: [],
    caption:
      'The most expensive subtree never ran. But memo only compares references - watch what an inline function does to it.',
  });
  push({
    renders: bump(frames.at(-1)!.renders, ['app']),
    hot: ['app'],
    actor: true,
    line: 7,
    chips: [
      ch('fn1', 'onSelect: fn ①', 'props', 'neutral'),
      ch('fn2', 'onSelect: fn ②', 'out', 'danger'),
    ],
    activeId: 'fn2',
    caption:
      "The scheduler re-renders App, but this time the JSX is <Chart onSelect={() => pick(n)}>: evaluating it creates a brand-new function - fn ② is born in App's render output.",
  });
  push({
    renders: bump(frames.at(-1)!.renders, [...SUBTREE, 'chart']),
    hot: [...SUBTREE, 'chart'],
    actor: true,
    chips: [ch('fn2', 'onSelect: fn ②', 'props', 'danger')],
    activeId: 'fn2',
    caption:
      "→ fn ② travels into Chart's props. Object.is(fn ①, fn ②) is false, so the memo breaks: ExpensiveChart re-renders along with the rest of the tree.",
  });
  push({
    chips: [ch('fn3', 'useCallback: fn ③', 'props', 'success')],
    line: 10,
    caption:
      'Fix: const onSelect = useCallback(() => pick(), []). After the rewrite, the cached fn ③ sits in Chart\'s props.',
  });
  push({
    renders: bump(frames.at(-1)!.renders, ['app']),
    hot: ['app'],
    actor: true,
    line: 11,
    activeId: 'fn3',
    caption:
      'Click again - the scheduler re-renders App, but useCallback returns the SAME cached fn ③ (deps [] unchanged). No new function is created, so nothing new travels.',
  });
  push({
    renders: bump(frames.at(-1)!.renders, SUBTREE),
    hot: [...SUBTREE],
    shield: true,
    dim: ['chart'],
    actor: true,
    activeId: 'fn3',
    caption:
      'The shallow compare passes again → the shield holds and ExpensiveChart skips. memo and useCallback only work as a pair.',
  });
  push({
    dim: [],
    caption:
      'Final score - wasted chart renders: 1 with the inline fn, 0 after the fix. Memoize expensive subtrees and keep their props referentially stable.',
  });
  return frames;
}

const MODES: Record<Mode, { label: string; build: () => Frame[]; source: string[] }> = {
  plain: {
    label: 'No memo',
    build: buildPlain,
    source: [
      'function App() {',
      '  const [n, setN] = useState(0);',
      '  return <>',
      '    <Header />',
      '    <ExpensiveChart data={DATA} />',
      '    <List items={ITEMS} />',
      '  </>;',
      '}',
    ],
  },
  memo: {
    label: 'React.memo on ExpensiveChart',
    build: buildMemo,
    source: [
      'const Chart = memo(ExpensiveChart);',
      '',
      'function App() {',
      '  const [n, setN] = useState(0);',
      '',
      '  // ✗ new identity every render:',
      '  // <Chart onSelect={() => pick(n)} />',
      '',
      '  // ✓ cached across renders:',
      '  const onSelect = useCallback(() => pick(), []);',
      '  return <Chart data={DATA} onSelect={onSelect} />;',
      '}',
    ],
  },
};

function NodeCard({
  title,
  renders,
  hot,
  dim,
  shield,
  shieldPulse,
  children,
  className,
}: {
  title: string;
  renders: number;
  hot: boolean;
  dim?: boolean;
  shield?: boolean;
  shieldPulse?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-md border p-2 transition-all duration-300',
        hot
          ? 'border-[hsl(var(--primary)/0.65)] bg-[hsl(var(--primary)/0.07)]'
          : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-muted)/0.4)]',
        dim && 'opacity-40',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-[hsl(var(--foreground))]">{title}</span>
        <span className="flex items-center gap-1.5">
          {shield && (
            <motion.span
              animate={shieldPulse ? { scale: [1, 1.2, 1] } : { scale: 1 }}
              transition={
                shieldPulse
                  ? { duration: 0.8, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.2 }
              }
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold',
                shieldPulse
                  ? 'border-[hsl(var(--success)/0.6)] bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))]'
                  : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
              )}
            >
              <ShieldCheck className="h-3 w-3" />
              memo
            </motion.span>
          )}
          <motion.span
            key={renders}
            initial={{ scale: 1.45 }}
            animate={{ scale: 1 }}
            className="rounded border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))] px-1.5 py-0.5 text-[10px] font-semibold text-[hsl(var(--muted-foreground))]"
          >
            ×{renders}
          </motion.span>
        </span>
      </div>
      {children && <div className="mt-2 flex flex-col gap-2">{children}</div>}
    </div>
  );
}

export function MemoizationVisualizer() {
  const [mode, setMode] = useState<Mode>('plain');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  const chips = (loc: ChipLoc) =>
    frame.chips
      .filter((c) => c.loc === loc)
      .map((c) => (
        <FlowItem key={c.id} id={c.id} tone={c.tone} active={frame.activeId === c.id}>
          {c.label}
        </FlowItem>
      ));

  const node = (id: NodeId) => ({
    renders: frame.renders[id],
    hot: frame.hot.includes(id),
    dim: frame.dim.includes(id),
  });

  return (
    <VisualizerShell
      title="React.memo & useCallback"
      subtitle="One parent state change re-renders the whole subtree by default. Watch the render pulse cascade, hit a memo shield, break on an inline function, and hold again with useCallback."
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
          <InterviewAnswer text="By default a parent re-render re-renders its entire subtree regardless of props. React.memo short-circuits that: it shallow-compares previous and next props with Object.is and skips rendering when they all match. Inline objects and arrow functions defeat it because every render creates a new reference, so memo is paired with useCallback/useMemo to keep prop identities stable. Apply it to measurably expensive subtrees rather than everywhere - the comparison itself isn't free." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Component tree">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Scheduler" active={frame.actor} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  glow = rendering · ×N = render count
                </span>
              </div>

              <NodeCard title="<App>" {...node('app')}>
                {mode === 'memo' && (
                  <FlowZone
                    title="App render output"
                    hint="props created this render"
                    direction="row"
                    minH="min-h-[40px]"
                    empty="nothing new created"
                  >
                    {chips('out')}
                  </FlowZone>
                )}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <NodeCard title="<Header>" {...node('header')} />
                  <NodeCard
                    title="<ExpensiveChart>"
                    {...node('chart')}
                    shield={mode === 'memo'}
                    shieldPulse={frame.shield}
                  >
                    {mode === 'memo' && (
                      <FlowZone
                        title="props"
                        direction="col"
                        minH="min-h-[40px]"
                        empty="-"
                      >
                        {chips('props')}
                      </FlowZone>
                    )}
                  </NodeCard>
                  <NodeCard title="<List>" {...node('list')}>
                    <div className="grid grid-cols-1 gap-1.5">
                      <NodeCard title="<Item>" {...node('item1')} />
                      <NodeCard title="<Item>" {...node('item2')} />
                      <NodeCard title="<Item>" {...node('item3')} />
                    </div>
                  </NodeCard>
                </div>
              </NodeCard>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
