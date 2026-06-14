import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

export function ZIndexVisualizer() {
  const [trapInContext, setTrapInContext] = useState(true);
  const [innerZ, setInnerZ] = useState(9999);

  const aWins = !trapInContext;
  const explanation = trapInContext
    ? 'Card B is inside a parent with opacity:0.99 - that creates a stacking context. No matter how high innerZ goes, it can\'t escape the parent\'s position in the outer context.'
    : 'Card B\'s parent has no stacking context. innerZ now competes directly against Card A. Whichever has the higher z-index wins.';

  return (
    <VisualizerShell
      title="Z-index & stacking contexts"
      subtitle="A z-index of 9999 isn't enough if you're trapped in a stacking context."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Panel title="Preview">
            <div className="p-8 bg-[hsl(var(--surface-muted))] relative min-h-[320px]">
              {/* Card A - top-level, z-index 5 */}
              <div
                className={cn(
                  'absolute',
                  'bg-emerald-500 text-white p-4 rounded-md shadow-lg',
                  'w-44',
                )}
                style={{ left: 40, top: 80, zIndex: 5 }}
              >
                <p className="font-medium text-sm">Card A</p>
                <p className="text-xs opacity-90">z-index: 5 (top level)</p>
              </div>

              {/* Parent that optionally creates a stacking context */}
              <div
                className="absolute"
                style={{
                  left: 140,
                  top: 130,
                  opacity: trapInContext ? 0.99 : 1,
                }}
              >
                <div
                  className={cn(
                    'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] p-4 rounded-md shadow-lg',
                    'w-44',
                  )}
                  style={{ position: 'relative', zIndex: innerZ }}
                >
                  <p className="font-medium text-sm">Card B</p>
                  <p className="text-xs opacity-90">z-index: {innerZ}</p>
                </div>
              </div>

              {/* Winner indicator */}
              <div className="absolute bottom-4 right-4 surface px-3 py-1.5 text-xs">
                On top: <span className="font-semibold text-[hsl(var(--primary))]">
                  Card {aWins ? 'A' : 'B'}
                </span>
              </div>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Controls">
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-medium">Parent creates stacking context</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">
                    via opacity: 0.99 (any value &lt; 1 works)
                  </p>
                </div>
                <button
                  onClick={() => setTrapInContext((v) => !v)}
                  className={cn(
                    'h-7 w-12 rounded-full relative transition-colors',
                    trapInContext ? 'bg-[hsl(var(--primary))]' : 'bg-[hsl(var(--surface-muted))]',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform',
                      trapInContext ? 'translate-x-6' : 'translate-x-0.5',
                    )}
                  />
                </button>
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-1">
                  <span className="text-[13px] font-medium">Card B z-index</span>
                  <span className="text-xs font-mono text-[hsl(var(--muted-foreground))]">
                    {innerZ}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={9999}
                  value={innerZ}
                  onChange={(e) => setInnerZ(Number(e.target.value))}
                  className="w-full accent-[hsl(var(--primary))]"
                />
              </div>
            </div>
          </Panel>

          <Caption step={(trapInContext ? 1 : 0) + innerZ} text={explanation} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['z-index']} />
        </div>
      </div>
    </VisualizerShell>
  );
}
