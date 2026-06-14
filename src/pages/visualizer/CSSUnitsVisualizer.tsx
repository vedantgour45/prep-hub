import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

export function CSSUnitsVisualizer() {
  const [rootFs, setRootFs] = useState(16);
  const [parentFs, setParentFs] = useState(20);
  const [viewport, setViewport] = useState(480);

  const bars = [
    { unit: '160px', px: 160, note: 'absolute - ignores everything', tone: 'neutral' as const },
    { unit: '8em', px: 8 * parentFs, note: `8 × parent font-size (${parentFs}px)`, tone: 'warning' as const },
    { unit: '8rem', px: 8 * rootFs, note: `8 × ROOT font-size (${rootFs}px)`, tone: 'primary' as const },
    { unit: '50%', px: viewport * 0.5, note: '50% of the container width', tone: 'success' as const },
    { unit: '40vw', px: viewport * 0.4, note: '40% of the viewport width', tone: 'danger' as const },
  ];

  // em compounding: each nesting level at 1.25em
  const compound = [1, 1.25, 1.25 * 1.25, 1.25 * 1.25 * 1.25].map(
    (m) => Math.round(parentFs * m * 10) / 10,
  );

  return (
    <VisualizerShell
      title="CSS units"
      subtitle="px, em, rem, %, vw - drag the sliders and watch which bars move (and which don't)."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-2">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title={`Same "8 units" - five different realities (container = ${viewport}px)`}>
            <div className="space-y-3 p-4" style={{ width: '100%' }}>
              {bars.map((b) => (
                <div key={b.unit}>
                  <div className="mb-1 flex items-baseline justify-between font-mono text-[12px]">
                    <span className="font-semibold">{b.unit}</span>
                    <span className="text-[hsl(var(--subtle-foreground))]">
                      {b.note} = <span className="text-[hsl(var(--foreground))]">{Math.round(b.px)}px</span>
                    </span>
                  </div>
                  <div className="h-6 rounded bg-[hsl(var(--surface-muted))]">
                    <div
                      className={cn(
                        'h-full rounded transition-all duration-300',
                        b.tone === 'neutral' && 'bg-[hsl(var(--muted-foreground)/0.5)]',
                        b.tone === 'warning' && 'bg-[hsl(var(--warning)/0.7)]',
                        b.tone === 'primary' && 'bg-[hsl(var(--primary)/0.7)]',
                        b.tone === 'success' && 'bg-[hsl(var(--success)/0.7)]',
                        b.tone === 'danger' && 'bg-[hsl(var(--danger)/0.7)]',
                      )}
                      style={{ width: Math.min(b.px, viewport) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="The em compounding trap - nested lists at font-size: 1.25em">
            <div className="p-4">
              <div className="rounded-md border border-[hsl(var(--border-soft))] p-3">
                {compound.map((px, depth) => (
                  <div
                    key={depth}
                    className="transition-all duration-300"
                    style={{ paddingLeft: depth * 18, fontSize: Math.min(px, 40) }}
                  >
                    <span className="text-[hsl(var(--warning))]">▸</span> level {depth}:{' '}
                    <span className="font-mono">{px}px</span>
                    {depth === 3 && (
                      <span className="ml-2 font-mono text-[11px] text-[hsl(var(--danger))]">
                        ← compounds every level!
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[12px] text-[hsl(var(--muted-foreground))]">
                Each nested level multiplies its PARENT: 1.25 × 1.25 × 1.25… With rem, every level
                would be identical. This is the core em-vs-rem interview point.
              </p>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Controls">
            <div className="space-y-4 p-4">
              {[
                { label: 'Root font-size (html) - affects rem', value: rootFs, set: setRootFs, min: 10, max: 28, suffix: 'px' },
                { label: 'Parent font-size - affects em', value: parentFs, set: setParentFs, min: 10, max: 28, suffix: 'px' },
                { label: 'Container / viewport width - affects % and vw', value: viewport, set: setViewport, min: 280, max: 640, suffix: 'px' },
              ].map((c) => (
                <div key={c.label}>
                  <div className="mb-1 flex items-center justify-between text-[12px]">
                    <span>{c.label}</span>
                    <span className="font-mono text-[hsl(var(--primary))]">
                      {c.value}
                      {c.suffix}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    value={c.value}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="w-full accent-[hsl(var(--primary))]"
                  />
                </div>
              ))}
              <p className="text-[11px] leading-relaxed text-[hsl(var(--subtle-foreground))]">
                Try it: drag "root font-size" - only the <span className="font-mono">rem</span> bar moves.
                Drag "parent font-size" - only <span className="font-mono">em</span> moves (and the
                nested list compounds). px never moves.
              </p>
            </div>
          </Panel>
          <InterviewAnswer text="px is absolute; em resolves against the element's (inherited) font-size, so nested em values compound multiplicatively; rem always resolves against the root font-size, making it predictable for sizing and respectful of user font-size settings (key for accessibility - users who bump their browser font get a proportionally larger UI). % is relative to the parent's corresponding dimension, vw/vh to the viewport, and ch to the '0' glyph width. Practical defaults: rem for font sizes and spacing scale, em for things that should scale with local text (icon padding), % / modern viewport units for layout." />
        </div>
      </div>
    </VisualizerShell>
  );
}
