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

type Loc = 'input' | 'flight' | 'aborted' | 'results';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  inputValue: string;
  resultsFor: string;
  caption: string;
  actor: 'user' | 'network' | 'abort' | null;
  activeId: string | null;
  mismatch?: boolean;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(withAbort: boolean): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      inputValue: f.inputValue ?? prev.inputValue,
      resultsFor: f.resultsFor ?? prev.resultsFor,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      mismatch: f.mismatch ?? false,
    });
  };

  frames.push({
    items: [],
    inputValue: '',
    resultsFor: '-',
    caption: 'A search box fires a request per keystroke. Requests have DIFFERENT latencies…',
    actor: null,
    activeId: null,
  });

  push({
    items: [it('r1', 'GET /search?q=r · slow (900ms)', 'flight', 'warning')],
    inputValue: 'r',
    actor: 'user',
    activeId: 'r1',
    caption: 'Type "r" → request 1 leaves. Unluckily, it hits a slow backend path: 900ms.',
  });
  push({
    items: [
      it('r1', 'GET /search?q=r · slow (900ms)', 'flight', 'warning'),
      it('r2', 'GET /search?q=re · fast (200ms)', 'flight', 'primary'),
    ],
    inputValue: 're',
    actor: 'user',
    activeId: 'r2',
    caption: withAbort
      ? 'Type "e" → before firing request 2, controller.abort() cancels request 1…'
      : 'Type "e" → request 2 leaves. TWO requests are now racing.',
  });

  if (withAbort) {
    push({
      items: [
        it('r1', 'q=r ✂ AbortError', 'aborted', 'danger'),
        it('r2', 'GET /search?q=re · fast', 'flight', 'primary'),
      ],
      actor: 'abort',
      activeId: 'r1',
      caption:
        '→ Watch request 1 get CUT mid-flight and routed to the discard zone. fetch rejects with AbortError - catch and ignore it.',
    });
    push({
      items: [
        it('r1', 'q=r ✂', 'aborted', 'danger'),
        it('r2', "results for 're'", 'results', 'success'),
      ],
      resultsFor: 're',
      actor: 'network',
      activeId: 'r2',
      caption: 'Request 2 lands - the ONLY request that can ever land is the latest one.',
    });
    push({
      inputValue: 're',
      resultsFor: 're',
      actor: null,
      caption:
        'Input says "re", results are for "re" - always consistent, and the server stops doing wasted work for abandoned queries too.',
    });
  } else {
    push({
      items: [
        it('r1', 'GET /search?q=r · still flying…', 'flight', 'warning'),
        it('r2', "results for 're'", 'results', 'success'),
      ],
      resultsFor: 're',
      actor: 'network',
      activeId: 'r2',
      caption: 'The FAST request 2 lands first. Results for "re" render. Looks fine…',
    });
    push({
      items: [it('r1', "STALE results for 'r'", 'results', 'danger')],
      resultsFor: 'r',
      actor: 'network',
      activeId: 'r1',
      mismatch: true,
      caption:
        '→ 700ms later the SLOW request 1 finally lands - LAST - and overwrites the UI. The input says "re" but the results are for "r". The classic race condition: last response wins, not latest query.',
    });
    push({
      mismatch: true,
      caption:
        'This bug is intermittent (depends on network timing), which makes it nasty to reproduce. Fix: abort the in-flight request on every new keystroke - switch the toggle above.',
    });
  }

  return frames;
}

export function AbortControllerVisualizer() {
  const [withAbort, setWithAbort] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(withAbort);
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
      title="AbortController & the stale-response race"
      subtitle="The slow response lands last and overwrites the fresh one - unless you cut it mid-flight."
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

      <div className="mt-4 flex gap-2">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            onClick={() => {
              setWithAbort(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              withAbort === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'With AbortController' : 'No abort (the bug)'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="What the user sees">
            <div className="p-4">
              <div className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2 font-mono text-[13px]">
                🔍 {frame.inputValue || <span className="text-[hsl(var(--subtle-foreground))]">type to search…</span>}
              </div>
              <div
                className={cn(
                  'mt-2 rounded-md border px-3 py-2 font-mono text-[12px] transition-colors',
                  frame.mismatch
                    ? 'border-[hsl(var(--danger)/0.5)] bg-[hsl(var(--danger)/0.08)] text-[hsl(var(--danger))]'
                    : 'border-[hsl(var(--border-soft))] text-[hsl(var(--muted-foreground))]',
                )}
              >
                results for: "{frame.resultsFor}"
                {frame.mismatch && ' ⚠ MISMATCH with input!'}
              </div>
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Concurrent fetches resolve in arbitrary order, so a slow earlier response can land after a fast later one and overwrite fresh results - the stale-response race. AbortController fixes it: create a controller per request, pass controller.signal to fetch, and call abort() on the previous controller before firing a new request (and in useEffect cleanup). The aborted fetch rejects with AbortError, which you swallow. Alternatives: ignore responses whose sequence number isn't the latest, or use a library (React Query) that keys responses to queries." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Request lanes">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="User typing" active={frame.actor === 'user'} />
                <Actor label="Network" active={frame.actor === 'network'} />
                <Actor label="controller.abort()" active={frame.actor === 'abort'} />
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="In flight" hint="latencies differ!" direction="col" minH="min-h-[80px]" empty="no requests">
                  {inZone('flight')}
                </FlowZone>
                <FlowZone
                  title="✂ Aborted (discarded)"
                  direction="col"
                  minH="min-h-[56px]"
                  highlight={frame.items.some((i) => i.loc === 'aborted')}
                  empty="·"
                >
                  {inZone('aborted')}
                </FlowZone>
                <FlowZone
                  title="Landed in the UI"
                  direction="col"
                  minH="min-h-[56px]"
                  highlight={frame.mismatch}
                  empty="·"
                >
                  {inZone('results')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
