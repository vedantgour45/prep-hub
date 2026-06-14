import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import {
  Actor,
  Caption,
  FlowBoard,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
} from './_shared';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

type Mode = 'plain' | 'literal' | 'memoized';

interface NodeState {
  rendering: boolean;
  renders: number;
  note?: string;
}

interface Frame {
  nodes: Record<string, NodeState>;
  caption: string;
  actor: 'setState' | 'context' | null;
}

const NODE_IDS = ['provider', 'navbar', 'content', 'article', 'sidebar'] as const;
type NodeId = (typeof NODE_IDS)[number];

function baseNodes(renders = 1): Record<string, NodeState> {
  const out: Record<string, NodeState> = {};
  for (const id of NODE_IDS) out[id] = { rendering: false, renders };
  return out;
}

function withRendering(
  prev: Record<string, NodeState>,
  ids: NodeId[],
  note?: string,
): Record<string, NodeState> {
  const out: Record<string, NodeState> = {};
  for (const id of NODE_IDS) {
    const isOn = ids.includes(id);
    out[id] = {
      rendering: isOn,
      renders: prev[id].renders + (isOn ? 1 : 0),
      note: isOn ? note : undefined,
    };
  }
  return out;
}

function buildTimeline(mode: Mode): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      nodes: f.nodes ?? prev.nodes,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
    });
  };

  frames.push({
    nodes: baseNodes(),
    caption:
      mode === 'plain'
        ? 'ThemeProvider holds theme state. Navbar and Sidebar consume it; Article does not.'
        : mode === 'literal'
          ? 'The provider passes value={{ theme, setTheme }} - a FRESH object literal on every render.'
          : 'The provider value is wrapped in useMemo - its identity only changes when theme changes.',
    actor: null,
  });

  if (mode === 'plain') {
    push({
      nodes: withRendering(frames[0].nodes, ['provider']),
      actor: 'setState',
      caption: 'setTheme("dark") - the provider re-renders with a new context value.',
    });
    push({
      nodes: withRendering(frames.at(-1)!.nodes, ['navbar', 'sidebar'], 'consumer'),
      actor: 'context',
      caption:
        '→ Context propagation targets CONSUMERS only: Navbar and Sidebar re-render. Content and Article are skipped entirely - context does not re-render the whole tree.',
    });
    push({
      nodes: baseNodes(2),
      actor: null,
      caption:
        'Done: 2 consumer renders for 1 theme change. This is context working as designed.',
    });
  } else if (mode === 'literal') {
    push({
      nodes: withRendering(frames[0].nodes, ['provider'], 'unrelated state'),
      actor: 'setState',
      caption:
        'Something UNRELATED re-renders the provider (e.g. a counter). theme did NOT change…',
    });
    push({
      nodes: withRendering(
        frames.at(-1)!.nodes,
        ['navbar', 'sidebar'],
        'new identity!',
      ),
      actor: 'context',
      caption:
        '→ …but value={{ theme, setTheme }} created a NEW object. Context compares by reference (Object.is) → every consumer re-renders for nothing. The classic context performance bug.',
    });
    push({
      nodes: withRendering(frames.at(-1)!.nodes, ['provider'], 'again'),
      actor: 'setState',
      caption: 'Every future provider render repeats this - consumers churn on every update.',
    });
    push({
      nodes: withRendering(
        frames.at(-1)!.nodes,
        ['navbar', 'sidebar'],
        'wasted render',
      ),
      actor: 'context',
      caption: 'Wasted consumer renders pile up (watch the render counters).',
    });
  } else {
    push({
      nodes: withRendering(frames[0].nodes, ['provider'], 'unrelated state'),
      actor: 'setState',
      caption: 'Same unrelated provider re-render - but now the value is useMemo(() => ({theme, setTheme}), [theme]).',
    });
    push({
      nodes: withRendering(frames.at(-1)!.nodes, []),
      actor: 'context',
      caption:
        '→ theme didn\'t change → useMemo returns the SAME object → reference equality holds → ZERO consumers re-render. Fixed.',
    });
    push({
      nodes: withRendering(frames.at(-1)!.nodes, ['provider'], 'theme change'),
      actor: 'setState',
      caption: 'Now an actual setTheme("dark") - the memo dependency changed…',
    });
    push({
      nodes: withRendering(frames.at(-1)!.nodes, ['navbar', 'sidebar'], 'consumer'),
      actor: 'context',
      caption: '→ …new value identity → consumers re-render. Exactly when they should, and only then.',
    });
  }

  return frames;
}

function NodeCard({
  label,
  state,
  consumer,
  className,
}: {
  label: string;
  state: NodeState;
  consumer?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      animate={state.rendering ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={{ duration: 0.45 }}
      className={cn(
        'rounded-md border p-2.5 transition-colors duration-300',
        state.rendering
          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.1)]'
          : 'border-[hsl(var(--border))] bg-[hsl(var(--surface))]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium">{label}</span>
        <span className="font-mono text-[10px] text-[hsl(var(--subtle-foreground))]">
          renders: {state.renders}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        {consumer && (
          <span className="rounded border border-[hsl(var(--primary)/0.4)] bg-[hsl(var(--primary)/0.1)] px-1.5 font-mono text-[10px] text-[hsl(var(--primary))]">
            useContext
          </span>
        )}
        {state.note && (
          <span className="font-mono text-[10px] text-[hsl(var(--warning))]">{state.note}</span>
        )}
      </div>
    </motion.div>
  );
}

export function ContextRerendersVisualizer() {
  const [mode, setMode] = useState<Mode>('plain');
  const timeline = useMemo(() => buildTimeline(mode), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  const switchMode = (m: Mode) => {
    setMode(m);
    setStep(0);
    setPlaying(false);
  };

  const MODES: { id: Mode; label: string }[] = [
    { id: 'plain', label: 'Theme change' },
    { id: 'literal', label: 'Inline object value' },
    { id: 'memoized', label: 'useMemo fix' },
  ];

  return (
    <VisualizerShell
      title="Context re-renders"
      subtitle="Context updates re-render consumers - and with an unstable value, far more often than you think."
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
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => switchMode(m.id)}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              mode === m.id
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="A context provider re-renders every component that calls useContext for it whenever the provider's value changes by reference (Object.is). Non-consumers in between are not re-rendered. The common bug is passing an inline object/array as the value - it has a new identity on every provider render, so all consumers re-render even when the data is identical. Fixes: memoize the value with useMemo, split frequently-changing and rarely-changing data into separate contexts, or move high-frequency state to a store with selector-based subscriptions." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Component tree">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="setState" active={frame.actor === 'setState'} />
                <Actor label="Context propagation" active={frame.actor === 'context'} />
              </div>
              <div className="rounded-md border border-[hsl(var(--border-soft))] p-3">
                <NodeCard label="ThemeProvider" state={frame.nodes.provider} />
                <div className="mt-3 grid grid-cols-2 gap-3 pl-4">
                  <NodeCard label="Navbar" state={frame.nodes.navbar} consumer />
                  <div className="rounded-md border border-[hsl(var(--border-soft))] p-2.5">
                    <NodeCard label="Content" state={frame.nodes.content} className="border-0 bg-transparent p-0" />
                    <div className="mt-2 grid gap-2 pl-3">
                      <NodeCard label="Article" state={frame.nodes.article} />
                      <NodeCard label="Sidebar" state={frame.nodes.sidebar} consumer />
                    </div>
                  </div>
                </div>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
