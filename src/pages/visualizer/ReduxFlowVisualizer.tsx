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

type Node = 'ui' | 'action' | 'middleware' | 'reducer' | 'store' | 'subscribers';
interface Frame {
  active: Node | null;
  payload: string | null;
  storeBefore: string;
  storeAfter: string;
  caption: string;
}

const NODES: { id: Node; label: string; description: string }[] = [
  { id: 'ui', label: 'UI', description: "Component calls dispatch(addItem('Book'))" },
  { id: 'action', label: 'Action', description: '{ type: "cart/add", payload: "Book" }' },
  { id: 'middleware', label: 'Middleware', description: 'Logger, thunks, RTK Query - runs before reducer' },
  { id: 'reducer', label: 'Reducer', description: '(state, action) → new state - pure function' },
  { id: 'store', label: 'Store', description: 'Holds the single immutable state' },
  { id: 'subscribers', label: 'Subscribers', description: 'useSelector hooks re-run; matching components re-render' },
];

function buildTimeline(): Frame[] {
  const before = '{ items: [] }';
  const after = '{ items: ["Book"] }';
  return [
    {
      active: null,
      payload: null,
      storeBefore: before,
      storeAfter: before,
      caption: 'A user clicks Add to cart. State will flow strictly one direction.',
    },
    {
      active: 'ui',
      payload: 'dispatch(addItem("Book"))',
      storeBefore: before,
      storeAfter: before,
      caption: 'The component dispatches an action describing what happened.',
    },
    {
      active: 'action',
      payload: '{ type: "cart/add", payload: "Book" }',
      storeBefore: before,
      storeAfter: before,
      caption: 'The action is a plain serializable object. The UI does not mutate state directly.',
    },
    {
      active: 'middleware',
      payload: '{ type: "cart/add", payload: "Book" }',
      storeBefore: before,
      storeAfter: before,
      caption: 'Middleware sees the action first - logger prints it, thunks may dispatch more actions.',
    },
    {
      active: 'reducer',
      payload: '(state, action) => newState',
      storeBefore: before,
      storeAfter: before,
      caption: 'Reducer receives current state and the action. Returns the next state immutably.',
    },
    {
      active: 'store',
      payload: null,
      storeBefore: before,
      storeAfter: after,
      caption: 'Store swaps its state reference. The new state is the source of truth.',
    },
    {
      active: 'subscribers',
      payload: null,
      storeBefore: before,
      storeAfter: after,
      caption: 'useSelector hooks notice their slice changed. React re-renders only the matching components.',
    },
  ];
}

export function ReduxFlowVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Redux data flow"
      subtitle="UI → action → middleware → reducer → store → subscribers. Always one direction."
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
        <div className="lg:col-span-7">
          <Panel title="Flow">
            <div className="p-4 space-y-3">
              {NODES.map((n, i) => {
                const active = frame.active === n.id;
                return (
                  <div key={n.id} className="space-y-2">
                    <motion.div
                      animate={{ scale: active ? 1.02 : 1 }}
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-md border transition-colors',
                        active
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                          : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                      )}
                    >
                      <span className={cn(
                        'w-7 h-7 rounded-md grid place-items-center text-[12px] font-semibold',
                        active ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]' : 'bg-[hsl(var(--surface-muted))] text-[hsl(var(--muted-foreground))]',
                      )}>
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <p className={cn('text-[14px] font-medium', active && 'text-[hsl(var(--primary))]')}>
                          {n.label}
                        </p>
                        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                          {n.description}
                        </p>
                      </div>
                    </motion.div>
                    {i < NODES.length - 1 && (
                      <div className="ml-[34px] h-3 w-px bg-[hsl(var(--border))]" />
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="In flight">
            <div className="p-4 min-h-[80px] font-mono text-[13px]">
              {frame.payload ? (
                <motion.div
                  key={frame.payload}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {frame.payload}
                </motion.div>
              ) : (
                <p className="text-[hsl(var(--subtle-foreground))]">Nothing in flight.</p>
              )}
            </div>
          </Panel>

          <Panel title="Store state">
            <div className="p-4 space-y-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">before</p>
                <p className="font-mono text-[13px]">{frame.storeBefore}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">after</p>
                <motion.p
                  key={frame.storeAfter}
                  initial={{ scale: 1.1, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4 }}
                  className="font-mono text-[13px] text-[hsl(var(--foreground))]"
                >
                  {frame.storeAfter}
                </motion.p>
              </div>
            </div>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['redux-flow']} />
        </div>
      </div>
    </VisualizerShell>
  );
}
