import { useCallback, useMemo, useState } from 'react';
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

type Mode = 'blocking' | 'async' | 'defer' | 'module';
type Loc = 'doc' | 'dom' | 'net' | 'exec' | 'hold';
type ActorId = 'parser' | 'network' | 'engine' | null;

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: ActorId;
  activeId: string | null;
  halted: boolean;
}

function builder() {
  const items = new Map<string, Item>();
  const frames: Frame[] = [];
  return {
    frames,
    add(id: string, label: string, loc: Loc, tone: FlowTone) {
      items.set(id, { id, label, loc, tone });
    },
    move(id: string, loc: Loc) {
      const item = items.get(id);
      if (item) item.loc = loc;
    },
    relabel(id: string, label: string) {
      const item = items.get(id);
      if (item) item.label = label;
    },
    remove(id: string) {
      items.delete(id);
    },
    snap(caption: string, actor: ActorId, opts: { activeId?: string; halted?: boolean } = {}) {
      frames.push({
        items: Array.from(items.values(), (i) => ({ ...i })),
        caption,
        actor,
        activeId: opts.activeId ?? null,
        halted: opts.halted ?? false,
      });
    },
  };
}

type Builder = ReturnType<typeof builder>;

function seedTokens(b: Builder, scriptLabel: string) {
  b.add('t-head', '<head>…</head>', 'doc', 'neutral');
  b.add('t-script', scriptLabel, 'doc', 'neutral');
  b.add('t-p', '<p>Hello</p>', 'doc', 'neutral');
  b.add('t-img', '<img src=logo>', 'doc', 'neutral');
  b.add('t-end', '</body>', 'doc', 'neutral');
  b.snap('HTML arrives. The parser consumes tokens left → right; watch what happens at the script tag.', null);
  b.move('t-head', 'dom');
  b.snap('Parser consumes <head> and builds DOM nodes.', 'parser', { activeId: 't-head' });
}

function buildBlocking(): Frame[] {
  const b = builder();
  seedTokens(b, '<script src=app.js>');
  b.add('app', 'app.js ↓ 0%', 'net', 'warning');
  b.snap('Parser hits <script src> and STOPS dead - a classic script blocks parsing while the network starts the download.', 'parser', { activeId: 't-script', halted: true });
  b.relabel('app', 'app.js ↓ 60%');
  b.snap('Network keeps downloading while the parser sits idle - pure wasted parse time on slow connections.', 'network', { activeId: 'app', halted: true });
  b.relabel('app', 'app.js ✓');
  b.move('app', 'exec');
  b.snap('Download done - the network hands the script straight to execution. The parser is still halted.', 'network', { activeId: 'app', halted: true });
  b.snap('Engine executes app.js against a half-built DOM (this is why document.write still works here).', 'engine', { activeId: 'app', halted: true });
  b.remove('app');
  b.move('t-script', 'dom');
  b.snap('Execution finished → only now does the parser resume past the <script> tag.', 'parser', { activeId: 't-script' });
  b.move('t-p', 'dom');
  b.move('t-img', 'dom');
  b.snap('Parser consumes the rest of the body.', 'parser', { activeId: 't-img' });
  b.move('t-end', 'dom');
  b.add('dcl', '⚑ DOMContentLoaded', 'dom', 'success');
  b.snap('</body> parsed → DOMContentLoaded fires LATE: the blocking script pushed it back by download + execution time.', 'parser', { activeId: 'dcl' });
  return b.frames;
}

function buildAsync(): Frame[] {
  const b = builder();
  seedTokens(b, '<script async src>');
  b.add('app', 'app.js ↓ 30%', 'net', 'warning');
  b.snap('Parser sees async: it fires the download and KEEPS parsing - no halt.', 'parser', { activeId: 't-script' });
  b.move('t-script', 'dom');
  b.move('t-p', 'dom');
  b.relabel('app', 'app.js ↓ 80%');
  b.snap('Parsing and downloading run in parallel.', 'parser', { activeId: 't-p' });
  b.relabel('app', 'app.js ✓');
  b.move('app', 'exec');
  b.snap('The download lands - async executes IMMEDIATELY, pausing the parser wherever it happens to be. If two async scripts race, whichever lands first runs first: order is unpredictable.', 'network', { activeId: 'app', halted: true });
  b.snap('Engine runs app.js mid-document. DOM below this point does not exist yet - querySelector for later nodes returns null.', 'engine', { activeId: 'app', halted: true });
  b.remove('app');
  b.move('t-img', 'dom');
  b.snap('Execution over → the parser resumes.', 'parser', { activeId: 't-img' });
  b.move('t-end', 'dom');
  b.add('dcl', '⚑ DOMContentLoaded', 'dom', 'success');
  b.snap('Parse end → DOMContentLoaded. async does not formally block it, but a script landing mid-parse (like this one) still steals parse time.', 'parser', { activeId: 'dcl' });
  return b.frames;
}

function buildDefer(): Frame[] {
  const b = builder();
  seedTokens(b, '<script defer src>');
  b.add('app', 'app.js ↓ 40%', 'net', 'warning');
  b.snap('Parser sees defer: the download starts, parsing continues uninterrupted.', 'parser', { activeId: 't-script' });
  b.move('t-script', 'dom');
  b.move('t-p', 'dom');
  b.relabel('app', 'app.js ✓');
  b.move('app', 'hold');
  b.snap('The download finished early - but defer must WAIT. The network parks the script in the deferred queue.', 'network', { activeId: 'app' });
  b.move('t-img', 'dom');
  b.snap('Parser keeps consuming tokens; the deferred script just sits there.', 'parser', { activeId: 't-img' });
  b.move('t-end', 'dom');
  b.snap('Parsing complete - NOW the deferred queue runs, in document order.', 'parser', { activeId: 't-end' });
  b.move('app', 'exec');
  b.snap('app.js travels from the deferred queue to execution with the full DOM ready - no DOMContentLoaded listener needed.', 'engine', { activeId: 'app' });
  b.remove('app');
  b.add('dcl', '⚑ DOMContentLoaded', 'dom', 'success');
  b.snap('DOMContentLoaded fires only AFTER deferred scripts finish: defer delays the event but never blocks parsing.', 'engine', { activeId: 'dcl' });
  return b.frames;
}

function buildModule(): Frame[] {
  const b = builder();
  seedTokens(b, '<script type=module>');
  b.add('app', 'app.mjs ↓', 'net', 'warning');
  b.snap('type=module is deferred by default: the fetch starts and parsing continues.', 'parser', { activeId: 't-script' });
  b.move('t-script', 'dom');
  b.move('t-p', 'dom');
  b.add('dep', 'import "./utils.mjs" ↓', 'net', 'primary');
  b.snap('The engine pre-parses app.mjs and discovers its import - utils.mjs is fetched too. The whole dependency graph downloads.', 'network', { activeId: 'dep' });
  b.relabel('app', 'app.mjs ✓');
  b.move('app', 'hold');
  b.relabel('dep', 'utils.mjs ✓');
  b.move('dep', 'hold');
  b.move('t-img', 'dom');
  b.snap('Both modules are down - like defer, they park in the queue while parsing finishes.', 'network', { activeId: 'app' });
  b.move('t-end', 'dom');
  b.snap('Parsing complete. The module graph executes - dependencies first.', 'parser', { activeId: 't-end' });
  b.move('dep', 'exec');
  b.snap('The engine runs utils.mjs before the module that imports it.', 'engine', { activeId: 'dep' });
  b.remove('dep');
  b.move('app', 'exec');
  b.snap('Then app.mjs executes with the full DOM available.', 'engine', { activeId: 'app' });
  b.remove('app');
  b.add('dcl', '⚑ DOMContentLoaded', 'dom', 'success');
  b.snap('DOMContentLoaded fires after the whole module graph has executed.', 'engine', { activeId: 'dcl' });
  return b.frames;
}

const MODES: Record<Mode, { label: string; desc: string; build: () => Frame[] }> = {
  blocking: { label: '<script>', desc: 'halts parsing to download + execute', build: buildBlocking },
  async: { label: '<script async>', desc: 'parallel download, executes on arrival (unordered)', build: buildAsync },
  defer: { label: '<script defer>', desc: 'parallel download, runs after parsing, in order', build: buildDefer },
  module: { label: 'type="module"', desc: 'defer semantics + fetches its import graph', build: buildModule },
};

export function ScriptLoadingVisualizer() {
  const [mode, setMode] = useState<Mode>('blocking');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  const renderItems = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="Script loading: async vs defer"
      subtitle="The same page, four loading strategies. Watch the HTML parser consume tokens - and where the script chip travels in each mode."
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

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'rounded-md border px-3 py-1.5 font-mono text-[12px] transition-colors',
              mode === m
                ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))]'
                : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
            )}
          >
            {MODES[m].label}
          </button>
        ))}
        <span className="text-[11px] text-[hsl(var(--subtle-foreground))]">{MODES[mode].desc}</span>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        <Panel title="Document load">
          <FlowBoard className="p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
              <Actor label="HTML parser" active={frame.actor === 'parser'} />
              <Actor label="Network" active={frame.actor === 'network'} />
              <Actor label="JS engine" active={frame.actor === 'engine'} />
              {frame.halted && (
                <span className="rounded-full border border-[hsl(var(--warning)/0.45)] bg-[hsl(var(--warning)/0.12)] px-2.5 py-1 text-[11px] font-medium text-[hsl(var(--warning))]">
                  ⏸ parser halted
                </span>
              )}
              <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                pulsing = who acts this step
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FlowZone
                title="HTML parser - token stream"
                hint="consumed left → right"
                highlight={frame.actor === 'parser'}
                minH="min-h-[88px]"
                empty="all tokens consumed"
              >
                {renderItems('doc')}
              </FlowZone>
              <FlowZone title="DOM (built so far)" minH="min-h-[88px]" empty="empty">
                {renderItems('dom')}
              </FlowZone>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FlowZone
                title="Network"
                hint="downloads in parallel"
                highlight={frame.actor === 'network'}
                minH="min-h-[64px]"
                empty="idle"
              >
                {renderItems('net')}
              </FlowZone>
              <FlowZone
                title="Deferred scripts"
                hint="wait for parse end"
                minH="min-h-[64px]"
                empty="-"
              >
                {renderItems('hold')}
              </FlowZone>
              <FlowZone
                title="Execution (main thread)"
                highlight={frame.actor === 'engine'}
                minH="min-h-[64px]"
                empty="idle"
              >
                {renderItems('exec')}
              </FlowZone>
            </div>
          </FlowBoard>
        </Panel>

        <Caption step={step} text={frame.caption} />
        <InterviewAnswer text="A classic <script> halts HTML parsing while it downloads and executes, which is why scripts historically went at the end of <body>. async downloads in parallel and executes the moment it lands - briefly pausing the parser, with no ordering guarantees - so it suits independent scripts like analytics. defer also downloads in parallel but executes after parsing finishes, in document order, right before DOMContentLoaded, making it the right default for app code. type=module scripts are deferred by default and additionally fetch their whole import graph." />
      </div>
    </VisualizerShell>
  );
}
