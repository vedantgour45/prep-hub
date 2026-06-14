import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

type Breaker = 'none' | 'flex' | 'overflow' | 'gap';

export function MarginCollapseVisualizer() {
  const [marginBottom, setMarginBottom] = useState(32);
  const [marginTop, setMarginTop] = useState(20);
  const [breaker, setBreaker] = useState<Breaker>('none');

  const collapsed = breaker === 'none';
  const gap = collapsed ? Math.max(marginBottom, marginTop) : marginBottom + marginTop;

  const BREAKERS: { id: Breaker; label: string; why: string }[] = [
    { id: 'none', label: 'Plain block flow', why: 'Adjacent siblings in normal flow → margins COLLAPSE to max(a, b).' },
    { id: 'flex', label: 'display: flex on parent', why: 'Flex items never collapse margins - flex formatting context.' },
    { id: 'overflow', label: 'overflow: hidden wrapper', why: 'A new Block Formatting Context contains its margins.' },
    { id: 'gap', label: 'Use gap instead', why: 'Modern answer: flex/grid gap - no margins, no collapsing rules to memorize.' },
  ];

  return (
    <VisualizerShell
      title="Margin collapsing"
      subtitle="32px + 20px = 32px?! Vertical margins between blocks collapse to the larger one - until a BFC breaks the spell."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-2">
        <div className="lg:col-span-7">
          <Panel title="Live demo - the gap is measured for real">
            <div className="p-6">
              <div
                className={cn(
                  'rounded-md border border-dashed border-[hsl(var(--border))] p-4 transition-all',
                  breaker === 'flex' && 'flex flex-col',
                  breaker === 'gap' && 'flex flex-col',
                )}
                style={breaker === 'gap' ? { gap: marginBottom + marginTop } : undefined}
              >
                <div
                  className="rounded-md bg-[hsl(var(--primary)/0.15)] border border-[hsl(var(--primary)/0.4)] px-4 py-3 text-sm font-medium transition-all"
                  style={{ marginBottom: breaker === 'gap' ? 0 : marginBottom }}
                >
                  Box A · margin-bottom: {breaker === 'gap' ? '-' : `${marginBottom}px`}
                </div>
                {breaker === 'overflow' ? (
                  <div style={{ overflow: 'hidden' }}>
                    <div
                      className="rounded-md bg-[hsl(var(--success)/0.15)] border border-[hsl(var(--success)/0.4)] px-4 py-3 text-sm font-medium transition-all"
                      style={{ marginTop }}
                    >
                      Box B · margin-top: {marginTop}px (inside a BFC)
                    </div>
                  </div>
                ) : (
                  <div
                    className="rounded-md bg-[hsl(var(--success)/0.15)] border border-[hsl(var(--success)/0.4)] px-4 py-3 text-sm font-medium transition-all"
                    style={{ marginTop: breaker === 'gap' ? 0 : marginTop }}
                  >
                    Box B · margin-top: {breaker === 'gap' ? '-' : `${marginTop}px`}
                  </div>
                )}
              </div>

              <div
                className={cn(
                  'mt-4 rounded-md border px-4 py-3 font-mono text-[13px] transition-colors',
                  collapsed
                    ? 'border-[hsl(var(--warning)/0.45)] bg-[hsl(var(--warning)/0.08)] text-[hsl(var(--warning))]'
                    : 'border-[hsl(var(--success)/0.45)] bg-[hsl(var(--success)/0.08)] text-[hsl(var(--success))]',
                )}
              >
                actual gap ={' '}
                {collapsed
                  ? `max(${marginBottom}, ${marginTop}) = ${gap}px - COLLAPSED, not ${marginBottom + marginTop}px!`
                  : `${marginBottom} + ${marginTop} = ${gap}px - margins respected`}
              </div>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Controls">
            <div className="space-y-4 p-4">
              <div>
                <div className="mb-1 flex items-center justify-between font-mono text-[12px]">
                  <span>Box A margin-bottom</span>
                  <span className="text-[hsl(var(--primary))]">{marginBottom}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={marginBottom}
                  onChange={(e) => setMarginBottom(Number(e.target.value))}
                  className="w-full accent-[hsl(var(--primary))]"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between font-mono text-[12px]">
                  <span>Box B margin-top</span>
                  <span className="text-[hsl(var(--success))]">{marginTop}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={marginTop}
                  onChange={(e) => setMarginTop(Number(e.target.value))}
                  className="w-full accent-[hsl(var(--success))]"
                />
              </div>
              <div className="space-y-1.5">
                {BREAKERS.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setBreaker(b.id)}
                    className={cn(
                      'w-full rounded-md border px-3 py-2 text-left text-[13px] transition-colors focus-ring',
                      breaker === b.id
                        ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                        : 'border-[hsl(var(--border))] bg-[hsl(var(--surface))] hover:border-[hsl(var(--primary)/0.4)]',
                    )}
                  >
                    <span className="font-medium">{b.label}</span>
                    <span className="mt-0.5 block text-[11px] text-[hsl(var(--muted-foreground))]">{b.why}</span>
                  </button>
                ))}
              </div>
            </div>
          </Panel>
          <InterviewAnswer text="Vertical margins of adjacent block-level siblings in normal flow collapse to the LARGER of the two (not the sum); a parent and its first/last child can also collapse through each other when nothing separates them. Collapsing stops when a different formatting context is involved: flex/grid items never collapse, and a new Block Formatting Context (overflow other than visible, display: flow-root, floats) contains its margins; borders and padding also block parent-child collapse. The modern sidestep: space siblings with flex/grid gap instead of margins." />
        </div>
      </div>
    </VisualizerShell>
  );
}
