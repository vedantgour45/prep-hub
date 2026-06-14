import { useEffect, useRef, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

interface RowState {
  id: number;
  loaded: boolean;
}

export function IntersectionObserverVisualizer() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<RowState[]>(() =>
    Array.from({ length: 30 }, (_, i) => ({ id: i, loaded: false })),
  );
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = Number((entry.target as HTMLElement).dataset.id);
            setRows((prev) =>
              prev.map((r) => (r.id === id && !r.loaded ? { ...r, loaded: true } : r)),
            );
            setLog((prev) =>
              prev.length > 6
                ? [...prev.slice(1), `Row ${id} entered viewport → load`]
                : [...prev, `Row ${id} entered viewport → load`],
            );
            io.unobserve(entry.target);
          }
        }
      },
      { root, rootMargin: '0px', threshold: 0.1 },
    );

    const els = root.querySelectorAll<HTMLDivElement>('[data-id]');
    els.forEach((el) => {
      if (!rows[Number(el.dataset.id)].loaded) io.observe(el);
    });

    return () => io.disconnect();
    // We deliberately observe once on mount; loaded rows get unobserved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => {
    setRows((prev) => prev.map((r) => ({ ...r, loaded: false })));
    setLog([]);
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
    // Re-attach observer
    setTimeout(() => {
      if (!scrollerRef.current) return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const id = Number((entry.target as HTMLElement).dataset.id);
              setRows((prev) =>
                prev.map((r) => (r.id === id && !r.loaded ? { ...r, loaded: true } : r)),
              );
              setLog((prev) => [...prev.slice(-6), `Row ${id} entered viewport → load`]);
              io.unobserve(entry.target);
            }
          }
        },
        { root: scrollerRef.current, threshold: 0.1 },
      );
      scrollerRef.current
        .querySelectorAll<HTMLDivElement>('[data-id]')
        .forEach((el) => io.observe(el));
    }, 0);
  };

  return (
    <VisualizerShell
      title="IntersectionObserver"
      subtitle="Scroll the panel. Each row loads only when it enters the viewport. No scroll listener required."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Panel title="Lazy list (scroll me)">
            <div
              ref={scrollerRef}
              className="h-[440px] overflow-y-auto p-3 space-y-2 bg-[hsl(var(--surface-muted))]"
            >
              {rows.map((r) => (
                <div
                  key={r.id}
                  data-id={r.id}
                  className={cn(
                    'rounded-md border p-4 transition-colors',
                    r.loaded
                      ? 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]'
                      : 'bg-[hsl(var(--surface-muted))] border-dashed border-[hsl(var(--border))]',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">Row {r.id}</p>
                    <span
                      className={cn(
                        'text-[10px] uppercase tracking-wider font-medium',
                        r.loaded ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--subtle-foreground))]',
                      )}
                    >
                      {r.loaded ? '✓ loaded' : 'placeholder'}
                    </span>
                  </div>
                  {r.loaded ? (
                    <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
                      Real content for row {r.id}. Image, comments, expensive widget - whatever was deferred.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-1.5">
                      <div className="h-2 bg-[hsl(var(--border))] rounded w-3/4" />
                      <div className="h-2 bg-[hsl(var(--border))] rounded w-1/2" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Observer log">
            <div className="p-4 min-h-[120px] font-mono text-[12.5px] space-y-1">
              {log.length === 0 ? (
                <p className="text-[hsl(var(--subtle-foreground))]">Scroll the list to start.</p>
              ) : (
                log.map((l, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    {l}
                  </motion.div>
                ))
              )}
            </div>
          </Panel>

          <Panel title="API">
            <pre className="p-4 text-[12px] font-mono leading-relaxed">{`const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        loadContent(e.target);
        io.unobserve(e.target);
      }
    }
  },
  { root, rootMargin: '200px', threshold: 0.1 }
);
io.observe(rowEl);`}</pre>
          </Panel>

          <button
            onClick={reset}
            className="self-start inline-flex items-center gap-2 h-9 px-3 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] text-sm"
          >
            Reset
          </button>

          <Caption
            step={rows.filter((r) => r.loaded).length}
            text={`${rows.filter((r) => r.loaded).length} / ${rows.length} rows loaded so far. The observer batches reports and runs off the scroll path - no jank.`}
          />
          <InterviewAnswer text="IntersectionObserver tells you when an element enters or leaves the viewport (or any scrolling ancestor you nominate as root). It batches reports via the browser scheduler, so unlike scroll listeners it doesn't run on every scroll tick. Use it for lazy images, infinite scroll sentinels, sticky-header toggles, ad impression tracking. Disconnect or unobserve when you're done." />
        </div>
      </div>
    </VisualizerShell>
  );
}
