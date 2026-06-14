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

interface HeapObj {
  id: string;
  label: string;
  refs: string[];
  tone: FlowTone;
  mutated?: boolean;
}

interface Variable {
  id: string;
  name: string;
  pointsTo: string;
}

interface Frame {
  vars: Variable[];
  heap: HeapObj[];
  line: number | null;
  caption: string;
  actor: 'engine' | null;
  activeId: string | null;
}

const SOURCE_LINES = [
  "const a = { user: { name: 'Sam' } };",
  'const b = a;',
  "b.user.name = 'Ada';",
  'const c = { ...a };',
  "c.user.name = 'Eve';",
  'const d = structuredClone(a);',
  "d.user.name = 'Zoe';",
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      vars: f.vars ?? prev.vars,
      heap: f.heap ?? prev.heap,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    vars: [],
    heap: [],
    line: null,
    caption: 'Primitives copy by value; objects copy by REFERENCE. Step through.',
    actor: null,
    activeId: null,
  });

  push({
    vars: [{ id: 'a', name: 'a', pointsTo: '#o1' }],
    heap: [
      { id: '#o1', label: "{ user: → #u1 }", refs: ['a'], tone: 'primary' },
      { id: '#u1', label: "{ name: 'Sam' }", refs: ['#o1'], tone: 'neutral' },
    ],
    line: 1,
    actor: 'engine',
    activeId: '#o1',
    caption:
      'Object #o1 lives in the HEAP. The variable a holds only an arrow (reference) to it. The nested user object #u1 is its own heap object.',
  });
  push({
    vars: [
      { id: 'a', name: 'a', pointsTo: '#o1' },
      { id: 'b', name: 'b', pointsTo: '#o1' },
    ],
    heap: [
      { id: '#o1', label: "{ user: → #u1 }", refs: ['a', 'b'], tone: 'primary' },
      { id: '#u1', label: "{ name: 'Sam' }", refs: ['#o1'], tone: 'neutral' },
    ],
    line: 2,
    actor: 'engine',
    activeId: '#o1',
    caption:
      '→ const b = a copies the ARROW, not the object. No new heap object appears - #o1 now has two owners.',
  });
  push({
    heap: [
      { id: '#o1', label: "{ user: → #u1 }", refs: ['a', 'b'], tone: 'primary' },
      { id: '#u1', label: "{ name: 'Ada' }", refs: ['#o1'], tone: 'danger', mutated: true },
    ],
    line: 3,
    actor: 'engine',
    activeId: '#u1',
    caption:
      "b.user.name = 'Ada' mutates the SHARED object - a.user.name is now 'Ada' too. Spooky action at a distance: the classic reference bug.",
  });
  push({
    vars: [
      { id: 'a', name: 'a', pointsTo: '#o1' },
      { id: 'b', name: 'b', pointsTo: '#o1' },
      { id: 'c', name: 'c', pointsTo: '#o2' },
    ],
    heap: [
      { id: '#o1', label: "{ user: → #u1 }", refs: ['a', 'b'], tone: 'primary' },
      { id: '#u1', label: "{ name: 'Ada' }", refs: ['#o1', '#o2'], tone: 'warning' },
      { id: '#o2', label: "{ user: → #u1 }", refs: ['c'], tone: 'success' },
    ],
    line: 4,
    actor: 'engine',
    activeId: '#o2',
    caption:
      '→ Spread {...a} is a SHALLOW copy: a new top-level object #o2 appears, but its user property still points at the SAME nested #u1 (now shared by both trees - warning!).',
  });
  push({
    heap: [
      { id: '#o1', label: "{ user: → #u1 }", refs: ['a', 'b'], tone: 'primary' },
      { id: '#u1', label: "{ name: 'Eve' }", refs: ['#o1', '#o2'], tone: 'danger', mutated: true },
      { id: '#o2', label: "{ user: → #u1 }", refs: ['c'], tone: 'success' },
    ],
    line: 5,
    actor: 'engine',
    activeId: '#u1',
    caption:
      "c.user.name = 'Eve' mutates the still-shared nested object → a.user.name AND b.user.name are 'Eve'. Shallow copies only protect the first level.",
  });
  push({
    vars: [
      { id: 'a', name: 'a', pointsTo: '#o1' },
      { id: 'b', name: 'b', pointsTo: '#o1' },
      { id: 'c', name: 'c', pointsTo: '#o2' },
      { id: 'd', name: 'd', pointsTo: '#o3' },
    ],
    heap: [
      { id: '#o1', label: "{ user: → #u1 }", refs: ['a', 'b'], tone: 'primary' },
      { id: '#u1', label: "{ name: 'Eve' }", refs: ['#o1', '#o2'], tone: 'warning' },
      { id: '#o2', label: "{ user: → #u1 }", refs: ['c'], tone: 'success' },
      { id: '#o3', label: '{ user: → #u2 }', refs: ['d'], tone: 'success' },
      { id: '#u2', label: "{ name: 'Eve' }", refs: ['#o3'], tone: 'success' },
    ],
    line: 6,
    actor: 'engine',
    activeId: '#o3',
    caption:
      '→ structuredClone(a) deep-copies the WHOLE graph: brand-new #o3 AND a brand-new nested #u2. Nothing is shared anymore.',
  });
  push({
    heap: [
      { id: '#o1', label: "{ user: → #u1 }", refs: ['a', 'b'], tone: 'primary' },
      { id: '#u1', label: "{ name: 'Eve' }", refs: ['#o1', '#o2'], tone: 'warning' },
      { id: '#o2', label: "{ user: → #u1 }", refs: ['c'], tone: 'success' },
      { id: '#o3', label: '{ user: → #u2 }', refs: ['d'], tone: 'success' },
      { id: '#u2', label: "{ name: 'Zoe' }", refs: ['#o3'], tone: 'success', mutated: true },
    ],
    line: 7,
    actor: 'engine',
    activeId: '#u2',
    caption:
      "d.user.name = 'Zoe' only touches the clone's own #u2. a, b, c are untouched - fully isolated.",
  });

  return frames;
}

export function ReferencesCopiesVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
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
      title="References vs copies"
      subtitle="Assignment copies the arrow, not the object. Watch the heap to see what's actually shared."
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={SOURCE_LINES} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Variables hold object references, so const b = a aliases the same heap object - mutating through either is visible through both. Spread and Object.assign make shallow copies: a new top-level object whose nested objects are still shared. structuredClone (or careful immutable updates) copies the full graph. This is why React state must be updated immutably: mutation keeps the same reference, so === checks can't detect the change." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Memory">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="JS engine" active={frame.actor === 'engine'} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_1fr]">
                <FlowZone title="Variables" hint="stack" direction="col" minH="min-h-[220px]" empty="-">
                  {frame.vars.map((v) => (
                    <FlowItem key={v.id} id={`var-${v.id}`} tone="neutral">
                      {v.name} → {v.pointsTo}
                    </FlowItem>
                  ))}
                </FlowZone>
                <FlowZone title="Heap" hint="objects live here" direction="col" minH="min-h-[220px]" empty="empty">
                  {frame.heap.map((o) => (
                    <FlowItem key={o.id} id={o.id} tone={o.tone} active={frame.activeId === o.id}>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[hsl(var(--subtle-foreground))]">{o.id}</span>
                        <span>{o.label}</span>
                        <span className="rounded border border-current/30 px-1 text-[10px] opacity-70">
                          {o.refs.length} ref{o.refs.length === 1 ? '' : 's'}: {o.refs.join(', ')}
                        </span>
                        {o.mutated && (
                          <span className="font-semibold text-[hsl(var(--danger))]">mutated!</span>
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
