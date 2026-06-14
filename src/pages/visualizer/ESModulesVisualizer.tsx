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

type Loc = 'main' | 'utils' | 'logger' | 'phase';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'parser' | 'linker' | 'evaluator' | null;
  activeId: string | null;
  consoleLines: string[];
}

type Scenario = 'normal' | 'circular' | 'treeshake';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(scenario: Scenario): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      consoleLines: f.consoleLines ?? prev.consoleLines,
    });
  };

  if (scenario === 'normal') {
    frames.push({
      items: [it('ph', 'PHASE 1 · Parse', 'phase', 'primary')],
      caption: 'main.js → imports utils.js → imports logger.js. Three phases: parse, instantiate, evaluate.',
      actor: null,
      activeId: null,
      consoleLines: [],
    });
    push({
      items: [
        it('ph', 'PHASE 1 · Parse', 'phase', 'primary'),
        it('e1', "import { sum } from './utils'", 'main', 'neutral'),
        it('e2', "import { log } from './logger'", 'utils', 'neutral'),
      ],
      actor: 'parser',
      activeId: 'e1',
      caption:
        '→ Parse: static imports are discovered WITHOUT running any code - the whole graph is known upfront. (This is why imports must be top-level.)',
    });
    push({
      items: [
        it('ph', 'PHASE 2 · Instantiate', 'phase', 'warning'),
        it('b1', 'live binding: sum ⇄', 'main', 'warning'),
        it('b2', 'live binding: log ⇄', 'utils', 'warning'),
      ],
      actor: 'linker',
      activeId: 'b1',
      caption:
        '→ Instantiate: memory is wired up with LIVE BINDINGS - imports are views onto the exporting module, not copies (unlike CJS).',
    });
    push({
      items: [
        it('ph', 'PHASE 3 · Evaluate', 'phase', 'success'),
        it('x1', 'logger.js runs ✓', 'logger', 'success'),
      ],
      actor: 'evaluator',
      activeId: 'x1',
      consoleLines: ['logger ready'],
      caption: '→ Evaluate runs DEPTH-FIRST: the leaf (logger.js) executes first.',
    });
    push({
      items: [
        it('ph', 'PHASE 3 · Evaluate', 'phase', 'success'),
        it('x1', 'logger.js ✓', 'logger', 'success'),
        it('x2', 'utils.js runs ✓', 'utils', 'success'),
      ],
      actor: 'evaluator',
      activeId: 'x2',
      consoleLines: ['logger ready', 'utils ready'],
      caption: 'Then utils.js - its import of log is already initialized.',
    });
    push({
      items: [
        it('ph', 'PHASE 3 · Evaluate', 'phase', 'success'),
        it('x1', 'logger.js ✓', 'logger', 'success'),
        it('x2', 'utils.js ✓', 'utils', 'success'),
        it('x3', 'main.js runs ✓', 'main', 'success'),
      ],
      actor: 'evaluator',
      activeId: 'x3',
      consoleLines: ['logger ready', 'utils ready', 'sum(2,3) = 5'],
      caption: 'Finally main.js. Each module evaluates exactly ONCE - later imports reuse the instance.',
    });
  } else if (scenario === 'circular') {
    frames.push({
      items: [it('ph', 'main.js ⇄ utils.js (circular!)', 'phase', 'danger')],
      caption: 'main imports utils, and utils imports main back. How does ESM survive this?',
      actor: null,
      activeId: null,
      consoleLines: [],
    });
    push({
      items: [
        it('ph', 'Parse + Instantiate', 'phase', 'warning'),
        it('b1', 'binding: main.config ⇄', 'utils', 'warning'),
        it('b2', 'binding: utils.sum ⇄', 'main', 'warning'),
      ],
      actor: 'linker',
      caption:
        '→ Because linking happens BEFORE evaluation, both directions get live bindings wired even in a cycle.',
    });
    push({
      items: [
        it('ph', 'Evaluate utils.js first', 'phase', 'warning'),
        it('x1', 'reads main.config → TDZ!', 'utils', 'danger'),
      ],
      actor: 'evaluator',
      activeId: 'x1',
      caption:
        '→ utils evaluates first and reads main.config at its top level - but main has not run yet: the binding exists but is UNINITIALIZED (ReferenceError if touched now).',
    });
    push({
      items: [
        it('ph', 'Evaluate', 'phase', 'success'),
        it('x1', 'utils: uses config INSIDE a function ✓', 'utils', 'success'),
        it('x2', 'main.js runs, config initialized', 'main', 'success'),
      ],
      actor: 'evaluator',
      activeId: 'x2',
      consoleLines: ['cycle survived'],
      caption:
        'The fix: defer the access into a function called later - by call time the live binding is initialized. CJS would have handed you a stale partial copy instead. Best fix of all: break the cycle.',
    });
  } else {
    frames.push({
      items: [
        it('e1', 'export sum (used)', 'utils', 'success'),
        it('e2', 'export multiply (unused)', 'utils', 'warning'),
        it('e3', 'export legacyHelper (unused)', 'utils', 'warning'),
      ],
      caption: 'utils.js exports three functions; main.js imports only sum. Build time…',
      actor: null,
      activeId: null,
      consoleLines: [],
    });
    push({
      items: [
        it('e1', 'sum - reachable from entry', 'utils', 'success'),
        it('e2', 'multiply - no importer', 'utils', 'danger'),
        it('e3', 'legacyHelper - no importer', 'utils', 'danger'),
      ],
      actor: 'parser',
      activeId: 'e2',
      caption:
        '→ Because ESM imports are STATIC, the bundler can prove which exports are never imported - without running anything.',
    });
    push({
      items: [it('e1', 'sum ✓ (in bundle)', 'utils', 'success')],
      actor: 'parser',
      activeId: 'e1',
      caption:
        '→ Tree-shaking: multiply and legacyHelper are dropped from the bundle entirely. This is impossible to do reliably with CJS require(dynamicPath) - static structure is the price of admission.',
    });
  }

  return frames;
}

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: 'Three phases' },
  { id: 'circular', label: 'Circular imports' },
  { id: 'treeshake', label: 'Tree-shaking' },
];

export function ESModulesVisualizer() {
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(scenario);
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
      title="ES modules"
      subtitle="Parse → instantiate → evaluate. Live bindings, cycle survival, and why tree-shaking is possible."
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
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setScenario(s.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              scenario === s.id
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
          <Panel title="Console">
            <div className="p-4 min-h-[80px] font-mono text-[13px] space-y-1">
              {frame.consoleLines.length === 0 ? (
                <p className="text-[hsl(var(--subtle-foreground))]">-</p>
              ) : (
                frame.consoleLines.map((l, i) => <p key={i}>{l}</p>)
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="ES modules load in three phases: parsing discovers the static import graph without executing code, instantiation allocates exports and wires LIVE bindings (imports are views, not copies), and evaluation runs each module once, depth-first. The static structure is what enables tree-shaking and lets circular imports work - both sides get bindings before either runs, though touching an uninitialized binding at top level throws. CommonJS, by contrast, copies values at require time and resolves dynamically, so cycles yield stale partial objects and dead-code elimination is unreliable." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Module graph">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Parser" active={frame.actor === 'parser'} />
                <Actor label="Linker" active={frame.actor === 'linker'} />
                <Actor label="Evaluator" active={frame.actor === 'evaluator'} />
              </div>
              <FlowZone title="Status" direction="row" empty="·">
                {inZone('phase')}
              </FlowZone>
              <div className="mt-3 flex flex-col gap-3">
                <FlowZone title="main.js (entry)" direction="row" minH="min-h-[56px]" empty="·">
                  {inZone('main')}
                </FlowZone>
                <FlowZone title="utils.js" direction="row" minH="min-h-[56px]" empty="·">
                  {inZone('utils')}
                </FlowZone>
                <FlowZone title="logger.js (leaf)" direction="row" minH="min-h-[56px]" empty="·">
                  {inZone('logger')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
