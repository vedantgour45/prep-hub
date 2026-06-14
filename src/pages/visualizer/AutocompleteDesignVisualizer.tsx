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

type Loc = 'input' | 'debounce' | 'cache' | 'flight' | 'server' | 'discard';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  requests: number;
  caption: string;
  actor: 'user' | 'debounce' | 'cache' | 'abort' | 'server' | null;
  activeId: string | null;
}

type Layer = 'naive' | 'debounce' | 'cache' | 'abort';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(layer: Layer): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      requests: f.requests ?? prev.requests,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  if (layer === 'naive') {
    frames.push({
      items: [],
      requests: 0,
      caption: 'Layer 0 - naive: fire a request on EVERY keystroke. User types "react"…',
      actor: null,
      activeId: null,
    });
    const queries = ['r', 're', 'rea', 'reac', 'react'];
    const flight: Item[] = [];
    queries.forEach((q, i) => {
      flight.push(it(`q${i}`, `GET ?q=${q}`, 'server', 'danger'));
      push({
        items: [...flight],
        requests: i + 1,
        actor: 'user',
        activeId: `q${i}`,
        caption: `Keystroke "${q.at(-1)}" → request #${i + 1} flies. The server is now processing ${i + 1} overlapping searches.`,
      });
    });
    push({
      requests: 5,
      caption:
        '5 keystrokes = 5 requests, most for queries the user typed THROUGH. Multiply by every user - the server drowns. And responses can land out of order (race bug). We can do much better.',
    });
  } else if (layer === 'debounce') {
    frames.push({
      items: [],
      requests: 0,
      caption: 'Layer 1 - +debounce(300ms): keystrokes reset a timer; only silence fires a request.',
      actor: null,
      activeId: null,
    });
    push({
      items: [it('k1', '"r" · timer 300ms…', 'debounce', 'warning')],
      actor: 'user',
      activeId: 'k1',
      caption: '"r" enters the debounce zone. A 300ms timer starts.',
    });
    push({
      items: [it('k2', '"re" · timer RESET', 'debounce', 'warning')],
      actor: 'debounce',
      activeId: 'k2',
      caption: '→ "e" arrives before the timer fires: the previous keystroke is absorbed, the timer resets.',
    });
    push({
      items: [it('k5', '"react" · timer reset again…', 'debounce', 'warning')],
      actor: 'debounce',
      activeId: 'k5',
      caption: 'Fast typing keeps coalescing - "rea", "reac", "react" all merge into the latest value.',
    });
    push({
      items: [it('k5', 'GET ?q=react', 'server', 'primary')],
      requests: 1,
      actor: 'debounce',
      activeId: 'k5',
      caption: '→ 300ms of silence → ONE request leaves, for the full query. 5 keystrokes, 1 request.',
    });
    push({
      requests: 1,
      caption: 'Request count: 5 → 1. Trade-off: results lag 300ms behind the last keystroke - tune per product.',
    });
  } else if (layer === 'cache') {
    frames.push({
      items: [it('c1', "cache['react'] → results", 'cache', 'success')],
      requests: 0,
      caption: 'Layer 2 - +cache: previous results are stored by query string.',
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('c1', "cache['react']", 'cache', 'success'),
        it('k1', '"reactt" typo… backspace… "react"', 'debounce', 'warning'),
      ],
      actor: 'user',
      activeId: 'k1',
      caption: 'The user typos and corrects back to "react" - a query we already answered.',
    });
    push({
      items: [
        it('c1', "cache['react'] → served ⚡", 'input', 'success'),
      ],
      requests: 0,
      actor: 'cache',
      activeId: 'c1',
      caption:
        '→ Cache HIT: results travel straight from the cache to the dropdown. Zero network, zero latency. Backspace-and-retype is extremely common - caches earn their keep fast.',
    });
    push({
      requests: 0,
      caption: 'Keep it bounded (LRU, ~50 entries) and short-lived - search results go stale.',
    });
  } else {
    frames.push({
      items: [],
      requests: 0,
      caption:
        'Layer 3 - +AbortController: even with debounce, a slow in-flight response can land late and overwrite fresh results.',
      actor: null,
      activeId: null,
    });
    push({
      items: [it('r1', 'GET ?q=re (slow, in flight)', 'flight', 'warning')],
      requests: 1,
      actor: 'user',
      activeId: 'r1',
      caption: 'A request for "re" is in flight (the user paused). Then they type again…',
    });
    push({
      items: [
        it('r1', 'q=re ✂ aborted', 'discard', 'danger'),
        it('r2', 'GET ?q=react', 'flight', 'primary'),
      ],
      requests: 2,
      actor: 'abort',
      activeId: 'r1',
      caption:
        '→ Before firing the new request, controller.abort() CUTS the stale one mid-flight - it can never land out of order now.',
    });
    push({
      items: [
        it('r1', 'q=re ✂', 'discard', 'danger'),
        it('r2', "results for 'react' ✓", 'input', 'success'),
      ],
      actor: 'server',
      activeId: 'r2',
      caption: 'Only the latest response can ever render. Results always match the input.',
    });
    push({
      caption:
        'Full design: debounce (collapse keystrokes) → cache (skip repeats) → abort (kill stale) → a11y (role=combobox, aria-activedescendant, arrow-key navigation). Each layer answers a different interview follow-up.',
    });
  }

  return frames;
}

const LAYERS: { id: Layer; label: string }[] = [
  { id: 'naive', label: '0 · Naive' },
  { id: 'debounce', label: '1 · +Debounce' },
  { id: 'cache', label: '2 · +Cache' },
  { id: 'abort', label: '3 · +Abort' },
];

export function AutocompleteDesignVisualizer() {
  const [layer, setLayer] = useState<Layer>('naive');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(layer);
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
      title="Design an autocomplete"
      subtitle="The classic frontend system-design warm-up, built layer by layer: debounce → cache → abort → a11y."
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
        {LAYERS.map((l) => (
          <button
            key={l.id}
            onClick={() => {
              setLayer(l.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              layer === l.id
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Structure the answer in layers: (1) debounce keystrokes (~300ms) so requests fire on pauses, not every character; (2) cache results by query (bounded LRU) so backspacing and retyping is free; (3) abort the in-flight request when a new one fires so stale responses can't land out of order; (4) accessibility - role=combobox/listbox, aria-activedescendant, arrow/Enter/Escape handling; (5) mention server-side concerns (index, rate limits) if asked to go deeper. Each layer fixes a concrete failure you can name." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="The pipeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="User typing" active={frame.actor === 'user'} />
                <Actor label="Debounce" active={frame.actor === 'debounce'} />
                <Actor label="Cache" active={frame.actor === 'cache'} />
                <Actor label="Abort" active={frame.actor === 'abort'} />
                <span className="ml-auto rounded-md border border-[hsl(var(--border))] px-2.5 py-1 font-mono text-[12px]">
                  requests sent:{' '}
                  <span className={frame.requests > 2 ? 'text-[hsl(var(--danger))]' : 'text-[hsl(var(--success))]'}>
                    {frame.requests}
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-2.5">
                <FlowZone title="Dropdown (results)" direction="row" minH="min-h-[48px]" empty="-">
                  {inZone('input')}
                </FlowZone>
                <FlowZone title="Debounce zone (300ms)" direction="row" minH="min-h-[48px]" highlight={frame.items.some((i) => i.loc === 'debounce')} empty="·">
                  {inZone('debounce')}
                </FlowZone>
                <FlowZone title="Cache (LRU)" direction="row" minH="min-h-[48px]" empty="empty">
                  {inZone('cache')}
                </FlowZone>
                <div className="grid grid-cols-2 gap-2.5">
                  <FlowZone title="In flight" direction="col" minH="min-h-[48px]" empty="·">
                    {inZone('flight')}
                  </FlowZone>
                  <FlowZone title="✂ discarded" direction="col" minH="min-h-[48px]" empty="·">
                    {inZone('discard')}
                  </FlowZone>
                </div>
                <FlowZone title="Server" direction="row" minH="min-h-[48px]" empty="idle">
                  {inZone('server')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
