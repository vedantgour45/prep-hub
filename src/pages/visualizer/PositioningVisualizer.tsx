import { useState } from 'react';
import type { CSSProperties } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

type Pos = 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';

const POSITIONS: Pos[] = ['static', 'relative', 'absolute', 'fixed', 'sticky'];

const FILLER = [
  'Scroll this mini-page. It stands in for a real document so you can watch how each position value behaves while content moves around it.',
  'Normal flow lays block boxes top to bottom. A positioned element either keeps its slot (relative), leaves the flow entirely (absolute, fixed), or alternates between the two (sticky).',
  'Keep scrolling - sticky elements only reveal their trick once their threshold crosses the top of the scrollport.',
  'More filler so the page is comfortably taller than the frame. The outlined frame is our pretend viewport.',
];

const BLURB: Record<Pos, string> = {
  static:
    'top/left are IGNORED. The box sits in normal flow - positioned relative to: nothing.',
  relative:
    'Positioned relative to: itself. It shifts visually by top/left, but its original slot (dashed, highlighted) still occupies space in the flow.',
  absolute:
    'Positioned relative to: the nearest POSITIONED ancestor - the highlighted parent (position: relative). It left the flow; the dashed ghost marks where it used to be, and it now overlaps content.',
  fixed:
    'Positioned relative to: the viewport. Simulated here as absolute-to-the-frame so it stays inside the demo - real position: fixed pins to the browser window and ignores all scrolling.',
  sticky:
    'Positioned relative to: the scrollport (highlighted). It scrolls normally until its top edge hits the threshold, then it sticks. Scroll the mini-page!',
};

export function PositioningVisualizer() {
  const [pos, setPos] = useState<Pos>('relative');
  const [top, setTop] = useState(24);
  const [left, setLeft] = useState(32);

  const inParent = pos === 'static' || pos === 'relative' || pos === 'absolute';
  const targetStyle: CSSProperties =
    pos === 'relative'
      ? { position: 'relative', top, left }
      : pos === 'absolute'
        ? { position: 'absolute', top, left }
        : {};

  const target = (style: CSSProperties, extra?: string) => (
    <div
      style={style}
      className={cn(
        'z-10 grid h-12 w-32 place-items-center rounded-md bg-[hsl(var(--primary))]',
        'text-xs font-medium text-[hsl(var(--primary-foreground))] shadow-lg transition-all duration-500',
        extra,
      )}
    >
      target · {pos}
    </div>
  );

  return (
    <VisualizerShell
      title="CSS positioning"
      subtitle="Pick a position value and drag top/left - the target glides to wherever its containing block says it should go."
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Panel title="Mini page (simulated viewport)">
            <div className="p-4">
              <div
                className={cn(
                  'relative h-[420px] overflow-hidden rounded-lg border-2 transition-colors duration-300',
                  pos === 'fixed'
                    ? 'border-[hsl(var(--primary)/0.7)]'
                    : 'border-[hsl(var(--border))]',
                )}
              >
                {pos === 'fixed' && target({ position: 'absolute', top, left })}
                <div
                  className={cn(
                    'h-full overflow-y-auto bg-[hsl(var(--surface-muted)/0.4)] p-4 transition-shadow duration-300',
                    pos === 'sticky' && 'ring-2 ring-inset ring-[hsl(var(--primary)/0.5)]',
                  )}
                >
                  <Para text={FILLER[0]} />
                  {pos === 'sticky' && target({ position: 'sticky', top }, 'my-3')}
                  <Para text={FILLER[1]} />

                  <div
                    className={cn(
                      'relative my-3 rounded-md border-2 p-3 transition-colors duration-300',
                      pos === 'absolute'
                        ? 'border-[hsl(var(--primary)/0.7)] bg-[hsl(var(--primary)/0.05)]'
                        : 'border-dashed border-[hsl(var(--border))]',
                    )}
                  >
                    <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                      parent - position: relative
                    </p>
                    {inParent ? (
                      <div
                        className={cn(
                          'h-12 rounded-md transition-colors duration-300',
                          (pos === 'relative' || pos === 'absolute') &&
                            'border border-dashed border-[hsl(var(--primary)/0.6)]',
                        )}
                      >
                        {target(targetStyle)}
                      </div>
                    ) : (
                      <div className="grid h-12 place-items-center rounded-md border border-dashed border-[hsl(var(--border))] text-[11px] text-[hsl(var(--subtle-foreground))]">
                        {pos === 'fixed'
                          ? 'left the flow - pinned to the frame'
                          : 'target moved up - it lives in the page now'}
                      </div>
                    )}
                    <Para
                      text="Text inside the parent container. With absolute, the target overlaps it because it no longer takes up space here."
                      className="mt-2 mb-0"
                    />
                  </div>

                  {[FILLER[2], FILLER[3], FILLER[1], FILLER[0], FILLER[3]].map((t, i) => (
                    <Para key={i} text={t} />
                  ))}
                </div>
              </div>
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Panel title="Controls">
            <div className="space-y-4 p-4">
              <div>
                <p className="mb-1.5 text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                  position
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {POSITIONS.map((p) => (
                    <button
                      key={p}
                      onClick={() => setPos(p)}
                      className={cn(
                        'h-8 rounded-md border px-3 text-[12.5px] font-medium transition-colors',
                        pos === p
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]'
                          : 'border-[hsl(var(--border))] bg-[hsl(var(--surface))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <Slider label="top" value={top} min={0} max={160} onChange={setTop} />
              <Slider
                label={pos === 'sticky' ? 'left (unused while sticky scrolls vertically)' : 'left'}
                value={left}
                min={0}
                max={200}
                onChange={setLeft}
              />
              {pos === 'static' && (
                <p className="text-[11.5px] text-[hsl(var(--warning))]">
                  position: static ignores both sliders - offsets only apply to positioned elements.
                </p>
              )}
            </div>
          </Panel>
          <Caption step={POSITIONS.indexOf(pos)} text={BLURB[pos]} />
          <InterviewAnswer text="static is normal flow; relative offsets the element from its own slot without affecting siblings; absolute removes it from flow and positions it against the nearest positioned ancestor; fixed positions against the viewport; sticky behaves as relative until it crosses its threshold inside the nearest scrollport, then pins. The classic gotcha: absolute searches up the tree for any positioned ancestor, so forgetting position: relative on the intended parent makes the box jump out to the page. Absolute and fixed elements also leave the flow entirely, so siblings close up the space they occupied." />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Para({ text, className }: { text: string; className?: string }) {
  return (
    <p
      className={cn(
        'mb-3 text-[12.5px] leading-relaxed text-[hsl(var(--muted-foreground))]',
        className,
      )}
    >
      {text}
    </p>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[13px] font-medium">{label}</span>
        <span className="font-mono text-xs text-[hsl(var(--muted-foreground))]">{value}px</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[hsl(var(--primary))]"
      />
    </div>
  );
}
