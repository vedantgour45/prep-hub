import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
} from './_shared';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type Chunk = { id: string; html: string; arrived: boolean; loading?: boolean };
interface Frame {
  chunks: Chunk[];
  ttfb: number | null;
  fcp: number | null;
  fullyLoaded: number | null;
  caption: string;
}

const ALL_CHUNKS: Omit<Chunk, 'arrived'>[] = [
  { id: 'shell', html: '<header>Site shell · Logo · Nav</header>' },
  { id: 'hero', html: '<section>Hero (no data - instant)</section>' },
  { id: 'feed', html: '<section><Suspense fallback="Loading feed…"/></section>' },
  { id: 'comments', html: '<section><Suspense fallback="Loading comments…"/></section>' },
  { id: 'feed-data', html: '<section>Feed loaded · 12 posts</section>' },
  { id: 'comments-data', html: '<section>Comments loaded · 34 messages</section>' },
];

function buildTimeline(): Frame[] {
  return [
    { chunks: ALL_CHUNKS.map((c) => ({ ...c, arrived: false })), ttfb: null, fcp: null, fullyLoaded: null, caption: 'Request hits the Node server. With streaming SSR, we don\'t wait to finish - we start sending bytes ASAP.' },
    {
      chunks: ALL_CHUNKS.map((c) => ({ ...c, arrived: c.id === 'shell' })),
      ttfb: 60,
      fcp: null,
      fullyLoaded: null,
      caption: 'TTFB: 60ms. The shell streams first. Browser starts parsing it before the rest is ready.',
    },
    {
      chunks: ALL_CHUNKS.map((c) => ({
        ...c,
        arrived: ['shell', 'hero'].includes(c.id),
      })),
      ttfb: 60,
      fcp: 90,
      fullyLoaded: null,
      caption: 'FCP: 90ms. Hero (no async data) flushed next. User already sees content.',
    },
    {
      chunks: ALL_CHUNKS.map((c) => ({
        ...c,
        arrived: ['shell', 'hero', 'feed', 'comments'].includes(c.id),
        loading: c.id === 'feed' || c.id === 'comments',
      })),
      ttfb: 60,
      fcp: 90,
      fullyLoaded: null,
      caption: 'Slow sections emit their <Suspense fallback> markup. Loading skeletons render - better than a blank page.',
    },
    {
      chunks: ALL_CHUNKS.map((c) => ({
        ...c,
        arrived: ['shell', 'hero', 'feed-data', 'comments'].includes(c.id),
        loading: c.id === 'comments',
      })),
      ttfb: 60,
      fcp: 90,
      fullyLoaded: null,
      caption: 'Feed query finishes (300ms). React streams the resolved chunk. Skeleton swapped in place via inline script.',
    },
    {
      chunks: ALL_CHUNKS.map((c) => ({
        ...c,
        arrived: ['shell', 'hero', 'feed-data', 'comments-data'].includes(c.id),
      })),
      ttfb: 60,
      fcp: 90,
      fullyLoaded: 700,
      caption: 'Comments resolve at 700ms. Stream closes. Page is fully done - but user has been able to read since 90ms.',
    },
  ];
}

export function StreamingSSRVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Streaming SSR"
      subtitle="Server flushes HTML in chunks as parts of the tree become ready. Fast parts render first; slow parts stream later."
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <Panel title="HTML the browser has received">
            <div className="p-4 space-y-2 min-h-[280px] bg-[hsl(var(--surface-muted))]">
              <AnimatePresence initial={false}>
                {frame.chunks
                  .filter((c) => c.arrived)
                  .map((c) => (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className={cn(
                        'p-3 rounded-md border font-mono text-[12.5px]',
                        c.loading
                          ? 'bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.35)]'
                          : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
                      )}
                    >
                      {c.html}
                    </motion.div>
                  ))}
              </AnimatePresence>
              {!frame.chunks.some((c) => c.arrived) && (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">No bytes received yet.</p>
              )}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Metrics">
            <div className="p-4 grid grid-cols-3 gap-3 text-center">
              <Metric label="TTFB" value={frame.ttfb} unit="ms" />
              <Metric label="FCP" value={frame.fcp} unit="ms" />
              <Metric label="Fully loaded" value={frame.fullyLoaded} unit="ms" />
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Streaming SSR sends HTML in chunks as parts of the tree are ready, instead of waiting to finish rendering everything. Combined with Suspense, slow data sections render a fallback first and stream their resolved markup later. Result: lower TTFB and faster First Contentful Paint without blocking on slow APIs. Next.js App Router and React 18's renderToPipeableStream make this the default for new apps." />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Metric({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">{label}</p>
      <motion.p
        key={String(value)}
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        className="mt-1 font-mono text-base"
      >
        {value !== null ? `${value}${unit}` : '-'}
      </motion.p>
    </div>
  );
}
