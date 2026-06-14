import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { Actor, FlowBoard, FlowItem, FlowZone, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

const CANDIDATES = [
  { id: 'c400', name: 'hero-400w.jpg', width: 400 },
  { id: 'c800', name: 'hero-800w.jpg', width: 800 },
  { id: 'c1600', name: 'hero-1600w.jpg', width: 1600 },
];

export function ResponsiveImagesVisualizer() {
  const [viewport, setViewport] = useState(900);
  const [dpr, setDpr] = useState(1);

  // sizes="(max-width: 600px) 100vw, 50vw"
  const slotVw = viewport <= 600 ? 100 : 50;
  const slotPx = Math.round((viewport * slotVw) / 100);
  const neededPx = slotPx * dpr;
  const chosen =
    CANDIDATES.find((c) => c.width >= neededPx) ?? CANDIDATES[CANDIDATES.length - 1];

  return (
    <VisualizerShell
      title="Responsive images"
      subtitle="srcset offers candidates; sizes describes the slot; the browser does the math and picks one."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-2">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="The markup">
            <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.7] text-[hsl(var(--foreground))]">
              <code>{`<img\n  srcset="hero-400w.jpg 400w,\n          hero-800w.jpg 800w,\n          hero-1600w.jpg 1600w"\n  sizes="(max-width: 600px) 100vw,\n         50vw"\n  src="hero-800w.jpg" alt="…" />`}</code>
            </pre>
          </Panel>

          <Panel title="Browser selection - live">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Browser picker" active />
              </div>
              <FlowZone title="srcset candidates" direction="row" minH="min-h-[52px]" empty="-">
                {CANDIDATES.filter((c) => c.id !== chosen.id).map((c) => (
                  <FlowItem key={c.id} id={c.id} tone="neutral">
                    {c.name} ({c.width}w)
                  </FlowItem>
                ))}
              </FlowZone>
              <div className="my-3 rounded-md border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-muted)/0.5)] p-3 font-mono text-[12px] leading-[1.9]">
                <p>
                  sizes → slot = {slotVw}vw of {viewport}px ={' '}
                  <span className="text-[hsl(var(--primary))]">{slotPx}px</span>
                </p>
                <p>
                  × DPR {dpr} = needs{' '}
                  <span className="text-[hsl(var(--warning))]">{neededPx} device px</span>
                </p>
                <p>
                  → smallest candidate ≥ {neededPx}:{' '}
                  <span className="text-[hsl(var(--success))]">{chosen.name}</span>
                </p>
              </div>
              <FlowZone title="Chosen - travels into the page slot" direction="row" minH="min-h-[52px]" highlight empty="·">
                <FlowItem key={chosen.id} id={chosen.id} tone="success">
                  {chosen.name} ✓ downloaded
                </FlowItem>
              </FlowZone>
              <div className="mt-3 rounded-md border border-dashed border-[hsl(var(--border))] p-3">
                <div
                  className="grid place-items-center rounded bg-[hsl(var(--primary)/0.12)] font-mono text-[11px] text-[hsl(var(--primary))] transition-all duration-300"
                  style={{ width: `${slotVw}%`, height: 56 }}
                >
                  img slot · {slotPx}px wide
                </div>
              </div>
            </FlowBoard>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Controls">
            <div className="space-y-4 p-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-[12px]">
                  <span>Viewport width</span>
                  <span className="font-mono text-[hsl(var(--primary))]">{viewport}px</span>
                </div>
                <input
                  type="range"
                  min={320}
                  max={1600}
                  step={10}
                  value={viewport}
                  onChange={(e) => setViewport(Number(e.target.value))}
                  className="w-full accent-[hsl(var(--primary))]"
                />
                <p className="mt-1 font-mono text-[11px] text-[hsl(var(--subtle-foreground))]">
                  {viewport <= 600 ? '≤600px → sizes picks 100vw' : '>600px → sizes picks 50vw'}
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-[12px]">Device pixel ratio</p>
                <div className="flex gap-2">
                  {[1, 2, 3].map((d) => (
                    <button
                      key={d}
                      onClick={() => setDpr(d)}
                      className={cn(
                        'h-9 flex-1 rounded-md border font-mono text-[13px] transition-colors focus-ring',
                        dpr === d
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]'
                          : 'border-[hsl(var(--border))] bg-[hsl(var(--surface))]',
                      )}
                    >
                      {d}x
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-[hsl(var(--subtle-foreground))]">
                  A 2x phone needs twice the pixels for the same CSS width - watch the pick jump up.
                </p>
              </div>
              <div className="rounded-md border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-muted)/0.5)] p-3 text-[12px] leading-relaxed text-[hsl(var(--muted-foreground))]">
                <p className="font-medium text-[hsl(var(--foreground))]">srcset vs &lt;picture&gt;</p>
                <p className="mt-1">
                  srcset = SAME image, different resolutions (browser optimizes). &lt;picture&gt; +
                  media = DIFFERENT images per breakpoint (art direction: a tight portrait crop on
                  mobile, wide landscape on desktop) - you dictate, browser obeys.
                </p>
              </div>
            </div>
          </Panel>
          <InterviewAnswer text="srcset lists width-described candidates and sizes tells the browser how wide the slot will render (it can't know before layout); the browser computes slot-width × DPR and downloads the smallest sufficient candidate - resolution switching. The <picture> element with media queries is for art direction: serving differently-cropped images per breakpoint, where the author decides. Pair with loading=lazy for offscreen images and explicit width/height (or aspect-ratio) to prevent layout shift." />
        </div>
      </div>
    </VisualizerShell>
  );
}
