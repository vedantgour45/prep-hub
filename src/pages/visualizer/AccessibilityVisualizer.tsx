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

interface NodeView {
  id: string;
  /** Raw HTML at the DOM level. */
  html: string;
  /** What an accessibility tree would expose. Null = invisible to assistive tech. */
  axName: string | null;
  axRole: string | null;
  notes: string;
}
interface Frame {
  scenario: 'good' | 'bad';
  focus: string | null;
  announcement: string;
  caption: string;
}

const GOOD: NodeView[] = [
  { id: 'h1', html: '<h1>Settings</h1>', axName: 'Settings', axRole: 'heading level 1', notes: 'Page landmark.' },
  { id: 'label', html: '<label for="email">Email</label>', axName: 'Email', axRole: 'label', notes: 'Associates text with the input.' },
  { id: 'input', html: '<input id="email" type="email" required>', axName: 'Email', axRole: 'textbox', notes: 'Inherits label. Required announced.' },
  { id: 'btn', html: '<button>Save</button>', axName: 'Save', axRole: 'button', notes: 'Keyboard + screen reader work for free.' },
];

const BAD: NodeView[] = [
  { id: 'h1', html: '<div class="title-big">Settings</div>', axName: null, axRole: 'generic', notes: 'No heading semantics. SR users can\'t jump to it.' },
  { id: 'label', html: '<span>Email</span>', axName: null, axRole: 'generic', notes: 'Not associated with the input.' },
  { id: 'input', html: '<input placeholder="Email">', axName: 'Email', axRole: 'textbox', notes: 'Placeholder is announced - disappears on type.' },
  { id: 'btn', html: '<div class="btn" onclick>Save</div>', axName: null, axRole: 'generic', notes: 'Not focusable. Not announced as a button. Enter/Space do nothing.' },
];

function buildGood(): Frame[] {
  return [
    { scenario: 'good', focus: null, announcement: '', caption: 'Press Tab. Watch how the screen reader reads each element.' },
    { scenario: 'good', focus: 'h1', announcement: 'Settings, heading level 1', caption: 'h1 is a landmark. Screen reader announces text + role.' },
    { scenario: 'good', focus: 'input', announcement: 'Email, edit text, required', caption: 'Tab moves to the input. Label, role, and required state all announced.' },
    { scenario: 'good', focus: 'btn', announcement: 'Save, button', caption: 'Tab to button. Pressing Enter or Space activates it - free behavior from native <button>.' },
  ];
}

function buildBad(): Frame[] {
  return [
    { scenario: 'bad', focus: null, announcement: '', caption: 'Same UI, but built with divs and spans. Watch what breaks.' },
    { scenario: 'bad', focus: 'input', announcement: 'edit text', caption: 'Tab lands on the input. No label association → "edit text" with no context. Placeholder disappears on focus.' },
    { scenario: 'bad', focus: null, announcement: '', caption: 'Tab again - focus skips the div-button entirely. Keyboard users can\'t reach Save.' },
  ];
}

export function AccessibilityVisualizer() {
  const [scenario, setScenario] = useState<'good' | 'bad'>('good');
  const timeline = useMemo(() => (scenario === 'good' ? buildGood() : buildBad()), [scenario]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];
  const tree = scenario === 'good' ? GOOD : BAD;

  return (
    <VisualizerShell
      title="Accessibility tree"
      subtitle="Same UI, two implementations. Toggle between them and step through what assistive tech hears."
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
        {(['good', 'bad'] as const).map((s) => (
          <button
            key={s}
            onClick={() => { setScenario(s); setStep(0); setPlaying(false); }}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
              scenario === s
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            {s === 'good' ? 'Semantic HTML' : 'Div soup'}
          </button>
        ))}
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-6">
          <Panel title="DOM">
            <div className="p-4 space-y-1.5">
              {tree.map((n) => (
                <motion.div
                  key={n.id}
                  animate={{ scale: frame.focus === n.id ? 1.02 : 1 }}
                  className={cn(
                    'rounded-md border p-3 font-mono text-[12.5px]',
                    frame.focus === n.id
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                      : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                  )}
                >
                  {n.html}
                </motion.div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-4">
          <Panel title="Accessibility tree">
            <div className="p-4 space-y-1.5">
              {tree.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'rounded-md border p-3 text-[12.5px]',
                    !n.axName && 'opacity-50',
                    frame.focus === n.id ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]' : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                  )}
                >
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[hsl(var(--muted-foreground))]">{n.axRole}</span>
                    <span className="font-medium">{n.axName ?? '(none)'}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[hsl(var(--muted-foreground))]">{n.notes}</p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Screen reader output">
            <div className="p-4 min-h-[60px]">
              {frame.announcement ? (
                <motion.p
                  key={frame.announcement}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-mono text-[13px]"
                >
                  🔊 "{frame.announcement}"
                </motion.p>
              ) : (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">No focus yet.</p>
              )}
            </div>
          </Panel>

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS.accessibility} />
        </div>
      </div>
    </VisualizerShell>
  );
}
