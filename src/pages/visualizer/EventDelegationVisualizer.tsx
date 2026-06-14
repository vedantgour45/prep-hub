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
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type NodeId = 'document' | 'ul' | 'li-1' | 'li-2' | 'li-3' | 'span';
interface Frame {
  line: number | null;
  phase: 'capture' | 'target' | 'bubble';
  /** Node currently receiving the event. */
  current: NodeId | null;
  /** Where the listener actually fires. */
  fired: NodeId[];
  log: string[];
  caption: string;
}

const SOURCE = [
  "// One listener on the parent <ul>",
  "ul.addEventListener('click', (e) => {",
  "  const li = e.target.closest('li');",
  "  if (li) console.log('clicked', li.dataset.id);",
  '});',
  '',
  '// User clicks <span> inside <li data-id="2">',
];

const NODES: { id: NodeId; label: string; indent: number }[] = [
  { id: 'document', label: 'document', indent: 0 },
  { id: 'ul', label: '<ul> (listener here)', indent: 1 },
  { id: 'li-1', label: '<li data-id="1">', indent: 2 },
  { id: 'li-2', label: '<li data-id="2">', indent: 2 },
  { id: 'span', label: '<span> (click target)', indent: 3 },
  { id: 'li-3', label: '<li data-id="3">', indent: 2 },
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      line: f.line ?? null,
      phase: f.phase ?? prev.phase,
      current: f.current === undefined ? prev.current : f.current,
      fired: f.fired ?? prev.fired,
      log: f.log ?? prev.log,
      caption: f.caption ?? '',
    });
  };

  frames.push({
    line: null,
    phase: 'capture',
    current: null,
    fired: [],
    log: [],
    caption: 'A click on the inner <span> bubbles through every ancestor.',
  });

  push({ current: 'document', caption: 'Capture phase: event walks down from document.' });
  push({ current: 'ul', caption: 'Pass through <ul>. No capture-phase listener attached here.' });
  push({ current: 'li-2', caption: 'Pass through <li>. Still in capture.' });
  push({
    phase: 'target',
    current: 'span',
    caption: 'Reach the target - the <span> that was clicked.',
  });
  push({
    phase: 'bubble',
    current: 'li-2',
    caption: 'Bubble phase begins. Event walks up.',
  });
  push({
    current: 'ul',
    fired: ['ul'],
    line: 3,
    log: ['e.target = <span>', "closest('li') → <li data-id=\"2\">", 'clicked 2'],
    caption: 'Listener on <ul> fires. e.target is the span; closest("li") finds the row. Logged "clicked 2".',
  });
  push({ current: 'document', caption: 'Continue bubbling to document. No other listeners - event ends.' });

  return frames;
}

export function EventDelegationVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Event delegation"
      subtitle="One listener on the parent handles clicks on any child - past or future."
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
          <Panel title="Console">
            <div className="p-4 min-h-[100px] font-mono text-[13px] space-y-1">
              {frame.log.length === 0 ? (
                <p className="text-[hsl(var(--subtle-foreground))]">No output yet…</p>
              ) : (
                frame.log.map((l, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}>
                    {l}
                  </motion.div>
                ))
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['event-delegation']} />
        </div>

        <div className="lg:col-span-7">
          <Panel title={`Phase: ${frame.phase}`}>
            <div className="p-4 space-y-1.5">
              {NODES.map((node) => {
                const isCurrent = frame.current === node.id;
                const fired = frame.fired.includes(node.id);
                return (
                  <motion.div
                    key={node.id}
                    style={{ paddingLeft: 16 + node.indent * 20 }}
                    animate={{
                      scale: isCurrent ? 1.02 : 1,
                    }}
                    className={cn(
                      'rounded-md py-2 px-3 flex items-center gap-2 border',
                      isCurrent
                        ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                        : fired
                        ? 'border-[hsl(var(--success)/0.35)] bg-[hsl(var(--success)/0.1)]'
                        : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                    )}
                  >
                    <span className="font-mono text-[13px]">{node.label}</span>
                    {fired && (
                      <span className="ml-auto text-[10px] uppercase tracking-wider text-[hsl(var(--success))]">
                        ✓ fired
                      </span>
                    )}
                    {isCurrent && !fired && (
                      <span className="ml-auto text-[10px] uppercase tracking-wider text-[hsl(var(--primary))]">
                        ← event here
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
