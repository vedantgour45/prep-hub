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

interface Task {
  id: string;
  label: string;
  /** Duration in ms (for the demo timeline; bar widths scale). */
  ms: number;
  kind: 'js' | 'paint' | 'input';
  /** Long task threshold is 50ms. */
  longTask?: boolean;
}
interface Frame {
  tasks: Task[];
  inputBlockedMs: number;
  caption: string;
}

function buildTimeline(): Frame[] {
  const heavy = (ms: number, label: string): Task => ({
    id: label + ms,
    label,
    ms,
    kind: 'js',
    longTask: ms > 50,
  });

  const chunked = (ms: number, label: string): Task => ({
    id: label + ms,
    label,
    ms,
    kind: 'js',
  });

  return [
    {
      tasks: [],
      inputBlockedMs: 0,
      caption: 'User taps a button. We want the next paint to happen within 200ms (good INP).',
    },
    {
      tasks: [{ id: 'click', label: 'click handler', ms: 5, kind: 'input' }],
      inputBlockedMs: 5,
      caption: 'Click handler runs (5ms). Cheap.',
    },
    {
      tasks: [
        { id: 'click', label: 'click handler', ms: 5, kind: 'input' },
        heavy(320, 'parse 4MB JSON'),
      ],
      inputBlockedMs: 325,
      caption: 'Then a 320ms JSON.parse blocks the thread. User clicks again - nothing happens.',
    },
    {
      tasks: [
        { id: 'click', label: 'click handler', ms: 5, kind: 'input' },
        heavy(320, 'parse 4MB JSON'),
        { id: 'paint', label: 'paint', ms: 12, kind: 'paint' },
      ],
      inputBlockedMs: 337,
      caption: 'Paint finally happens. INP for this interaction: ~337ms. Above the "good" threshold.',
    },
    {
      tasks: [],
      inputBlockedMs: 0,
      caption: 'Same work, chunked. We split the parse into 4 smaller pieces with yields.',
    },
    {
      tasks: [
        { id: 'click', label: 'click handler', ms: 5, kind: 'input' },
        chunked(40, 'parse chunk 1/4'),
      ],
      inputBlockedMs: 45,
      caption: 'First chunk runs (40ms - under the 50ms long-task threshold).',
    },
    {
      tasks: [
        { id: 'click', label: 'click handler', ms: 5, kind: 'input' },
        chunked(40, 'parse chunk 1/4'),
        { id: 'p1', label: 'paint', ms: 8, kind: 'paint' },
      ],
      inputBlockedMs: 53,
      caption: 'After yielding, the browser sneaks in a paint. User sees progress.',
    },
    {
      tasks: [
        { id: 'click', label: 'click handler', ms: 5, kind: 'input' },
        chunked(40, 'parse chunk 1/4'),
        { id: 'p1', label: 'paint', ms: 8, kind: 'paint' },
        chunked(40, 'parse chunk 2/4'),
        { id: 'p2', label: 'paint', ms: 8, kind: 'paint' },
        chunked(40, 'parse chunk 3/4'),
        { id: 'p3', label: 'paint', ms: 8, kind: 'paint' },
        chunked(40, 'parse chunk 4/4'),
        { id: 'p4', label: 'paint', ms: 8, kind: 'paint' },
      ],
      inputBlockedMs: 45,
      caption: 'Total work was the same. But max contiguous block is 40ms. INP stays under 50ms - feels instant.',
    },
  ];
}

export function MainThreadVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Main thread & long tasks"
      subtitle="A task over 50ms blocks input. Chunk heavy work and yield so the browser can paint."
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
        <div className="lg:col-span-8">
          <Panel title="Main thread timeline">
            <div className="p-4">
              <div className="flex items-stretch gap-1 min-h-[80px]">
                {frame.tasks.map((t) => (
                  <motion.div
                    key={t.id}
                    layout
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    style={{ width: Math.max(t.ms * 1.6, 36) }}
                    className={cn(
                      'origin-left rounded-md px-2 py-1 text-[11px] font-medium flex items-center justify-center',
                      t.kind === 'input' && 'bg-cyan-500/10 border border-cyan-500/30',
                      t.kind === 'paint' && 'bg-emerald-500/10 border border-emerald-500/30',
                      t.kind === 'js' && !t.longTask && 'bg-violet-500/10 border border-violet-500/30',
                      t.kind === 'js' && t.longTask && 'bg-[hsl(var(--danger)/0.1)] border border-[hsl(var(--danger)/0.35)] text-[hsl(var(--danger))]',
                    )}
                  >
                    {t.label}
                    {t.longTask && <span className="ml-1 text-[9px]">⚠</span>}
                  </motion.div>
                ))}
                {frame.tasks.length === 0 && (
                  <p className="text-xs text-[hsl(var(--subtle-foreground))] self-center">
                    Step to begin.
                  </p>
                )}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <Stat
                  label="Time to next paint"
                  value={`${frame.inputBlockedMs}ms`}
                  tone={frame.inputBlockedMs > 200 ? 'bad' : 'good'}
                />
                <Stat
                  label="Longest contiguous JS"
                  value={`${Math.max(0, ...frame.tasks.filter((t) => t.kind === 'js').map((t) => t.ms))}ms`}
                />
                <Stat
                  label="INP grade"
                  value={frame.inputBlockedMs > 200 ? 'poor' : frame.inputBlockedMs > 100 ? 'needs work' : 'good'}
                />
              </div>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <Panel title="Legend">
            <ul className="p-4 text-[13px] space-y-1.5">
              <li><span className="inline-block w-3 h-3 rounded mr-2 bg-cyan-500" />input handler</li>
              <li><span className="inline-block w-3 h-3 rounded mr-2 bg-violet-500" />JavaScript task</li>
              <li><span className="inline-block w-3 h-3 rounded mr-2 bg-[hsl(var(--danger))]" />long task (&gt;50ms)</li>
              <li><span className="inline-block w-3 h-3 rounded mr-2 bg-emerald-500" />paint</li>
            </ul>
          </Panel>
          <InterviewAnswer text={VISUALIZER_ANSWERS['main-thread']} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
        {label}
      </p>
      <p
        className={cn(
          'mt-0.5 font-medium text-sm',
          tone === 'bad' && 'text-[hsl(var(--danger))]',
          tone === 'good' && 'text-[hsl(var(--success))]',
        )}
      >
        {value}
      </p>
    </div>
  );
}
