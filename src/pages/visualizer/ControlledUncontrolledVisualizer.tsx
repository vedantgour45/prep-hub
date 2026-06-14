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

type Loc = 'input' | 'handler' | 'setstate' | 'store' | 'dom' | 'submit';
type ActorId = 'user' | 'react' | 'browser' | null;
type Mode = 'controlled' | 'uncontrolled';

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
  renders: number;
  hot: Loc | null;
}

const SOURCE_CONTROLLED = [
  "const [value, setValue] = useState('');",
  '',
  '<input',
  '  value={value}',
  '  onChange={(e) => setValue(e.target.value)}',
  '/>',
];

const SOURCE_UNCONTROLLED = [
  'const inputRef = useRef(null);',
  '',
  '<input defaultValue="" ref={inputRef} />',
  '',
  '<button onClick={() =>',
  '  submit(inputRef.current.value)',
  '}>Submit</button>',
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
      renders: f.renders ?? prev.renders,
      hot: f.hot !== undefined ? f.hot : null,
    });
  };
}

function buildControlled(): Frame[] {
  const frames: Frame[] = [
    {
      items: [],
      caption: "The input renders with value='' - React owns what it displays. Press Step.",
      actor: null,
      activeId: null,
      line: 4,
      renders: 1,
      hot: null,
    },
  ];
  const push = makePush(frames);
  const e1 = (loc: Loc) => it('e1', "ChangeEvent 'a'", loc, 'warning');
  const e2 = (loc: Loc) => it('e2', "ChangeEvent 'ab'", loc, 'warning');
  const v1 = (loc: Loc) => it('v1', "value = 'a'", loc, 'primary');
  const v2 = (loc: Loc) => it('v2', "value = 'ab'", loc, 'primary');

  push({
    items: [e1('input')],
    actor: 'user',
    activeId: 'e1',
    line: 5,
    hot: 'input',
    caption: "User types 'a' - the DOM fires a change event. Trigger: keystroke.",
  });
  push({
    items: [e1('handler')],
    actor: 'react',
    activeId: 'e1',
    line: 5,
    hot: 'handler',
    caption: 'The event travels to YOUR onChange handler - every keystroke passes through your code. Trigger: React event system.',
  });
  push({
    items: [e1('setstate')],
    actor: 'react',
    activeId: 'e1',
    line: 5,
    hot: 'setstate',
    caption: "The handler calls setValue('a') - the only way the displayed value can change. Trigger: your handler.",
  });
  push({
    items: [v1('store')],
    actor: 'react',
    activeId: 'v1',
    hot: 'store',
    caption: "The state store updates to 'a'; the event chip's job is done. Trigger: setState.",
  });
  push({
    items: [v1('input')],
    actor: 'react',
    activeId: 'v1',
    line: 4,
    renders: 2,
    hot: 'input',
    caption: 'Re-render: React writes value back INTO the input via value={value}. The loop closes - React, not the DOM, owns the value. Trigger: re-render.',
  });
  push({
    items: [v1('input'), e2('input')],
    actor: 'user',
    activeId: 'e2',
    line: 5,
    hot: 'input',
    caption: "User types 'b'. The whole loop runs again - once per keystroke. Trigger: keystroke.",
  });
  push({
    items: [v1('input'), e2('handler')],
    actor: 'react',
    activeId: 'e2',
    line: 5,
    hot: 'handler',
    caption: 'Event → onChange again. This hop is where instant validation or formatting would live. Trigger: React event system.',
  });
  push({
    items: [v1('input'), e2('setstate')],
    actor: 'react',
    activeId: 'e2',
    line: 5,
    hot: 'setstate',
    caption: "setValue('ab') is called. Trigger: your handler.",
  });
  push({
    items: [v1('input'), v2('store')],
    actor: 'react',
    activeId: 'v2',
    hot: 'store',
    caption: 'State store updates. Trigger: setState.',
  });
  push({
    items: [v2('input')],
    actor: 'react',
    activeId: 'v2',
    line: 4,
    renders: 3,
    hot: 'input',
    caption: "value='ab' flows back into the input, replacing the old value. Because every keypress round-trips through React, you can validate, format, or reject it instantly. Trigger: re-render.",
  });
  return frames;
}

function buildUncontrolled(): Frame[] {
  const frames: Frame[] = [
    {
      items: [],
      caption: 'The input renders once with defaultValue and a ref. After that, React steps back. Press Step.',
      actor: null,
      activeId: null,
      line: 3,
      renders: 1,
      hot: null,
    },
  ];
  const push = makePush(frames);
  const d1 = (loc: Loc) => it('d1', "value: 'a'", loc, 'neutral');
  const d2 = (loc: Loc) => it('d2', "value: 'ab'", loc, 'neutral');

  push({
    items: [d1('input')],
    actor: 'user',
    activeId: 'd1',
    line: 3,
    hot: 'input',
    caption: "User types 'a'. Trigger: keystroke. Note: the React actor stays dim - no handler runs.",
  });
  push({
    items: [d1('dom')],
    actor: 'browser',
    activeId: 'd1',
    hot: 'dom',
    caption: 'The BROWSER stores the value in DOM internal state. No onChange, no setState, zero re-renders. Trigger: the browser itself.',
  });
  push({
    items: [d1('dom'), d2('input')],
    actor: 'user',
    activeId: 'd2',
    line: 3,
    hot: 'input',
    caption: "User types 'b'. Trigger: keystroke. React is still not involved.",
  });
  push({
    items: [d2('dom')],
    actor: 'browser',
    activeId: 'd2',
    hot: 'dom',
    caption: "DOM state is now 'ab'. Render counter check: still 1 - typing cost React nothing. Trigger: the browser.",
  });
  push({
    items: [d2('dom')],
    actor: 'user',
    line: 5,
    hot: 'submit',
    caption: 'User clicks Submit. Trigger: click. Now - and only now - React code runs.',
  });
  push({
    items: [d2('submit')],
    actor: 'react',
    activeId: 'd2',
    line: 6,
    hot: 'submit',
    caption: 'The handler reads inputRef.current.value ONCE - a ref-read pulls the value out of the DOM. One read at submit, zero renders during typing. Trigger: your submit handler.',
  });
  return frames;
}

const MODES: Record<Mode, { label: string; build: () => Frame[]; src: string[] }> = {
  controlled: { label: 'Controlled', build: buildControlled, src: SOURCE_CONTROLLED },
  uncontrolled: { label: 'Uncontrolled (ref)', build: buildUncontrolled, src: SOURCE_UNCONTROLLED },
};

export function ControlledUncontrolledVisualizer() {
  const [mode, setMode] = useState<Mode>('controlled');
  const timeline = useMemo(() => MODES[mode].build(), [mode]);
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

  const zone = (loc: Loc, title: string, hint: string, empty: string) => (
    <FlowZone
      title={title}
      hint={hint}
      direction="col"
      minH="min-h-[64px]"
      highlight={frame.hot === loc}
      empty={empty}
    >
      {renderItems(loc)}
    </FlowZone>
  );

  return (
    <VisualizerShell
      title="Controlled vs uncontrolled inputs"
      subtitle="Controlled: every keystroke loops through React state and back. Uncontrolled: the DOM keeps the value and React reads it once via a ref."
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
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium border transition-colors',
              mode === m
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
            )}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>

      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={MODES[mode].src} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="A controlled input gets its value from React state and reports changes via onChange, so React is the single source of truth: every keystroke triggers setState and a re-render that writes the value back into the input. That round trip is what enables instant validation, formatting (e.g. masking a phone number), and conditionally disabling UI per keypress. An uncontrolled input lets the DOM hold its own state; you read it once with a ref when you need it - less code and fewer renders, ideal for simple forms, and mandatory for <input type='file'>, whose value is read-only for security. Default to controlled when the UI must react to the value as it changes; reach for uncontrolled when you only care about the value at submit time." />
        </div>

        <div className="lg:col-span-7">
          <Panel
            title={mode === 'controlled' ? 'Controlled loop' : 'Uncontrolled flow'}
            action={
              <span className="font-mono text-[11px] text-[hsl(var(--muted-foreground))]">
                renders: {frame.renders}
                {mode === 'uncontrolled' && frame.renders === 1 ? ' (initial only)' : ''}
              </span>
            }
          >
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Keystroke" active={frame.actor === 'user'} />
                <Actor label="React" active={frame.actor === 'react'} />
                <Actor label="Browser (DOM)" active={frame.actor === 'browser'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = who acts this step
                </span>
              </div>

              {mode === 'controlled' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {zone('input', '<input value={value}>', '1 · events leave, value returns', 'idle')}
                  {zone('handler', 'onChange handler', '2 · your code runs', 'waiting')}
                  {zone('store', 'React state store', '4 · single source of truth', 'value: ""')}
                  {zone('setstate', 'setValue(…)', '3 · schedules a re-render', 'waiting')}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {zone('input', '<input ref={inputRef}>', 'keystrokes land here', 'idle')}
                  {zone('dom', 'DOM internal state', 'the browser owns the value', 'value: ""')}
                  {zone('submit', 'Submit handler (ref read)', 'inputRef.current.value - read once', 'not clicked yet')}
                  <FlowZone
                    title="React state store"
                    hint="never touched while typing"
                    direction="col"
                    minH="min-h-[40px]"
                    empty="unused - React stays out of it"
                  >
                    {renderItems('store')}
                  </FlowZone>
                </div>
              )}
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
