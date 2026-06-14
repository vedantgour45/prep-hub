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

interface Node {
  id: string;
  label: string;
  ref: string;
  tone: FlowTone;
  changed?: boolean;
}

interface Frame {
  nodes: Node[];
  components: { id: string; label: string; rerenders: boolean; note: string }[];
  caption: string;
  actor: 'reducer' | 'connect' | null;
}

const BASE_NODES: Node[] = [
  { id: 'root', label: 'state', ref: '#r1', tone: 'primary' },
  { id: 'user', label: 'state.user', ref: '#u1', tone: 'neutral' },
  { id: 'todos', label: 'state.todos', ref: '#t1', tone: 'neutral' },
];

const BASE_COMPONENTS = [
  { id: 'tl', label: '<TodoList> reads state.todos', rerenders: false, note: '' },
  { id: 'up', label: '<UserProfile> reads state.user', rerenders: false, note: '' },
];

function buildTimeline(mutate: boolean): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      nodes: f.nodes ?? prev.nodes,
      components: f.components ?? prev.components,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
    });
  };

  frames.push({
    nodes: BASE_NODES,
    components: BASE_COMPONENTS,
    caption:
      'Each state node shows its reference id. Connected components decide whether to re-render by comparing references (===). Dispatch addTodo and watch what happens.',
    actor: null,
  });

  if (mutate) {
    push({
      nodes: [
        BASE_NODES[0],
        BASE_NODES[1],
        { id: 'todos', label: 'state.todos.push(newTodo) 😱', ref: '#t1', tone: 'danger', changed: true },
      ],
      actor: 'reducer',
      caption:
        'A buggy reducer MUTATES the array in place. The data changed… but look at the reference ids.',
    });
    push({
      nodes: [
        { id: 'root', label: 'state', ref: '#r1 (same!)', tone: 'danger' },
        BASE_NODES[1],
        { id: 'todos', label: 'state.todos (+1 item)', ref: '#t1 (same!)', tone: 'danger' },
      ],
      actor: 'connect',
      components: [
        { id: 'tl', label: '<TodoList> reads state.todos', rerenders: false, note: '#t1 === #t1 → skip!' },
        { id: 'up', label: '<UserProfile> reads state.user', rerenders: false, note: '#u1 === #u1 → skip' },
      ],
      caption:
        '→ Every reference is IDENTICAL, so every === check passes and NOTHING re-renders. The store has the new todo but the screen shows the old list - the silent stale-UI bug.',
    });
    push({
      caption:
        'This is exactly why Redux requires immutable updates: reference equality is the change-detection mechanism. Mutation breaks it invisibly. (RTK\'s Immer lets you WRITE mutating syntax but produces immutable copies underneath.)',
    });
  } else {
    push({
      nodes: [
        BASE_NODES[0],
        BASE_NODES[1],
        { id: 'todos', label: '[...todos, newTodo]', ref: '#t2 (new!)', tone: 'success', changed: true },
      ],
      actor: 'reducer',
      caption:
        '→ The immutable reducer builds a NEW array - watch todos get a new reference id #t2.',
    });
    push({
      nodes: [
        { id: 'root', label: '{ ...state, todos }', ref: '#r2 (new!)', tone: 'success', changed: true },
        { id: 'user', label: 'state.user (untouched)', ref: '#u1 (same)', tone: 'neutral' },
        { id: 'todos', label: 'state.todos (+1 item)', ref: '#t2', tone: 'success' },
      ],
      actor: 'reducer',
      caption:
        '→ New references propagate UP the changed path only: root is new, but user keeps #u1 - that\'s STRUCTURAL SHARING. Unchanged branches are reused, not copied.',
    });
    push({
      actor: 'connect',
      components: [
        { id: 'tl', label: '<TodoList> reads state.todos', rerenders: true, note: '#t1 !== #t2 → re-render!' },
        { id: 'up', label: '<UserProfile> reads state.user', rerenders: false, note: '#u1 === #u1 → skip' },
      ],
      caption:
        '→ TodoList sees a new reference and re-renders; UserProfile sees the same #u1 and skips. Exactly the right components update - cheap checks, correct UI.',
    });
  }

  return frames;
}

export function ImmutabilityVisualizer() {
  const [mutate, setMutate] = useState(true);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(mutate);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  return (
    <VisualizerShell
      title="Immutability & structural sharing"
      subtitle="Reference equality is Redux's change detector. Mutate in place and the UI silently goes stale."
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
        {[true, false].map((v) => (
          <button
            key={String(v)}
            onClick={() => {
              setMutate(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              mutate === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'Mutating reducer (bug)' : 'Immutable update'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Redux detects change by reference: connected components and selectors compare old and new state with ===, so reducers must return NEW objects along the changed path. Structural sharing keeps this cheap - unchanged branches keep their identity, so only the components reading the changed slice re-render. Mutating state in place keeps all references identical, every equality check passes, and the UI silently shows stale data. Redux Toolkit uses Immer so you can write mutating syntax while it produces correct immutable updates." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="State tree & subscribers">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Reducer" active={frame.actor === 'reducer'} />
                <Actor label="useSelector (===)" active={frame.actor === 'connect'} />
              </div>
              <FlowZone title="State tree" hint="badge = reference id" direction="col" minH="min-h-[130px]" empty="-">
                {frame.nodes.map((n) => (
                  <FlowItem key={`${n.id}-${n.ref}`} id={n.id} tone={n.tone} active={n.changed}>
                    <span className="flex items-center gap-2">
                      {n.label}
                      <span className="rounded border border-current/30 px-1 text-[10px] opacity-75">{n.ref}</span>
                    </span>
                  </FlowItem>
                ))}
              </FlowZone>
              <div className="mt-3">
                <FlowZone title="Connected components" direction="col" minH="min-h-[96px]" empty="-">
                  {frame.components.map((c) => (
                    <FlowItem key={c.id} id={`c-${c.id}`} tone={c.rerenders ? 'success' : 'neutral'} active={c.rerenders}>
                      <span className="flex flex-wrap items-center gap-2">
                        {c.label}
                        {c.note && (
                          <span className={cn('font-mono text-[10px]', c.rerenders ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--subtle-foreground))]')}>
                            {c.note}
                          </span>
                        )}
                      </span>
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
