import { useCallback, useState } from 'react';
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
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type Loc = 'component' | 'thunk' | 'flight' | 'server' | 'reducer';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  state: { status: string; data: string; error: string };
  caption: string;
  actor: 'component' | 'thunk' | 'server' | 'reducer' | null;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(fails: boolean): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      state: f.state ?? prev.state,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [],
    state: { status: 'idle', data: 'null', error: 'null' },
    caption: 'createAsyncThunk(fetchUser) dispatches three lifecycle actions for you. Step through one fetch.',
    actor: null,
    activeId: null,
  });

  push({
    items: [it('call', 'dispatch(fetchUser(1))', 'component', 'primary')],
    actor: 'component',
    activeId: 'call',
    caption: 'The component dispatches the thunk.',
  });
  push({
    items: [
      it('call', 'fetchUser(1) running', 'thunk', 'primary'),
      it('pending', "fetchUser/pending", 'reducer', 'warning'),
    ],
    actor: 'thunk',
    activeId: 'pending',
    caption:
      '→ The thunk starts and IMMEDIATELY auto-dispatches fetchUser/pending - watch it travel to the reducer.',
  });
  push({
    items: [it('call', 'fetchUser(1) awaiting…', 'thunk', 'primary')],
    state: { status: "'loading'", data: 'null', error: 'null' },
    actor: 'reducer',
    caption:
      'The reducer flips status to loading → the component shows a spinner. The thunk now awaits the API.',
  });
  push({
    items: [
      it('call', 'fetchUser(1) awaiting…', 'thunk', 'primary'),
      it('req', 'GET /users/1', 'flight', 'warning'),
    ],
    actor: 'thunk',
    activeId: 'req',
    caption: 'The request travels to the server.',
  });

  if (fails) {
    push({
      items: [
        it('call', 'fetchUser(1)', 'thunk', 'primary'),
        it('req', '500 Server Error', 'server', 'danger'),
      ],
      actor: 'server',
      activeId: 'req',
      caption: 'The server fails.',
    });
    push({
      items: [it('rej', 'fetchUser/rejected · error', 'reducer', 'danger')],
      actor: 'thunk',
      activeId: 'rej',
      caption:
        '→ The thunk catches the failure and auto-dispatches fetchUser/rejected with the error payload.',
    });
    push({
      items: [],
      state: { status: "'failed'", data: 'null', error: "'500'" },
      actor: 'reducer',
      caption:
        'The reducer records the error → the component renders the error state with a retry button. All three branches handled in extraReducers.',
    });
  } else {
    push({
      items: [
        it('call', 'fetchUser(1)', 'thunk', 'primary'),
        it('req', "200 { name: 'Sam' }", 'server', 'success'),
      ],
      actor: 'server',
      activeId: 'req',
      caption: 'The server responds with the user.',
    });
    push({
      items: [it('ful', "fetchUser/fulfilled · { name: 'Sam' }", 'reducer', 'success')],
      actor: 'thunk',
      activeId: 'ful',
      caption:
        '→ The thunk auto-dispatches fetchUser/fulfilled carrying the payload to the reducer.',
    });
    push({
      items: [],
      state: { status: "'succeeded'", data: "{ name: 'Sam' }", error: 'null' },
      actor: 'reducer',
      caption:
        'Status succeeded, data stored → the subscribed component re-renders with the user. One dispatch from the component, three actions handled by the slice.',
    });
  }

  return frames;
}

export function AsyncThunksVisualizer() {
  const [fails, setFails] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(fails);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  const inZone = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="Async thunks"
      subtitle="One dispatch, three lifecycle actions: pending → fulfilled | rejected."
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

      <div className="mt-4 flex gap-2">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            onClick={() => {
              setFails(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              fails === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'Server fails' : 'Server succeeds'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Slice state">
            <div className="p-4 font-mono text-[13px] leading-[1.9]">
              <p>status: <span className="text-[hsl(var(--primary))]">{frame.state.status}</span></p>
              <p>data: <span className="text-[hsl(var(--success))]">{frame.state.data}</span></p>
              <p>error: <span className="text-[hsl(var(--danger))]">{frame.state.error}</span></p>
            </div>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="createAsyncThunk wraps an async function and auto-dispatches pending when it starts, then fulfilled with the resolved value or rejected with the error. The slice handles all three in extraReducers, typically tracking { status, data, error } so the UI can render loading, success, and failure states from the store. It standardizes the async boilerplate that hand-written thunks repeat - though for pure server-state caching, RTK Query or React Query are usually a better fit than hand-rolled thunks." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Thunk lifecycle">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Component" active={frame.actor === 'component'} />
                <Actor label="Thunk" active={frame.actor === 'thunk'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <Actor label="Reducer" active={frame.actor === 'reducer'} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="Component" direction="col" empty="-">
                  {inZone('component')}
                </FlowZone>
                <FlowZone title="Thunk (middleware)" direction="col" empty="idle">
                  {inZone('thunk')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <FlowZone title="Network" direction="col" empty="-">
                  {inZone('flight')}
                </FlowZone>
                <FlowZone title="Server" direction="col" empty="idle">
                  {inZone('server')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="Reducer - receives lifecycle actions"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'reducer')}
                  empty="waiting for actions"
                >
                  {inZone('reducer')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
