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

type Loc = 'browser' | 'wire' | 'server' | 'cache';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'user' | 'action' | 'cache' | null;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(oldWay: boolean): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  if (oldWay) {
    frames.push({
      items: [it('form', '<form onSubmit={handler}>', 'browser', 'primary')],
      caption: 'The classic flow: API route + client fetch + manual refetch. Count the moving pieces.',
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('form', '<form>', 'browser', 'primary'),
        it('req', "fetch('/api/todos', POST)", 'wire', 'warning'),
      ],
      actor: 'user',
      activeId: 'req',
      caption: '1. Hand-written fetch to a hand-written API route. (Needs JS loaded - broken before hydration.)',
    });
    push({
      items: [
        it('form', '<form>', 'browser', 'primary'),
        it('req', 'POST /api/todos → route handler', 'server', 'warning'),
        it('db', 'db.insert(todo)', 'server', 'neutral'),
      ],
      actor: 'action',
      activeId: 'db',
      caption: '2. The API route validates, writes to the DB, serializes a JSON response.',
    });
    push({
      items: [
        it('form', '<form>', 'browser', 'primary'),
        it('res', '200 { ok: true }', 'wire', 'success'),
      ],
      actor: 'action',
      activeId: 'res',
      caption: '3. Response travels back…',
    });
    push({
      items: [
        it('form', '<form>', 'browser', 'primary'),
        it('ref', "refetch('/api/todos') again", 'wire', 'danger'),
      ],
      actor: 'user',
      activeId: 'ref',
      caption:
        '4. …and the client must MANUALLY refetch the list (or hand-patch state) to see the new todo. Two round trips, an API route, client state plumbing.',
    });
  } else {
    frames.push({
      items: [
        it('form', '<form action={addTodo}>', 'browser', 'primary'),
        it('page', 'cached /todos page', 'cache', 'success'),
      ],
      caption: "Server Action: the form's action IS a server function. No API route exists.",
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('form', '<form action={addTodo}>', 'browser', 'primary'),
        it('fd', "FormData { title: 'walk dog' }", 'wire', 'warning'),
        it('page', 'cached /todos page', 'cache', 'success'),
      ],
      actor: 'user',
      activeId: 'fd',
      caption:
        '→ Submit: the FormData travels to the server as a serialized action call. Works even BEFORE hydration - it falls back to a native form POST (progressive enhancement).',
    });
    push({
      items: [
        it('form', '<form action={addTodo}>', 'browser', 'primary'),
        it('act', "addTodo(formData) · 'use server'", 'server', 'warning'),
        it('db', 'db.insert(todo) ✓', 'server', 'neutral'),
        it('page', 'cached /todos page', 'cache', 'success'),
      ],
      actor: 'action',
      activeId: 'db',
      caption: 'The action runs on the server with direct DB access - validation and secrets stay server-side.',
    });
    push({
      items: [
        it('form', '<form action={addTodo}>', 'browser', 'primary'),
        it('act', "revalidatePath('/todos')", 'server', 'warning'),
        it('page', 'cached page INVALIDATED', 'cache', 'danger'),
      ],
      actor: 'cache',
      activeId: 'page',
      caption:
        "→ revalidatePath('/todos') - watch the stale cached page get invalidated. No manual client refetch logic anywhere.",
    });
    push({
      items: [
        it('form', '<form action={addTodo}>', 'browser', 'primary'),
        it('rsc', 'fresh RSC payload (new todo included)', 'wire', 'success'),
      ],
      actor: 'action',
      activeId: 'rsc',
      caption:
        '→ The SAME round trip carries back a fresh RSC payload - the updated UI travels with the action response.',
    });
    push({
      items: [
        it('form', '<form> + updated list ✓', 'browser', 'success'),
        it('page', 'cache: fresh page', 'cache', 'success'),
      ],
      actor: null,
      caption:
        'One round trip: mutate → revalidate → re-render. No API route, no fetch wrapper, no client cache bookkeeping.',
    });
  }

  return frames;
}

export function ServerActionsVisualizer() {
  const [oldWay, setOldWay] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(oldWay);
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
      title="Server Actions"
      subtitle="Mutate, revalidate, and re-render in a single round trip - no API route in sight."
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
              setOldWay(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-sm font-medium transition-colors focus-ring',
              oldWay === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? 'Old way: API route + fetch' : 'Server Action'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="A Server Action is a 'use server' function that the framework exposes as a callable endpoint. Forms can use it directly via the action prop - which works before hydration as a native POST (progressive enhancement). The action mutates data with direct server access, calls revalidatePath/revalidateTag to invalidate cached pages, and the same response streams back the fresh RSC payload - so mutation and UI update happen in one round trip without hand-written API routes or client refetch logic. Always validate input inside the action: it is a public endpoint." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Mutation flow">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="User" active={frame.actor === 'user'} />
                <Actor label="Server action" active={frame.actor === 'action'} />
                <Actor label="Cache" active={frame.actor === 'cache'} />
              </div>
              <FlowZone title="Browser" direction="row" minH="min-h-[72px]" empty="-">
                {inZone('browser')}
              </FlowZone>
              <div className="mt-3">
                <FlowZone
                  title="The wire"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'wire')}
                  empty="·"
                >
                  {inZone('wire')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="Server" hint="action + DB" direction="col" minH="min-h-[80px]" empty="idle">
                  {inZone('server')}
                </FlowZone>
                <FlowZone title="Page cache" direction="col" minH="min-h-[80px]" empty="-">
                  {inZone('cache')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
