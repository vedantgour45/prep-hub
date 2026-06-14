import { useCallback, useState } from 'react';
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

type Loc = 'page' | 'sw' | 'cacheStore' | 'network';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'page' | 'sw' | 'network' | null;
  activeId: string | null;
  offline?: boolean;
}

type Strategy = 'cache-first' | 'network-first' | 'swr';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(strategy: Strategy): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      offline: f.offline ?? prev.offline,
    });
  };

  const cached = it('c', 'cached: /logo.png (v1)', 'cacheStore', 'success');

  frames.push({
    items: [cached],
    caption:
      'A service worker sits between the page and the network, intercepting EVERY fetch. /logo.png is already cached.',
    actor: null,
    activeId: null,
    offline: false,
  });

  if (strategy === 'cache-first') {
    push({
      items: [cached, it('r', 'fetch /logo.png', 'sw', 'primary')],
      actor: 'sw',
      activeId: 'r',
      caption: '→ The request is INTERCEPTED by the SW (fetch event) before any network.',
    });
    push({
      items: [cached, it('r', 'cache.match() → HIT', 'cacheStore', 'primary')],
      actor: 'sw',
      activeId: 'r',
      caption: 'Cache-first: check the cache. Hit!',
    });
    push({
      items: [cached, it('r', 'logo.png served from cache ⚡', 'page', 'success')],
      actor: 'sw',
      activeId: 'r',
      caption:
        '→ The cached response travels straight back. The network lane was NEVER used - instant, works offline, but can serve stale assets. Best for versioned/static files.',
    });
    push({
      items: [cached, it('r2', 'fetch /logo.png (offline)', 'sw', 'warning')],
      actor: 'page',
      activeId: 'r2',
      offline: true,
      caption: 'Now go OFFLINE and request again…',
    });
    push({
      items: [cached, it('r2', 'served from cache ⚡', 'page', 'success')],
      actor: 'sw',
      activeId: 'r2',
      offline: true,
      caption: '→ Identical flow - cache-first doesn\'t care that the network is gone. Offline support for free.',
    });
  } else if (strategy === 'network-first') {
    push({
      items: [cached, it('r', 'fetch /api/feed', 'sw', 'primary')],
      actor: 'sw',
      activeId: 'r',
      caption: 'Network-first: the SW intercepts but tries the NETWORK first (freshest data).',
    });
    push({
      items: [cached, it('r', 'GET /api/feed → 200 (fresh)', 'network', 'primary')],
      actor: 'network',
      activeId: 'r',
      caption: 'Online: the network responds; the SW also writes a copy into the cache for later.',
    });
    push({
      items: [
        it('c2', 'cached: /api/feed (updated)', 'cacheStore', 'success'),
        it('r', 'fresh feed → page', 'page', 'success'),
      ],
      actor: 'sw',
      activeId: 'r',
      caption: 'Fresh data delivered, cache refreshed as a side effect.',
    });
    push({
      items: [
        it('c2', 'cached: /api/feed', 'cacheStore', 'success'),
        it('r2', 'fetch /api/feed (offline)', 'sw', 'warning'),
      ],
      actor: 'page',
      activeId: 'r2',
      offline: true,
      caption: 'OFFLINE: the network attempt fails…',
    });
    push({
      items: [
        it('c2', 'cached: /api/feed', 'cacheStore', 'success'),
        it('r2', 'fallback: cached feed →', 'page', 'warning'),
      ],
      actor: 'sw',
      activeId: 'r2',
      offline: true,
      caption:
        '→ …and the SW re-routes to the cache as a FALLBACK. Slightly stale beats a broken page. Best for API data that should be fresh when possible.',
    });
  } else {
    push({
      items: [cached, it('r', 'fetch /avatar.png', 'sw', 'primary')],
      actor: 'sw',
      activeId: 'r',
      caption: 'Stale-while-revalidate: serve the cache immediately AND refresh it in the background.',
    });
    push({
      items: [
        cached,
        it('r', 'cached v1 → page ⚡', 'page', 'success'),
        it('bg', 'background: GET /avatar.png', 'network', 'warning'),
      ],
      actor: 'sw',
      activeId: 'r',
      caption:
        '→ TWO things at once: the cached copy travels to the page instantly, while a background fetch heads to the network.',
    });
    push({
      items: [
        it('c2', 'cached: /avatar.png (v2!)', 'cacheStore', 'primary'),
        it('r', 'page shows v1', 'page', 'success'),
      ],
      actor: 'network',
      activeId: 'c2',
      caption:
        '→ The background response REPLACES the cache entry. This visit showed v1; the NEXT visit gets v2 instantly. Speed of a cache, eventual freshness.',
    });
    push({
      caption:
        'Pick per resource type: cache-first for hashed static assets, network-first for API calls, SWR for avatars/fonts where slightly-stale is fine.',
    });
  }

  return frames;
}

const STRATEGIES: { id: Strategy; label: string }[] = [
  { id: 'cache-first', label: 'Cache-first' },
  { id: 'network-first', label: 'Network-first' },
  { id: 'swr', label: 'Stale-while-revalidate' },
];

export function ServiceWorkerCachingVisualizer() {
  const [strategy, setStrategy] = useState<Strategy>('cache-first');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(strategy);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  const inZone = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="Service worker caching strategies"
      subtitle="A programmable proxy inside the browser - every fetch can be answered from cache, network, or both."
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

      <div className="mt-4 flex flex-wrap gap-2">
        {STRATEGIES.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setStrategy(s.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              strategy === s.id
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="A service worker is a background script that intercepts every fetch from its scope via the fetch event, acting as a programmable proxy with access to the Cache Storage API. Cache-first answers from cache and only hits the network on a miss (static assets, offline support); network-first tries the network and falls back to cache (API data); stale-while-revalidate serves the cached copy instantly while refreshing it in the background (fonts, avatars). It registers and updates outside the page lifecycle, which is also what enables PWAs to work offline." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Fetch interception">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Page" active={frame.actor === 'page'} />
                <Actor label="Service worker" active={frame.actor === 'sw'} />
                <Actor label="Network" active={frame.actor === 'network'} />
                <span
                  className={cn(
                    'ml-auto rounded-md border px-2 py-0.5 font-mono text-[11px]',
                    frame.offline
                      ? 'border-[hsl(var(--danger)/0.5)] text-[hsl(var(--danger))]'
                      : 'border-[hsl(var(--success)/0.4)] text-[hsl(var(--success))]',
                  )}
                >
                  {frame.offline ? '⚠ OFFLINE' : 'online'}
                </span>
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="Page" direction="row" minH="min-h-[56px]" empty="-">
                  {inZone('page')}
                </FlowZone>
                <FlowZone
                  title="Service worker - fetch event"
                  hint="intercepts everything"
                  direction="row"
                  minH="min-h-[56px]"
                  highlight={frame.items.some((i) => i.loc === 'sw')}
                  empty="·"
                >
                  {inZone('sw')}
                </FlowZone>
                <div className="grid grid-cols-2 gap-3">
                  <FlowZone title="Cache storage" direction="col" minH="min-h-[64px]" empty="empty">
                    {inZone('cacheStore')}
                  </FlowZone>
                  <FlowZone
                    title="Network"
                    direction="col"
                    minH="min-h-[64px]"
                    className={cn(frame.offline && 'opacity-40')}
                    empty={frame.offline ? 'unreachable' : 'idle'}
                  >
                    {inZone('network')}
                  </FlowZone>
                </div>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
