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

type Strategy = 'drilling' | 'context';
interface Node {
  id: string;
  label: string;
  depth: number;
  /** Does this component touch the user prop? */
  reads?: boolean;
  /** Is it just forwarding? */
  passThrough?: boolean;
}
interface Frame {
  strategy: Strategy;
  /** Which path the prop traverses, in order. */
  path: string[];
  caption: string;
}

const NODES: Node[] = [
  { id: 'app', label: '<App>', depth: 0, reads: true },
  { id: 'layout', label: '<Layout>', depth: 1, passThrough: true },
  { id: 'main', label: '<Main>', depth: 2, passThrough: true },
  { id: 'sidebar', label: '<Sidebar>', depth: 2 },
  { id: 'feed', label: '<Feed>', depth: 3, passThrough: true },
  { id: 'header', label: '<Header>', depth: 4, reads: true },
];

function buildTimeline(): Frame[] {
  return [
    {
      strategy: 'drilling',
      path: [],
      caption: 'App holds the `user` state. Header (deep down) needs it. How does it get there?',
    },
    {
      strategy: 'drilling',
      path: ['app', 'layout'],
      caption: 'Step 1: App passes user → Layout, even though Layout has no use for it.',
    },
    {
      strategy: 'drilling',
      path: ['app', 'layout', 'main'],
      caption: 'Step 2: Layout forwards user → Main. Still no consumer.',
    },
    {
      strategy: 'drilling',
      path: ['app', 'layout', 'main', 'feed'],
      caption: 'Step 3: Main forwards user → Feed.',
    },
    {
      strategy: 'drilling',
      path: ['app', 'layout', 'main', 'feed', 'header'],
      caption: 'Step 4: Feed finally passes user → Header. Three intermediates exist solely to carry it.',
    },
    {
      strategy: 'context',
      path: [],
      caption: 'Switch to Context. Wrap the tree in a Provider; any descendant calls useContext.',
    },
    {
      strategy: 'context',
      path: ['app', 'header'],
      caption: 'No more intermediates. Header reads the user directly via useContext(UserContext).',
    },
  ];
}

export function PropDrillingVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Prop drilling vs Context"
      subtitle="Watch the prop travel through every layer - then watch Context skip them all."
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
          <Panel title={frame.strategy === 'drilling' ? 'Prop drilling' : 'Context'}>
            <div className="p-4 space-y-1.5">
              {NODES.map((n) => {
                const active = frame.path.includes(n.id);
                const isReader = n.reads;
                return (
                  <motion.div
                    key={n.id}
                    layout
                    style={{ paddingLeft: 16 + n.depth * 24 }}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 rounded-md border font-mono text-[13px]',
                      active && 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]',
                      !active && 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                    )}
                  >
                    <span>{n.label}</span>
                    {isReader && (
                      <span className="text-[10px] uppercase tracking-wider text-[hsl(var(--success))] ml-2">
                        reads user
                      </span>
                    )}
                    {n.passThrough && frame.strategy === 'drilling' && (
                      <span className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))] ml-2">
                        passes through
                      </span>
                    )}
                    {n.passThrough && frame.strategy === 'context' && (
                      <span className="text-[10px] uppercase tracking-wider text-[hsl(var(--success))] ml-2">
                        no longer involved
                      </span>
                    )}
                    {active && (
                      <span className="ml-auto text-[10px] uppercase tracking-wider text-[hsl(var(--primary))]">
                        user here
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title={frame.strategy === 'drilling' ? 'Code (prop drilling)' : 'Code (Context)'}>
            <pre className="p-4 text-[12.5px] font-mono leading-relaxed overflow-x-auto">
              {frame.strategy === 'drilling'
                ? `function App() {
  const [user] = useState(...);
  return <Layout user={user} />;
}
function Layout({ user }) {
  return <Main user={user} />;
}
function Main({ user }) {
  return <Feed user={user} />;
}
function Feed({ user }) {
  return <Header user={user} />;
}
function Header({ user }) {
  return <span>{user.name}</span>;
}`
                : `const UserContext = createContext(null);

function App() {
  const [user] = useState(...);
  return (
    <UserContext.Provider value={user}>
      <Layout />
    </UserContext.Provider>
  );
}
function Header() {
  const user = useContext(UserContext);
  return <span>{user.name}</span>;
}`}
            </pre>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['prop-drilling']} />
        </div>
      </div>
    </VisualizerShell>
  );
}
