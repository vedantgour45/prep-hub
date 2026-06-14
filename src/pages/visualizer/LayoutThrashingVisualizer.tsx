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
  SourceView,
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type Loc = 'lane';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  ms: number;
  line: number | null;
  caption: string;
  activeId: string | null;
}

const SOURCE: Record<'thrash' | 'batched', string[]> = {
  thrash: [
    'boxes.forEach(box => {',
    '  const h = box.offsetHeight; // READ',
    '  box.style.height =          // WRITE',
    '    h * 1.5 + "px";',
    '});',
  ],
  batched: [
    '// 1) READ everything first',
    'const heights = boxes.map(',
    '  b => b.offsetHeight);',
    '// 2) then WRITE everything',
    'boxes.forEach((b, i) => {',
    '  b.style.height =',
    '    heights[i] * 1.5 + "px";',
    '});',
  ],
};

const it = (id: string, label: string, tone: FlowTone): Item => ({
  id,
  label,
  loc: 'lane',
  tone,
});

function buildTimeline(mode: 'thrash' | 'batched'): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      ms: f.ms ?? prev.ms,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [],
    ms: 0,
    line: null,
    caption:
      'Three boxes need measuring and resizing inside one frame (16ms budget). Watch the main-thread lane fill up.',
    activeId: null,
  });

  if (mode === 'thrash') {
    const lane: Item[] = [];
    let ms = 0;
    for (let i = 1; i <= 3; i++) {
      lane.push(it(`r${i}`, `read #${i}`, 'neutral'));
      ms += 1;
      push({
        items: [...lane],
        ms,
        line: 2,
        activeId: `r${i}`,
        caption: `Read box ${i}'s offsetHeight. ${i === 1 ? 'Layout is clean - cheap read.' : 'But styles are DIRTY from the last write → the browser must compute layout FIRST…'}`,
      });
      if (i > 1) {
        lane.splice(lane.length - 1, 0, it(`fl${i}`, 'FORCED LAYOUT', 'danger'));
        ms += 4;
        push({
          items: [...lane],
          ms,
          line: 2,
          activeId: `fl${i}`,
          caption:
            '→ FORCED SYNCHRONOUS LAYOUT wedges into the lane - the read can\'t answer until the whole layout is recomputed. This is the thrash.',
        });
      }
      lane.push(it(`w${i}`, `write #${i}`, 'warning'));
      ms += 1;
      push({
        items: [...lane],
        ms,
        line: 3,
        activeId: `w${i}`,
        caption: `Write box ${i}'s height - styles are now dirty again. The NEXT read will pay for it.`,
      });
    }
    lane.push(it('flF', 'final layout', 'danger'));
    push({
      items: [...lane],
      ms: ms + 4,
      caption:
        `Read-write-read-write… 3 boxes forced ${2} extra layouts mid-loop. ${ms + 4}ms - the 16ms frame budget is BLOWN with only 3 boxes. With 100 rows this is a frozen UI.`,
    });
  } else {
    const lane: Item[] = [];
    let ms = 0;
    for (let i = 1; i <= 3; i++) {
      lane.push(it(`r${i}`, `read #${i}`, 'neutral'));
      ms += 1;
      push({
        items: [...lane],
        ms,
        line: 2,
        activeId: `r${i}`,
        caption: `Read box ${i} - layout stays CLEAN because nothing has been written yet. All reads are cheap.`,
      });
    }
    for (let i = 1; i <= 3; i++) {
      lane.push(it(`w${i}`, `write #${i}`, 'warning'));
      ms += 1;
      push({
        items: [...lane],
        ms,
        line: 5,
        activeId: `w${i}`,
        caption: `Write box ${i}. Writes just mark styles dirty - no layout happens yet.`,
      });
    }
    lane.push(it('fl', 'ONE layout', 'success'));
    push({
      items: [...lane],
      ms: ms + 4,
      caption:
        `All reads, then all writes → the browser computes layout ONCE at the end. ${ms + 4}ms - comfortably inside the frame. Same work, 1 layout instead of 3.`,
    });
    push({
      ms: ms + 4,
      caption:
        'Patterns that enforce this: batch DOM reads in requestAnimationFrame before writes, libraries like FastDOM, or simply structuring code as measure-phase then mutate-phase.',
    });
  }

  return frames;
}

export function LayoutThrashingVisualizer() {
  const [mode, setMode] = useState<'thrash' | 'batched'>('thrash');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(mode);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];
  const overBudget = frame.ms > 16;

  return (
    <VisualizerShell
      title="Layout thrashing"
      subtitle="Interleaved DOM reads and writes force synchronous layouts - batch them and the frame breathes."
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
        {(['thrash', 'batched'] as const).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              mode === m
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {m === 'thrash' ? 'Interleaved (thrash)' : 'Batched reads/writes'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={SOURCE[mode]} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Reading layout properties (offsetHeight, getBoundingClientRect, scrollTop) after a style write forces the browser to recompute layout synchronously so the read can answer - do that in a loop and you trigger one layout per iteration: layout thrashing. The fix is phase separation: batch all reads first, then all writes (or schedule writes in requestAnimationFrame), so styles are only dirtied once and layout runs once. Tools: the Performance panel shows purple 'forced reflow' warnings; FastDOM enforces the discipline." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Main thread - one frame">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Main thread" active={frame.activeId !== null} />
                <span
                  className={cn(
                    'ml-auto rounded-md border px-2.5 py-1 font-mono text-[12px]',
                    overBudget
                      ? 'border-[hsl(var(--danger)/0.5)] text-[hsl(var(--danger))]'
                      : 'border-[hsl(var(--border))]',
                  )}
                >
                  {frame.ms}ms / 16ms budget {overBudget && '⚠ FRAME DROPPED'}
                </span>
              </div>
              <div className="mb-2 h-2 overflow-hidden rounded-full bg-[hsl(var(--surface-muted))]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    overBudget ? 'bg-[hsl(var(--danger))]' : 'bg-[hsl(var(--success))]',
                  )}
                  style={{ width: `${Math.min(100, (frame.ms / 20) * 100)}%` }}
                />
              </div>
              <FlowZone title="Work executed (in order)" direction="row" minH="min-h-[100px]" empty="frame idle">
                {frame.items.map((i) => (
                  <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
                    {i.label}
                  </FlowItem>
                ))}
              </FlowZone>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
