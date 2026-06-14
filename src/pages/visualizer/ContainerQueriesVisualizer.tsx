import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { Caption, InterviewAnswer, Panel } from './_shared';

export function ContainerQueriesVisualizer() {
  const [width, setWidth] = useState(420);

  const variant: 'compact' | 'medium' | 'wide' =
    width < 280 ? 'compact' : width < 480 ? 'medium' : 'wide';

  return (
    <VisualizerShell
      title="Container queries"
      subtitle="The card decides its own layout based on its container's width - not the viewport."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Panel title={`Container width: ${width}px → variant: ${variant}`}>
            <div className="p-6 bg-[hsl(var(--surface-muted))] min-h-[320px]">
              {/* Wrapping container with container-type */}
              <div
                style={{ width, containerType: 'inline-size' as const }}
                className="mx-auto bg-[hsl(var(--surface))] border border-[hsl(var(--border))] rounded-lg p-4 transition-all duration-150"
              >
                <Card />
              </div>
            </div>
            <div className="p-4 border-t border-[hsl(var(--border-soft))]">
              <div className="flex items-baseline justify-between mb-2">
                <label className="text-sm font-medium">Resize the container</label>
                <span className="font-mono text-xs text-[hsl(var(--muted-foreground))]">{width}px</span>
              </div>
              <input
                type="range"
                min={200}
                max={720}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="w-full accent-[hsl(var(--primary))]"
              />
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="CSS">
            <pre className="p-4 text-[12.5px] font-mono leading-relaxed">{`.wrap {
  container-type: inline-size;
  container-name: card;
}

.card {
  display: grid;
  grid-template-columns: 1fr;
  gap: .5rem;
}

@container card (min-width: 280px) {
  .card { grid-template-columns: 80px 1fr; }
}

@container card (min-width: 480px) {
  .card { grid-template-columns: 100px 1fr 120px; }
}`}</pre>
          </Panel>

          <Caption
            step={width}
            text={
              variant === 'compact'
                ? 'Below 280px - stack everything vertically.'
                : variant === 'medium'
                ? 'Above 280px - show avatar + body side by side.'
                : 'Above 480px - add the trailing action column.'
            }
          />

          <InterviewAnswer text="Container queries (@container) let an element respond to its container's size instead of the viewport. Declare with container-type: inline-size. The same component then re-flows correctly whether you drop it into a sidebar or a full-width hero. Replaces the awkward 'this card looks different per page' workaround. Pair with the cqi/cqw/cqh units for responsive sizing relative to the container." />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Card() {
  return (
    <>
      <style>{`
        .demo-card {
          display: grid;
          grid-template-columns: 1fr;
          gap: .5rem;
        }
        .demo-card .avatar {
          width: 80px;
          height: 80px;
          border-radius: 12px;
          background: hsl(var(--accent) / 0.4);
          grid-column: 1;
          flex-shrink: 0;
        }
        .demo-card .body {
          grid-column: 1;
        }
        .demo-card .body h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: hsl(var(--foreground));
        }
        .demo-card .body p {
          margin: 4px 0 0;
          color: hsl(var(--muted-foreground));
          font-size: 13px;
        }
        .demo-card .action {
          grid-column: 1;
          background: hsl(var(--accent));
          color: #fff;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 12px;
          text-align: center;
          align-self: center;
          justify-self: start;
        }

        @container card (min-width: 280px) {
          .demo-card { grid-template-columns: 80px 1fr; align-items: center; }
          .demo-card .avatar { grid-column: 1; grid-row: 1; }
          .demo-card .body { grid-column: 2; }
          .demo-card .action { grid-column: 2; }
        }

        @container card (min-width: 480px) {
          .demo-card { grid-template-columns: 80px 1fr auto; }
          .demo-card .action { grid-column: 3; justify-self: end; }
        }
      `}</style>
      <div className="demo-card" style={{ containerName: 'card' as const }}>
        <div className="avatar" />
        <div className="body">
          <h3>Ada Lovelace</h3>
          <p>Mathematician · 1815-1852</p>
        </div>
        <span className="action">Follow</span>
      </div>
    </>
  );
}
