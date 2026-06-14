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

type Phase = 'js' | 'style' | 'layout' | 'paint' | 'composite';
interface Frame {
  active: Phase | null;
  /** Which property triggered the work. */
  cause: string;
  /** Phases that re-ran for this property. */
  ran: Phase[];
  caption: string;
}

const PHASES: { id: Phase; title: string; desc: string }[] = [
  { id: 'js', title: 'JavaScript', desc: 'Mutates the DOM or styles.' },
  { id: 'style', title: 'Style', desc: 'Recomputes CSS for affected elements.' },
  { id: 'layout', title: 'Layout', desc: 'Calculates positions and sizes (reflow).' },
  { id: 'paint', title: 'Paint', desc: 'Rasterizes pixels for each layer.' },
  { id: 'composite', title: 'Composite', desc: 'GPU assembles layers into the final frame.' },
];

function buildTimeline(): Frame[] {
  const all: Phase[] = ['js', 'style', 'layout', 'paint', 'composite'];
  const skipLayout: Phase[] = ['js', 'style', 'paint', 'composite'];
  const skipLayoutPaint: Phase[] = ['js', 'style', 'composite'];

  return [
    { active: null, cause: '', ran: [], caption: 'Pick a property below to see which phases it triggers.' },
    { active: 'js', cause: 'el.style.width = "300px"', ran: ['js'], caption: 'JS phase: a script changes the element\'s width.' },
    { active: 'style', cause: 'el.style.width = "300px"', ran: ['js', 'style'], caption: 'Style: the engine recomputes which CSS rules apply.' },
    { active: 'layout', cause: 'el.style.width = "300px"', ran: ['js', 'style', 'layout'], caption: 'Layout: width is a layout property → everything below this in the tree may reflow.' },
    { active: 'paint', cause: 'el.style.width = "300px"', ran: ['js', 'style', 'layout', 'paint'], caption: 'Paint: every layer touching the reflow has to repaint.' },
    { active: 'composite', cause: 'el.style.width = "300px"', ran: all, caption: 'Composite: GPU assembles the new frame. Width changes are the most expensive case.' },

    { active: 'js', cause: 'el.style.background = "red"', ran: ['js'], caption: 'New scenario: change background color.' },
    { active: 'style', cause: 'el.style.background = "red"', ran: ['js', 'style'], caption: 'Style recomputes.' },
    { active: 'paint', cause: 'el.style.background = "red"', ran: ['js', 'style', 'paint'], caption: 'Paint runs but layout is SKIPPED - background doesn\'t change sizes.' },
    { active: 'composite', cause: 'el.style.background = "red"', ran: skipLayout, caption: 'Composite. Cheaper than layout-triggering changes.' },

    { active: 'js', cause: 'el.style.transform = "translateX(100px)"', ran: ['js'], caption: 'Now use transform.' },
    { active: 'style', cause: 'el.style.transform = "translateX(100px)"', ran: ['js', 'style'], caption: 'Style recomputes.' },
    { active: 'composite', cause: 'el.style.transform = "translateX(100px)"', ran: skipLayoutPaint, caption: 'Layout AND paint are skipped. Transform only goes to the compositor - runs on the GPU thread.' },
  ];
}

export function RenderingPipelineVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Browser rendering pipeline"
      subtitle="Each visual change runs through a pipeline. Some properties skip stages - pick wisely when animating."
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
          <Panel title={frame.cause ? `Trigger: ${frame.cause}` : 'Pipeline'}>
            <div className="p-4 flex flex-col sm:flex-row gap-2 items-stretch">
              {PHASES.map((p, i) => {
                const isActive = frame.active === p.id;
                const hasRun = frame.ran.includes(p.id);
                const skipped =
                  frame.ran.length > 0 && !hasRun && PHASES.slice(0, i).some((p2) => frame.ran.includes(p2.id));
                return (
                  <motion.div
                    key={p.id}
                    animate={{ scale: isActive ? 1.03 : 1 }}
                    className={cn(
                      'flex-1 p-3 rounded-md border transition-colors min-h-[120px]',
                      isActive && 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]',
                      !isActive && hasRun && 'border-[hsl(var(--success)/0.35)] bg-[hsl(var(--success)/0.1)]',
                      !isActive && !hasRun && !skipped && 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                      skipped && 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))] opacity-40',
                    )}
                  >
                    <p className={cn('text-[13px] font-medium', isActive && 'text-[hsl(var(--primary))]')}>
                      {p.title}
                    </p>
                    <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">{p.desc}</p>
                    {skipped && (
                      <p className="mt-2 text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
                        skipped
                      </p>
                    )}
                    {hasRun && !isActive && (
                      <p className="mt-2 text-[10px] uppercase tracking-wider text-[hsl(var(--success))]">
                        ✓ ran
                      </p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Animation cost ranking">
            <ul className="p-4 text-[13px] space-y-1.5">
              <li>
                <span className="font-medium text-[hsl(var(--danger))]">layout</span> - width, top,
                margin, font-size
              </li>
              <li>
                <span className="font-medium text-[hsl(var(--warning))]">paint</span> - color,
                background, box-shadow
              </li>
              <li>
                <span className="font-medium text-[hsl(var(--success))]">composite</span> -
                transform, opacity
              </li>
            </ul>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['rendering-pipeline']} />
        </div>
      </div>
    </VisualizerShell>
  );
}
