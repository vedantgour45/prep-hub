import { useEffect, useRef, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

const EASINGS = [
  { id: 'linear', css: 'linear' },
  { id: 'ease', css: 'ease' },
  { id: 'ease-in', css: 'ease-in' },
  { id: 'ease-out', css: 'ease-out' },
  { id: 'ease-in-out', css: 'ease-in-out' },
  { id: 'overshoot', css: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { id: 'steps(5)', css: 'steps(5, end)' },
];

export function CSSAnimationsVisualizer() {
  const [easing, setEasing] = useState(EASINGS[1]);
  const [run, setRun] = useState(false);
  const [jankDemo, setJankDemo] = useState(false);
  const [jankX, setJankX] = useState(0);
  const dirRef = useRef(1);

  // Simulated "layout-property animation on a busy main thread": a low-FPS
  // JS interval stepping `left`, vs the compositor-driven transform below.
  useEffect(() => {
    if (!jankDemo) return;
    const id = setInterval(() => {
      setJankX((x) => {
        let next = x + dirRef.current * 34;
        if (next >= 240) {
          next = 240;
          dirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          dirRef.current = 1;
        }
        return next;
      });
    }, 84);
    return () => clearInterval(id);
  }, [jankDemo]);

  return (
    <VisualizerShell
      title="Transitions & animations"
      subtitle="Easing curves you can feel - and why transform glides while `left` stutters."
      actions={
        <button
          onClick={() => setRun((r) => !r)}
          className="h-9 rounded-md bg-[hsl(var(--primary))] px-4 text-sm font-medium text-[hsl(var(--primary-foreground))] focus-ring"
        >
          {run ? '◀ Reset' : '▶ Play'}
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-2">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Easing playground - same distance, same duration, different feel">
            <div className="space-y-3 p-4">
              {EASINGS.map((e) => (
                <div key={e.id}>
                  <div className="mb-1 flex items-baseline justify-between font-mono text-[11px]">
                    <button
                      onClick={() => setEasing(e)}
                      className={cn(
                        'rounded px-1.5 py-0.5 transition-colors focus-ring',
                        easing.id === e.id
                          ? 'bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))]'
                          : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
                      )}
                    >
                      {e.id}
                    </button>
                    <span className="text-[hsl(var(--subtle-foreground))]">{e.css}</span>
                  </div>
                  <div className="relative h-7 rounded bg-[hsl(var(--surface-muted))]">
                    <div
                      className="absolute top-1 h-5 w-5 rounded-full bg-[hsl(var(--primary))]"
                      style={{
                        transition: `transform 1.4s ${e.css}`,
                        transform: run
                          ? 'translateX(min(420px, 60vw))'
                          : 'translateX(4px)',
                      }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-[hsl(var(--subtle-foreground))]">
                ease-out (fast start, gentle landing) feels best for enter animations; ease-in for exits;
                the overshoot bezier (y &gt; 1) gives playful bounce; steps() is how sprite animations work.
              </p>
            </div>
          </Panel>

          <Panel title="Compositor vs main thread">
            <div className="space-y-4 p-4">
              <div>
                <p className="mb-1 font-mono text-[11px] text-[hsl(var(--success))]">
                  transform: translateX - compositor thread, buttery
                </p>
                <div className="relative h-8 rounded bg-[hsl(var(--surface-muted))]">
                  <div
                    className="absolute top-1 h-6 w-6 rounded-md bg-[hsl(var(--success))]"
                    style={
                      jankDemo
                        ? { animation: 'vis-slide 1.4s ease-in-out infinite alternate' }
                        : { transform: 'translateX(0)' }
                    }
                  />
                </div>
              </div>
              <div>
                <p className="mb-1 font-mono text-[11px] text-[hsl(var(--danger))]">
                  left: …px driven from a busy main thread (~12fps) - stutters
                </p>
                <div className="relative h-8 rounded bg-[hsl(var(--surface-muted))]">
                  <div
                    className="absolute top-1 h-6 w-6 rounded-md bg-[hsl(var(--danger))]"
                    style={{ left: jankX }}
                  />
                </div>
              </div>
              <button
                onClick={() => setJankDemo((j) => !j)}
                className={cn(
                  'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
                  jankDemo
                    ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                    : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
                )}
              >
                {jankDemo ? 'Stop comparison' : 'Run comparison'}
              </button>
              <style>{`@keyframes vis-slide { from { transform: translateX(0); } to { transform: translateX(240px); } }`}</style>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Why the difference">
            <div className="p-4 text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">
              <p>
                <span className="font-mono text-[hsl(var(--success))]">transform</span> and{' '}
                <span className="font-mono text-[hsl(var(--success))]">opacity</span> can be animated
                entirely on the <strong className="text-[hsl(var(--foreground))]">compositor thread</strong> - the
                element is promoted to its own layer and just slides, even while JS is busy.
              </p>
              <p className="mt-2">
                <span className="font-mono text-[hsl(var(--danger))]">left / top / width / height</span>{' '}
                change layout: every frame must run on the main thread through{' '}
                <em>style → layout → paint</em>. If the main thread is busy, frames drop - the red box you
                see stuttering above.
              </p>
            </div>
          </Panel>
          <InterviewAnswer text="Transitions animate between two states when a property changes; @keyframes animations run multi-step sequences with iteration control. Performance rule: animate only transform and opacity - they run on the compositor thread and stay smooth even when the main thread is busy - while layout properties (left, width, margin) force style/layout/paint every frame on the main thread and jank under load. Easing shapes perceived quality: ease-out for entrances, ease-in for exits, custom cubic-bezier for character. Respect prefers-reduced-motion for accessibility." />
        </div>
      </div>
    </VisualizerShell>
  );
}
