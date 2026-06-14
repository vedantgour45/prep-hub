import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
} from './_shared';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type Strategy = 'no-store' | 'max-age' | 'etag' | 'swr' | 'immutable';
type Outcome = 'network' | 'cache-fresh' | 'cache-revalidate' | 'cache-stale-bg';
interface Frame {
  request: number;
  outcome: Outcome;
  responseSize: 'full' | '304';
  caption: string;
}

const STRATEGIES: Record<
  Strategy,
  { label: string; header: string; description: string; build: () => Frame[] }
> = {
  'no-store': {
    label: 'no-store',
    header: 'Cache-Control: no-store',
    description: 'Never cache. Every request goes to origin.',
    build: () => [
      { request: 1, outcome: 'network', responseSize: 'full', caption: 'Request #1 → full network round-trip. Nothing cached.' },
      { request: 2, outcome: 'network', responseSize: 'full', caption: 'Request #2 → another full round-trip. Slow on every visit.' },
    ],
  },
  'max-age': {
    label: 'max-age=60',
    header: 'Cache-Control: max-age=60',
    description: 'Cache for 60s. Reuse without asking the origin.',
    build: () => [
      { request: 1, outcome: 'network', responseSize: 'full', caption: 'Request #1 → network. Response cached with TTL 60s.' },
      { request: 2, outcome: 'cache-fresh', responseSize: 'full', caption: 'Request #2 (within 60s) → served instantly from cache.' },
      { request: 3, outcome: 'network', responseSize: 'full', caption: 'Request #3 (after 60s) → cache expired, back to network.' },
    ],
  },
  etag: {
    label: 'ETag + max-age',
    header: 'Cache-Control: max-age=0\nETag: "abc123"',
    description: 'Revalidate every time, but skip the body when unchanged.',
    build: () => [
      { request: 1, outcome: 'network', responseSize: 'full', caption: 'Request #1 → full response. ETag stored.' },
      { request: 2, outcome: 'cache-revalidate', responseSize: '304', caption: 'Request #2 → If-None-Match. Server matches ETag → 304 (no body).' },
      { request: 3, outcome: 'cache-revalidate', responseSize: '304', caption: 'Request #3 → still matches. Bandwidth saved every time.' },
    ],
  },
  swr: {
    label: 'stale-while-revalidate',
    header: 'Cache-Control: max-age=60, stale-while-revalidate=300',
    description: 'Serve stale immediately, refresh in the background.',
    build: () => [
      { request: 1, outcome: 'network', responseSize: 'full', caption: 'Request #1 → network. Cached for 60s fresh + 300s stale window.' },
      { request: 2, outcome: 'cache-fresh', responseSize: 'full', caption: 'Request #2 (within 60s) → instant cache hit.' },
      { request: 3, outcome: 'cache-stale-bg', responseSize: 'full', caption: 'Request #3 (after 60s, within stale window) → instant cache + background refresh.' },
      { request: 4, outcome: 'cache-fresh', responseSize: 'full', caption: 'Request #4 → background refresh succeeded earlier. New 60s fresh window.' },
    ],
  },
  immutable: {
    label: 'immutable',
    header: 'Cache-Control: public, max-age=31536000, immutable',
    description: 'Hashed asset. Browser never revalidates for a year.',
    build: () => [
      { request: 1, outcome: 'network', responseSize: 'full', caption: 'Request #1 → network. Response cached for a year.' },
      { request: 2, outcome: 'cache-fresh', responseSize: 'full', caption: 'Request #2 → instant cache hit. Browser doesn\'t even check.' },
      { request: 3, outcome: 'cache-fresh', responseSize: 'full', caption: 'Request #3, week later → still instant. Hash in URL guarantees fresh content on deploy.' },
    ],
  },
};

export function CachingVisualizer() {
  const [strategy, setStrategy] = useState<Strategy>('swr');
  const timeline = useMemo(() => STRATEGIES[strategy].build(), [strategy]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="HTTP caching"
      subtitle="Compare Cache-Control directives. Watch which requests hit the network vs the cache."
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
        <div className="lg:col-span-4">
          <Panel title="Strategy">
            <div className="p-2">
              {(Object.keys(STRATEGIES) as Strategy[]).map((s) => (
                <button
                  key={s}
                  onClick={() => { setStrategy(s); setStep(0); setPlaying(false); }}
                  className={cn(
                    'w-full text-left p-3 rounded-md border mb-1.5 transition-colors',
                    strategy === s
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                      : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                  )}
                >
                  <p className={cn('font-medium text-[13px]', strategy === s && 'text-[hsl(var(--primary))]')}>
                    {STRATEGIES[s].label}
                  </p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                    {STRATEGIES[s].description}
                  </p>
                </button>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-8 flex flex-col gap-4">
          <Panel title="Response header">
            <pre className="p-4 font-mono text-[12.5px] leading-relaxed bg-[hsl(var(--surface-muted))]">
              {STRATEGIES[strategy].header}
            </pre>
          </Panel>

          <Panel title="Request log">
            <div className="p-4 space-y-2">
              {timeline.map((f, i) => {
                const isPast = i <= step;
                if (!isPast) return null;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      'flex items-center gap-3 p-3 rounded-md border',
                      f.outcome === 'network' && 'bg-[hsl(var(--danger)/0.1)] border-[hsl(var(--danger)/0.35)]',
                      f.outcome === 'cache-fresh' && 'bg-[hsl(var(--success)/0.1)] border-[hsl(var(--success)/0.35)]',
                      f.outcome === 'cache-revalidate' && 'bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.35)]',
                      f.outcome === 'cache-stale-bg' && 'bg-[hsl(var(--primary)/0.1)] border-[hsl(var(--primary)/0.35)]',
                    )}
                  >
                    <span className="w-6 h-6 rounded-md bg-[hsl(var(--surface))] border border-[hsl(var(--border))] grid place-items-center text-[11px] font-mono">
                      #{f.request}
                    </span>
                    <span className="text-[13px] font-medium flex-1">
                      {f.outcome === 'network' && 'Network - full fetch'}
                      {f.outcome === 'cache-fresh' && 'Cache hit (no network)'}
                      {f.outcome === 'cache-revalidate' && 'Conditional GET → 304'}
                      {f.outcome === 'cache-stale-bg' && 'Cache hit + background refresh'}
                    </span>
                    <span className="text-[11px] font-mono text-[hsl(var(--muted-foreground))]">
                      {f.responseSize === 'full' ? 'full body' : '304 (no body)'}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS.caching} />
        </div>
      </div>
    </VisualizerShell>
  );
}
