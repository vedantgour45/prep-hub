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
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type Stage = 'server' | 'html' | 'js-loading' | 'hydrating' | 'interactive' | 'mismatch';
interface Frame {
  stage: Stage;
  html: string;
  jsLoaded: boolean;
  interactive: boolean;
  errors: string[];
  caption: string;
}

function buildSuccess(): Frame[] {
  return [
    {
      stage: 'server',
      html: '',
      jsLoaded: false,
      interactive: false,
      errors: [],
      caption: 'User requests /post/42. The Node server renders the React tree to HTML.',
    },
    {
      stage: 'html',
      html: '<article><h1>Post 42</h1><button>Like (0)</button></article>',
      jsLoaded: false,
      interactive: false,
      errors: [],
      caption: 'Server streams HTML to the browser. Page paints - content is visible, but the button is dead.',
    },
    {
      stage: 'js-loading',
      html: '<article><h1>Post 42</h1><button>Like (0)</button></article>',
      jsLoaded: false,
      interactive: false,
      errors: [],
      caption: 'Browser downloads the JS bundle. HTML still visible, still not interactive.',
    },
    {
      stage: 'hydrating',
      html: '<article><h1>Post 42</h1><button>Like (0)</button></article>',
      jsLoaded: true,
      interactive: false,
      errors: [],
      caption: 'React mounts on top of the existing DOM. It walks the tree and attaches event listeners - no DOM mutations if the trees match.',
    },
    {
      stage: 'interactive',
      html: '<article><h1>Post 42</h1><button>Like (0)</button></article>',
      jsLoaded: true,
      interactive: true,
      errors: [],
      caption: 'Hydration complete. The button is now interactive. State and effects can run.',
    },
  ];
}

function buildMismatch(): Frame[] {
  return [
    {
      stage: 'server',
      html: '',
      jsLoaded: false,
      interactive: false,
      errors: [],
      caption: 'Server renders the page. Date.now() reads 1700000000.',
    },
    {
      stage: 'html',
      html: '<p>Server says: 1700000000</p>',
      jsLoaded: false,
      interactive: false,
      errors: [],
      caption: 'Server HTML arrives in the browser.',
    },
    {
      stage: 'hydrating',
      html: '<p>Server says: 1700000000</p>',
      jsLoaded: true,
      interactive: false,
      errors: [],
      caption: 'React begins hydration. It re-runs the component, which calls Date.now() AGAIN.',
    },
    {
      stage: 'mismatch',
      html: '<p>Server says: 1700000000</p> <p>Client wanted: 1700000123</p>',
      jsLoaded: true,
      interactive: false,
      errors: [
        'Hydration failed: server-rendered HTML did not match the client.',
        'Expected: "Server says: 1700000000"',
        'Got: "Server says: 1700000123"',
      ],
      caption: 'Client tree differs from server HTML. React warns, throws away the SSR markup, and re-renders from scratch - losing the perf win.',
    },
  ];
}

const SCENARIOS = {
  success: { label: 'Successful hydration', build: buildSuccess },
  mismatch: { label: 'Hydration mismatch', build: buildMismatch },
} as const;
type Scenario = keyof typeof SCENARIOS;

export function HydrationVisualizer() {
  const [scenario, setScenario] = useState<Scenario>('success');
  const timeline = useMemo(() => SCENARIOS[scenario].build(), [scenario]);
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
      title="SSR & hydration"
      subtitle="Server sends HTML. Client JS attaches event listeners. Mismatches between the two cause the dreaded hydration error."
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
      <div className="mb-3 flex gap-2">
        {(Object.keys(SCENARIOS) as Scenario[]).map((s) => (
          <button
            key={s}
            onClick={() => {
              setScenario(s);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
              scenario === s
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            {SCENARIOS[s].label}
          </button>
        ))}
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <Panel title="Browser viewport">
            <div className="p-4 min-h-[200px] bg-[hsl(var(--surface-muted))]">
              {frame.html ? (
                <motion.div
                  key={frame.html}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    'rounded-md bg-white text-zinc-900 border p-4 font-mono text-[13px] leading-relaxed',
                    frame.stage === 'mismatch' ? 'border-[hsl(var(--danger)/0.5)]' : 'border-[hsl(var(--border-soft))]',
                  )}
                  dangerouslySetInnerHTML={{ __html: frame.html }}
                />
              ) : (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">
                  No HTML yet - server is rendering.
                </p>
              )}
            </div>
            <div className="px-4 py-3 border-t border-[hsl(var(--border-soft))] flex flex-wrap items-center gap-2 text-[11px]">
              <Badge label="JS loaded" on={frame.jsLoaded} />
              <Badge label="Interactive" on={frame.interactive} />
              {frame.stage === 'mismatch' && (
                <Badge label="Hydration error" on tone="danger" />
              )}
            </div>
          </Panel>

          {frame.errors.length > 0 && (
            <div className="mt-4">
              <Panel title="Console errors">
                <pre className="p-4 text-[12.5px] font-mono leading-relaxed bg-[hsl(var(--danger)/0.1)] text-[hsl(var(--danger))]">
                  {frame.errors.join('\n')}
                </pre>
              </Panel>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <Panel title="Common mismatch causes">
            <ul className="p-4 text-[13px] space-y-1.5 text-[hsl(var(--muted-foreground))]">
              <li>• Date / random / Math.random() rendered without guards</li>
              <li>• window / localStorage reads during render (server has neither)</li>
              <li>• Time zones - server local vs client local</li>
              <li>• Browser extensions injecting attributes into the HTML</li>
              <li>• Whitespace / invalid HTML nesting (e.g. &lt;div&gt; inside &lt;p&gt;)</li>
            </ul>
          </Panel>
          <InterviewAnswer text="Hydration is the process where React takes the server-rendered HTML and attaches event listeners + state without re-creating the DOM. The server tree and the client's first render MUST match. Any divergence (Date.now(), window references, locale differences) triggers a hydration error: React discards SSR markup and re-renders, losing the SSR perf win. Fix with useEffect for client-only values, suppressHydrationWarning sparingly, or matching server output deterministically." />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Badge({
  label,
  on,
  tone = 'normal',
}: {
  label: string;
  on: boolean;
  tone?: 'normal' | 'danger';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider',
        !on && 'bg-[hsl(var(--surface-muted))] text-[hsl(var(--subtle-foreground))]',
        on && tone === 'normal' && 'bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))]',
        on && tone === 'danger' && 'bg-[hsl(var(--danger)/0.15)] text-[hsl(var(--danger))]',
      )}
    >
      <span
        className={cn(
          'w-1.5 h-1.5 rounded-full',
          !on && 'bg-[hsl(var(--border))]',
          on && tone === 'normal' && 'bg-[hsl(var(--success))]',
          on && tone === 'danger' && 'bg-[hsl(var(--danger))]',
        )}
      />
      {label}
    </span>
  );
}
