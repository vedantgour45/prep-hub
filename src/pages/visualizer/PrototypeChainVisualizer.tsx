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

interface ChainNode {
  name: string;
  ownProperties: { key: string; value: string }[];
  highlightKey?: string;
}
interface Frame {
  line: number | null;
  /** Chain top-to-bottom: instance → prototype → ... → Object.prototype → null */
  chain: ChainNode[];
  /** Index in chain currently being inspected during a lookup. */
  searching: number | null;
  /** Resolved value at end of lookup, if any. */
  resolved?: { from: string; value: string } | null;
  caption: string;
}

const SOURCE = [
  'class Animal {',
  '  constructor(name) { this.name = name; }',
  '  speak() { return this.name + " noises"; }',
  '}',
  'class Dog extends Animal {',
  '  bark() { return "woof!"; }',
  '}',
  '',
  'const d = new Dog("Rex");',
  'd.bark();   // own method',
  'd.speak();  // inherited from Animal',
  'd.toString(); // inherited from Object.prototype',
];

const CHAIN_BASE: ChainNode[] = [
  {
    name: 'd (Dog instance)',
    ownProperties: [{ key: 'name', value: '"Rex"' }],
  },
  {
    name: 'Dog.prototype',
    ownProperties: [
      { key: 'constructor', value: 'Dog' },
      { key: 'bark', value: '[Function]' },
    ],
  },
  {
    name: 'Animal.prototype',
    ownProperties: [
      { key: 'constructor', value: 'Animal' },
      { key: 'speak', value: '[Function]' },
    ],
  },
  {
    name: 'Object.prototype',
    ownProperties: [
      { key: 'toString', value: '[Function]' },
      { key: 'hasOwnProperty', value: '[Function]' },
    ],
  },
  { name: 'null', ownProperties: [] },
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      line: f.line ?? null,
      chain: f.chain ?? prev.chain,
      searching: f.searching === undefined ? prev.searching : f.searching,
      resolved: f.resolved === undefined ? null : f.resolved,
      caption: f.caption ?? '',
    });
  };

  frames.push({
    line: null,
    chain: CHAIN_BASE,
    searching: null,
    resolved: null,
    caption: 'A Dog instance has a chain: d → Dog.prototype → Animal.prototype → Object.prototype → null.',
  });

  // Lookup d.bark
  push({ line: 10, searching: 0, caption: 'Looking up d.bark — check own properties first.' });
  push({ searching: 1, caption: 'Not on d. Walk up to Dog.prototype.' });
  push({
    searching: 1,
    chain: CHAIN_BASE.map((n, i) => (i === 1 ? { ...n, highlightKey: 'bark' } : n)),
    resolved: { from: 'Dog.prototype', value: '[Function bark]' },
    caption: 'Found bark on Dog.prototype. Invoke and return "woof!".',
  });

  // Lookup d.speak
  push({
    line: 11,
    searching: 0,
    chain: CHAIN_BASE,
    caption: 'Looking up d.speak — check own properties first.',
  });
  push({ searching: 1, caption: 'Not on d. Walk to Dog.prototype.' });
  push({ searching: 2, caption: 'Not on Dog.prototype. Walk to Animal.prototype.' });
  push({
    searching: 2,
    chain: CHAIN_BASE.map((n, i) => (i === 2 ? { ...n, highlightKey: 'speak' } : n)),
    resolved: { from: 'Animal.prototype', value: '[Function speak]' },
    caption: 'Found speak on Animal.prototype. Returns "Rex noises".',
  });

  // Lookup d.toString
  push({
    line: 12,
    searching: 0,
    chain: CHAIN_BASE,
    caption: 'Looking up d.toString — own check first.',
  });
  push({ searching: 1, caption: 'Not on d.' });
  push({ searching: 2, caption: 'Not on Dog.prototype.' });
  push({ searching: 3, caption: 'Not on Animal.prototype. Climb to Object.prototype.' });
  push({
    searching: 3,
    chain: CHAIN_BASE.map((n, i) => (i === 3 ? { ...n, highlightKey: 'toString' } : n)),
    resolved: { from: 'Object.prototype', value: '[Function toString]' },
    caption: 'Found on Object.prototype. Returns "[object Object]".',
  });

  return frames;
}

export function PrototypeChainVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Prototype chain"
      subtitle="Property lookup walks up the chain until found or null."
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
          <Panel title="Resolved">
            <div className="p-4 min-h-[80px]">
              {!frame.resolved ? (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">No lookup in progress…</p>
              ) : (
                <div className="font-mono text-[13px]">
                  <p className="text-[hsl(var(--muted-foreground))] text-xs uppercase tracking-wider">
                    from {frame.resolved.from}
                  </p>
                  <p className="mt-1 text-[hsl(var(--primary))]">{frame.resolved.value}</p>
                </div>
              )}
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['prototype-chain']} />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Prototype chain (top = instance)">
            <div className="p-4 space-y-3">
              {frame.chain.map((node, i) => (
                <motion.div
                  key={node.name}
                  animate={{
                    scale: frame.searching === i ? 1.02 : 1,
                  }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    'rounded-md border transition-colors',
                    frame.searching === i
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                      : 'border-[hsl(var(--border))] bg-[hsl(var(--surface))]',
                  )}
                >
                  <div className="px-3 py-2 border-b border-[hsl(var(--border-soft))] flex items-center justify-between">
                    <p className="text-[13px] font-medium">{node.name}</p>
                    {frame.searching === i && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-[10px] uppercase tracking-wider text-[hsl(var(--primary))]"
                      >
                        searching
                      </motion.span>
                    )}
                  </div>
                  {node.ownProperties.length === 0 ? (
                    <p className="p-3 text-xs text-[hsl(var(--subtle-foreground))]">no own properties</p>
                  ) : (
                    <ul className="p-3 font-mono text-[12.5px] space-y-0.5">
                      {node.ownProperties.map((p) => (
                        <motion.li
                          key={p.key}
                          animate={{
                            backgroundColor:
                              node.highlightKey === p.key ? 'hsl(258 70% 90%)' : 'transparent',
                          }}
                          transition={{ duration: 0.2 }}
                          className="flex gap-2 px-1 rounded"
                        >
                          <span className="text-[hsl(var(--muted-foreground))]">{p.key}:</span>
                          <span>{p.value}</span>
                        </motion.li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
