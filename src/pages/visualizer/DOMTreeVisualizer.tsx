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
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

interface TreeNode {
  id: string;
  label: string;
  depth: number;
  kind: 'element' | 'text';
  /** Whether this node has been added to the tree yet at this step. */
  visible: boolean;
}
interface Frame {
  line: number | null;
  nodes: TreeNode[];
  caption: string;
}

const SOURCE = [
  '<!doctype html>',
  '<html>',
  '  <head>',
  '    <title>Hi</title>',
  '  </head>',
  '  <body>',
  '    <h1>Hello</h1>',
  '    <p>world</p>',
  '  </body>',
  '</html>',
];

const ALL_NODES: Omit<TreeNode, 'visible'>[] = [
  { id: 'doc', label: '#document', depth: 0, kind: 'element' },
  { id: 'html', label: '<html>', depth: 1, kind: 'element' },
  { id: 'head', label: '<head>', depth: 2, kind: 'element' },
  { id: 'title', label: '<title>', depth: 3, kind: 'element' },
  { id: 'title-text', label: '"Hi"', depth: 4, kind: 'text' },
  { id: 'body', label: '<body>', depth: 2, kind: 'element' },
  { id: 'h1', label: '<h1>', depth: 3, kind: 'element' },
  { id: 'h1-text', label: '"Hello"', depth: 4, kind: 'text' },
  { id: 'p', label: '<p>', depth: 3, kind: 'element' },
  { id: 'p-text', label: '"world"', depth: 4, kind: 'text' },
];

function buildTimeline(): Frame[] {
  const steps: { line: number; ids: string[]; caption: string }[] = [
    { line: 1, ids: ['doc'], caption: 'Doctype scanned. The parser creates the #document root.' },
    { line: 2, ids: ['doc', 'html'], caption: 'Open <html>. Push it as a child of document.' },
    { line: 3, ids: ['doc', 'html', 'head'], caption: 'Open <head>.' },
    { line: 4, ids: ['doc', 'html', 'head', 'title'], caption: 'Open <title>.' },
    { line: 4, ids: ['doc', 'html', 'head', 'title', 'title-text'], caption: 'Text inside <title> becomes a Text node.' },
    { line: 5, ids: ['doc', 'html', 'head', 'title', 'title-text'], caption: 'Close </head>. Parser walks back up.' },
    { line: 6, ids: ['doc', 'html', 'head', 'title', 'title-text', 'body'], caption: 'Open <body>.' },
    { line: 7, ids: ['doc', 'html', 'head', 'title', 'title-text', 'body', 'h1'], caption: 'Open <h1>.' },
    { line: 7, ids: ['doc', 'html', 'head', 'title', 'title-text', 'body', 'h1', 'h1-text'], caption: 'Text "Hello" pushed as child of <h1>.' },
    { line: 8, ids: ['doc', 'html', 'head', 'title', 'title-text', 'body', 'h1', 'h1-text', 'p'], caption: 'Open <p>.' },
    { line: 8, ids: ['doc', 'html', 'head', 'title', 'title-text', 'body', 'h1', 'h1-text', 'p', 'p-text'], caption: 'Text "world" pushed as child of <p>.' },
    { line: 10, ids: ALL_NODES.map((n) => n.id), caption: 'Closing tags pop nodes off the open-element stack. Tree is complete.' },
  ];

  return [
    { line: null, nodes: ALL_NODES.map((n) => ({ ...n, visible: false })), caption: 'Tokenizer streams HTML. Each tag becomes a node.' },
    ...steps.map((s) => ({
      line: s.line,
      nodes: ALL_NODES.map((n) => ({ ...n, visible: s.ids.includes(n.id) })),
      caption: s.caption,
    })),
  ];
}

export function DOMTreeVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="HTML → DOM tree"
      subtitle="Watch the parser tokenize source and build the document tree one node at a time."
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
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['dom-tree']} />
        </div>

        <div className="lg:col-span-7">
          <Panel title="DOM tree (under construction)">
            <div className="p-4 space-y-1 min-h-[300px]">
              <AnimatePresence initial={false}>
                {frame.nodes
                  .filter((n) => n.visible)
                  .map((n) => (
                    <motion.div
                      key={n.id}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25 }}
                      style={{ paddingLeft: 8 + n.depth * 22 }}
                      className={cn(
                        'flex items-center gap-2 py-1 font-mono text-[13px]',
                        n.kind === 'text' && 'text-[hsl(var(--success))]',
                      )}
                    >
                      <span className="text-[hsl(var(--subtle-foreground))]">
                        {n.kind === 'element' ? '└─' : '·'}
                      </span>
                      <span>{n.label}</span>
                    </motion.div>
                  ))}
              </AnimatePresence>
              {frame.nodes.every((n) => !n.visible) && (
                <p className="text-xs text-[hsl(var(--subtle-foreground))]">
                  Tree is empty. Step to start parsing.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
