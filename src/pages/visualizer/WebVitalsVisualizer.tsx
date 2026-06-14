import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import {
  Actor,
  Caption,
  FlowBoard,
  FlowItem,
  FlowZone,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type ActorId = 'network' | 'main' | 'user' | null;
type MetricId = 'fcp' | 'lcp' | 'cls' | 'inp';

interface PageState {
  header: boolean;
  hero: 'none' | 'pending' | 'loaded';
  article: boolean;
  ad: 'none' | 'reserved' | 'filled' | 'filled-reserved';
  shifted: boolean;
  clicked: boolean;
  busy: boolean;
}

interface Metric {
  id: MetricId;
  value: string;
  tone: FlowTone;
}

interface Frame {
  page: PageState;
  metrics: Metric[];
  caption: string;
  actor: ActorId;
}

interface Fixes {
  preloadHero: boolean;
  reserveAd: boolean;
  splitTask: boolean;
}

const METRIC_LABEL: Record<MetricId, string> = { fcp: 'FCP', lcp: 'LCP', cls: 'CLS', inp: 'INP' };

const BLANK: PageState = {
  header: false,
  hero: 'none',
  article: false,
  ad: 'none',
  shifted: false,
  clicked: false,
  busy: false,
};

function buildTimeline(fx: Fixes): Frame[] {
  const frames: Frame[] = [];
  let page = BLANK;
  let metrics: Metric[] = [];
  const push = (caption: string, actor: ActorId) => frames.push({ page, metrics, caption, actor });

  push('Press Step - the user navigates to the page.', null);
  push('Navigation start. HTML streams in; render-blocking CSS is still downloading, so nothing paints yet.', 'network');

  page = { ...page, header: true, article: true, hero: 'pending', ad: fx.reserveAd ? 'reserved' : 'none' };
  metrics = [{ id: 'fcp', value: '0.9s', tone: 'primary' }];
  push(
    fx.reserveAd
      ? 'CSS lands → first text paints → the FCP chip drops at 0.9s. The ad container reserved its 90px up front, so nothing below it can ever shift.'
      : 'CSS lands → first text paints → the FCP chip drops at 0.9s. The hero <img> box is sized, but its bytes are still on the network.',
    'main',
  );

  if (fx.preloadHero) {
    page = { ...page, hero: 'loaded' };
    metrics = [...metrics, { id: 'lcp', value: '1.9s', tone: 'success' }];
    push('<link rel="preload" as="image"> sent the hero request alongside the HTML, so it arrives EARLY. Largest element painted → LCP 1.9s (good: under 2.5s).', 'network');
  } else {
    push('The hero image is only discovered after CSS parses - its request leaves LATE and crawls back over the network.', 'network');
    page = { ...page, hero: 'loaded' };
    metrics = [...metrics, { id: 'lcp', value: '4.1s', tone: 'warning' }];
    push('The hero finally paints. It is the largest element in the viewport → LCP 4.1s (poor: target is under 2.5s).', 'main');
  }

  if (fx.reserveAd) {
    page = { ...page, ad: 'filled-reserved' };
    metrics = [...metrics, { id: 'cls', value: '0.00', tone: 'success' }];
    push('The ad iframe loads INTO the reserved slot - the article does not move a pixel. CLS 0.00 (good: under 0.1).', 'main');
  } else {
    page = { ...page, ad: 'filled', shifted: true };
    metrics = [...metrics, { id: 'cls', value: '0.24', tone: 'danger' }];
    push('The ad iframe INJECTS itself above the article - watch the article jump down mid-read. The shift is scored → CLS 0.24 (poor: target is under 0.1).', 'main');
    page = { ...page, shifted: false };
  }

  page = { ...page, clicked: true, busy: !fx.splitTask };
  push(
    fx.splitTask
      ? 'User taps "Read more". The 400ms analytics task was split into small chunks (scheduler.yield / setTimeout), so the main thread frees up between slices.'
      : 'User taps "Read more" - but a 400ms analytics long task is hogging the main thread, so the click event can only sit in the queue.',
    'user',
  );

  if (fx.splitTask) {
    metrics = [...metrics, { id: 'inp', value: '80ms', tone: 'success' }];
    page = { ...page, clicked: false, busy: false };
    push('The click handler runs in the next free slice and the page paints right after → INP 80ms (good: under 200ms).', 'main');
  } else {
    metrics = [...metrics, { id: 'inp', value: '450ms', tone: 'danger' }];
    page = { ...page, clicked: false, busy: false };
    push('Only after the long task ends can the handler and the next paint run → INP 450ms (poor: target is under 200ms).', 'main');
  }

  const green = 1 + metrics.filter((m) => m.tone === 'success').length;
  push(`Run complete - ${green}/4 vitals are healthy. Toggle the fixes above and replay to watch each red badge flip green.`, null);
  return frames;
}

const TONE_BADGE: Record<FlowTone, string> = {
  primary: 'bg-[hsl(var(--primary)/0.12)] border-[hsl(var(--primary)/0.45)] text-[hsl(var(--primary))]',
  neutral: 'bg-[hsl(var(--surface-muted))] border-[hsl(var(--border))] text-[hsl(var(--subtle-foreground))]',
  success: 'bg-[hsl(var(--success)/0.12)] border-[hsl(var(--success)/0.45)] text-[hsl(var(--success))]',
  warning: 'bg-[hsl(var(--warning)/0.12)] border-[hsl(var(--warning)/0.45)] text-[hsl(var(--warning))]',
  danger: 'bg-[hsl(var(--danger)/0.12)] border-[hsl(var(--danger)/0.45)] text-[hsl(var(--danger))]',
};

export function WebVitalsVisualizer() {
  const [fixes, setFixes] = useState<Fixes>({ preloadHero: false, reserveAd: false, splitTask: false });
  const timeline = useMemo(() => buildTimeline(fixes), [fixes]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  const toggleFix = (k: keyof Fixes) => {
    setFixes((f) => ({ ...f, [k]: !f[k] }));
    setStep(0);
    setPlaying(false);
  };

  return (
    <VisualizerShell
      title="Core Web Vitals"
      subtitle="A page-load filmstrip: watch FCP, LCP, CLS and INP get scored - then toggle each fix and replay to see the badges turn green."
      actions={
        <StepControls step={step} totalSteps={timeline.length - 1} playing={playing} setStep={setStep} setPlaying={setPlaying} reset={reset} />
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        <FixToggle label="Preload hero (LCP)" on={fixes.preloadHero} onClick={() => toggleFix('preloadHero')} />
        <FixToggle label="Reserve ad space (CLS)" on={fixes.reserveAd} onClick={() => toggleFix('reserveAd')} />
        <FixToggle label="Split long task (INP)" on={fixes.splitTask} onClick={() => toggleFix('splitTask')} />
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Viewport">
            <div className="p-4 bg-[hsl(var(--surface-muted)/0.4)]">
              <PageMock page={frame.page} />
            </div>
            <div className="px-4 py-3 border-t border-[hsl(var(--border-soft))]">
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Main thread</p>
              <TaskBar page={frame.page} split={fixes.splitTask} />
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Core Web Vitals are LCP (loading: when the largest element paints, good under 2.5s), CLS (visual stability: how much content shifts, good under 0.1) and INP (responsiveness: worst interaction latency, good under 200ms). I improve LCP by preloading the hero image and trimming render-blocking resources, CLS by reserving space for ads, embeds and late-loading images, and INP by splitting long main-thread tasks so input handlers can run promptly. They are field metrics, so I track real-user data via the web-vitals library or CrUX, not just lab runs." />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Load timeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Network" active={frame.actor === 'network'} />
                <Actor label="Main thread" active={frame.actor === 'main'} />
                <Actor label="User" active={frame.actor === 'user'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">pulsing = who acts this step</span>
              </div>
              <FlowZone title="Metric markers" hint="chips drop as each vital is measured" minH="min-h-[64px]" empty="navigation has not started">
                {frame.metrics.map((m) => (
                  <FlowItem key={m.id} id={m.id} tone={m.tone}>
                    {METRIC_LABEL[m.id]} · {m.value}
                  </FlowItem>
                ))}
              </FlowZone>
            </FlowBoard>
          </Panel>

          <Panel title="Scorecard">
            <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['fcp', 'lcp', 'cls', 'inp'] as MetricId[]).map((k) => {
                const m = frame.metrics.find((x) => x.id === k);
                return (
                  <div key={k} className={cn('rounded-md border px-2 py-2 text-center transition-colors', TONE_BADGE[m?.tone ?? 'neutral'])}>
                    <p className="text-[11px] font-semibold">{METRIC_LABEL[k]}</p>
                    <p className="font-mono text-[12px]">{m ? m.value : '-'}</p>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}

function FixToggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
        on
          ? 'bg-[hsl(var(--success)/0.12)] border-[hsl(var(--success)/0.45)] text-[hsl(var(--success))]'
          : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
      )}
    >
      {on ? '✓ ' : ''}
      {label}
    </button>
  );
}

function PageMock({ page }: { page: PageState }) {
  return (
    <div className="mx-auto w-full max-w-[300px] min-h-[270px] rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--surface))] p-3 space-y-2">
      {page.header ? (
        <motion.div layout className="flex h-7 items-center rounded bg-[hsl(var(--primary)/0.18)] px-2 font-mono text-[10px] text-[hsl(var(--primary))]">
          header · nav
        </motion.div>
      ) : (
        <div className="h-7 rounded border border-dashed border-[hsl(var(--border-soft))]" />
      )}

      {page.hero === 'pending' && (
        <motion.div layout className="grid h-20 place-items-center rounded border border-dashed border-[hsl(var(--warning)/0.5)] font-mono text-[10px] text-[hsl(var(--warning))]">
          hero.jpg · downloading…
        </motion.div>
      )}
      {page.hero === 'loaded' && (
        <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid h-20 place-items-center rounded bg-gradient-to-br from-blue-500/30 to-purple-500/30 font-mono text-[10px]">
          hero.jpg · 1.2 MB
        </motion.div>
      )}

      {page.ad === 'reserved' && (
        <motion.div layout className="grid h-12 place-items-center rounded border border-dashed border-[hsl(var(--border))] font-mono text-[10px] text-[hsl(var(--subtle-foreground))]">
          ad slot · 90px reserved
        </motion.div>
      )}
      {(page.ad === 'filled' || page.ad === 'filled-reserved') && (
        <motion.div layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="grid h-12 place-items-center rounded border border-[hsl(var(--warning)/0.4)] bg-[hsl(var(--warning)/0.12)] font-mono text-[10px] text-[hsl(var(--warning))]">
          {page.ad === 'filled' ? 'AD IFRAME · injected ↓' : 'AD IFRAME · in reserved slot'}
        </motion.div>
      )}

      {page.article && (
        <motion.div
          layout
          className={cn(
            'rounded border p-2 space-y-1.5 transition-shadow',
            page.shifted
              ? 'border-[hsl(var(--danger))] ring-2 ring-[hsl(var(--danger)/0.4)]'
              : 'border-[hsl(var(--border-soft))]',
          )}
        >
          <div className="h-2 w-3/4 rounded bg-[hsl(var(--surface-muted))]" />
          <div className="h-2 rounded bg-[hsl(var(--surface-muted))]" />
          <div className="h-2 w-5/6 rounded bg-[hsl(var(--surface-muted))]" />
          <div
            className={cn(
              'mt-1 inline-flex rounded border px-2 py-0.5 font-mono text-[10px] transition-colors',
              page.clicked && page.busy
                ? 'border-[hsl(var(--danger)/0.5)] bg-[hsl(var(--danger)/0.12)] text-[hsl(var(--danger))] animate-pulse'
                : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {page.clicked && page.busy ? 'Read more · click queued…' : 'Read more'}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function TaskBar({ page, split }: { page: PageState; split: boolean }) {
  if (page.busy) {
    return (
      <div className="flex h-4 items-stretch gap-0.5">
        <div className="grid flex-1 place-items-center rounded-sm bg-[hsl(var(--danger)/0.7)] font-mono text-[9px] text-white">long task · 400ms - input blocked</div>
      </div>
    );
  }
  if (page.clicked && split) {
    return (
      <div className="flex h-4 items-stretch gap-0.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex-1 rounded-sm bg-[hsl(var(--success)/0.6)]" />
        ))}
        <div className="grid flex-[2] place-items-center rounded-sm bg-[hsl(var(--primary)/0.5)] font-mono text-[9px] text-[hsl(var(--primary-foreground))]">click handler</div>
      </div>
    );
  }
  return <div className="grid h-4 place-items-center rounded-sm bg-[hsl(var(--surface-muted))] font-mono text-[9px] text-[hsl(var(--subtle-foreground))]">idle</div>;
}
