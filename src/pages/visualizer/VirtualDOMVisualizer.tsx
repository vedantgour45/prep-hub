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

interface VNode {
  id: string;
  type: string;
  text?: string;
  status: 'same' | 'new' | 'updated' | 'removed';
}
interface Frame {
  prev: VNode[];
  next: VNode[];
  patch: string[];
  caption: string;
}

function buildTimeline(): Frame[] {
  const baseList: VNode[] = [
    { id: 'h1', type: '<h1>', text: 'Todos', status: 'same' },
    { id: 'li-1', type: '<li>', text: 'Buy milk', status: 'same' },
    { id: 'li-2', type: '<li>', text: 'Walk dog', status: 'same' },
  ];

  return [
    {
      prev: baseList,
      next: baseList,
      patch: [],
      caption: 'Initial render. Both old and new trees are identical.',
    },
    {
      prev: baseList,
      next: [
        { id: 'h1', type: '<h1>', text: 'Todos', status: 'same' },
        { id: 'li-1', type: '<li>', text: 'Buy oat milk', status: 'updated' },
        { id: 'li-2', type: '<li>', text: 'Walk dog', status: 'same' },
      ],
      patch: [],
      caption: 'User edits item 1. State changes - React builds a new virtual DOM tree.',
    },
    {
      prev: baseList,
      next: [
        { id: 'h1', type: '<h1>', text: 'Todos', status: 'same' },
        { id: 'li-1', type: '<li>', text: 'Buy oat milk', status: 'updated' },
        { id: 'li-2', type: '<li>', text: 'Walk dog', status: 'same' },
      ],
      patch: ['diff <h1> Todos … unchanged'],
      caption: 'Reconciliation begins. Diff <h1> first - same type, same children. Skip.',
    },
    {
      prev: baseList,
      next: [
        { id: 'h1', type: '<h1>', text: 'Todos', status: 'same' },
        { id: 'li-1', type: '<li>', text: 'Buy oat milk', status: 'updated' },
        { id: 'li-2', type: '<li>', text: 'Walk dog', status: 'same' },
      ],
      patch: ['diff <h1> Todos … unchanged', 'diff <li#li-1>: text changed → "Buy oat milk"'],
      caption: 'Diff first <li>. Same key, same type, different text. Record a text patch.',
    },
    {
      prev: baseList,
      next: [
        { id: 'h1', type: '<h1>', text: 'Todos', status: 'same' },
        { id: 'li-1', type: '<li>', text: 'Buy oat milk', status: 'updated' },
        { id: 'li-2', type: '<li>', text: 'Walk dog', status: 'same' },
      ],
      patch: [
        'diff <h1> Todos … unchanged',
        'diff <li#li-1>: text changed → "Buy oat milk"',
        'diff <li#li-2>: unchanged',
      ],
      caption: 'Diff second <li>. Identical to previous. Skip.',
    },
    {
      prev: baseList,
      next: [
        { id: 'h1', type: '<h1>', text: 'Todos', status: 'same' },
        { id: 'li-1', type: '<li>', text: 'Buy oat milk', status: 'same' },
        { id: 'li-2', type: '<li>', text: 'Walk dog', status: 'same' },
      ],
      patch: [
        'diff <h1> Todos … unchanged',
        'diff <li#li-1>: text changed → "Buy oat milk"',
        'diff <li#li-2>: unchanged',
        'COMMIT: 1 DOM mutation (textContent on first li)',
      ],
      caption: 'Commit phase. ONE real DOM mutation - not three. The rest of the page is untouched.',
    },
  ];
}

export function VirtualDOMVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Virtual DOM"
      subtitle="React diffs the new tree against the old one, then commits the minimum set of DOM ops."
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
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TreePanel title="Previous tree" nodes={frame.prev} ghost />
          <TreePanel title="Next tree" nodes={frame.next} />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Diff / patch list">
            <div className="p-4 min-h-[160px] font-mono text-[12.5px] space-y-1">
              {frame.patch.length === 0 ? (
                <p className="text-[hsl(var(--subtle-foreground))]">No patches yet.</p>
              ) : (
                frame.patch.map((p, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(p.startsWith('COMMIT') && 'text-[hsl(var(--primary))] font-semibold')}
                  >
                    {p}
                  </motion.div>
                ))
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['virtual-dom']} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function TreePanel({
  title,
  nodes,
  ghost,
}: {
  title: string;
  nodes: VNode[];
  ghost?: boolean;
}) {
  return (
    <Panel title={title}>
      <div className={cn('p-4 space-y-1.5', ghost && 'opacity-70')}>
        {nodes.map((n) => (
          <motion.div
            key={n.id}
            layout
            transition={{ duration: 0.25 }}
            className={cn(
              'flex items-center gap-2 p-2 rounded-md border font-mono text-[12.5px]',
              n.status === 'same' && 'bg-[hsl(var(--surface-muted))] border-[hsl(var(--border-soft))]',
              n.status === 'updated' && 'bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.35)]',
              n.status === 'new' && 'bg-[hsl(var(--success)/0.1)] border-[hsl(var(--success)/0.35)]',
              n.status === 'removed' && 'bg-[hsl(var(--danger)/0.1)] border-[hsl(var(--danger)/0.35)] line-through',
            )}
          >
            <span className="text-[hsl(var(--muted-foreground))]">{n.type}</span>
            <span>{n.text}</span>
            {!ghost && n.status !== 'same' && (
              <span className="ml-auto text-[10px] uppercase tracking-wider text-[hsl(var(--warning))]">
                {n.status}
              </span>
            )}
          </motion.div>
        ))}
      </div>
    </Panel>
  );
}
