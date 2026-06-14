import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import {
  Actor,
  Caption,
  FlowBoard,
  FlowItem,
  FlowZone,
  InterviewAnswer,
  Panel,
  ProgressBar,
  SourceView,
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type Loc = 'boundary' | 'suspense' | 'profile' | 'avatar' | 'server';
type ActorId = 'react' | 'server' | null;
type Scenario = 'suspend' | 'error';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: ActorId;
  activeId: string | null;
  line: number | null;
  hot: Loc | null;
  /** Per-frame hint override for one zone (e.g. "not caught here"). */
  note: { loc: Loc; text: string } | null;
}

const SOURCE_LINES = [
  '<ErrorBoundary fallback={<ErrorUI />}>',
  '  <Suspense fallback={<Skeleton />}>',
  '    <ProfilePage>',
  '      <Avatar />  {/* use(fetchUser) */}',
  '    </ProfilePage>',
  '  </Suspense>',
  '</ErrorBoundary>',
];

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function makePush(frames: Frame[]) {
  return (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      line: f.line !== undefined ? f.line : null,
      hot: f.hot !== undefined ? f.hot : null,
      note: f.note !== undefined ? f.note : null,
    });
  };
}

const INITIAL: Frame = {
  items: [],
  caption: 'React begins rendering the tree. Press Step.',
  actor: null,
  activeId: null,
  line: null,
  hot: null,
  note: null,
};

function buildSuspend(): Frame[] {
  const frames: Frame[] = [INITIAL];
  const push = makePush(frames);
  const P = (loc: Loc) => it('p', 'thrown: pending Promise', loc, 'warning');
  const SK = it('sk', '<Skeleton /> fallback', 'suspense', 'neutral');
  const C = (loc: Loc) => it('c', 'user data → <Avatar />', loc, 'success');

  push({
    items: [P('avatar')],
    actor: 'react',
    activeId: 'p',
    line: 4,
    hot: 'avatar',
    caption:
      "<Avatar /> renders and calls use(fetchUser) - the data isn't ready, so Avatar THROWS the pending promise. Trigger: React render.",
  });
  push({
    items: [P('profile')],
    actor: 'react',
    activeId: 'p',
    line: 3,
    hot: 'profile',
    note: { loc: 'profile', text: 'not a boundary - not caught here' },
    caption:
      'The thrown promise travels UP to <ProfilePage>. A plain component is not a boundary, so it is not caught here. Trigger: React unwinding the render.',
  });
  push({
    items: [P('suspense')],
    actor: 'react',
    activeId: 'p',
    line: 2,
    hot: 'suspense',
    note: { loc: 'suspense', text: 'nearest Suspense - caught!' },
    caption:
      'The NEAREST <Suspense> boundary catches the thrown promise and subscribes to it. Trigger: React.',
  });
  push({
    items: [P('suspense'), SK],
    actor: 'react',
    activeId: 'sk',
    line: 2,
    hot: 'suspense',
    caption:
      "Suspense swaps its fallback into the tree slot - the user sees the skeleton while the subtree waits. Trigger: React's commit.",
  });
  push({
    items: [SK, C('server')],
    actor: 'server',
    activeId: 'c',
    hot: 'server',
    caption:
      'fetchUser resolves - the promise Suspense subscribed to settles and the data is ready. Trigger: the server response.',
  });
  push({
    items: [SK, C('suspense')],
    actor: 'react',
    activeId: 'c',
    line: 2,
    hot: 'suspense',
    caption:
      'React retries rendering the suspended subtree from the boundary down. Trigger: promise resolution wakes React.',
  });
  push({
    items: [SK, C('profile')],
    actor: 'react',
    activeId: 'c',
    line: 3,
    hot: 'profile',
    caption:
      'Content travels back DOWN through <ProfilePage> - this time the render does not suspend. Trigger: React re-render.',
  });
  push({
    items: [C('avatar')],
    actor: 'react',
    activeId: 'c',
    line: 4,
    hot: 'avatar',
    caption:
      'The real <Avatar /> UI lands and REPLACES the skeleton. The loading state needed zero if(isLoading) code. Trigger: React commit.',
  });
  return frames;
}

function buildError(): Frame[] {
  const frames: Frame[] = [INITIAL];
  const push = makePush(frames);
  const E = (loc: Loc) => it('e', 'thrown: Error("fetch failed")', loc, 'danger');

  push({
    items: [E('avatar')],
    actor: 'react',
    activeId: 'e',
    line: 4,
    hot: 'avatar',
    caption:
      '<Avatar /> throws a real Error during render - not a promise this time. Trigger: React render.',
  });
  push({
    items: [E('profile')],
    actor: 'react',
    activeId: 'e',
    line: 3,
    hot: 'profile',
    note: { loc: 'profile', text: 'not a boundary - not caught here' },
    caption:
      'The error bubbles up to <ProfilePage>. Plain components cannot catch render errors. Trigger: React unwinding.',
  });
  push({
    items: [E('suspense')],
    actor: 'react',
    activeId: 'e',
    line: 2,
    hot: 'suspense',
    note: { loc: 'suspense', text: 'ignores errors - not caught here' },
    caption:
      'Key point: <Suspense> IGNORES errors - it only catches thrown promises/thenables. The error bubbles right PAST it. Trigger: React.',
  });
  push({
    items: [E('boundary')],
    actor: 'react',
    activeId: 'e',
    line: 1,
    hot: 'boundary',
    note: { loc: 'boundary', text: 'getDerivedStateFromError fires' },
    caption:
      'The class <ErrorBoundary> finally catches it via getDerivedStateFromError. Trigger: React.',
  });
  push({
    items: [it('ui', '<ErrorUI /> fallback', 'boundary', 'danger')],
    actor: 'react',
    activeId: 'ui',
    line: 1,
    hot: 'boundary',
    caption:
      'The boundary swaps in its error UI for the entire subtree - a render error never white-screens the whole app. Trigger: React commit.',
  });
  return frames;
}

const SCENARIOS: Record<Scenario, { label: string; build: () => Frame[] }> = {
  suspend: { label: 'Avatar suspends (Promise)', build: buildSuspend },
  error: { label: 'Avatar throws (Error)', build: buildError },
};

const DEFAULT_HINTS: Record<Loc, string> = {
  boundary: 'catches thrown Errors',
  suspense: 'catches thrown Promises',
  profile: 'plain component',
  avatar: 'use(fetchUser)',
  server: 'fetchUser() in flight',
};

export function SuspenseBoundariesVisualizer() {
  const [scenario, setScenario] = useState<Scenario>('suspend');
  const timeline = useMemo(() => SCENARIOS[scenario].build(), [scenario]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);

  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  const renderItems = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  const hintFor = (loc: Loc) =>
    frame.note?.loc === loc ? frame.note.text : DEFAULT_HINTS[loc];

  const zone = (loc: Loc, title: string, indent: string, empty: string) => (
    <FlowZone
      title={title}
      hint={hintFor(loc)}
      highlight={frame.hot === loc}
      direction="row"
      empty={empty}
      className={indent}
    >
      {renderItems(loc)}
    </FlowZone>
  );

  return (
    <VisualizerShell
      title="Suspense & error boundaries"
      subtitle="A suspending component throws a promise that bubbles to the nearest <Suspense>; a real error bubbles right past it to the ErrorBoundary."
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
        {(Object.keys(SCENARIOS) as Scenario[]).map((s) => (
          <button
            key={s}
            onClick={() => {
              setScenario(s);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
              scenario === s
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            {SCENARIOS[s].label}
          </button>
        ))}
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Tree">
            <SourceView lines={SOURCE_LINES} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Suspense works because a component can throw a pending promise during render; React catches it at the nearest <Suspense> boundary, shows that boundary's fallback, and retries the subtree once the promise resolves. Real errors behave differently: Suspense ignores them, so a thrown Error keeps bubbling until a class-based error boundary catches it via getDerivedStateFromError and renders error UI. In practice you compose both - Suspense for loading states inside an ErrorBoundary for failures - and where you place each boundary controls how granular your loading and error states are." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Component tree (boundaries nest)">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="React" active={frame.actor === 'react'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = who acts this step
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {zone('boundary', '<ErrorBoundary fallback={<ErrorUI/>}>', 'ml-0', 'watching for errors')}
                {zone('suspense', '<Suspense fallback={<Skeleton/>}>', 'ml-4', 'watching for promises')}
                {zone('profile', '<ProfilePage>', 'ml-8', 'rendering normally')}
                {zone('avatar', '<Avatar />', 'ml-12', 'rendering normally')}
              </div>

              <div className="mt-4 border-t border-dashed border-[hsl(var(--border-soft))] pt-3">
                {zone('server', 'Server / network', 'ml-0', 'idle')}
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
