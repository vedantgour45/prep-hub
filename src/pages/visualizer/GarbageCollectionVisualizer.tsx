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

type Loc = 'roots' | 'heap';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
  marked?: boolean;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'gc' | 'code' | null;
  activeId: string | null;
}

const it = (
  id: string,
  label: string,
  loc: Loc,
  tone: FlowTone,
  marked?: boolean,
): Item => ({ id, label, loc, tone, marked });

function buildTimeline(leak: boolean): Frame[] {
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

  if (!leak) {
    frames.push({
      items: [
        it('g', 'globalThis', 'roots', 'primary'),
        it('s', 'current stack', 'roots', 'primary'),
        it('app', 'app → cache', 'heap', 'neutral'),
        it('cache', 'cache → user', 'heap', 'neutral'),
        it('user', 'user object', 'heap', 'neutral'),
        it('tmp', 'old response (no refs)', 'heap', 'warning'),
      ],
      caption:
        'The heap holds four objects; "old response" lost its last reference when the function returned. GC time.',
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('g', 'globalThis', 'roots', 'primary'),
        it('s', 'current stack', 'roots', 'primary'),
        it('app', 'app → cache ✓ marked', 'heap', 'success', true),
        it('cache', 'cache → user', 'heap', 'neutral'),
        it('user', 'user object', 'heap', 'neutral'),
        it('tmp', 'old response (no refs)', 'heap', 'warning'),
      ],
      actor: 'gc',
      activeId: 'app',
      caption: '→ MARK phase: the GC starts at the roots and follows references. globalThis → app: marked.',
    });
    push({
      items: [
        it('g', 'globalThis', 'roots', 'primary'),
        it('s', 'current stack', 'roots', 'primary'),
        it('app', 'app ✓', 'heap', 'success', true),
        it('cache', 'cache ✓ marked', 'heap', 'success', true),
        it('user', 'user ✓ marked', 'heap', 'success', true),
        it('tmp', 'old response - UNREACHED', 'heap', 'warning'),
      ],
      actor: 'gc',
      activeId: 'user',
      caption:
        '→ The pulse continues: app → cache → user, all marked. No path reaches "old response" - no one points at it.',
    });
    push({
      items: [
        it('g', 'globalThis', 'roots', 'primary'),
        it('s', 'current stack', 'roots', 'primary'),
        it('app', 'app ✓', 'heap', 'success', true),
        it('cache', 'cache ✓', 'heap', 'success', true),
        it('user', 'user ✓', 'heap', 'success', true),
      ],
      actor: 'gc',
      caption:
        '→ SWEEP: the unmarked object is collected - watch it vanish. Reachability is the only rule: not "do I still need this" but "can anything still REACH this".',
    });
  } else {
    frames.push({
      items: [
        it('g', 'globalThis → analytics[]', 'roots', 'primary'),
        it('lst', 'click listener (forgotten)', 'heap', 'danger'),
        it('det', 'DETACHED DOM node', 'heap', 'danger'),
        it('big', 'bigData (10 MB, in closure)', 'heap', 'danger'),
      ],
      caption:
        'A modal was removed from the page - but its click listener was never removed, and the listener\'s closure captured 10 MB of data. Leak anatomy.',
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('g', 'globalThis → analytics[]', 'roots', 'primary'),
        it('lst', 'listener ✓ reached via analytics[]', 'heap', 'danger', true),
        it('det', 'detached node ✓ via listener', 'heap', 'danger', true),
        it('big', 'bigData ✓ via closure', 'heap', 'danger', true),
      ],
      actor: 'gc',
      activeId: 'big',
      caption:
        '→ Mark phase REACHES everything: globalThis → analytics array → listener → detached node + closure → bigData. Reachable = kept. The GC is working correctly - the BUG is the leftover reference chain.',
    });
    push({
      items: [
        it('g', 'globalThis → analytics[]', 'roots', 'primary'),
        it('det', 'detached node (unreferenced)', 'heap', 'warning'),
        it('big', 'bigData (unreferenced)', 'heap', 'warning'),
      ],
      actor: 'code',
      activeId: 'g',
      caption:
        '→ Fix: removeEventListener (or AbortController.signal on addEventListener) cuts the chain - the listener edge is gone.',
    });
    push({
      items: [it('g', 'globalThis → analytics[]', 'roots', 'primary')],
      actor: 'gc',
      caption:
        '→ Next GC: nothing reaches the node or bigData → swept. The classic leak sources: forgotten listeners and timers, module-level caches that only grow, closures capturing more than needed, and detached DOM kept in variables.',
    });
  }

  return frames;
}

export function GarbageCollectionVisualizer() {
  const [leak, setLeak] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(leak);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  return (
    <VisualizerShell
      title="Garbage collection & memory leaks"
      subtitle="Mark from the roots, sweep the unreached - and why forgotten listeners keep megabytes alive."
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
              setLeak(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              leak === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'Memory leak scenario' : 'Normal mark & sweep'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="JavaScript uses tracing garbage collection: starting from roots (globals, the current stack), the collector marks every object reachable through references, then sweeps everything unmarked. A 'leak' in JS is almost always an unintended reference keeping objects reachable: forgotten event listeners and intervals, ever-growing caches, closures capturing large data, or detached DOM nodes held in variables. Fixes: remove listeners (AbortController makes this easy), clear timers on unmount, bound caches (or WeakMap, whose keys don't prevent collection)." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Reachability graph">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Garbage collector" active={frame.actor === 'gc'} />
                <Actor label="Your code (fix)" active={frame.actor === 'code'} />
              </div>
              <FlowZone title="GC roots" hint="globals · stack" direction="row" empty="-">
                {frame.items
                  .filter((i) => i.loc === 'roots')
                  .map((i) => (
                    <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
                      {i.label}
                    </FlowItem>
                  ))}
              </FlowZone>
              <div className="mt-3">
                <FlowZone title="Heap" hint="✓ = marked reachable" direction="row" minH="min-h-[140px]" empty="swept clean">
                  {frame.items
                    .filter((i) => i.loc === 'heap')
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
