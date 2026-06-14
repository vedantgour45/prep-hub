import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  SourceView,
  StepControls,
  useAutoPlay,
} from './_shared';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface HookSlot {
  index: number;
  kind: 'useState' | 'useEffect' | 'useRef';
  label: string;
  value: string;
  active?: boolean;
}
interface Frame {
  line: number | null;
  renderNo: number;
  slots: HookSlot[];
  caption: string;
  effect?: string | null;
}

const SOURCE = [
  'function Counter() {',
  '  const [count, setCount] = useState(0);   // slot 0',
  "  const [name, setName] = useState('Ada'); // slot 1",
  '  const renders = useRef(0);               // slot 2',
  '  useEffect(() => {                        // slot 3',
  '    renders.current += 1;',
  '  });',
  '  return <button onClick={() => setCount(c => c + 1)}>{count}</button>;',
  '}',
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];

  // Render 1
  frames.push({
    line: 1,
    renderNo: 1,
    slots: [],
    effect: null,
    caption: 'Render 1 begins. React initializes an empty slot list for this component.',
  });
  frames.push({
    line: 2,
    renderNo: 1,
    slots: [{ index: 0, kind: 'useState', label: 'count', value: '0', active: true }],
    caption: 'useState fills slot 0 with the initial value 0.',
  });
  frames.push({
    line: 3,
    renderNo: 1,
    slots: [
      { index: 0, kind: 'useState', label: 'count', value: '0' },
      { index: 1, kind: 'useState', label: 'name', value: '"Ada"', active: true },
    ],
    caption: 'Second useState fills slot 1.',
  });
  frames.push({
    line: 4,
    renderNo: 1,
    slots: [
      { index: 0, kind: 'useState', label: 'count', value: '0' },
      { index: 1, kind: 'useState', label: 'name', value: '"Ada"' },
      { index: 2, kind: 'useRef', label: 'renders', value: '{ current: 0 }', active: true },
    ],
    caption: 'useRef in slot 2. Refs are mutable holders; React keeps the same object across renders.',
  });
  frames.push({
    line: 5,
    renderNo: 1,
    slots: [
      { index: 0, kind: 'useState', label: 'count', value: '0' },
      { index: 1, kind: 'useState', label: 'name', value: '"Ada"' },
      { index: 2, kind: 'useRef', label: 'renders', value: '{ current: 0 }' },
      { index: 3, kind: 'useEffect', label: 'effect', value: 'pending', active: true },
    ],
    caption: 'useEffect schedules a callback for AFTER commit. Slot 3 stores it.',
  });
  frames.push({
    line: null,
    renderNo: 1,
    slots: [
      { index: 0, kind: 'useState', label: 'count', value: '0' },
      { index: 1, kind: 'useState', label: 'name', value: '"Ada"' },
      { index: 2, kind: 'useRef', label: 'renders', value: '{ current: 1 }' },
      { index: 3, kind: 'useEffect', label: 'effect', value: 'ran' },
    ],
    effect: 'renders.current += 1  →  renders.current is now 1',
    caption: 'After commit, React runs the effect. renders.current is bumped to 1.',
  });

  // Render 2 - after a setCount(c => c + 1)
  frames.push({
    line: 1,
    renderNo: 2,
    slots: [
      { index: 0, kind: 'useState', label: 'count', value: '0' },
      { index: 1, kind: 'useState', label: 'name', value: '"Ada"' },
      { index: 2, kind: 'useRef', label: 'renders', value: '{ current: 1 }' },
      { index: 3, kind: 'useEffect', label: 'effect', value: 'ran' },
    ],
    caption: 'User clicks. setCount queues an update. React calls Counter again.',
  });
  frames.push({
    line: 2,
    renderNo: 2,
    slots: [
      { index: 0, kind: 'useState', label: 'count', value: '1', active: true },
      { index: 1, kind: 'useState', label: 'name', value: '"Ada"' },
      { index: 2, kind: 'useRef', label: 'renders', value: '{ current: 1 }' },
      { index: 3, kind: 'useEffect', label: 'effect', value: 'ran' },
    ],
    caption: 'First call → slot 0 → React returns the NEW value 1, not the initial.',
  });
  frames.push({
    line: null,
    renderNo: 2,
    slots: [
      { index: 0, kind: 'useState', label: 'count', value: '1' },
      { index: 1, kind: 'useState', label: 'name', value: '"Ada"' },
      { index: 2, kind: 'useRef', label: 'renders', value: '{ current: 2 }' },
      { index: 3, kind: 'useEffect', label: 'effect', value: 'ran' },
    ],
    effect: 'renders.current += 1  →  renders.current is now 2',
    caption: 'Effect re-runs after commit because there is no deps array. Slots are matched by ORDER.',
  });

  return frames;
}

export function ReactHooksVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="React hooks"
      subtitle="Hooks fill numbered slots in render order. That's why you can't call them in conditionals."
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
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={SOURCE} activeLine={frame.line} />
          </Panel>
          <Panel title="Effect output">
            <div className="p-4 min-h-[80px] font-mono text-[13px]">
              {frame.effect ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {frame.effect}
                </motion.div>
              ) : (
                <p className="text-[hsl(var(--subtle-foreground))]">No effect has run yet.</p>
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['react-hooks']} />
        </div>

        <div className="lg:col-span-7">
          <Panel title={`Hook slots - render #${frame.renderNo}`}>
            <div className="p-4 space-y-2 min-h-[260px]">
              <AnimatePresence initial={false}>
                {frame.slots.map((s) => (
                  <motion.div
                    key={s.index}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      'flex items-center gap-3 p-3 rounded-md border',
                      s.active
                        ? 'bg-[hsl(var(--primary-soft))] border-[hsl(var(--primary))]'
                        : 'bg-[hsl(var(--surface))] border-[hsl(var(--border-soft))]',
                    )}
                  >
                    <span className="w-6 h-6 rounded-md bg-[hsl(var(--surface-muted))] grid place-items-center text-[11px] font-mono">
                      {s.index}
                    </span>
                    <span className="text-[11px] uppercase tracking-wider text-[hsl(var(--muted-foreground))] w-20">
                      {s.kind}
                    </span>
                    <span className="font-mono text-[13px] font-medium">{s.label}</span>
                    <span className="text-[hsl(var(--subtle-foreground))]">=</span>
                    <span className="font-mono text-[13px] flex-1">{s.value}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {frame.slots.length === 0 && (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">No hooks have run yet.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
