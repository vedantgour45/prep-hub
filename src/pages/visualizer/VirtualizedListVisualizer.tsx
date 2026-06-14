import { useMemo, useRef, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

const TOTAL_ROWS = 10000;
const ROW_HEIGHT = 36;
const VIEWPORT_HEIGHT = 400;
const OVERSCAN = 3;
// "Render all" mode is capped so the tab survives the comparison.
const RENDER_ALL_CAP = 2000;

interface RowData {
  id: number;
  label: string;
}

const ROWS: RowData[] = Array.from({ length: TOTAL_ROWS }, (_, i) => ({
  id: i,
  label: `Row #${i + 1} - item ${String(i + 1).padStart(5, '0')}`,
}));

export function VirtualizedListVisualizer() {
  const [windowed, setWindowed] = useState(true);
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(TOTAL_ROWS, startIndex + visibleCount);

  const visibleRows = useMemo(
    () => ROWS.slice(startIndex, endIndex),
    [startIndex, endIndex],
  );

  const renderedCount = windowed ? visibleRows.length : RENDER_ALL_CAP;

  return (
    <VisualizerShell
      title="Virtualized lists"
      subtitle="Scroll 10,000 rows while only ~15 DOM nodes exist. The spacer div fakes the height; translateY fakes the position."
      actions={
        <div className="flex gap-2">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              onClick={() => {
                setWindowed(v);
                setScrollTop(0);
                containerRef.current?.scrollTo({ top: 0 });
              }}
              className={cn(
                'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
                windowed === v
                  ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                  : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
              )}
            >
              {v ? 'Windowed' : `Render all (capped at ${RENDER_ALL_CAP})`}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <Panel title={`Scrollable list - ${TOTAL_ROWS.toLocaleString()} rows`}>
            <div
              ref={containerRef}
              onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
              className="overflow-y-auto"
              style={{ height: VIEWPORT_HEIGHT }}
            >
              {windowed ? (
                <div style={{ height: TOTAL_ROWS * ROW_HEIGHT, position: 'relative' }}>
                  {visibleRows.map((row) => (
                    <div
                      key={row.id}
                      className={cn(
                        'absolute left-0 right-0 flex items-center gap-3 border-b border-[hsl(var(--border-soft))] px-4 font-mono text-[12px]',
                        row.id % 2 === 0 && 'bg-[hsl(var(--surface-muted)/0.4)]',
                      )}
                      style={{
                        height: ROW_HEIGHT,
                        transform: `translateY(${row.id * ROW_HEIGHT}px)`,
                      }}
                    >
                      <span className="w-14 text-right text-[hsl(var(--subtle-foreground))]">
                        {row.id + 1}
                      </span>
                      <span>{row.label}</span>
                      <span className="ml-auto rounded border border-[hsl(var(--primary)/0.35)] bg-[hsl(var(--primary)/0.08)] px-1.5 text-[10px] text-[hsl(var(--primary))]">
                        recycled node
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  {ROWS.slice(0, RENDER_ALL_CAP).map((row) => (
                    <div
                      key={row.id}
                      className={cn(
                        'flex items-center gap-3 border-b border-[hsl(var(--border-soft))] px-4 font-mono text-[12px]',
                        row.id % 2 === 0 && 'bg-[hsl(var(--surface-muted)/0.4)]',
                      )}
                      style={{ height: ROW_HEIGHT }}
                    >
                      <span className="w-14 text-right text-[hsl(var(--subtle-foreground))]">
                        {row.id + 1}
                      </span>
                      <span>{row.label}</span>
                    </div>
                  ))}
                  <div className="p-4 text-center text-[12px] text-[hsl(var(--danger))]">
                    …stopped at {RENDER_ALL_CAP.toLocaleString()} rows so this tab survives.
                    Imagine 5× more.
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Live stats">
            <div className="grid grid-cols-2 gap-4 p-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
                  DOM nodes rendered
                </p>
                <p
                  className={cn(
                    'mt-1 font-mono text-2xl font-semibold',
                    renderedCount < 50 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--danger))]',
                  )}
                >
                  {renderedCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
                  Total rows
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold">
                  {TOTAL_ROWS.toLocaleString()}
                </p>
              </div>
              <div className="col-span-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
                  Visible window
                </p>
                <p className="mt-1 font-mono text-[13px]">
                  rows {startIndex + 1} – {endIndex}{' '}
                  <span className="text-[hsl(var(--subtle-foreground))]">
                    (scrollTop: {Math.round(scrollTop)}px)
                  </span>
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[hsl(var(--surface-muted))]">
                  <div
                    className="h-full rounded-full bg-[hsl(var(--primary))] transition-transform duration-75"
                    style={{
                      width: `${Math.max(1, (visibleCount / TOTAL_ROWS) * 100)}%`,
                      transform: `translateX(${(startIndex / TOTAL_ROWS) * 10000}%)`,
                    }}
                  />
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="The math">
            <div className="p-4 font-mono text-[12px] leading-[2] text-[hsl(var(--muted-foreground))]">
              <p>startIndex = ⌊scrollTop / rowHeight⌋ − overscan</p>
              <p className="text-[hsl(var(--primary))]">
                = ⌊{Math.round(scrollTop)} / {ROW_HEIGHT}⌋ − {OVERSCAN} = {startIndex}
              </p>
              <p className="mt-1">spacer height = rows × rowHeight = {(TOTAL_ROWS * ROW_HEIGHT).toLocaleString()}px</p>
              <p>each row: translateY(index × {ROW_HEIGHT}px)</p>
            </div>
          </Panel>

          <InterviewAnswer text="Windowing renders only the rows intersecting the viewport (plus a small overscan) inside a spacer div sized to the full list height, positioning each row with transform: translateY(index × rowHeight). On scroll you recompute the start index from scrollTop and recycle the same handful of DOM nodes, so 10,000 rows cost ~15 nodes - constant memory and layout work. Libraries like react-window and TanStack Virtual handle variable heights and horizontal lists; pair with infinite queries for endless feeds." />
        </div>
      </div>
    </VisualizerShell>
  );
}
