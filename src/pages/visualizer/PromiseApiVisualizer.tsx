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
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

type ApiName = 'all' | 'allSettled' | 'race' | 'any';
type PStatus = 'pending' | 'fulfilled' | 'rejected';
interface Promise3 {
  id: string;
  label: string;
  delay: number;
  outcome: 'resolve' | 'reject';
  value: string;
  status: PStatus;
}
interface Frame {
  promises: Promise3[];
  /** What the aggregator returns at this point. */
  result: string | null;
  resultKind: 'pending' | 'fulfilled' | 'rejected' | null;
  caption: string;
}

const BASE: Omit<Promise3, 'status'>[] = [
  { id: 'a', label: 'fetchUser()',  delay: 200, outcome: 'resolve', value: 'User { id:1 }' },
  { id: 'b', label: 'fetchPosts()', delay: 500, outcome: 'reject',  value: 'Error "500"' },
  { id: 'c', label: 'fetchPrefs()', delay: 800, outcome: 'resolve', value: 'Prefs { theme }' },
];

function withStatus(states: Record<string, PStatus>): Promise3[] {
  return BASE.map((p) => ({ ...p, status: states[p.id] ?? 'pending' }));
}

function buildAll(): Frame[] {
  return [
    { promises: withStatus({}), result: null, resultKind: 'pending', caption: 'Promise.all waits for every promise to fulfill. Any reject = whole thing rejects immediately.' },
    { promises: withStatus({ a: 'fulfilled' }), result: null, resultKind: 'pending', caption: 'fetchUser resolves at 200ms. Still waiting on the rest.' },
    { promises: withStatus({ a: 'fulfilled', b: 'rejected' }), result: 'Error "500"', resultKind: 'rejected', caption: 'fetchPosts rejects at 500ms. Promise.all rejects RIGHT NOW with that error. Pending ones keep running but their results are ignored.' },
    { promises: withStatus({ a: 'fulfilled', b: 'rejected', c: 'fulfilled' }), result: 'Error "500"', resultKind: 'rejected', caption: 'fetchPrefs eventually resolves - too late. The aggregate is already rejected.' },
  ];
}

function buildAllSettled(): Frame[] {
  return [
    { promises: withStatus({}), result: null, resultKind: 'pending', caption: 'allSettled waits for ALL to settle (fulfill OR reject) and returns one entry per input.' },
    { promises: withStatus({ a: 'fulfilled' }), result: null, resultKind: 'pending', caption: 'fetchUser fulfills. Keep waiting.' },
    { promises: withStatus({ a: 'fulfilled', b: 'rejected' }), result: null, resultKind: 'pending', caption: 'fetchPosts rejects. allSettled does NOT short-circuit - keep going.' },
    {
      promises: withStatus({ a: 'fulfilled', b: 'rejected', c: 'fulfilled' }),
      result: '[ {status:"fulfilled",value:User}, {status:"rejected",reason:Error}, {status:"fulfilled",value:Prefs} ]',
      resultKind: 'fulfilled',
      caption: 'All settled. Returns one structured result per promise - winners + losers. Best when you want partial success.',
    },
  ];
}

function buildRace(): Frame[] {
  return [
    { promises: withStatus({}), result: null, resultKind: 'pending', caption: 'race settles with the FIRST settled - whether fulfilled or rejected.' },
    { promises: withStatus({ a: 'fulfilled' }), result: 'User { id:1 }', resultKind: 'fulfilled', caption: 'fetchUser fulfills at 200ms - race is done. The other two keep running but their results are ignored.' },
  ];
}

function buildAny(): Frame[] {
  return [
    { promises: withStatus({}), result: null, resultKind: 'pending', caption: 'any resolves with the first FULFILLED, ignoring rejections. Rejects only if ALL reject.' },
    { promises: withStatus({ a: 'fulfilled' }), result: 'User { id:1 }', resultKind: 'fulfilled', caption: 'fetchUser fulfills first - any settles with that value. The rejection from fetchPosts is ignored.' },
  ];
}

const APIS: Record<ApiName, { label: string; build: () => Frame[]; description: string }> = {
  all: { label: 'Promise.all', build: buildAll, description: 'Fail-fast. All must succeed.' },
  allSettled: { label: 'Promise.allSettled', build: buildAllSettled, description: 'Wait for everything; report each.' },
  race: { label: 'Promise.race', build: buildRace, description: 'First to settle (any way).' },
  any: { label: 'Promise.any', build: buildAny, description: 'First to fulfill; ignore rejections.' },
};

export function PromiseApiVisualizer() {
  const [api, setApi] = useState<ApiName>('all');
  const timeline = useMemo(() => APIS[api].build(), [api]);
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
      title="Promise.all vs allSettled vs race vs any"
      subtitle="Same three inputs; four different combinators. Step through to see which one fits."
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
      <div className="mb-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(APIS) as ApiName[]).map((a) => (
          <button
            key={a}
            onClick={() => {
              setApi(a);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-auto px-3 py-2 rounded-md text-left text-xs border transition-colors',
              api === a
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            <p className="font-medium">{APIS[a].label}</p>
            <p
              className={cn(
                'mt-0.5 text-[11px]',
                api === a
                  ? 'text-[hsl(var(--primary-foreground)/0.8)]'
                  : 'text-[hsl(var(--muted-foreground))]',
              )}
            >
              {APIS[a].description}
            </p>
          </button>
        ))}
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <Panel title="Promises in flight">
            <div className="p-4 space-y-2">
              {frame.promises.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-md border',
                    p.status === 'pending' && 'bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.35)]',
                    p.status === 'fulfilled' && 'bg-[hsl(var(--success)/0.1)] border-[hsl(var(--success)/0.35)]',
                    p.status === 'rejected' && 'bg-[hsl(var(--danger)/0.1)] border-[hsl(var(--danger)/0.35)]',
                  )}
                >
                  <span className="text-[10px] font-medium uppercase tracking-wider w-20">
                    {p.status}
                  </span>
                  <span className="font-mono text-[13px] flex-1">{p.label}</span>
                  <span className="text-[11px] text-[hsl(var(--muted-foreground))]">{p.delay}ms</span>
                  <span className="font-mono text-[12px]">→ {p.value}</span>
                </motion.div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Aggregate result">
            <div className="p-4 min-h-[120px]">
              <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
                {APIS[api].label} status
              </p>
              <motion.p
                key={String(frame.result)}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  'mt-1 font-mono text-[13px] break-words',
                  frame.resultKind === 'rejected' && 'text-[hsl(var(--danger))]',
                  frame.resultKind === 'fulfilled' && 'text-[hsl(var(--success))]',
                  frame.resultKind === 'pending' && 'text-[hsl(var(--warning))]',
                )}
              >
                {frame.result ?? '- pending -'}
              </motion.p>
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Promise.all → fail-fast for parallel calls that all must succeed. Promise.allSettled → wait for everything, report each (best for partial success). Promise.race → first to settle (any way) wins. Promise.any → first to FULFILL; rejects only when every input rejects (AggregateError)." />
        </div>
      </div>
    </VisualizerShell>
  );
}
