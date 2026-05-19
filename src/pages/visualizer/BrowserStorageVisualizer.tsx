import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

type Store = 'cookie' | 'local' | 'session' | 'indexed';
interface StoreInfo {
  id: Store;
  label: string;
  capacity: string;
  api: string;
  scope: string;
  network: string;
  bestFor: string;
}

const STORES: StoreInfo[] = [
  {
    id: 'cookie',
    label: 'Cookie',
    capacity: '~4 KB',
    api: 'document.cookie / Set-Cookie',
    scope: 'Per domain + path. Expires by Max-Age.',
    network: 'Sent with every same-domain request.',
    bestFor: 'Session tokens (HttpOnly + Secure + SameSite=Lax).',
  },
  {
    id: 'local',
    label: 'localStorage',
    capacity: '~5–10 MB',
    api: 'localStorage.setItem / getItem',
    scope: 'Per origin. Persists forever (until cleared).',
    network: 'Never sent over the network.',
    bestFor: 'User preferences (theme, layout), small UI state.',
  },
  {
    id: 'session',
    label: 'sessionStorage',
    capacity: '~5 MB',
    api: 'sessionStorage.setItem / getItem',
    scope: 'Per tab. Cleared when the tab closes.',
    network: 'Never sent over the network.',
    bestFor: 'Wizards, single-tab progress, temporary form state.',
  },
  {
    id: 'indexed',
    label: 'IndexedDB',
    capacity: '~hundreds of MB',
    api: 'indexedDB.open + transactions',
    scope: 'Per origin. Persists forever.',
    network: 'Never sent over the network.',
    bestFor: 'Offline data, large blobs, structured collections.',
  },
];

const SAMPLE_DATA: Record<Store, { key: string; value: string }[]> = {
  cookie: [
    { key: 'session', value: 'eyJhbGciOi…' },
    { key: 'theme', value: 'dark' },
  ],
  local: [
    { key: 'theme', value: 'dark' },
    { key: 'sidebar:collapsed', value: 'false' },
    { key: 'recent', value: '["js","react","css"]' },
  ],
  session: [
    { key: 'wizard:step', value: '2' },
    { key: 'draft:title', value: 'Untitled doc' },
  ],
  indexed: [
    { key: 'posts.42', value: '{ id: 42, title: "How JWT works", body: … }' },
    { key: 'queue.outbox', value: '[3 unsent mutations]' },
  ],
};

export function BrowserStorageVisualizer() {
  const [active, setActive] = useState<Store>('local');
  const info = STORES.find((s) => s.id === active)!;
  const data = SAMPLE_DATA[active];

  return (
    <VisualizerShell
      title="Browser storage"
      subtitle="Cookies, localStorage, sessionStorage, IndexedDB — each has its own size, scope, and superpower."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4">
          <Panel title="Pick a store">
            <div className="p-2">
              {STORES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActive(s.id)}
                  className={cn(
                    'w-full text-left p-3 rounded-md border mb-1.5 transition-colors',
                    active === s.id
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                      : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))] hover:bg-[hsl(var(--surface-muted))]',
                  )}
                >
                  <p className={cn('text-[14px] font-medium', active === s.id && 'text-[hsl(var(--primary))]')}>
                    {s.label}
                  </p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                    {s.capacity}
                  </p>
                </button>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-8 flex flex-col gap-4">
          <Panel title={info.label}>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
              <Fact label="Capacity" value={info.capacity} />
              <Fact label="API" value={info.api} mono />
              <Fact label="Scope" value={info.scope} />
              <Fact label="Network behavior" value={info.network} />
            </div>
          </Panel>

          <Panel title="Sample contents">
            <div className="divide-y divide-[hsl(var(--border-soft))]">
              {data.map((d) => (
                <div key={d.key} className="px-4 py-3 flex items-baseline gap-3 font-mono text-[13px]">
                  <span className="text-[hsl(var(--muted-foreground))] min-w-[140px]">{d.key}</span>
                  <span className="truncate">{d.value}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Caption step={STORES.findIndex((s) => s.id === active)} text={`Best fit: ${info.bestFor}`} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['browser-storage']} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Fact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
        {label}
      </p>
      <p className={cn('mt-0.5', mono && 'font-mono')}>{value}</p>
    </div>
  );
}
